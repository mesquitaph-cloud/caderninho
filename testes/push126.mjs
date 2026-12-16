// Item 126 (o sono na tela de bloqueio em todos os celulares): node --no-warnings testes/push126.mjs
import { sleepIntervals, openLull, LONG_SLEEP, HOUR } from '../util.js';
import { sleepState, signature, plan, apnsPayload, fcmMessage, APPLE_EPOCH } from '../supabase/functions/sono-push/estado.js';
import { sleepLock, phoneKeys, phoneFetch } from '../sono-bloqueio.js';

let fails = 0;
const ok = (c, name) => { if (!c) { fails++; console.log('FALHOU:', name); } };
const MIN = 60000, now = Date.now();
const row = (id, kind, ago, extra = {}) => ({ id, kind, at: new Date(now - ago * MIN).toISOString(), ...extra });

// A função tem de enxergar o mesmo que o app: sorteios de registros comparados com as regras do util.js.
const appState = rows => {
  const evs = rows.map(r => ({ ...r, t: Date.parse(r.at) }));
  const open = sleepIntervals(evs).open;
  const live = open !== null && now - open > LONG_SLEEP ? null : open;
  const e = live === null ? null : evs.find(x => x.kind === 'sleep' && x.t === live);
  const n = openLull(evs, now);
  return e ? { sleep: e.id, start: e.t, lull: false } : n ? { sleep: n.id, start: n.t, lull: true } : null;
};
let seed = 7;
const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
let diff = 0;
for (let i = 0; i < 4000; i++) {
  const rows = [];
  let ago = 40 * 60;
  for (let j = rnd(8); j > 0; j--) {
    ago -= 1 + rnd(rnd(3) ? 120 : 1000); if (ago < 0) break;
    const kind = ['sleep', 'wake', 'ninar'][rnd(3)];
    rows.push(row('r' + j, kind, ago, kind === 'ninar' && rnd(2) ? { duration_min: 5 } : {}));
  }
  if (JSON.stringify(sleepState(rows, now)) !== JSON.stringify(appState(rows))) diff++;
}
ok(diff === 0, 'a função e o app chegam ao mesmo cartão (' + diff + ' diferenças)');
ok(sleepState([row('s', 'sleep', 15 * 60)], now) === null, 'Dormiu esquecido há mais de 14 h não vira cartão');

// Quem recebe o quê.
const st = { sleep: 's1', start: now - 5 * MIN, lull: false };
const dev = (id, shown = null) => ({ id, shown });
ok(plan(dev('a'), 'b', st, 'a').do === 'own', 'quem fez a ação não recebe');
ok(plan(dev('a', 'b:x:1'), 'b', null, 'a').shown === null, 'quem fez o Acordou fica sem cartão');
ok(plan(dev('c'), 'b', st, 'a').do === 'show', 'os outros recebem');
ok(plan(dev('c', signature('b', st)), 'b', st, 'a').do === 'skip', 'o mesmo cartão não vai duas vezes');
ok(plan(dev('c', 'b:n1:5'), 'b', st, null).do === 'show', 'da ninada para o sono: atualiza');
ok(plan(dev('c', 'b:s1:' + (st.start - MIN)), 'b', st, null).do === 'show', 'começo editado: atualiza');
const end = plan(dev('c', 'b:s1:123'), 'b', null, 'a');
ok(end.do === 'end' && end.start === 123, 'Acordou: fecha');
ok(plan(dev('c', 'outro:s9:1'), 'b', null, 'a').do === 'skip', 'não fecha o cartão de outro bebê');
ok(plan(dev('c'), 'b', null, 'a').do === 'skip', 'sem cartão, nada a fechar');

// iPhone: datas em segundos desde 2001 e os campos que a Apple pede.
const info = { sleep: 's1', baby: 'b', family: 'f', key: 'k' };
const start = apnsPayload('start', { state: st, info, now }).aps;
ok(Math.round((start['content-state'].start + APPLE_EPOCH) * 1000) === st.start, 'a hora volta igual no iPhone');
ok(start['attributes-type'] === 'SonoAttributes' && start.alert.body === 'Dormindo' && start['content-state'].sent === false, 'abrir por push');
ok(start['stale-date'] === Math.floor((st.start + 14 * HOUR) / 1000), 'vence em 14 h');
const up = apnsPayload('update', { state: { ...st, lull: true }, info, now }).aps;
ok(!up.alert && !up['attributes-type'] && up['content-state'].lull === true && up['content-state'].info.key === 'k', 'atualizar');
const bye = apnsPayload('end', { state: null, start: st.start, now }).aps;
ok(bye.event === 'end' && bye['dismissal-date'] < now / 1000 && bye['content-state'].sent === true, 'encerrar na hora');

// Android: só texto em "data", e o estado que o Sono.java lê.
const m = fcmMessage('tok', { state: st, info, baby: 'b', now }).message;
ok(Object.values(m.data).every(v => typeof v === 'string') && !m.notification, 'mensagem só de dados');
const s = JSON.parse(m.data.state);
ok(s.sleep === 's1' && s.start === st.start && s.key === 'k' && s.baby === 'b' && !s.lull && m.android.priority === 'HIGH', 'estado do Android');
ok(fcmMessage('tok', { state: null, baby: 'b', now }).message.data.end === 'b', 'fim no Android');

// O app: cadastra o aparelho, informa o que o cartão mostra e sai da lista com a chave Sono desligada.
const mem = new Map();
const keys = phoneKeys({ getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) });
ok(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/.test(keys.id) && keys.secret.length === 64, 'identidade do aparelho');
ok(phoneKeys({ getItem: k => mem.get(k), setItem() {} }).id === keys.id, 'a identidade se mantém');
const seen = [];
const f = phoneFetch(keys, async (u, init) => { seen.push(new Headers(init.headers).get('x-soneca-device')); });
await f('https://x.supabase.co/rest/v1/entries', { headers: { apikey: 'k' } });
await f('https://x.supabase.co/auth/v1/token', {});
await f('https://x.supabase.co/functions/v1/apple-login', {});
ok(seen[0] === keys.id && seen[1] === null && seen[2] === null, 'o cabeçalho vai só nas gravações do banco');

let state = null, rpcs = [], pushes = [], on = null, snap, fresh = true, refreshes = 0;
const plugin = {
  get: async () => ({ state }), update: async x => { state = x.state; },
  push: async x => { pushes.push(x); return { platform: 'android', token: 'fcm-1' }; },
  addListener: (_, fn) => { on = fn; },
};
const sb = { rpc: async (name, args) => { rpcs.push([name, args]); return { data: name.startsWith('create') ? 'chave' : null }; } };
const lock = sleepLock({ plugin, sb, url: 'u', apikey: 'k', phone: keys, snapshot: () => snap });
const base = { on: true, baby: 'b', family: 'f', sleep: null, lull: null, gone: () => false, knows: () => true,
  reload: async () => {}, refresh: async () => { refreshes++; return fresh; } };
const regs = () => rpcs.filter(r => r[0] === 'register_push_device');

snap = { ...base };
await lock.sync();
ok(regs().length === 1 && regs()[0][1].p_token === 'fcm-1' && regs()[0][1].p_shown === null && regs()[0][1].p_family === 'f', 'cadastra ao abrir');
await lock.sync();
ok(regs().length === 1, 'sem mudança, não cadastra de novo');
const t0 = now - 3 * MIN;
snap = { ...base, sleep: { id: 's1', start: t0 } };
await lock.sync();
ok(regs().at(-1)[1].p_shown === 'b:s1:' + t0 && 'b:s1:' + t0 === signature('b', { sleep: 's1', start: t0 }), 'informa o cartão como a função espera');

// Um push chega (outro celular anotou o Acordou) e o app ainda não tem o registro: primeiro recarrega.
state = null; snap = { ...snap, refresh: async () => { snap = { ...base }; return true; } };
on({ push: true }); await lock.sync();
ok(state === null, 'depois do push, o app não traz o cartão velho de volta');
snap = { ...base, sleep: { id: 's1', start: t0 }, refresh: async () => false };
on({ push: true }); await lock.sync();
ok(state === null, 'sem conseguir recarregar, o cartão fica como está');
snap = { ...base };
await lock.resume();

refreshes = 0; rpcs = [];
snap = { ...base, on: false, sleep: { id: 's1', start: t0 } };
await lock.sync(); await lock.sync();
ok(state === null && rpcs.filter(r => r[0] === 'unregister_push_device').length === 1 && !regs().length, 'chave Sono desligada: sai da lista');
ok(pushes.at(-1).on === false, 'o código do celular fica sabendo');
await lock.resume();
ok(refreshes === 0, 'desligada, voltar ao app não recarrega');
snap = { ...base };
await lock.sync();
rpcs = [];
await lock.clear();
ok(rpcs.some(r => r[0] === 'unregister_push_device') && pushes.at(-1).on === false, 'desconectar tira o aparelho da lista');

// Item 184: o último cadastro fica guardado no celular (só o resumo) e não se repete a cada abertura.
const disk = new Map();
const storage = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) };
const open = () => sleepLock({ plugin, sb, url: 'u', apikey: 'k', phone: keys, storage, snapshot: () => snap, onPush: () => pushed++ });
const count = () => { const n = regs().length; rpcs = []; return n; };
let pushed = 0, app = open();
snap = { ...base, user: 'u1' }; rpcs = []; state = null;
await app.sync();
ok(count() === 1, 'primeira vez: cadastra');
const saved = disk.get('cad-push-cadastro');
ok(saved && !saved.includes('fcm-1') && !saved.includes(keys.secret) && !saved.includes(keys.id) && /"h":"[0-9a-f]{64}"/.test(saved), 'guarda só o resumo');
await open().sync();
ok(count() === 0, 'app reaberto sem mudança: não cadastra de novo');
snap = { ...base, user: 'u2' }; await open().sync();
ok(count() === 1, 'outra conta no mesmo celular: cadastra');
snap = { ...base, user: 'u2', family: 'g' }; await open().sync();
ok(count() === 1, 'outra família: cadastra');
const real = Date.now;
Date.now = () => real() + 23 * HOUR; await open().sync();
ok(count() === 0, 'antes de um dia: não repete');
Date.now = () => real() + 25 * HOUR; await open().sync();
ok(count() === 1, 'depois de um dia: renova');
Date.now = real;
app = open(); await app.sync(); rpcs = [];
snap = { ...base, user: 'u2', on: false }; await app.sync(); await open().sync();
ok(rpcs.filter(r => r[0] === 'unregister_push_device').length === 1, 'desligada: sai uma vez, mesmo reabrindo');
rpcs = []; snap = { ...base, user: 'u2' }; await app.sync();
ok(count() === 1, 'religada: cadastra');
await app.clear();
ok(!disk.has('cad-push-cadastro'), 'sair da conta limpa o que foi guardado');
rpcs = []; await open().sync();
ok(count() === 1, 'entrando de novo: cadastra');

// Um push que chega enquanto os registros ainda estão carregando pede outra carga.
let n = 0;
app = open();
snap = { ...base, refresh: async () => { n++; if (n === 1) on({ push: true }); return true; } };
on({ push: true }); await app.sync();
ok(n === 2 && pushed >= 2, 'push no meio da carga: carrega de novo');

console.log(fails ? fails + ' falha(s)' : 'push126: tudo certo');
process.exit(fails ? 1 : 0);
