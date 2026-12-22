// Testes do Ninar (item 121): quando uma ninada conta, e o que vai para a tela de bloqueio. Sem navegador nem
// banco: `node --no-warnings testes/ninar.mjs`. Sai com erro (código 1) se algum caso falhar.
import { lullOf, lullsOf, openLull, lullMinutes, lullShift, label, sleepIntervals, LONG_LULL, MIN, HOUR } from '../util.js';
import { sleepLock } from '../sono-bloqueio.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const T = new Date(2026, 10, 29, 14, 0).getTime();
const n = (t, d = null) => ({ id: 'n' + t, kind: 'ninar', t, duration_min: d });
const s = t => ({ id: 's' + t, kind: 'sleep', t });

let a = n(T), evs = [a];
ok(lullOf(a, evs, T + 12 * MIN).open && label(a, evs) !== undefined, 'sem fim e recente: em andamento');
ok(openLull(evs, T + 12 * MIN) === a, 'openLull acha a ninada em andamento');
ok(!lullOf(a, evs, T + LONG_LULL + MIN), 'sem fim há mais de 3 horas: esquecida, fora dos gráficos');
ok(openLull(evs, T + LONG_LULL + MIN) === null, 'esquecida não volta para a faixa');
evs = [a, s(T + 20 * MIN)];
ok(!lullOf(a, evs, T + 5 * HOUR).open && lullOf(a, evs, T + 5 * HOUR).end === T + 20 * MIN, 'um Dormiu de outro celular encerra a ninada');
a = n(T, 15);
ok(lullOf(a, [a], T + HOUR).end === T + 15 * MIN, 'com duração: encerrada');
ok(label(a, [a]) === 'Ninar · 15 min', 'linha do Diário');
ok(lullsOf([a, n(T - 9 * HOUR)], T + HOUR).length === 1, 'a esquecida não entra na lista');
ok(lullMinutes(T, T + 10) === 1 && lullMinutes(T, T + 20 * HOUR) === 600 && lullMinutes(T, T + 12 * MIN) === 12, 'duração de 1 a 600 min');
ok(sleepIntervals([n(T, 15), s(T + 15 * MIN), { kind: 'wake', t: T + HOUR }]).out[0][0] === T + 15 * MIN, 'o tempo ninando fica fora do sono');

// Item 131: ninou das 9h20 às 9h30; o começo muda para 9h10 e o fim continua 9h30.
const fim = T + 10 * MIN;
ok(lullShift(fim, T - 10 * MIN) === '20' && lullShift(fim, T + 4 * MIN) === '6', 'mudar o começo mantém o fim');
ok(lullShift(fim, fim) === '' && lullShift(fim, T - 11 * HOUR) === '', 'começo depois do fim ou mais de 600 min antes: Duração vazia');

// A tela de bloqueio, com o plugin e o banco de mentira.
let state = null, rpcs = [], snap;
const plugin = { get: async () => ({ state }), update: async x => { state = x.state; }, addListener() {} };
const sb = { rpc: async (name, args) => { rpcs.push([name, args]); return { data: name.startsWith('create') ? 'chave-' + name : { status: 'ok' } }; } };
const lock = sleepLock({ plugin, sb, url: 'u', apikey: 'k', snapshot: () => snap });
let reloads = 0;
const base = { on: true, baby: 'b', family: 'f', sleep: null, lull: null, gone: () => false, reload: async () => { reloads++; }, knows: () => true };

snap = { ...base, lull: { id: 'n1', start: Date.now() - 5 * MIN } };
await lock.sync();
let st = JSON.parse(state);
ok(st.lull === true && st.sleep === 'n1' && st.key === 'chave-create_lull_key', 'ninada vai para a tela de bloqueio com a chave própria');
snap = { ...snap, sleep: { id: 's1', start: Date.now() } };
await lock.sync();
st = JSON.parse(state);
ok(!st.lull && st.sleep === 's1' && st.key === 'chave-create_wake_key', 'com o sono aberto, vale o sono');

// "Parar" tocado lá sem internet: o app envia ao abrir.
state = JSON.stringify({ sleep: 'n2', baby: 'b', family: 'f', start: Date.now() - 9 * MIN, key: 'x', url: 'u', apikey: 'k', lull: true, woke: Date.now() - MIN * 2, act: 'stop', failed: true });
snap = { ...base }; rpcs = [];
await lock.sync();
ok(rpcs[0]?.[0] === 'lull_with_key' && rpcs[0][1].slept === false && state === null, '"Parar" pendente: envia e fecha o cartão');

// "Voltar a ninar" tocado lá sem internet (item 212): o app começa a ninada ao abrir.
state = JSON.stringify({ sleep: 's3', baby: 'b', family: 'f', start: Date.now() - 60 * MIN, key: 'x', url: 'u', apikey: 'k', woke: Date.now() - 2 * MIN, sent: true, relull: Date.now() - 2 * MIN + 4000 });
snap = { ...base }; rpcs = [];
await lock.sync();
ok(rpcs[0]?.[0] === 'relull_with_key' && state === null, '"Voltar a ninar" pendente: envia e fecha o cartão');

// "Dormiu" já enviado pela tela de bloqueio: o app recarrega antes de mexer no cartão.
state = JSON.stringify({ sleep: 's9', baby: 'b', family: 'f', start: Date.now(), key: 'nova', url: 'u', apikey: 'k', from: 'n9' });
reloads = 0; rpcs = [];
snap = { ...base, knows: () => false, lull: { id: 'n9', start: Date.now() - 9 * MIN }, reload: async () => { reloads++; snap = { ...base, sleep: { id: 's9', start: JSON.parse(state).start } }; } };
await lock.sync();
st = JSON.parse(state);
ok(reloads === 1 && st.sleep === 's9' && st.key === 'nova' && st.from === 'n9' && !rpcs.length, 'o sono novo do cartão é mantido, com a chave dele');

// Defeito de 02/12: o interruptor "Ninar" das notificações escondia a função inteira. Agora liga só a notificação.
// app.js roda só no navegador; aqui se confere o texto dele e se executa a linha da chave com um lsGet de mentira.
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const store = {}, lsGet = k => store[k] ?? null;
const notifOn = new Function('lsGet', "const NINAR_NOTIF_KEY = 'cad-ninar-notif';" + app.match(/const ninarNotifOn = .*/)[0] + '; return ninarNotifOn;')(lsGet);
ok(notifOn() === true, 'notificação do Ninar começa ligada');
store['cad-ninar'] = '0';
ok(notifOn() === true, "o 'cad-ninar' = '0' antigo não desliga nada (nem a notificação)");
store['cad-ninar-notif'] = '0';
ok(notifOn() === false, 'a chave nova desliga a notificação');
ok(!/ninarOn\b|NINAR_KEY|'cad-ninar'\)/.test(app.replace(/'cad-ninar' antigo/g, '')), 'nada em app.js lê mais a chave antiga');
ok(/\.\.\.\(st\.baby\?\.eats_food \? \['food'\] : \[\]\), 'ninar', /.test(app), 'Outros: o Ninar aparece sem olhar a chave');
ok(/S\.sk === 'sleep' && !ninarOpen\(\) && !S\.seg/.test(app), '"Começar a ninar" na folha do Sono aparece sem olhar a chave');
ok(/lull: n && ninarNotifOn\(\) \?/.test(app), 'só a tela de bloqueio olha a chave do Ninar');
