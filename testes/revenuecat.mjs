// A porta de entrada da função revenuecat (item 169): segredo, formato do pedido e respostas. O que cada aviso
// faz no banco está em testes/assinatura-banco.mjs.   node testes/revenuecat.mjs
import { tratar, segredoConfere } from '../supabase/functions/revenuecat/aviso.js';

let falhas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { falhas++; console.log('FALHOU:', m); } };
const SEGREDO = 'Bearer ' + 'x'.repeat(40);
const EVENTO = { id: 'e1', type: 'RENEWAL', event_timestamp_ms: 1, app_user_id: 'f' };
const chamadas = [];
let resposta = { data: 'aplicado', error: null };
const registro = [];
console.log = (orig => (...a) => { if (a[0] === 'revenuecat') registro.push(a.join(' ')); else orig(...a); })(console.log);
console.error = (...a) => registro.push(a.join(' '));
async function pede({ metodo = 'POST', auth = SEGREDO, corpo = { api_version: '1.0', event: EVENTO }, segredo = SEGREDO } = {}) {
  const req = new Request('https://x/revenuecat', { method: metodo, headers: auth ? { Authorization: auth } : {},
    ...(metodo === 'POST' ? { body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) } : {}) });
  const r = await tratar(req, { segredo, gravar: async e => { chamadas.push(e); return resposta; } });
  return r.status;
}

ok(await pede() === 200 && chamadas.length === 1 && chamadas[0].id === 'e1', 'aviso certo: 200 e gravado');
ok(await pede({ auth: null }) === 401, 'sem cabeçalho: 401');
ok(await pede({ auth: SEGREDO + 'y' }) === 401, 'segredo errado: 401');
ok(await pede({ segredo: null }) === 500, 'sem segredo configurado, ninguém entra');
ok(await pede({ segredo: 'curto', auth: 'curto' }) === 500, 'segredo curto demais é recusado');
ok(await pede({ metodo: 'GET' }) === 405, 'só POST');
ok(await pede({ corpo: 'não é json' }) === 400, 'corpo inválido: 400');
ok(await pede({ corpo: { event: { type: 'RENEWAL' } } }) === 400, 'sem número do aviso: 400');
ok(chamadas.length === 1, 'nada disso chega ao banco');
resposta = { data: null, error: { code: '57014', message: 'texto com dados' } };
ok(await pede() === 500, 'erro no banco: 500, para a RevenueCat tentar de novo');
ok(!registro.join(' ').includes('texto com dados') && !registro.join(' ').includes('app_user_id'), 'o registro de execução não leva o conteúdo');
ok(!await segredoConfere('', '') && !await segredoConfere('a', undefined), 'vazio nunca confere');

process.stdout.write(falhas ? `${falhas} de ${total} falharam\n` : `todos os ${total} casos passaram\n`);
process.exit(falhas ? 1 : 0);
