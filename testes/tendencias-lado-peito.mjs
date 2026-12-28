// Item 196, cartão Lado do peito: mamadas em cada lado, um embaixo do outro, "média por dia" à esquerda (sem hoje),
// o dia tocado à direita, sem total nem linha da média. A mamada nos dois peitos conta nos dois.
// `node --no-warnings testes/tendencias-lado-peito.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
const evs = [];
const mama = (d, h, side) => evs.push({ t: addDays(hoje, d) + h * HOUR, kind: 'feed', src: 'breast', side, left_min: 10 });
// Todo dia: esquerdo, direito e os dois (2 de cada lado). Ontem, mais duas no esquerdo. Hoje: uma no direito.
for (let d = -30; d <= -1; d++) { mama(d, 8, 'left'); mama(d, 12, 'right'); mama(d, 16, 'both'); }
mama(-1, 20, 'left'); mama(-1, 22, 'left'); mama(0, 8, 'right');
evs.sort((a, b) => a.t - b.t);
const cartao = (t = {}, dados = evs) => trendsHtml({ t: { tab: 'mam', mode: 'd', off: 0, sel: null, info: null, ...t }, evs: dados, now: hoje + 14 * HOUR, first: addDays(hoje, -200), pump: false, rule: OLD_RULE })
  .split('<section').find(x => x.includes('<h3>Lado do peito</h3>'));
const lado = (n, nome, cls = '', um = false) => `<b${cls}>${n}</b><span class="tx">${um ? 'mamada' : 'mamadas'} no ${nome}</span>`;
const caixa = (d, e, r) => `<span class="td">${d}</span>${e}${r}</div>`;
const SEL = ' class="selm"';

const c = cartao();
// 14 dias: 30 no esquerdo (13 dias com 2, ontem com 4) e 28 no direito.
ok(c.includes(caixa('média por dia', lado('2,1', 'esquerdo'), lado('2,0', 'direito'))), 'média de cada lado, sem hoje');
ok(!c.includes('class="selm"') && !c.includes('class="on"'), 'abre sem nenhum dia tocado');
ok(!c.includes('class="tavg"'), 'sem linha da média');
const t = cartao({ bsel: 13 });
ok(t.includes(caixa('ter, 22 dez', lado('4', 'esquerdo', SEL), lado('2', 'direito', SEL))) && t.includes('<g class="on">') && !t.includes('trsel'), 'ontem tocado: à direita, sem contorno');
ok(cartao({ bsel: 14 }).includes(caixa('hoje, até agora', lado('0', 'esquerdo', SEL), lado('1', 'direito', SEL, true))), 'hoje tocado, no singular');
ok(cartao().includes('<g class="today" data-lite>'), 'hoje mais claro');
ok(cartao({ sel: 3, csel: 2, isel: 4 }) === c, 'o dia tocado em outro cartão não muda este');
const w = cartao({ mode: 'w', bsel: 11 });
ok(w.includes(lado('2,3', 'esquerdo', SEL)) && w.includes(lado('2,0', 'direito', SEL)), 'semana tocada: média por dia dela');
ok(cartao({}, evs.map(e => ({ ...e, src: 'bottle', side: null }))) === undefined, 'só mamadeira: sem o cartão');
