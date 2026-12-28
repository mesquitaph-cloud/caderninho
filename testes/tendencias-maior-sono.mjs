// Item 196, cartão Maior sono seguido: média à esquerda (sem hoje e sem a noite em curso), o dia tocado à direita,
// linha da média, e a guia Sono sem barra clara nem aviso de pouco registro (só hoje fica claro).
// `node --no-warnings testes/tendencias-maior-sono.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml } from '../tendencias.js';
import { HOUR, addDays } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const hoje = new Date(2026, 11, 23).getTime();
// Cada noite de d começa às 20h e dura 5 h; ontem, 7 h. O dia -5 não tem nenhum sono.
const evs = [];
const sono = (a, z) => evs.push({ t: a, kind: 'sleep' }, ...(z ? [{ t: z, kind: 'wake' }] : []));
for (let d = -30; d <= -1; d++) if (d !== -5) sono(addDays(hoje, d) + 20 * HOUR, addDays(hoje, d) + (d === -1 ? 27 : 25) * HOUR);
for (let d = -30; d <= 0; d++) evs.push({ t: addDays(hoje, d) + 12 * HOUR, kind: 'diaper', pee: true });
evs.sort((a, b) => a.t - b.t);

const tela = (now, t = {}, e = evs) => {
  const s = { tab: 'sono', mode: 'd', off: 0, sel: null, info: null, ...t };
  return trendsHtml({ t: s, evs: e, now, first: addDays(hoje, -200), pump: false, rule: OLD_RULE });
};
const cartao = h => h.split('<section').find(x => x.includes('Maior sono seguido<button'));
const media = h => cartao(h).match(/média por dia<\/span><b>(.*?)<\/b>/)[1];

const tarde = hoje + 14 * HOUR, h = tela(tarde), c = cartao(h);
// 13 noites com sono (14 dias menos o -5): 12 de 5 h e a de ontem, de 7 h: 67 h / 13 = 5h 09min.
ok(media(h) === '5h 09min', 'média dos dias com sono, sem hoje: ' + media(h));
ok(!c.includes('class="sel"') && !c.includes('class="on"'), 'abre sem nenhum dia tocado');
ok(!c.includes('o sono mais longo'), 'sem a frase que repetia o título');
ok(c.includes('class="tavg"'), 'linha tracejada da média');
const t = cartao(tela(tarde, { lsel: 13 }));
ok(t.includes('<span class="td">ter, 22 dez</span><b class="sel">7h 00min</b>') && t.includes('<g class="on">'), 'ontem tocado: à direita, com a barra marcada');
ok(cartao(tela(tarde, { lsel: 14 })).includes('<span class="td">hoje, até agora</span><b class="sel">—</b>'), 'hoje tocado, sem sono começado');
ok(cartao(tela(tarde, { lsel: 9 })).includes('<b class="sel">—</b>'), 'dia sem sono: traço');

// Às 2h, a noite de ontem ainda está em curso (um sono já fechado e outro depois).
ok(media(tela(hoje + 2 * HOUR)) === '5h 00min', 'noite em curso fica fora da média');
// Às 8h, ainda dormindo desde as 3h30: também fica fora.
ok(media(tela(hoje + 8 * HOUR, {}, [...evs, { t: hoje + 3.5 * HOUR, kind: 'sleep' }])) === '5h 00min', 'sono aberto depois das 6h: a noite segue fora');

for (const mode of ['d', 'w']) {
  const x = tela(tarde, { mode });
  ok(!/class="few"|Poucos registros|Poucas noites|não foi anotado|não anotada/.test(x), `guia Sono (${mode}) sem barra clara nem aviso`);
}
for (const k of ['sono', 'faixa', 'long', 'naps', 'desp']) {
  const x = tela(tarde, { info: k });
  ok(x.includes('class="trib"') && !x.includes('barra mais clara') && !/class="trib"[^>]*><svg/.test(x), `i de ${k} sem a barra clara`);
}
