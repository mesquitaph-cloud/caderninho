// Item 196, cartão Mamadas: "média por dia" à esquerda (sem hoje), o dia tocado à direita, linha da média e a divisão
// peito e mamadeira, ou noite e dia quando o bebê usa só um.
// `node --no-warnings testes/tendencias-mamadas.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
// Todo dia: peito às 2h, 10h e 14h e mamadeira às 18h; ontem, uma mamadeira a mais. Hoje: uma no peito.
const dados = garrafa => {
  const evs = [];
  const mama = (d, h, bottle) => evs.push({ t: addDays(hoje, d) + h * HOUR, kind: 'feed', ...(bottle && garrafa ? { src: 'bottle', ml: 120 } : { src: 'breast', side: 'left', left_min: 10 }) });
  for (let d = -30; d <= -1; d++) { mama(d, 2); mama(d, 10); mama(d, 14); mama(d, 18, true); }
  mama(-1, 21, true); mama(0, 8);
  return evs.sort((a, b) => a.t - b.t);
};
const cartao = (t = {}, evs = dados(true)) => trendsHtml({ t: { tab: 'mam', mode: 'd', off: 0, sel: null, info: null, ...t }, evs, now: hoje + 14 * HOUR, first: addDays(hoje, -200), pump: false, rule: OLD_RULE })
  .split('<section').find(x => x.includes('<h3>Mamadas</h3>'));
const caixa = (d, n, a, b, cls = '') => `<span class="td">${d}</span><b${cls}>${n}</b><span class="tx">${a}</span><span class="tx">${b}</span>`;
const SEL = ' class="selm"';

const c = cartao();
// 14 dias: 57 mamadas; 42 no peito e 15 na mamadeira.
ok(c.includes(caixa('média por dia', '4,1 mamadas', '3,0 no peito', '1,1 na mamadeira')), 'média dos dias da tela, sem hoje');
ok(!c.includes('class="selm"') && !c.includes('class="on"'), 'abre sem nenhum dia tocado');
ok(c.includes('class="tavg"'), 'linha tracejada da média');
const t = cartao({ csel: 13 });
ok(t.includes(caixa('ter, 22 dez', '5 mamadas', '3 no peito', '2 na mamadeira', SEL)) && t.includes('<g class="on">') && !t.includes('trsel'), 'ontem tocado: à direita, sem contorno');
ok(cartao({ csel: 14 }).includes(caixa('hoje, até agora', '1 mamada', '1 no peito', '0 na mamadeira', SEL)), 'hoje tocado');
ok(cartao().includes('<g class="today" data-lite>'), 'hoje mais claro');
ok(cartao({ sel: 3 }) === c, 'o dia tocado em outro cartão não muda este');
ok(cartao({}, dados(false)).includes(caixa('média por dia', '4,1 mamadas', '2,1 à noite', '2,0 de dia')), 'só peito: noite e dia');
const w = cartao({ mode: 'w', csel: 11 });
ok(w.includes(caixa('média por dia', '4,0 mamadas', '3,0 no peito', '1,0 na mamadeira')), 'semana a semana: média dos dias');
ok(w.includes('<b class="selm">4,1 mamadas</b>'), 'semana tocada: média por dia dela');
