// Item 196, cartão A noite: a média da hora de dormir e de acordar à esquerda (em volta da meia-noite, sem hoje e
// sem a noite em curso), a noite tocada à direita, e noites sem uma das horas.
// `node --no-warnings testes/tendencias-noite.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, MIN, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
const monta = noites => {
  const evs = [];
  for (const [d, a, z] of noites) evs.push({ t: addDays(hoje, d) + a, kind: 'sleep' }, ...(z === null ? [] : [{ t: addDays(hoje, d) + z, kind: 'wake' }]));
  for (let d = -30; d <= 0; d++) evs.push({ t: addDays(hoje, d) + 12 * HOUR, kind: 'diaper', pee: true });
  return evs.sort((a, b) => a.t - b.t);
};
const tela = (evs, now, t = {}) => {
  const s = { tab: 'sono', mode: 'd', off: 0, sel: null, info: null, ...t };
  return trendsHtml({ t: s, evs, now, first: addDays(hoje, -200), pump: false, rule: OLD_RULE }).split('<section').find(x => x.includes('A noite<button'));
};
// As horas de cada coluna: [dormiu, acordou].
const horas = h => [...h.split('<svg')[0].matchAll(/<b(?: class="sel")?>(.*?)<\/b>/g)].map(x => x[1]);
const tarde = hoje + 14 * HOUR;

// Metade das noites começa às 23h50 e metade às 0h10; acordam 6h e 6h20.
const meia = monta(Array.from({ length: 14 }, (_, i) => -14 + i).map((d, i) => i % 2 ? [d, 24 * HOUR + 10 * MIN, 30 * HOUR + 20 * MIN] : [d, 23 * HOUR + 50 * MIN, 30 * HOUR]));
let c = tela(meia, tarde);
ok(horas(c).join() === '0h00,6h10', '23h50 e 0h10 dão 0h00: ' + horas(c));
ok(c.includes('<span class="td">em média</span>') && !c.includes('class="sel"') && !c.includes('class="on"') && !c.includes('class="trsel"'), 'abre sem nenhuma noite tocada');
ok(!c.includes('da hora de dormir até a de acordar</span>'), 'sem a frase embaixo do número');
c = tela(meia, tarde, { asel: 13 });
ok(horas(c).join() === '0h00,6h10,0h10,6h20' && c.includes('noite de 22 para 23 dez') && c.includes('<g class="on">') && !c.includes('class="trsel"'), 'noite tocada à direita, em cor mais forte, sem moldura: ' + horas(c));
ok(horas(tela(meia, tarde, { asel: 14 })).join() === '0h00,6h10,—,—', 'hoje tocado: sem hora de dormir nem de acordar');

// Ontem ainda dormindo depois do fim da noite: não entra na média; tocada, sem a hora de acordar.
const aberta = monta([[-3, 20 * HOUR, 30 * HOUR], [-2, 20 * HOUR, 30 * HOUR], [-1, 22 * HOUR, 26 * HOUR], [-1, 27 * HOUR, null]]);
const oito = hoje + 8 * HOUR;
ok(horas(tela(aberta, oito)).join() === '20h00,6h00', 'noite em curso fora da média: ' + horas(tela(aberta, oito)));
ok(horas(tela(aberta, oito, { asel: 13 })).slice(2).join() === '22h00,—', 'noite em curso tocada: sem a hora de acordar');

// Regra antiga: noite só com sonos de até 3 h não tem hora de dormir.
const curtas = monta([[-3, 20 * HOUR, 22 * HOUR], [-2, 20 * HOUR, 22 * HOUR], [-1, 20 * HOUR, 22 * HOUR]]);
ok(horas(tela(curtas, tarde, { asel: 13 })).join() === '—,—,—,—', 'sem hora de dormir: traços');

// Semana a semana: a média da tela é por noite, e a semana tocada mostra a dela.
c = tela(meia, tarde, { mode: 'w', asel: 11 });
ok(horas(c).length === 4 && horas(c)[0] === "0h00", 'semana tocada: ' + horas(c));
ok(c.includes('<g class="on">'), 'a semana tocada vem marcada');
