// Testes da retrospectiva do bebê (item 150): idades, títulos e o que entra na linha e nos totais.
// Sem navegador nem banco: `node --no-warnings testes/retro.mjs`. Sai com erro (código 1) se algum caso falhar.
import { retroAge, retroTitle, retroShort, retroData } from '../retro.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const D = s => Date.parse(s + 'T12:00');
ok(retroAge('2026-12-01', D('2026-12-20')) === 0, 'antes de 1 mês: nada');
ok(retroAge('2026-11-14', D('2026-12-14')) === 1 && retroAge('2026-09-14', D('2026-12-14')) === 3, '1 e 3 meses no próprio dia');
ok(retroAge('2026-09-14', D('2027-02-20')) === 3 && retroAge('2026-09-14', D('2027-03-14')) === 6 && retroAge('2025-12-01', D('2026-12-20')) === 12, 'fica na última idade que já passou');
ok(retroTitle('Helena', 3) === 'Os 3 primeiros meses de Helena' && retroTitle('Helena', 1) === 'O primeiro mês de Helena' && retroTitle('Helena', 12) === 'O primeiro ano de Helena', 'títulos do convite');
ok(retroShort('Helena', 3) === '3 meses de Helena' && retroShort('Helena', 12) === '1 ano de Helena', 'título dos totais');

const baby = { name: 'Helena', birth_date: '2026-09-14', sex: 'F' };
const e = (at, kind, x = {}) => ({ id: at + kind, kind, at, t: Date.parse(at), ...x });
const entries = [
  e('2026-09-20T10:00:00-03:00', 'feed'), e('2026-09-20T12:00:00-03:00', 'diaper'),
  e('2026-10-08T15:00:00-03:00', 'diaper', { poo_alert: true }), e('2026-10-18T11:00:00-03:00', 'diaper', { poo_size: 'gigante' }),
  e('2026-10-30T22:00:00-03:00', 'sleep'), e('2026-10-31T04:20:00-03:00', 'wake'),
  e('2026-11-05T22:00:00-03:00', 'sleep'), e('2026-11-06T02:00:00-03:00', 'wake'),
  e('2026-11-10T09:00:00-03:00', 'bath'), e('2026-09-01T09:00:00-03:00', 'feed'),
  e('2026-11-20T20:00:00-03:00', 'sleep'),   // "Acordou" esquecido: passa de 14 h e não conta
  e('2026-11-22T20:00:00-03:00', 'wake'),
];
const d = retroData({
  baby, entries, months: 3, creator: 'u1', names: { u1: 'Carol', u2: 'Vó Lúcia' },
  moments: [{ id: 'a', title: 'Primeiro banho', happened_on: '2026-09-21', note: 'Chorou antes.' }, { id: 'b', title: 'Conheceu os avós', happened_on: '2026-11-02', note: null }, { id: 'c', title: 'Fora do período', happened_on: '2026-12-20', note: null }],
  photoOf: m => m.id === 'a' ? ['foto.jpg', 'foto2.jpg', 'foto3.jpg'].slice(0, 2) : '', birthPhoto: '', measures: [{ measured_on: '2026-09-14', grams: 3250, cm: 49 }, { measured_on: '2026-12-10', grams: 6150, cm: 60 }],
  members: [{ user_id: 'u1', joined_at: '2026-07-01T00:00:00Z' }, { user_id: 'u2', joined_at: '2026-09-28T12:00:00Z' }],
});
const t = d.items.map(i => i.title || i.pill || i.mes);
const banho = d.items.find(i => i.title === 'Primeiro banho');
ok(banho.img === 'foto.jpg' && banho.img2 === 'foto2.jpg', 'momento com 2 fotos leva as duas');
ok(d.items.find(i => i.title === 'Primeiro cocolossal')?.big && d.items.filter(i => i.pill && i.hl).length === 1, 'cocolossal vira cartão grande e o peso ganha realce');
ok(t[0] === 'Helena nasceu', 'começa em "Helena nasceu"');
ok(t.includes('Primeiro banho') && t.includes('Conheceu os avós') && !t.includes('Fora do período'), 'momentos do período, com ou sem foto');
ok(d.items.find(i => i.title === 'Primeiro banho').img === 'foto.jpg' && !d.items.find(i => i.title === 'Conheceu os avós').img, 'só o momento com foto leva imagem');
ok(t.includes('Primeiro alerta marrom') && t.includes('Primeiro cocolossal') && t.includes('Vó Lúcia começou a anotar'), 'alerta, cocolossal e quem começou a anotar');
ok(!t.some(x => /Carol/.test(x || '')), 'quem criou a família não vira "começou a anotar"');
ok(d.items.find(i => i.title?.startsWith('Maior sono')).title === 'Maior sono seguido: 6h20', 'maior sono seguido, sem contar o "Acordou" esquecido');
ok(['1 mês', '2 meses', '3 meses'].every(m => t.includes(m)), 'marcadores de mês');
ok(d.items.every((i, k) => k === 0 || i.t >= d.items[k - 1].t), 'em ordem de data');
const tot = Object.fromEntries(d.totals.map(([v, l]) => [l, v]));
ok(tot.mamadas === '1' && tot.fraldas === '3' && tot['tarefas feitas'] === '1' && tot['alertas marrons'] === '1', 'totais só do período (o registro anterior ao nascimento fica de fora)');
ok(tot['pessoas anotando'] === '2', 'pessoas anotando');
const texto = JSON.stringify(d);
ok(!/atrasad|falt|normal|abaixo|acima/i.test(texto), 'nada de avaliar nem comparar');
const vazio = retroData({ baby, entries: [], months: 1, creator: 'u1', names: {}, moments: [], photoOf: () => '', birthPhoto: '', measures: [], members: [] });
ok(vazio.items[0].title === 'Helena nasceu' && vazio.totals.length === 0, 'sem nada anotado: só o nascimento e nenhum total');
