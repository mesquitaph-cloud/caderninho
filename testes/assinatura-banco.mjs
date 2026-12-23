// Testes do banco da assinatura (item 169, supabase/047, 048 e 050). Roda os arquivos de supabase/ num
// Postgres de verdade que vive só na memória (PGlite), com papéis e auth.uid() de mentira no lugar do Supabase.
//   npm i --no-save @electric-sql/pglite     (uma vez; não entra no package.json)
//   node testes/assinatura-banco.mjs
// Sai com erro (código 1) se algum caso falhar; código 2 se o PGlite não estiver instalado.
// Não toca em nenhum banco real. Ficam de fora (extensões e armazenamento que o PGlite não tem): 013 e 019
// (roteiros de dados), 036 (pg_net) e 038 (storage). Nada disso é usado pela assinatura.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let PGlite;
try { ({ PGlite } = await import('@electric-sql/pglite')); }
catch { console.log('PGlite não instalado: npm i --no-save @electric-sql/pglite'); process.exit(2); }

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'supabase');
let falhas = 0;
const ok = (c, m) => { if (!c) { falhas++; console.log('FALHOU:', m); } else console.log('ok:', m); };

const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create publication supabase_realtime;
  grant usage on schema public, auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`);

// Ordem em que o Patrick rodou: o 003 depois do 004 (colunas novas das mamadas).
const pulados = /^(013|019|036|038)/;
const arquivos = fs.readdirSync(dir).filter(f => /^\d+.*\.sql$/.test(f)).sort().filter(f => !pulados.test(f));
arquivos.splice(arquivos.indexOf('003_endurece_colunas.sql'), 1);
arquivos.splice(arquivos.findIndex(f => f.startsWith('004')) + 1, 0, '003_endurece_colunas.sql');
for (const f of arquivos) {
  try { await db.exec(fs.readFileSync(path.join(dir, f), 'utf8')); }
  catch (e) { try { await db.exec('rollback'); } catch {} console.log('FALHOU ao carregar', f, '-', e.message); process.exit(1); }
}
console.log(`ok: ${arquivos.length} arquivos de supabase/ carregados, até o ${arquivos.at(-1)}`);

/* ---------- ajudantes ---------- */
const adm = async () => { await db.exec('reset role; select set_config(\'request.jwt.claim.sub\', \'\', false)'); };
const como = async uid => { await adm(); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]); await db.exec('set role authenticated'); };
const servidor = async () => { await adm(); await db.exec('set role service_role'); };
const anonimo = async () => { await adm(); await db.exec('set role anon'); };
const q = async (sql, p) => (await db.query(sql, p)).rows;
const nega = async (sql, p, trecho) => {
  try { await db.query(sql, p); return false; } catch (e) { return !trecho || e.message.includes(trecho); }
};
const acesso = async fid => (await q('select * from public.acesso_da_familia($1)', [fid]))[0];
const cfg = async set => { await adm(); await db.exec(`update public.assinatura_config set ${set}`); };

/* ---------- cenário: A cria a família, B entra, C é de fora ---------- */
await adm();
const [A, B, C] = (await q(`insert into auth.users (email) values ('a@x'), ('b@x'), ('c@x') returning id`)).map(r => r.id);
for (const [u, n] of [[A, 'A'], [B, 'B'], [C, 'C']]) await db.query('insert into public.profiles (id, display_name) values ($1, $2)', [u, n]);
await como(A);
const fid = (await q(`select public.create_family('Família teste', 'Bebê', null) as id`))[0].id;
await adm();
await db.query('insert into public.family_members (family_id, user_id) values ($1, $2)', [fid, B]);

/* ---------- 1. Cobrança desligada ---------- */
await como(A);
let r = await acesso(fid);
ok(r.acesso_completo === true && r.motivo === 'cobranca_desligada' && r.termina_em === null, 'sem data de corte: acesso completo, cobrança desligada');
await como(B);
ok((await acesso(fid)).acesso_completo === true, 'o outro membro também');
await como(C);
ok(await nega('select * from public.acesso_da_familia($1)', [fid], 'not_member'), 'quem é de fora não consegue perguntar');
await anonimo();
ok(await nega('select * from public.acesso_da_familia($1)', [fid], 'permission denied'), 'deslogado não executa a função');
await adm();
ok((await q('select count(*)::int n from public.assinatura_config'))[0].n === 1, 'a configuração nasce com uma linha, vazia');
ok((await q('select corte_em, compra_abre_em, termos_novos_versao from public.assinatura_config'))[0].corte_em === null, 'data de corte vazia por padrão');

// Com corte mas sem data de abertura da compra: a situação real aparece, e ninguém é fechado.
await adm();
await db.exec(`update public.families set created_at = now() - interval '35 days'`);
await cfg(`corte_em = now() - interval '40 days'`);
await como(A);
r = await acesso(fid);
ok(r.acesso_completo === true && r.motivo === 'sem_assinatura' && r.corte_chegou === true, 'corte sem data de compra: situação real, ninguém é fechado');

// Corte gravado para o futuro: as famílias de hoje já são pioneiras, mas o cartão ainda não sai.
await cfg(`corte_em = now() + interval '10 days'`);
await como(A); r = await acesso(fid);
ok(r.motivo === 'pioneira' && r.corte_chegou === false, 'corte no futuro: pioneira, e o corte ainda não chegou');

/* ---------- 2. Cobrança ligada ---------- */
const ligar = async () => cfg(`corte_em = now() - interval '40 days', compra_abre_em = now() - interval '1 day'`);
const idade = async dias => { await adm(); await db.exec(`update public.families set created_at = now() - interval '${dias} days'`); };

await ligar(); await idade(60);   // criada antes do corte (40 dias atrás)
await como(A);
r = await acesso(fid);
ok(r.acesso_completo && r.motivo === 'pioneira' && r.termina_em === null, 'família criada antes do corte é pioneira, sem fim');

await idade(10);                   // criada depois do corte
await como(A); r = await acesso(fid);
ok(r.acesso_completo && r.motivo === 'periodo_gratis', 'dia 11: período grátis');
const fim = new Date(r.termina_em).getTime(), agora = Date.now();
ok(Math.abs((fim - agora) - 20 * 864e5) < 6e4, 'o período grátis termina 30 dias depois da criação');

await idade(29); await como(A);
ok((await acesso(fid)).acesso_completo === true, 'dia 30: ainda tem tudo');
await idade(31); await como(A); r = await acesso(fid);
ok(r.acesso_completo === false && r.motivo === 'sem_assinatura' && r.termina_em !== null, 'dia 32: sem assinatura, só o básico');

// Assinatura
await servidor();
await db.query(`insert into public.assinaturas (family_id, loja, plano, situacao, valida_ate, quem_assinou, id_da_compra)
                values ($1, 'apple', 'mensal', 'ativa', now() + interval '20 days', $2, 'txn-1')`, [fid, B]);
await como(A); r = await acesso(fid);
ok(r.acesso_completo && r.motivo === 'assinante', 'assinatura ativa: acesso completo para a família toda');
ok(Math.abs(new Date(r.termina_em).getTime() - Date.now() - 20 * 864e5) < 6e4, 'termina_em é o fim da assinatura');
await como(B); ok((await acesso(fid)).motivo === 'assinante', 'e vale para quem não assinou');
await servidor();
await db.query(`update public.assinaturas set situacao = 'cancelada' where family_id = $1`, [fid]);
await como(A); ok((await acesso(fid)).acesso_completo === true, 'cancelada, mas ainda dentro do que foi pago: continua');
await servidor();
await db.query(`update public.assinaturas set situacao = 'expirada', valida_ate = now() - interval '1 minute' where family_id = $1`, [fid]);
await como(A); r = await acesso(fid);
ok(!r.acesso_completo && r.motivo === 'sem_assinatura', 'assinatura vencida: volta a ser só o básico');

// Compra ainda não abriu: tudo aberto, com a situação real
await adm();
await idade(25);
await db.exec(`update public.assinatura_config set corte_em = now() - interval '40 days', compra_abre_em = now() + interval '1 day'`);
await como(A); r = await acesso(fid);
ok(r.acesso_completo && r.motivo === 'periodo_gratis' && r.termina_em !== null, 'trava desligada: período grátis, com a data do fim');
await idade(35);
await como(A); r = await acesso(fid);
ok(r.acesso_completo && r.motivo === 'sem_assinatura', 'trava desligada: passando de 30 dias, sem assinatura mas com acesso completo');
await idade(60);
await como(A); r = await acesso(fid);
ok(r.acesso_completo && r.motivo === 'pioneira' && r.corte_chegou === true, 'trava desligada: pioneira já é reconhecida');
await servidor();
await db.query(`update public.assinaturas set valida_ate = now() + interval '5 days' where family_id = $1`, [fid]);
await idade(10);
await como(B); ok((await acesso(fid)).motivo === 'assinante', 'trava desligada: assinante já é reconhecido');

/* ---------- 3. Pioneira pelo aceite dos Termos antigos ---------- */
await ligar();
await adm();
await db.exec(`update public.assinatura_config set termos_novos_versao = '2.0'`);
await db.exec(`delete from public.consents`);
await idade(5);
await db.exec(`update public.assinaturas set valida_ate = now() - interval '1 day'`);
await db.exec(`update public.assinatura_config set corte_em = now() - interval '40 days'`);
await idade(35);   // depois do corte (40 dias atrás), 35 dias de idade
await como(A); ok((await acesso(fid)).motivo === 'sem_assinatura', 'família nova, sem aceite antigo: sem assinatura aos 35 dias');

const aceite = async (ver, kind, diasDepoisDaCriacao) => {
  await como(A);   // o gatilho do 015 grava a conta de quem está logado
  await db.query(`insert into public.consents (kind, version, family_id) values ($1, $2, $3)`, [kind, ver, fid]);
  await adm();
  await db.query(`update public.consents set created_at = (select created_at from public.families where id = $1) + make_interval(days => $2)
                  where id = (select max(id) from public.consents)`, [fid, diasDepoisDaCriacao]);
};
await aceite('2.0', 'baby', 0);
await como(A); ok((await acesso(fid)).motivo === 'sem_assinatura', 'aceite da versão nova não vale como pioneira');
await db.exec(`reset role; delete from public.consents`);
await aceite('1.7', 'terms', 0);
await como(A); ok((await acesso(fid)).motivo === 'sem_assinatura', 'aceite "terms" (sem família) não conta');
await db.exec(`reset role; delete from public.consents`);
await aceite('1.7', 'baby', 10);
await como(A); ok((await acesso(fid)).motivo === 'sem_assinatura', 'aceite antigo gravado 10 dias depois da criação não conta');
await db.exec(`reset role; delete from public.consents`);
await aceite('1.7', 'baby', 0);
await como(A); r = await acesso(fid);
ok(r.acesso_completo && r.motivo === 'pioneira' && r.termina_em === null, 'aceite dos Termos antigos ao criar: pioneira, mesmo depois do corte');
await db.exec(`reset role; delete from public.consents`);
await aceite('1.10', 'baby', 0);
await db.exec(`reset role; update public.assinatura_config set termos_novos_versao = '1.9'`);
await como(A); ok((await acesso(fid)).motivo === 'sem_assinatura', 'versões comparadas como número (1.10 não é menor que 1.9)');
await db.exec(`reset role; update public.assinatura_config set termos_novos_versao = null`);
await db.exec(`delete from public.consents; `);
await aceite('1.7', 'baby', 0);
await como(A); ok((await acesso(fid)).motivo === 'sem_assinatura', 'sem versão nova configurada, o aceite não faz ninguém pioneira');

/* ---------- 4. A configuração se protege ---------- */
await adm();
ok(await nega(`update public.assinatura_config set compra_abre_em = corte_em + interval '10 days'`, [], 'check'), 'a compra não abre antes dos 30 dias do corte');
ok(await nega(`update public.assinatura_config set corte_em = null, compra_abre_em = now()`, [], 'check'), 'não existe compra sem data de corte');
ok(await nega(`insert into public.assinatura_config (id) values (false)`, [], 'check'), 'só existe uma linha de configuração');
ok(await nega(`delete from public.assinatura_config`, [], 'uma linha só'), 'a linha de configuração não se apaga');

/* ---------- 5. O app não grava nada disso ---------- */
await como(A);
ok(await nega(`update public.families set created_at = now()`, [], 'permission denied'), 'o app não muda a data de criação da família');
ok(await nega(`update public.families set creator_id = $1`, [B], 'permission denied'), 'nem o criador da família');
ok(await nega(`insert into public.families (name, creator_id, created_at) values ('x', $1, now())`, [A], 'permission denied'), 'nem cria família direto');
ok(await nega(`insert into public.assinaturas (family_id, loja, plano, situacao, valida_ate, id_da_compra) values ($1,'apple','mensal','ativa', now() + interval '1 year','x')`, [fid], 'permission denied'), 'o app não cria assinatura');
ok(await nega(`update public.assinaturas set valida_ate = now() + interval '10 years'`, [], 'permission denied'), 'o app não muda assinatura');
ok(await nega(`delete from public.assinaturas`, [], 'permission denied'), 'o app não apaga assinatura');
ok(await nega(`select * from public.assinatura_config`, [], 'permission denied'), 'o app não lê a configuração');
ok(await nega(`update public.assinatura_config set corte_em = null`, [], 'permission denied'), 'o app não muda a configuração');
await anonimo();
ok(await nega(`select * from public.assinaturas`, [], 'permission denied'), 'deslogado não lê assinaturas');

// Segunda trava: mesmo que um dia alguém dê a permissão por engano, o gatilho segura a data.
await adm();
await db.exec(`grant update (created_at) on public.families to authenticated`);
await como(A);
const antes = (await q('select created_at from public.families where id = $1', [fid]))[0].created_at;
await db.query(`update public.families set created_at = now() where id = $1`, [fid]);
const depois = (await q('select created_at from public.families where id = $1', [fid]))[0].created_at;
ok(String(antes) === String(depois), 'o gatilho segura a data de criação mesmo com a permissão dada por engano');
await adm();
await db.exec(`revoke update (created_at) on public.families from authenticated`);
await db.query(`update public.families set created_at = created_at - interval '1 day' where id = $1`, [fid]);
ok(true, 'pelo SQL Editor (sem conta logada) a data ainda pode ser corrigida');

// Leitura: membro vê a assinatura da própria família; quem é de fora, não.
await servidor();
await db.query(`update public.assinaturas set valida_ate = now() + interval '5 days', situacao = 'ativa' where family_id = $1`, [fid]);
ok(true, 'o servidor (service role) grava a assinatura');
await como(B);
ok((await q('select count(*)::int n from public.assinaturas'))[0].n === 1, 'membro lê a assinatura da família');
await como(C);
ok((await q('select count(*)::int n from public.assinaturas'))[0].n === 0, 'quem é de fora não vê assinatura de ninguém');
await servidor();
ok(await nega(`insert into public.assinaturas (family_id, loja, plano, situacao, valida_ate, id_da_compra) values ($1,'apple','anual','ativa', now(),'y')`, [fid], 'duplicate'), 'uma assinatura por família');
ok(await nega(`insert into public.assinaturas (family_id, loja, plano, situacao, valida_ate, id_da_compra) values (null,'pix','anual','ativa', now(),'y')`, [], 'check'), 'loja e plano só aceitam os valores previstos');

/* ---------- 6. Apagar a família / a conta: o plano e as datas ficam, separados ---------- */
await adm();
await db.exec(`update public.assinaturas set quem_assinou = '${B}'`);
const solo = await (async () => { await como(C); return (await q(`select public.create_family('Só C', null, null) as id`))[0].id; })();
await servidor();
await db.query(`insert into public.assinaturas (family_id, loja, plano, situacao, valida_ate, quem_assinou, id_da_compra)
                values ($1, 'google', 'anual', 'ativa', now() + interval '300 days', $2, 'gpa-9')`, [solo, C]);
await como(C);
await db.exec(`select public.delete_my_account()`);   // apaga a conta e a família que era só dela
await adm();
let h = (await q(`select * from public.assinaturas where id_da_compra = 'gpa-9'`))[0];
ok(h && h.family_id === null && h.quem_assinou === null && h.familia_apagada_em !== null, 'conta apagada: a assinatura fica sem família e sem pessoa');
ok(h.loja === 'google' && h.plano === 'anual' && h.situacao === 'ativa' && h.valida_ate !== null, 'e guarda loja, plano, situação e datas');
ok((await q(`select count(*)::int n from public.families where id = $1`, [solo]))[0].n === 0, 'a família foi apagada de fato');

// Quem assinou apaga a conta, mas a família continua (outros membros): a ligação com a pessoa some, a família fica.
await como(B);
await db.exec(`select public.delete_my_account()`);
await adm();
h = (await q(`select * from public.assinaturas where id_da_compra = 'txn-1'`))[0];
ok(h.family_id === fid && h.quem_assinou === null, 'quem assinou apagou a conta: a assinatura segue na família, sem o nome');

// Família apagada pelo criador, com a assinatura ativa
await como(A);
await db.query('delete from public.families where id = $1', [fid]);
await adm();
h = (await q(`select * from public.assinaturas where id_da_compra = 'txn-1'`))[0];
ok(h && h.family_id === null && h.familia_apagada_em !== null, 'família apagada pelo criador: a assinatura fica, sem ligação');

/* ---------- 7. Avisos da RevenueCat (supabase/050) ---------- */
const [D, E] = (await q(`insert into auth.users (email) values ('d@x'), ('e@x') returning id`)).map(r => r.id);
for (const [u, n] of [[D, 'D'], [E, 'E']]) await db.query('insert into public.profiles (id, display_name) values ($1, $2)', [u, n]);
const familia = async (u, nome) => { await como(u); return (await q(`select public.create_family($1, null, null) as id`, [nome]))[0].id; };
const F1 = await familia(D, 'F1'), F2 = await familia(E, 'F2');
await cfg(`corte_em = now() - interval '40 days', compra_abre_em = now() - interval '1 day', termos_novos_versao = null, familias_teste = '{}'`);
await adm();
await db.exec(`update public.families set created_at = now() - interval '35 days'`);   // depois do corte, passados os 30 dias

const T0 = Date.now(), DIA = 864e5;
let n = 0;
// Um aviso como a RevenueCat manda. em: minutos depois de T0; fim: dias a partir de agora.
const ev = (type, { fam = F1, em = n, fim = 30, id = 'ev' + (++n), compra = 'tx-A', quem = D, ...resto } = {}) => ({ id, type, event_timestamp_ms: T0 + em * 6e4,
  app_user_id: fam, original_app_user_id: fam, environment: 'PRODUCTION', store: 'APP_STORE', product_id: 'br.app.soneca.anual',
  original_transaction_id: compra, expiration_at_ms: T0 + fim * DIA, subscriber_attributes: { quem: { value: quem } }, ...resto });
const aplica = async a => { await servidor(); return (await q('select public.aplicar_aviso_revenuecat($1) as r', [JSON.stringify(a)]))[0].r; };
const linha = async fam => { await adm(); return (await q('select * from public.assinaturas where family_id = $1', [fam]))[0]; };
const dias = l => Math.round((new Date(l.valida_ate).getTime() - T0) / DIA);
const motivo = async (u, fam) => { await como(u); return (await acesso(fam)).motivo; };

const compraA = ev('INITIAL_PURCHASE', { em: 1 });
ok(await aplica(compraA) === 'aplicado', 'compra: aplicada');
let l = await linha(F1);
ok(l.situacao === 'ativa' && l.plano === 'anual' && l.loja === 'apple' && l.ambiente === 'producao' && l.quem_assinou === D && dias(l) === 30, 'compra grava plano, loja, quem e validade');
ok(await motivo(D, F1) === 'assinante', 'a família passa a assinante');
ok(await aplica(compraA) === 'repetido', 'o mesmo aviso de novo não faz nada');
ok(await aplica(ev('RENEWAL', { em: 10, fim: 60 })) === 'aplicado' && dias(await linha(F1)) === 60, 'renovação estende');
ok(await aplica(ev('CANCELLATION', { em: 20, fim: 60, cancel_reason: 'UNSUBSCRIBE' })) === 'aplicado', 'cancelamento');
l = await linha(F1);
ok(l.situacao === 'cancelada' && dias(l) === 60 && await motivo(D, F1) === 'assinante', 'cancelada continua valendo até o fim do período');
ok(await aplica(ev('RENEWAL', { em: 15, fim: 60 })) === 'antigo' && (await linha(F1)).situacao === 'cancelada', 'aviso mais velho chegando depois não desfaz o cancelamento');
ok(await aplica(ev('UNCANCELLATION', { em: 25, fim: 60 })) === 'aplicado' && (await linha(F1)).situacao === 'ativa', 'descancelou');

// Cobrança que falhou, com carência: os dois avisos vêm juntos, em qualquer ordem.
const carencia = T0 + 66 * DIA;
for (const [ordem, a, b] of [['falha, depois cancelamento', 'BILLING_ISSUE', 'CANCELLATION'], ['cancelamento, depois falha', 'CANCELLATION', 'BILLING_ISSUE']]) {
  await adm(); await db.query(`update public.assinaturas set situacao = 'ativa', valida_ate = now() + interval '1 day' where family_id = $1`, [F1]);
  const base = 30 + n;
  const de = (tipo, em) => ev(tipo, { em, fim: 60, ...(tipo === 'BILLING_ISSUE' ? { grace_period_expiration_at_ms: carencia } : { cancel_reason: 'BILLING_ERROR' }) });
  await aplica(de(a, base + 1)); await aplica(de(b, a === 'CANCELLATION' ? base : base + 1.01));
  l = await linha(F1);
  ok(l.situacao === 'em_atraso' && dias(l) === 66, 'carência vale (' + ordem + '): ' + dias(l));
}
await adm(); await db.query(`update public.assinaturas set situacao = 'ativa', valida_ate = now() - interval '1 hour' where family_id = $1`, [F1]);
await aplica(ev('BILLING_ISSUE', { em: 45, fim: -0.05, grace_period_expiration_at_ms: T0 + 16 * DIA }));
await aplica(ev('CANCELLATION', { em: 45, fim: -0.05, cancel_reason: 'BILLING_ERROR' }));
ok(dias(await linha(F1)) === 16 && await motivo(D, F1) === 'assinante', 'carência de 16 dias: depois do vencimento, a família segue liberada');
await adm(); await db.query(`update public.assinaturas set valida_ate = now() - interval '1 minute' where family_id = $1`, [F1]);
ok(await motivo(D, F1) === 'sem_assinatura', 'carência acabou sem pagamento: fecha, mesmo sem aviso novo');
ok(await aplica(ev('EXPIRATION', { em: 50, fim: -1 })) === 'aplicado' && await motivo(D, F1) === 'sem_assinatura', 'expiração fecha');
ok(await aplica(ev('RENEWAL', { em: 51, fim: 30 })) === 'aplicado' && await motivo(D, F1) === 'assinante', 'voltou a pagar');
ok(await aplica(ev('CANCELLATION', { em: 60, fim: 30, cancel_reason: 'CUSTOMER_SUPPORT' })) === 'aplicado' && await motivo(D, F1) === 'sem_assinatura', 'reembolso fecha na hora');
ok(await aplica(ev('REFUND_REVERSED', { em: 61, fim: 30 })) === 'aplicado' && await motivo(D, F1) === 'assinante', 'reembolso desfeito reabre');
for (const t of ['TEST', 'PRODUCT_CHANGE', 'SUBSCRIPTION_PAUSED', 'TEMPORARY_ENTITLEMENT_GRANT', 'TIPO_NOVO']) ok(await aplica(ev(t, { em: 62, fim: -5 })) === 'ignorado', t + ' não muda nada');
ok(await aplica(ev('INITIAL_PURCHASE', { em: 63, store: 'PROMOTIONAL' })) === 'ignorado', 'loja desconhecida é ignorada');
ok(await aplica(ev('RENEWAL', { em: 64, fim: 40, product_id: 'soneca_mensal:mensal', store: 'PLAY_STORE', compra: 'GPA-1' })) === 'aplicado', 'outra compra que vale mais toma o lugar');
l = await linha(F1);
ok(l.loja === 'google' && l.plano === 'mensal' && l.id_da_compra === 'GPA-1', 'produto do Google (assinatura:plano base) reconhecido');
ok(await aplica(ev('EXPIRATION', { em: 65, fim: -1, compra: 'tx-A' })) === 'outra_compra' && await motivo(D, F1) === 'assinante', 'o fim da compra antiga não derruba a nova');
ok(await aplica(ev('INITIAL_PURCHASE', { fam: 'nao-e-familia', compra: 'tx-Z' })) === 'sem_familia', 'sem família reconhecida, não grava');

// Teste (sandbox) não se mistura com o real.
ok(await aplica(ev('INITIAL_PURCHASE', { fam: F2, compra: 'sb-1', environment: 'SANDBOX', quem: E })) === 'teste_ignorado' && !await linha(F2), 'compra de teste em família comum: ignorada');
await cfg(`familias_teste = array['${F2}']::uuid[]`);
ok(await aplica(ev('INITIAL_PURCHASE', { fam: F2, compra: 'sb-2', environment: 'SANDBOX', quem: E })) === 'aplicado' && (await linha(F2)).ambiente === 'teste', 'na família de teste, grava marcado como teste');
ok(await motivo(E, F2) === 'assinante', 'e vale para ela');
await cfg(`familias_teste = '{}'`);
ok(await motivo(E, F2) === 'sem_assinatura', 'tirada da lista, a compra de teste deixa de valer');
await cfg(`familias_teste = array['${F1}']::uuid[]`);
ok(await aplica(ev('RENEWAL', { em: 70, fim: 90, compra: 'sb-3', environment: 'SANDBOX' })) === 'outra_compra' && (await linha(F1)).ambiente === 'producao', 'teste nunca passa por cima do real');
// Família de teste sem data de corte: vê as telas, ninguém mais.
await cfg(`corte_em = null, compra_abre_em = null, familias_teste = array['${F2}']::uuid[]`);
await adm(); await db.query('delete from public.assinaturas where family_id = $1', [F2]);
await db.query(`update public.families set created_at = now() - interval '1 day' where id = $1`, [F2]);
ok(await motivo(E, F2) === 'periodo_gratis' && await motivo(D, F1) === 'cobranca_desligada', 'sem corte, só a família de teste vê a assinatura');
await cfg(`corte_em = now() - interval '40 days', compra_abre_em = now() - interval '1 day', familias_teste = '{}'`);
await adm(); await db.query(`update public.families set created_at = now() - interval '35 days' where id = $1`, [F2]);

// Transferência: "Restaurar compra" em outra família.
const transfere = (de, para, em) => ({ id: 'tr' + (++n), type: 'TRANSFER', event_timestamp_ms: T0 + em * 6e4, store: 'PLAY_STORE', environment: 'PRODUCTION', transferred_from: [de], transferred_to: [para] });
ok(await aplica(transfere(F1, F2, 80)) === 'aplicado', 'transferência aplicada');
ok(!await linha(F1) && (await linha(F2)).id_da_compra === 'GPA-1' && await motivo(E, F2) === 'assinante' && await motivo(D, F1) === 'sem_assinatura', 'a assinatura muda de família');
ok(await aplica(ev('RENEWAL', { em: 75, fim: 40, compra: 'GPA-1', store: 'PLAY_STORE', product_id: 'soneca_mensal:mensal' })) === 'antigo' && !await linha(F1), 'aviso velho da família de origem não traz de volta');
ok(await aplica(ev('RENEWAL', { fam: F1, em: 90, fim: 70, compra: 'GPA-1', store: 'PLAY_STORE', product_id: 'soneca_mensal:mensal' })) === 'aplicado' && !!await linha(F1) && !await linha(F2), 'aviso novo com outra família move, mesmo sem o de transferência');
ok(await aplica(transfere('nada', F2, 91)) === 'sem_origem', 'transferência de quem o banco não conhece');

// Família apagada com a assinatura valendo: o "Restaurar" na família nova recupera.
await como(D); await db.query('delete from public.families where id = $1', [F1]);
await adm();
h = (await q(`select * from public.assinaturas where id_da_compra = 'GPA-1'`))[0];
ok(h.family_id === null && h.familia_apagada_rc?.length === 64 && !JSON.stringify(h).includes(F1), 'apagada: fica só o resumo do número da família');
ok(await aplica(transfere(F1, F2, 92)) === 'aplicado' && (await linha(F2)).familia_apagada_rc === null, 'restaurar na família nova recupera a assinatura');

await como(D);
ok(await nega('select public.aplicar_aviso_revenuecat($1)', [JSON.stringify(ev('RENEWAL'))], 'permission denied'), 'o app não chama a função dos avisos');
await anonimo();
ok(await nega('select public.aplicar_aviso_revenuecat($1)', [JSON.stringify(ev('RENEWAL'))], 'permission denied'), 'deslogado também não');
await como(E);
ok(await nega('select * from public.assinatura_avisos', [], 'permission denied'), 'o app não lê os avisos');

await adm();
console.log(falhas ? `\n${falhas} caso(s) falharam` : '\ntodos os casos passaram');
process.exit(falhas ? 1 : 0);
