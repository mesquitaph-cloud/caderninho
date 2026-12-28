// Item 196, cartão Intervalo entre mamadas: duas partes (de dia e o mais tempo sem mamar à noite), "em média" à
// esquerda (sem hoje nem a noite em curso), o dia tocado à direita nas duas, linha da média em cada gráfico.
// `node --no-warnings testes/tendencias-intervalo.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
const evs = [];
const mama = (d, h) => evs.push({ t: addDays(hoje, d) + h * HOUR, kind: 'feed', src: 'bottle', ml: 100 });
// Noite das 18h às 6h. Todo dia: 8h, 10h, 12h, 19h, 23h e 2h. De dia: 2h, 2h e 7h (a que começa às 12h);
// à noite: 4h, 3h e 6h (das 2h às 8h), então o maior é 6h.
for (let d = -100; d <= -3; d++) { for (const h of [8, 10, 12, 19, 23]) mama(d, h); mama(d, 26); }
// Anteontem: uma só de dia (7h) e nenhuma à noite. Ontem: 9h, 10h, 11h, 12h (intervalos de 1h) e 19h, 21h.
mama(-2, 7);
for (const h of [9, 10, 11, 12, 19, 21]) mama(-1, h);
mama(0, 8); mama(0, 9);
const cartao = (t = {}, agora = hoje + 14 * HOUR) => trendsHtml({ t: { tab: 'mam', mode: 'd', off: 0, sel: null, info: null, ...t }, evs, now: agora, first: addDays(hoje, -200), pump: false, rule: OLD_RULE })
  .split('<section').find(x => x.includes('data-k="isel"'));
const partes = c => c.split('<h4').slice(1);
const caixa = (d, n, cls = '') => `<span class="td">${d}</span><b${cls}>${n}</b></div>`;
const SEL = ' class="selm"';

const c = cartao(), [dia, noite] = partes(c);
ok(c.includes('<h3>Intervalo entre mamadas<button') && partes(c).length === 2, 'um cartão com duas partes');
ok(dia.includes('</i>De dia</h4>') && noite.includes('</i>Mais tempo sem mamar à noite</h4>'), 'nome de cada parte');
// 14 dias: 12 comuns (2h, 2h, 7h), anteontem (uma só, às 7h, e a seguinte é às 9h de ontem: 26h) e ontem
// (1h, 1h, 1h, 7h).
const gDia = [...Array(12).fill([2, 2, 7]).flat(), 26, 1, 1, 1, 7];
const hm = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'min'; };
ok(dia.includes(caixa('em média', hm(gDia.reduce((a, b) => a + b) / gDia.length))), 'de dia: média de todos os intervalos, sem hoje');
// Noites: a de antes de anteontem vai das 2h às 7h (5h é o maior dela); anteontem não tem intervalo e fica fora;
// ontem: 19h → 21h → 8h de hoje (11h).
const gNoite = [...Array(11).fill(6), 5, 11];
ok(noite.includes(caixa('em média', hm(gNoite.reduce((a, b) => a + b) / gNoite.length))), 'à noite: média do maior de cada noite');
ok(!c.includes('class="selm"') && !c.includes('class="on"'), 'abre sem nenhum dia tocado');
ok((c.match(/class="tavg"/g) || []).length === 2, 'linha da média nos dois gráficos');

const [d2, n2] = partes(cartao({ isel: 12 }));
ok(d2.includes(caixa('seg, 21 dez', '26h 00min', SEL)) && n2.includes(caixa('seg, 21 dez', '—', SEL)), 'um toque vale para as duas partes; noite sem intervalo');
const [d3, n3] = partes(cartao({ isel: 14 }));
ok(d3.includes(caixa('hoje, até agora', '1h 00min', SEL)) && n3.includes(caixa('hoje, até agora', '—', SEL)), 'hoje tocado');
// Às 3h de hoje a noite de ontem ainda está em curso: fica fora da média.
const antes = cartao({}, hoje + 3 * HOUR);
const g3 = gNoite.slice(0, -1);
ok(partes(antes)[1].includes(caixa('em média', hm(g3.reduce((a, b) => a + b) / g3.length))), 'noite em curso fora da média');
ok(cartao({ sel: 3, csel: 2, psel: 1, msel: 4, esel: 5 }) === c, 'o dia tocado em outro cartão não muda este');
ok(cartao({ info: 'm-int' }).includes('Do começo de uma mamada ao começo da próxima.'), 'texto do i');
const sem = cartao({ mode: 'w' }), tocada = cartao({ mode: 'w', isel: 10 });
ok(partes(sem).length === 2 && !sem.includes('class="selm"'), 'semana a semana abre sem toque');
ok((tocada.match(/class="selm"/g) || []).length === 2, 'semana tocada nas duas partes');
