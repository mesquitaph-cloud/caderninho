// Item 196, cartão Fraldas: média por dia à esquerda (sem hoje, uma casa decimal) e o dia ou a semana tocada à
// direita, com o total e a divisão em três linhas. `node --no-warnings testes/tendencias-fraldas.mjs`.
// Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
const evs = [];
const fralda = (d, h, pee, poo) => evs.push({ t: addDays(hoje, d) + h * HOUR, kind: 'diaper', pee, poo });
// Todo dia: 2 só xixi, 1 só cocô, 1 com os dois. Ontem, mais uma só xixi. Hoje: uma só xixi.
for (let d = -30; d <= -1; d++) { fralda(d, 6, true, false); fralda(d, 9, true, false); fralda(d, 12, false, true); fralda(d, 16, true, true); }
fralda(-1, 20, true, false); fralda(0, 8, true, false);
evs.sort((a, b) => a.t - b.t);
const tela = (t = {}, dados = evs) => trendsHtml({ t: { tab: 'fr', mode: 'd', off: 0, sel: null, info: null, ...t }, evs: dados, now: hoje + 14 * HOUR, first: addDays(hoje, -200), pump: false, rule: OLD_RULE });
const cartao = (t, dados) => tela(t, dados).split('<section').find(x => x.includes('<h3>Fraldas</h3>'));
const linha = (cls, nome, n) => `<span class="tx"><i class="${cls}"></i>${nome}</span><span class="tv">${n}</span>`;
const caixa = (d, total, com, x, p, b, cls = '') => `<span class="td">${d}</span><b${cls}>${total}</b><span class="tx">${com} com cocô</span><div class="tnt">${linha('tb-pee', 'só xixi', x)}${linha('tb-poo', 'só cocô', p)}${linha('tb-both', 'xixi e cocô', b)}</div>`;
const SEL = ' class="self"';

const c = cartao();
// 14 dias: 57 fraldas (13 dias com 4, ontem com 5).
ok(c.includes(caixa('média por dia', '4,1 fraldas', '2,0', '2,1', '1,0', '1,0')), 'média por dia, sem hoje, com uma casa');
ok(!c.includes('class="self"') && !c.includes('class="on"'), 'abre sem nenhum dia tocado');
ok(c.includes('class="tavg"') && c.includes('<g class="today" data-lite>'), 'linha da média e hoje mais claro');
ok(!c.includes('class="trl"'), 'sem legenda repetida embaixo');
const t = cartao({ fsel: 13 });
ok(t.includes(caixa('ter, 22 dez', '5 fraldas', 2, 3, 1, 1, SEL)) && t.includes('<g class="on">') && !t.includes('trsel'), 'ontem tocado: à direita, sem contorno');
ok(cartao({ fsel: 14 }).includes(caixa('hoje, até agora', '1 fralda', 0, 1, 0, 0, SEL)), 'hoje tocado');
const al = tela({}, [...evs, { t: addDays(hoje, -3) + 10 * HOUR, kind: 'diaper', poo: true, poo_alert: true }].sort((a, b) => a.t - b.t)).split('<section').find(x => x.includes('Alerta marrom</h3>'));
ok(al.includes('class="amark"') && !al.includes('class="hit"') && !al.includes('trsel') && !al.includes('class="on"'), 'Alerta marrom: a marca no dia, sem toque nem moldura');
ok(!tela().includes('<h3>Cocô</h3>'), 'sem o cartão Cocô (o total com cocô está no Fraldas)');
ok(cartao({ mode: 'w', fsel: 11 }).includes(caixa(cartao({ mode: 'w', fsel: 11 }).match(/<\/div><\/div><div><span class="td">([^<]+)</)[1], '4,1 fraldas', '2,0', '2,1', '1,0', '1,0', SEL)), 'semana tocada: média por dia dela');
// Partes arredondadas somam o total: 14 dias com 3,93 só xixi, 1,29 só cocô e 2,86 xixi e cocô (8,07, escrito 8,1).
const resto = [];
for (let d = -14; d <= -1; d++) for (const [n, pee, poo] of [[d === -14 ? 3 : 4, true, false], [d >= -4 ? 2 : 1, false, true], [d >= -12 ? 3 : 2, true, true]])
  for (let i = 0; i < n; i++) resto.push({ t: addDays(hoje, d) + (6 + resto.length % 12) * HOUR, kind: 'diaper', pee, poo });
resto.sort((a, b) => a.t - b.t);
const n = [...cartao({}, resto).split('class="tnt"')[0].matchAll(/<b>([\d,]+) /g), ...cartao({}, resto).matchAll(/class="tv">([\d,]+)</g)].map(m => +m[1].replace(',', '.'));
ok(n.length === 4 && Math.round((n[1] + n[2] + n[3]) * 10) === Math.round(n[0] * 10), 'as três partes somam o total: ' + n.join(' '));
const com = +cartao({}, resto).match(/>([\d,]+) com cocô</)[1].replace(',', '.');
ok(Math.round(com * 10) === Math.round((n[2] + n[3]) * 10), '"com cocô" é a soma de só cocô e xixi e cocô escritos: ' + com);
