// Testes do banco do "Voltar a ninar" (item 212, supabase/049), no mesmo molde do assinatura-banco.mjs.
//   npm i --no-save @electric-sql/pglite     (uma vez; não entra no package.json)
//   node testes/voltar-ninar-banco.mjs
// Não toca em nenhum banco real.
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

/* ---------- cenário: A dorme e acorda o bebê ---------- */
await adm();
const [A] = (await q(`insert into auth.users (email) values ('a@x') returning id`)).map(r => r.id);
await db.query('insert into public.profiles (id, display_name) values ($1, $2)', [A, 'A']);
await como(A);
const fid = (await q(`select public.create_family('Família teste', 'Bebê', null) as id`))[0].id;
const bid = (await q('select id from public.babies where family_id = $1', [fid]))[0].id;
const sono = (await q(`insert into public.entries (family_id, baby_id, kind, at) values ($1, $2, 'sleep', now() - interval '1 hour') returning id`, [fid, bid]))[0].id;
const chave = (await q('select public.create_wake_key($1) as k', [sono]))[0].k;
await anonimo();
const agora = (s = 0) => new Date(Date.now() + s * 1000).toISOString();
const voltar = async (k, t) => (await q('select public.relull_with_key($1, $2) as r', [k, t]))[0].r;
ok((await voltar(chave, agora())).status === 'invalid', 'antes do Acordou: recusa');
ok((await voltar('nao-existe', agora())).status === 'invalid', 'chave que não existe: recusa');
await q('select public.wake_with_key($1, $2)', [chave, agora(-5)]);
const t = agora();
const um = await voltar(chave, t);
ok(um.status === 'ok' && um.lull && um.key, 'depois do Acordou: começa a ninada');
const dois = await voltar(chave, t);
ok(dois.status === 'ok' && dois.lull === um.lull, 'o mesmo toque de novo: a mesma ninada');
ok((await voltar(chave, agora(1))).status === 'already', 'outro toque: não grava em dobro');
await adm();
const n = await q(`select author_id, duration_min from public.entries where baby_id = $1 and kind = 'ninar'`, [bid]);
ok(n.length === 1 && n[0].author_id === A && n[0].duration_min === null, 'uma ninada em andamento, no nome de quem criou a chave');
await anonimo();
const fim = (await q('select public.lull_with_key($1, $2, true) as r', [um.key, agora(2)]))[0].r;
ok(fim.status === 'ok' && fim.sleep, 'a chave nova serve para o Dormiu');
ok((await voltar(chave, agora(600))).status === 'invalid', 'horário no futuro: recusa');
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
process.exit(falhas ? 1 : 0);
