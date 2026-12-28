// Item 196, cartão Tempo no peito: "média por dia" à esquerda (sem hoje), o dia tocado à direita, linha da média
// e eixo em horas.
// `node --no-warnings testes/tendencias-tempo-peito.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
// Todo dia: três mamadas de 38 min (1h 54min). Anteontem, sem minutos anotados. Hoje: uma de 20 min.
const evs = [];
const mama = (d, h, min) => evs.push({ t: addDays(hoje, d) + h * HOUR, kind: 'feed', src: 'breast', side: 'left', ...(min ? { left_min: min } : {}) });
for (let d = -100; d <= -1; d++) for (const h of [2, 10, 14]) mama(d, h, d === -2 ? 0 : 38);
mama(0, 8, 20);
const cartao = (t = {}) => trendsHtml({ t: { tab: 'mam', mode: 'd', off: 0, sel: null, info: null, ...t }, evs, now: hoje + 14 * HOUR, first: addDays(hoje, -200), pump: false, rule: OLD_RULE })
  .split('<section').find(x => x.includes('<h3>Tempo no peito</h3>'));
const caixa = (d, n, cls = '') => `<span class="td">${d}</span><b${cls}>${n}</b>`;
const SEL = ' class="selm"';

const c = cartao();
// 14 dias, um sem minutos (conta como os outros): 13 × 114 min ÷ 14 = 105,9 min.
ok(c.includes(caixa('média por dia', '1h 46min')), 'média dos dias da tela, sem hoje');
ok(!c.includes('class="selm"') && !c.includes('class="on"'), 'abre sem nenhum dia tocado');
ok(c.includes('class="tavg"') && c.includes('>2h</text>') && !c.includes('>30</text>'), 'linha da média e eixo em horas');
ok(cartao({ psel: 13 }).includes(caixa('ter, 22 dez', '1h 54min', SEL)), 'ontem tocado');
ok(cartao({ psel: 12 }).includes(caixa('seg, 21 dez', '—', SEL)), 'dia sem minutos tocado');
ok(cartao({ psel: 14 }).includes(caixa('hoje, até agora', '20min', SEL)), 'hoje tocado');
ok(cartao().includes('<g class="today" data-lite>'), 'hoje mais claro');
ok(cartao({ sel: 3, csel: 2 }) === c, 'o dia tocado em outro cartão não muda este');
const w = cartao({ mode: 'w', psel: 10 });
ok(w.includes('<b class="selm">1h 54min</b>'), 'semana tocada: média por dia dela');
