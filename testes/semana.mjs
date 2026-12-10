// Semana do bebê (item 156): a janela de domingo às 11h e quem ganha. `node --no-warnings testes/semana.mjs`.
import { weekWindow, weekData } from '../semana.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
const t = s => new Date(s).getTime();

ok(weekWindow(t('2026-12-13T10:59')).key === '2026-11-29', 'domingo antes das 11h: ainda a semana anterior');
ok(weekWindow(t('2026-12-13T11:00')).key === '2026-12-06', 'domingo às 11h: a semana que fechou no sábado');
ok(weekWindow(t('2026-12-19T23:00')).key === '2026-12-06', 'vale até o domingo seguinte');

const baby = { name: 'Helena', sex: 'F' }, sono = (d, who, x) => ({ kind: 'sleep', t: t(d), author_id: who, ...x });
const dados = evs => weekData({ evs, sleep: { out: [], open: null }, now: t('2026-12-13T12:00'), baby, name: id => id });
const tres = ['06', '09', '12'].map(d => sono('2026-12-' + d + 'T10:00', 'Carol'));
ok(dados(tres)?.who === 'Carol' && dados(tres).count === '3 soninhos', 'quem cuida sozinho também ganha');
ok(dados(tres.slice(1)) === null, 'com 2 sonos não aparece');
ok(dados([...tres.slice(1), sono('2026-12-13T09:00', 'Carol')]) === null, 'o domingo de hoje não conta');
ok(dados([...tres.slice(1), sono('2026-12-10T09:00', 'Carol', { self_settled: true })]) === null, 'sono que pegou sozinho não conta');
ok(dados([...tres, ...tres.map(e => ({ ...e, author_id: 'Pedro' }))]).who === 'Carol e Pedro', 'empate divide');
