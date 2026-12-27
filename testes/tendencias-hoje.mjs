// Item 231: hoje aparece em todas as Tendências e continua fora das médias, dos totais e das frases. A única
// contagem com hoje é a do Alerta marrom (vezes, não média), para o número bater com as marcas.
// `node --no-warnings testes/tendencias-hoje.mjs`. Sai com erro (código 1) se algum caso falhar.
import { trendsHtml, feedRows, diaperRows } from '../tendencias.js';
import { HOUR, addDays, startOfDay } from '../util.js';
import { OLD_RULE } from '../noite.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

// 120 dias anotados. `extra`: um monte de registros de hoje à tarde, que não podem mexer em nada dos outros dias.
const quarta = new Date(2026, 11, 23).getTime(), segunda = new Date(2026, 11, 28).getTime();
function dados(today, extra) {
  const evs = [], add = (d, h, kind, x = {}) => evs.push({ t: addDays(today, d) + h * HOUR, kind, ...x });
  for (let d = -120; d <= 0; d++) {
    const k = 120 + d;
    add(d - 1, 20, 'sleep'); add(d, 1 + k % 3, 'wake'); add(d, 1.5 + k % 3, 'sleep'); add(d, 6, 'wake');
    add(d, 7, 'feed', { src: 'breast', side: 'left', left_min: 10 + k % 5 });
    add(d, 9, 'feed', { src: 'bottle', ml: 90 + k % 4 * 10, milk: k % 2 ? 'formula' : 'breast_milk' });
    add(d, 8, 'diaper', { pee: true, poo: k % 2 === 0, poo_alert: k % 30 === 0 });
    add(d, 9, 'sunbath');
    if (d === 0) continue;
    add(d, 9.5, 'sleep'); add(d, 11, 'wake');
    for (let i = 0; i < 2 + k % 4; i++) add(d, 12 + 2 * i, 'feed', { src: 'breast', side: 'right', right_min: 12 });
    add(d, 15, 'diaper', { pee: true });
  }
  if (extra) for (let i = 0; i < 6; i++) {
    add(0, 12 + i, 'feed', { src: i % 2 ? 'bottle' : 'breast', side: 'both', left_min: 9, ml: 150, milk: 'formula' });
    add(0, 12.2 + i, 'diaper', { pee: true, poo: true, poo_alert: true });
    add(0, 12.3 + i, 'sunbath');
  }
  return evs.sort((a, b) => a.t - b.t);
}
const tarefas = (today, dias) => [{ id: 'r1', kind: 'sunbath', label: 'Banho de sol', schedule: 'count', per_day: 3, created_at: new Date(addDays(today, -dias)).toISOString() }];
const tela = (today, tab, mode, off, extra, o = {}) => {
  const t = { tab, mode, off, sel: null, info: null, ...o.t };
  return trendsHtml({ t, evs: dados(today, extra), now: today + 21 * HOUR, first: addDays(today, -200), pump: false, routines: tarefas(today, o.dias ?? 200), who: '', rule: OLD_RULE });
};
// Tudo que é número ou frase: os quadros de leitura, o total do alerta e a linha da média.
const numeros = h => [...h.matchAll(/<div class="trd".*?(?=<svg|<div class="trl"|<\/section>)|<div class="aread">.*?<\/div>/g)].map(x => x[0]).join('\n');
const quadros = h => [...h.matchAll(/<i class="([^"]*)" role="img" aria-label="([^"]*)"/g)].map(m => [m[1], m[2]]);
const semAlerta = h => numeros(h).replace(/<div class="aread">.*?<\/div>/g, '');
const alerta = h => +(h.match(/<div class="aread"><b>(\d+)<\/b>/)?.[1] ?? 0);
const marcas = h => (h.match(/class="amark[^"]*"/g) || []).length;
const periodo = h => h.match(/<div class="trr">.*?<span>(.*?)<\/span>/)[1];

for (const [nome, today] of [['quarta', quarta], ['segunda', segunda]]) {
  for (const tab of ['sono', 'mam', 'fr']) {
    for (const mode of ['d', 'w']) for (const off of [0, 1]) {
      const a = tela(today, tab, mode, off, false), b = tela(today, tab, mode, off, true);
      ok(numeros(a).length > 0 && semAlerta(a) === semAlerta(b), `${nome} ${tab} ${mode} ${off}: médias, totais e frases não mudam com o que se anota hoje`);
      if (tab === 'fr' && mode === 'd' && !off) ok(alerta(b) === alerta(a) + 6, `${nome} fraldas: o total do alerta marrom conta hoje`);
      if (mode === 'w' || off) ok(a === b, `${nome} ${tab} ${mode} ${off}: sem coluna de hoje, a tela inteira é a mesma`);
    }
  }
  const d = quadros(tela(today, 'tar', 'd', 0, false)), antes = quadros(tela(today, 'tar', 'd', 1, false));
  ok(d.length === 15 && antes.length === 14, `${nome} tarefas: 14 dias e hoje; antes, 14`);
  ok(d.at(-1)[0] === 'part now' && d.at(-1)[1] === 'hoje, até agora: 1 de 3', `${nome} tarefas: hoje é o último quadrado, com a parte feita`);
  ok(d.filter(x => x[0].includes('now')).length === 1 && !antes.some(x => x[0].includes('now')), `${nome} tarefas: só um quadrado de hoje, e nenhum antes`);
  const nova = quadros(tela(today, 'tar', 'd', 0, false, { dias: 0 }));
  ok(nova.slice(0, -1).every(x => x[0] === 'off') && nova.at(-1)[0] === 'part now', `${nome} tarefa criada hoje: pontos até ontem e hoje marcado`);
  const s = quadros(tela(today, 'tar', 'w', 0, false)), s1 = quadros(tela(today, 'tar', 'w', 1, false));
  ok(s.at(-1)[0] === 'part now' && s.filter(x => x[0].includes('now')).length === 1 && !s1.some(x => x[0].includes('now')), `${nome} tarefas, semanas: hoje é o último quadrado, só na janela mais recente`);
  // Na segunda-feira, hoje abre uma 13ª fileira: a janela atual continua começando no dia seguinte ao fim da anterior.
  if (nome === 'segunda') {
    ok(s.length === 85 && s1.at(-1)[1].startsWith('dom, 4 out:') && s[0][1].startsWith('seg, 5 out:'), 'segunda tarefas, semanas: 12 semanas e hoje, sem sumir dia entre as janelas');
  }
  ok(periodo(tela(today, 'tar', 'd', 0, false)).endsWith(String(new Date(today).getDate()) + ' dez'), `${nome} tarefas: o período termina hoje`);
}

const hoje = startOfDay(quarta), evs = dados(hoje, true), now = hoje + 21 * HOUR;
const m = feedRows([hoje], evs, now, OLD_RULE, null)[0], f = diaperRows([hoje], evs, now)[0];
ok(m.today && m.n === 8 && m.ml === 540, 'Mamadas: a coluna de hoje traz o que foi anotado');
ok(f.today && f.n === 7 && f.alert === 7, 'Fraldas: a coluna de hoje traz o que foi anotado');

// Alerta marrom só hoje: o cartão aparece, e o número é o das marcas.
const fraldas = evs => trendsHtml({ t: { tab: 'fr', mode: 'd', off: 0, sel: null, info: null }, evs, now, first: addDays(hoje, -200), pump: false, routines: [], who: '', rule: OLD_RULE });
const semAlertaAntes = dados(hoje, false).map(e => ({ ...e, poo_alert: false }));
const soHoje = fraldas([...semAlertaAntes, { t: hoje + 20 * HOUR, kind: 'diaper', poo: true, poo_alert: true }]);
ok(alerta(soHoje) === 1 && marcas(soHoje) === 1, 'Alerta marrom só hoje: cartão com 1 vez e 1 marca');
ok(!fraldas(semAlertaAntes).includes('Alerta marrom</h3>'), 'sem alerta nenhum: sem cartão');
