// Item 196, cartão Média ml por mamadeira: "nestes dias" à esquerda (todo o ml ÷ mamadeiras com ml, sem hoje), o dia tocado
// à direita, linha da média e sem botão i.
// `node --no-warnings testes/tendencias-cada-mamadeira.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
const evs = [];
const bebe = (d, h, ml) => evs.push({ t: addDays(hoje, d) + h * HOUR, kind: 'feed', src: 'bottle', ...(ml ? { ml } : {}) });
// Todo dia uma de 100 ml. Ontem, mais três de 180 ml e uma sem ml. Anteontem, só uma sem ml. Hoje, uma de 60 ml.
for (let d = -100; d <= -3; d++) bebe(d, 2, 100);
bebe(-2, 2, 0);
bebe(-1, 2, 100); for (const h of [6, 10, 14]) bebe(-1, h, 180); bebe(-1, 18, 0);
bebe(0, 8, 60);
const cartao = (t = {}) => trendsHtml({ t: { tab: 'mam', mode: 'd', off: 0, sel: null, info: null, ...t }, evs, now: hoje + 14 * HOUR, first: addDays(hoje, -200), pump: false, rule: OLD_RULE })
  .split('<section').find(x => x.includes('data-k="esel"'));
const caixa = (d, n, cls = '') => `<span class="td">${d}</span><b${cls}>${n}</b></div>`;
const SEL = ' class="selm"';

const c = cartao();
// 14 dias: 12 × 100 + (100 + 3 × 180) = 1840 ml em 16 mamadeiras com ml = 115. A média das médias dos dias daria 105.
ok(c.includes('<h3>Média ml por mamadeira</h3>') && !c.includes('data-tinfo'), 'título, sem botão i');
ok(c.includes(caixa('nestes dias', '115 ml')), 'todo o ml dividido pelas mamadeiras, sem hoje');
ok(!c.includes('class="selm"') && !c.includes('class="on"'), 'abre sem nenhum dia tocado');
ok(c.includes('class="tavg"'), 'linha da média');
ok(cartao({ esel: 13 }).includes(caixa('ter, 22 dez', '160 ml', SEL)), 'ontem tocado: a sem ml não conta');
ok(cartao({ esel: 12 }).includes(caixa('seg, 21 dez', '—', SEL)), 'dia sem ml tocado');
ok(cartao({ esel: 14 }).includes(caixa('hoje, até agora', '60 ml', SEL)), 'hoje tocado');
ok(cartao({ sel: 3, csel: 2, psel: 1, msel: 4 }) === c, 'o dia tocado em outro cartão não muda este');
ok(cartao({ mode: 'w', esel: 10 }).includes('<b class="selm">'), 'semana tocada');
ok(cartao({ mode: 'w' }).includes('nestes dias') && !cartao({ mode: 'w' }).includes('class="selm"'), 'semana a semana abre sem toque');
