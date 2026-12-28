// Item 196, cartão Mamadeira por dia: "média por dia" à esquerda (sem hoje), o dia tocado à direita, linha da
// média, leite materno e fórmula embaixo quando o bebê toma os dois, e sem botão i.
// `node --no-warnings testes/tendencias-mamadeira.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
// Todo dia: 120 ml de leite materno e 90 ml de fórmula. Anteontem, mamadeiras sem ml. Hoje: uma de 60 ml.
const dois = [];
const bebe = (evs, d, h, ml, milk) => evs.push({ t: addDays(hoje, d) + h * HOUR, kind: 'feed', src: 'bottle', milk, ...(ml ? { ml } : {}) });
for (let d = -100; d <= -1; d++) { bebe(dois, d, 2, d === -2 ? 0 : 120, 'breast_milk'); bebe(dois, d, 14, d === -2 ? 0 : 90, 'formula'); }
bebe(dois, 0, 8, 60, 'formula');
const cartao = (t = {}, evs = dois) => trendsHtml({ t: { tab: 'mam', mode: 'd', off: 0, sel: null, info: null, ...t }, evs, now: hoje + 14 * HOUR, first: addDays(hoje, -200), pump: false, rule: OLD_RULE })
  .split('<section').find(x => x.includes('data-k="msel"'));
const caixa = (d, n, linhas = [], cls = '') => `<span class="td">${d}</span><b${cls}>${n}</b>` + linhas.map(x => `<span class="tx">${x}</span>`).join('') + '</div>';
const SEL = ' class="selm"';

const c = cartao();
// 14 dias, um sem ml (conta como os outros): 13 × 210 ÷ 14 = 195; materno 111, fórmula 84.
ok(c.includes('<h3>Mamadeira por dia</h3>') && !c.includes('data-tinfo'), 'título novo, sem botão i');
ok(c.includes(caixa('média por dia', '195 ml', ['111 ml de leite materno', '84 ml de fórmula'])), 'média dos dias da tela, sem hoje');
ok(!c.includes('class="selm"') && !c.includes('class="on"'), 'abre sem nenhum dia tocado');
ok(c.includes('class="tavg"') && c.includes('>leite materno</span>') && c.includes('>fórmula</span>'), 'linha da média e legenda');
ok(cartao({ msel: 13 }).includes(caixa('ter, 22 dez', '210 ml', ['120 ml de leite materno', '90 ml de fórmula'], SEL)), 'ontem tocado');
ok(cartao({ msel: 12 }).includes(caixa('seg, 21 dez', '—', [], SEL)), 'dia sem ml tocado');
ok(cartao({ msel: 14 }).includes(caixa('hoje, até agora', '60 ml', ['0 ml de leite materno', '60 ml de fórmula'], SEL)), 'hoje tocado');
ok(cartao({ sel: 3, csel: 2, psel: 1 }) === c, 'o dia tocado em outro cartão não muda este');
ok(cartao({ mode: 'w', msel: 10 }).includes('<b class="selm">210 ml</b>'), 'semana tocada: média por dia dela');

const so = dois.filter(e => e.milk === 'formula');
const f = cartao({ msel: 13 }, so);
ok(f.includes(caixa('média por dia', '84 ml')) && f.includes(caixa('ter, 22 dez', '90 ml', [], SEL)) && !f.includes('class="trl"'), 'um leite só: sem linhas nem legenda');
