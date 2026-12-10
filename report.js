// Resumo para mandar à família: os totais de uma semana ou de um mês, em tela e em texto para
// compartilhar. Só soma o que foi registrado; celebra o cuidado, não avalia o bebê. Segue os botões
// da família: sem Ordenha ligada, não fala de ordenha. Sintomas e vômito ficam sempre de fora.
import { MIN, HOUR, esc, dur, shortDate, ICON, startOfDay, addDays, aloneText, n1, plural, localDate as ymd } from './util.js';
import { kg } from './growth.js';
import { OLD_RULE, napsOf, NIGHT_START, NIGHT_END } from './noite.js';

const liters = ml => ml >= 1000 ? n1(ml / 1000) + ' L' : ml + ' ml';
// No resumo para a família, de 10 h para cima só as horas redondas (o relatório do pediatra tem o seu).
const hours = ms => ms >= 10 * HOUR ? Math.round(ms / HOUR) + ' h' : dur(ms);

const CARE_WORDS = { massage: ['massagem', 'massagens'], bath: ['banho', 'banhos'], nasal: ['lavagem nasal', 'lavagens nasais'],
                     tummy: ['tummy time', 'tummy times'], sunbath: ['banho de sol', 'banhos de sol'], ointment: ['pomada', 'pomadas'],
                     care: ['outra tarefa', 'outras tarefas'] };

// Totais de [a, z). sleep: o que sleepIntervals devolve; o sono em andamento conta até agora.
// on(k): se a família usa o botão k (Ordenha, Remédio e os cuidados só entram se usar).
// sex: o do bebê, para o "pegou no sono sozinha". rule: a noite de cada dia (nightRule, noite.js; item 65).
export function periodStats({ a, z, evs, sleep, now, weights, milestones, on = () => true, sex = null, rule = OLD_RULE }) {
  const end = Math.min(z, now), day = evs.filter(e => e.t >= a && e.t < end);
  const feeds = day.filter(e => e.kind === 'feed'), bottles = feeds.filter(e => e.src === 'bottle');
  const sleeps = sleep.open === null ? sleep.out : [...sleep.out, [sleep.open, now]];
  const inP = sleeps.filter(([s0]) => s0 >= a && s0 < end);
  const A = ymd(a), Z = ymd(end - 1);
  // Médias por dia: só dias que já terminaram e têm algum registro, como no painel da semana.
  const full = []; for (let d = a; d < Math.min(z, startOfDay(now)); d = addDays(d, 1)) if (day.some(e => e.t >= d && e.t < addDays(d, 1))) full.push(d);
  const perDay = f => full.length ? full.reduce((s, d) => s + f(d, addDays(d, 1)), 0) / full.length : null;
  return {
    any: day.length > 0,
    sleepDay: perDay((d, d1) => sleeps.reduce((s, [x, y]) => s + Math.max(0, Math.min(y, d1) - Math.max(x, d)), 0)),
    // Sono de dia (02/11, pedido da Carol): os sonos que começam entre 6h e 18h, inteiros, nos mesmos dias
    // de sleepDay. Pode diferir uns minutos da média de "Como foram as noites", que conta por noite.
    // Desde o item 65, as sonecas da noite de cada bebê (noite.js); os dias de antes, a regra antiga.
    napDay: perDay(d => napsOf(sleeps, rule, d).reduce((s, [x, y]) => s + y - x, 0)),
    // O horário das sonecas no texto: o do último dia do período (o fim da noite de antes e o começo).
    // "das 6h às 20h" com o horário do bebê: aprovado pelo Patrick em 13/11 (PR #97).
    napSpan: (() => { const d = startOfDay(end - 1), c = rule(d), p = rule(addDays(d, -1));
      return 'das ' + (p ? p.end : NIGHT_END) + 'h às ' + (c ? c.start : NIGHT_START) + 'h'; })(),
    // Mamadeira e fraldas por dia (item 41): nos mesmos dias do sono.
    bottleDay: perDay((d, d1) => bottles.filter(e => e.t >= d && e.t < d1).reduce((s, e) => s + (e.ml || 0), 0)),
    diaperDay: perDay((d, d1) => day.filter(e => e.kind === 'diaper' && e.t >= d && e.t < d1).length),
    peeDay: perDay((d, d1) => day.filter(e => e.kind === 'diaper' && e.pee && e.t >= d && e.t < d1).length),
    feeds: feeds.length, bottles: bottles.length, bottleMl: bottles.reduce((s, e) => s + (e.ml || 0), 0),
    breastMs: feeds.reduce((s, e) => s + (e.left_min || 0) + (e.right_min || 0), 0) * MIN,
    slept: sleeps.reduce((s, [x, y]) => s + Math.max(0, Math.min(y, end) - Math.max(x, a)), 0),
    longest: inP.reduce((b, iv) => !b || iv[1] - iv[0] > b[1] - b[0] ? iv : b, null),
    // Tempo no colo: anotado no Dormiu ou no Acordou; um sono com os dois soma os dois.
    lapMs: day.reduce((s, e) => s + (e.lap_min || 0), 0) * MIN, laps: day.filter(e => e.lap_min).length,
    // Pegou no sono sozinha: quantas vezes foi marcado, sem "de tantos sonos" (a marca é opcional).
    alone: day.filter(e => e.kind === 'sleep' && e.self_settled).length, aloneText: aloneText(sex),
    diapers: day.filter(e => e.kind === 'diaper').length, poos: day.filter(e => e.kind === 'diaper' && e.poo).length,
    pumpMl: on('pump') ? day.filter(e => e.kind === 'pump').reduce((s, e) => s + e.ml, 0) : 0,
    doses: on('med') ? day.filter(e => e.kind === 'med' && !e.skipped).length : 0,
    // Cada tarefa com quantas vezes e, no tummy time e no banho de sol, os minutos anotados.
    care: on('care') ? Object.keys(CARE_WORDS).map(k => { const es = day.filter(e => e.kind === k);
      return [k, es.length, es.reduce((t, e) => t + (e.duration_min || 0), 0)]; }).filter(([, n]) => n) : [],
    // Peso: o último antes do período e o último dentro dele, para dizer de quanto para quanto.
    wFrom: weights.filter(w => w.measured_on < A).at(-1) || null,
    wTo: weights.filter(w => w.measured_on >= A && w.measured_on <= Z).at(-1) || null,
    marks: milestones.filter(m => m.happened_on >= A && m.happened_on <= Z),
  };
}

const careText = s => s.care.map(([k, n, m]) => plural(n, ...CARE_WORDS[k]) + (m ? ' (' + dur(m * MIN) + ')' : '')).join(', ');

// As linhas do resumo, iguais na tela e no texto.
function lines(s) {
  const out = [];
  const feedBits = [s.bottleMl ? liters(s.bottleMl) + ' na mamadeira' : '', s.breastMs ? hours(s.breastMs) + ' no peito' : ''].filter(Boolean);
  if (s.feeds) out.push(['feed', plural(s.feeds, 'mamada', 'mamadas') + (feedBits.length ? ': ' + feedBits.join(' e ') : '')]);
  if (s.slept) out.push(['sleep', hours(s.slept) + ' de sono' + (s.sleepDay ? ' (' + dur(s.sleepDay) + ' por dia)' : '') + (s.longest ? '; o maior sono seguido foi de ' + dur(s.longest[1] - s.longest[0]) : '') + (s.laps ? '; ' + hours(s.lapMs) + ' no colo, em ' + plural(s.laps, 'sono', 'sonos') : '') + (s.alone ? '; ' + s.aloneText + ' ' + plural(s.alone, 'vez', 'vezes') : '')]);
  if (s.diapers) out.push(['diaper', plural(s.diapers, 'fralda', 'fraldas') + ', ' + s.poos + ' com cocô']);
  if (s.pumpMl) out.push(['pump', liters(s.pumpMl) + ' de leite ordenhado']);
  if (s.doses) out.push(['med', plural(s.doses, 'dose de remédio dada', 'doses de remédio dadas')]);
  if (s.care.length) out.push(['care', 'Tarefas: ' + careText(s)]);
  if (s.wTo) out.push(['weight', 'Peso: ' + (s.wFrom ? 'de ' + kg(s.wFrom.grams) + ' (' + shortDate(s.wFrom.measured_on) + ') para ' : '') + kg(s.wTo.grams) + ' (' + shortDate(s.wTo.measured_on) + ')']);
  if (s.marks.length) out.push(['mark', (s.marks.length === 1 ? 'Marco: ' : 'Marcos: ') + s.marks.map(m => m.title + ' (' + shortDate(m.happened_on) + ')').join(', ')]);
  return out;
}

// title: "Setembro de Marina, até 27 set" ("de", como no resto do app: o nome não diz se é da ou do).
// span: "mês" ou "semana", para o parabéns do fim.
// div: o que division devolve; entra uma linha por título, só com quem ganhou.
export function reportText(s, { title, name, span, div = null }) {
  return title + ', pelo Soneca:\n' + lines(s).map(([, t]) => '• ' + t).join('\n')
    + (div ? '\n\nDivisão de tarefas:\n' + divLines(div).join('\n') + '\n' : '')
    + `\nParabéns a quem cuida de ${name} por mais ${span === 'mês' ? 'um mês' : 'uma semana'} de cuidado!`;
}

const TILE = { feed: '--c-feed', sleep: '--c-sleep', diaper: '--c-diaper', pump: '--c-pump' };
// Cartão do mês: os números grandes e a lista, e o botão de compartilhar.
export function monthHtml(s, { heading }) {
  if (!s.any) return `<div class="card"><h3>${esc(heading)}</h3><div class="empty">Nada registrado neste mês.</div></div>`;
  const tile = (c, k, big, sub) => `<div class="tile" style="--sw:var(${c})"><span class="k"><i></i>${k}</span><b>${esc(big)}</b><span>${esc(sub)}</span></div>`;
  let h = `<div class="card"><h3>${esc(heading)}</h3><div class="tiles">`;
  // Mamadeira e fraldas: como o sono, a média por dia em destaque e o total do mês embaixo (item 41).
  const bottleSub = liters(s.bottleMl) + ' no mês';
  h += s.bottleMl ? (s.bottleDay != null ? tile(TILE.feed, 'Mamadeira por dia', Math.round(s.bottleDay) + ' ml', bottleSub)
    : tile(TILE.feed, 'Na mamadeira', liters(s.bottleMl), 'em ' + plural(s.bottles, 'mamadeira', 'mamadeiras'))) : '';
  h += tile(TILE.feed, 'Mamadas', String(s.feeds), s.breastMs ? hours(s.breastMs) + ' no peito' : '');
  // Sono: a média por dia em destaque (sem dia terminado ainda, o total); o total e o maior sono embaixo.
  const longest = s.longest ? 'maior seguido: ' + dur(s.longest[1] - s.longest[0]) : '';
  h += s.sleepDay != null ? tile(TILE.sleep, 'Sono por dia', dur(s.sleepDay), [hours(s.slept) + ' no mês', longest].filter(Boolean).join(' · '))
    : tile(TILE.sleep, 'Sono', hours(s.slept), longest);
  h += s.diaperDay != null ? tile(TILE.diaper, 'Fraldas por dia', n1(s.diaperDay), s.diapers + ' no mês · ' + s.poos + ' com cocô')
    : tile(TILE.diaper, 'Fraldas', String(s.diapers), s.poos + ' com cocô');
  if (s.pumpMl) h += tile(TILE.pump, 'Ordenhado', liters(s.pumpMl), '');
  h += '</div>';
  const extra = [];
  if (s.napDay) extra.push(['Sono de dia', dur(s.napDay) + ' por dia, ' + s.napSpan]);
  if (s.laps) extra.push(['Sono no colo', hours(s.lapMs) + ' em ' + plural(s.laps, 'sono', 'sonos')]);
  if (s.alone) extra.push(['P' + s.aloneText.slice(1), plural(s.alone, 'vez', 'vezes')]);
  if (s.doses) extra.push(['Remédios', plural(s.doses, 'dose dada', 'doses dadas')]);
  if (s.care.length) extra.push(['Tarefas', careText(s)]);
  if (s.wTo) extra.push(['Peso', (s.wFrom ? kg(s.wFrom.grams) + ' → ' : '') + kg(s.wTo.grams)]);
  if (s.marks.length) extra.push([s.marks.length === 1 ? 'Marco' : 'Marcos', s.marks.map(m => m.title).join(', ')]);
  if (extra.length) h += `<div class="hl">${extra.map(([k, v]) => `<div><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>`;
  return h + '</div>';
}

// Prévia da mensagem e os botões de compartilhar e copiar.
export function shareHtml(text, { heading = 'Mandar para a família', note = '' } = {}) {
  return `<div class="card"><h3>${esc(heading)}</h3>${note ? `<p class="cap">${esc(note)}</p>` : ''}<div class="msgbox">${esc(text)}</div>
    <div class="row2">${typeof navigator !== 'undefined' && navigator.share ? '<button class="save" data-share="share">Compartilhar</button>' : ''}<button class="ghost" data-share="copy">Copiar texto</button></div>
    <p class="foot">Só soma o que foi registrado no Soneca.</p></div>`;
}

// Como foi a divisão de tarefas: as mamadas no peito em destaque, sem nome (o peito não tem quem fez),
// e três títulos de brincadeira para quem mais fez cada cuidado. Conta quem fez; sem quem fez, quem
// anotou. O sono que pegou sozinho não conta para ninguém. Só cuidados: sintomas, vômito e remédio não
// entram. null quando uma pessoa só fez tudo no período.
const TITLES = [
  { k: 'diaper', title: 'Campeão do Cocô', unit: ['fralda', 'fraldas'], icon: 'diaper', is: e => e.kind === 'diaper' },
  { k: 'sleep', title: 'Hipnotizador de Bebê', unit: ['soninho', 'soninhos'], icon: 'sleep', is: e => e.kind === 'sleep' && !e.self_settled },
  { k: 'feed', title: 'Garçom de Leite', unit: ['mamadeira', 'mamadeiras'], icon: 'feed', is: e => e.kind === 'feed' && e.src === 'bottle' },
];
const MIN_COUNT = 3; // cada título precisa de pelo menos 3 registros de quem ganhou
const names = l => l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' e ' + l.at(-1);
const doer = e => e.done_by || e.author_id;

// name(id): o primeiro nome de quem fez.
// solo: na Semana do bebê (item 156), quem cuida sozinho também ganha.
export function division({ a, z, evs, now, name, solo = false }) {
  const end = Math.min(z, now), day = evs.filter(e => e.t >= a && e.t < end);
  if (!solo && new Set(day.map(doer).filter(Boolean)).size < 2) return null;
  const breast = day.filter(e => e.kind === 'feed' && e.src === 'breast');
  const titles = [];
  for (const t of TITLES) {
    const n = new Map();
    for (const e of day) if (doer(e) && t.is(e)) n.set(doer(e), (n.get(doer(e)) || 0) + 1);
    const counts = [...new Set(n.values())].sort((x, y) => y - x);
    if (!counts.length || counts[0] < MIN_COUNT) continue;
    const who = c => [...n].filter(([, v]) => v === c).map(([id]) => name(id)).sort((x, y) => x.localeCompare(y, 'pt-BR'));
    titles.push({ ...t, n: counts[0], winners: who(counts[0]), second: counts[1] ? who(counts[1]) : [], n2: counts[1] || 0 });
  }
  if (!breast.length && !titles.length) return null;
  return {
    breast: breast.length ? { n: breast.length, ms: breast.reduce((s, e) => s + (e.left_min || 0) + (e.right_min || 0), 0) * MIN } : null,
    titles,
  };
}

function divLines(d) {
  const out = [];
  if (d.breast) out.push('⭐ Chef Favorito: ' + plural(d.breast.n, 'mamada', 'mamadas') + ' no peito' + (d.breast.ms ? ' (' + hours(d.breast.ms) + ')' : ''));
  for (const t of d.titles) out.push('🏆 ' + t.title + ': ' + names(t.winners) + ' (' + plural(t.n, ...t.unit) + ')');
  return out;
}

export function divisionHtml(d, { name }) {
  if (!d) return '';
  const row = (cls, icon, title, who, also, big, small) => `<div class="award ${cls}"><span class="medal">${ICON[icon]}</span><div><div class="t">${esc(title)}</div><div class="w">${who}</div>${also ? `<div class="also">${esc(also)}</div>` : ''}</div><div class="n">${esc(big)}<small>${esc(small)}</small></div></div>`;
  let h = `<div class="card"><h3>Como foi a divisão de tarefas de ${esc(name)}</h3><div class="aw">`;
  if (d.breast) h += d.breast.ms
    ? row('breast', 'massage', 'Chef Favorito', esc(plural(d.breast.n, 'mamada', 'mamadas') + ' no peito'), '', hours(d.breast.ms), 'no peito')
    : row('breast', 'massage', 'Chef Favorito', 'Mamadas no peito', '', String(d.breast.n), d.breast.n === 1 ? 'mamada' : 'mamadas');
  for (const t of d.titles) {
    const who = `<span class="crown">${ICON.crown}</span>` + (t.winners.length > 1 ? `<b>${esc(names(t.winners))}</b> dividem` : `<b>${esc(t.winners[0])}</b>`);
    const also = t.second.length ? '2º lugar: ' + names(t.second) + ' (' + plural(t.n2, ...t.unit) + (t.second.length > 1 ? ' cada' : '') + ')' : '';
    h += row(t.k, t.icon, t.title, who, also, String(t.n), t.n === 1 ? t.unit[0] : t.unit[1]);
  }
  return h + '</div><p class="foot">Conta quem anotou cada registro.</p></div>';
}
