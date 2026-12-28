// Tendências (item 58; decidido com o Patrick em 13/11; prévia aprovada:
// https://claude.ai/artifact/R84pJ6Ke6egHFtYVpfHxBv). A 5ª aba: como o sono muda de um período para
// outro, dia a dia (14 dias, provisório) ou semana a semana (12 semanas, cada uma com os 7 dias que
// terminam ontem, como no painel da semana). Só junta o que foi anotado: sem "normal", meta, faixa de
// referência, seta de melhora ou piora, nem comparação com outros bebês (CONTEXT.md).
//   Item 81 (19/11): a guia Sono passou a ser o dia de calendário (0h às 24h, sono dividido na meia-noite,
//   sono em andamento até agora); as guias da noite seguem pelo dia em que a noite começa.
//   Hoje não entra na conta (a regra da média por dia), mas a frase não aparece na tela (Patrick, 13/11).
//   Cada dia d junta o sono de dia de d (os sonos que começam entre 6h e 18h, inteiros, como o napDay de
//   report.js) e a noite que começa em d (os sonos que começam entre 18h e 6h, inteiros). A noite, a hora
//   de dormir e os despertares saem de nights(), de noites.js, os mesmos de "Como foram as noites".
//   Maior sono seguido: o sono mais longo que começou no dia, como no painel da semana.
//   Barra mais clara: falta registro, nunca número baixo. Sono e sonecas: dia com menos de FEW_DAY
//   registros de dormiu e acordou; semana com menos de FEW_WEEK dias anotados. Despertares, a noite e
//   maior sono: noite não anotada do começo ao fim (sem hora de dormir, sem o acordou de manhã ou com um
//   buraco de mais de GAP sem sono anotado entre a hora de dormir e as 6h); semana com menos de FEW_WEEK
//   noites assim. Os cortes são provisórios.
//   Desde o item 65 (13/11), cada bebê tem a sua noite (noite.js): os dias de antes do primeiro horário
//   guardado seguem a regra antiga (acima); os outros, a noite e as sonecas da regra nova.
// Nesta versão Sono, Mamadas, Fraldas e Tarefas (item 59) têm conteúdo; Ordenha mostra "Em construção". O Peso saiu daqui
// para a aba Meu bebê (item 89).
import { HOUR, MIN, addDays, startOfDay, dur, esc, MESES, DIAS, CAPI, CAPI_PLAIN, ICON, rangeTitle, sleepIntervals, LONG_SLEEP, placeParts, placeSum, lullsOf } from './util.js';
import { nights, nightName } from './noites.js';
import { OLD_RULE, bounds, napsOf } from './noite.js';
import { daySlots } from './tarefas.js';
import { joinNaps } from './janela.js';

export const DAY_SPAN = 14, WEEKS = 12;
const FEW_DAY = 4, FEW_WEEK = 4, GAP = 3 * HOUR, EMPTY_DAYS = 3;
const sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0);
const mean = (xs, f) => xs.length ? sum(xs, f) / xs.length : null;

// A capivara de sempre (util.js), com os "zz" do sono ou com um capacete de obra amarelo (no lugar
// da orelha; exceção à regra "nada na cabeça" da Marca, decidida pelo Patrick em 13/11): cúpula,
// faixa central em relevo e aba para a frente, nas cores --hat (styles.css).
const P = d => `<path vector-effect="non-scaling-stroke" d="${d}"/>`;
const HAT = (c, d) => `<path class="${c}" vector-effect="non-scaling-stroke" d="${d}"/>`;
const EAR = /<path[^>]*d="M80 15\.8C80 9\.5 86\.5 8\.5 87\.5 14\.6"\/>/;
const CAPI_ZZ = CAPI.replace('viewBox="0 0 120 70"', 'viewBox="0 -16 120 86"')
  .replace('</svg>', '<g class="zz">' + P('M93 4H99L93 10H99') + P('M103 -14H112L103 -5H112') + '</g></svg>');
export const CAPI_HAT = CAPI_PLAIN.replace(EAR, '').replace('viewBox="0 0 120 70"', 'viewBox="0 -8 120 78"')
  .replace('</svg>', HAT('hat', 'M80.5 14.5C80.5 4.5 86.5 -0.5 94 -0.5S107.5 4.5 107.5 14.5Z')
    + HAT('hat hr', 'M90.8 14.5V1.2C90.8 -0.6 92.2 -1.8 94 -1.8S97.2 -0.6 97.2 1.2V14.5Z')
    + HAT('hat', 'M77 13.2H113.5C115.2 13.2 116 14 116 15S115.2 16.8 113.5 16.8H77C75.8 16.8 75.2 16 75.2 15S75.8 13.2 77 13.2Z')
    + '</svg>');

// Os dias e as semanas da janela aberta. first: o primeiro dia que dá para ver (nascimento ou cadastro).
// off: quantas janelas para trás (as setas).
export function trendWindow(mode, off, now, first) {
  const Y = addDays(startOfDay(now), -1);
  if (mode === 'd') {
    const end = addDays(Y, -DAY_SPAN * off), a0 = addDays(end, -(DAY_SPAN - 1)), a = Math.max(a0, first);
    const days = []; for (let d = a; d <= end; d = addDays(d, 1)) days.push(d);
    if (off === 0) days.push(addDays(Y, 1));        // hoje: uma coluna a mais, tracejada, só na janela mais recente
    return { a, z: days.at(-1), days, weeks: null, canBack: a0 > first, canFwd: off > 0 };
  }
  const weeks = [];
  let a0 = null;
  for (let k = WEEKS - 1; k >= 0; k--) {
    const e = addDays(Y, -7 * (WEEKS * off + k)), s = addDays(e, -6);
    if (k === WEEKS - 1) a0 = s;
    if (e < first) continue;
    weeks.push({ a: Math.max(s, first), e });
  }
  const a = weeks.length ? weeks[0].a : Y;
  const days = []; for (let d = a; weeks.length && d <= weeks.at(-1).e; d = addDays(d, 1)) days.push(d);
  return { a, z: weeks.length ? weeks.at(-1).e : Y, days, weeks, canBack: a0 > first, canFwd: off > 0 };
}

// Quanto sono cai dentro do dia de calendário d (das 0h às 24h): cada sono entra pelo pedaço que cabe no
// dia, então um sono que passa da meia-noite se divide entre os dois dias. `open`: o começo do sono em
// andamento, que conta até agora (item 81, decidido com o Patrick em 19/11).
const clip = (all, d) => { const d1 = addDays(d, 1); return sum(all, ([x, y]) => Math.max(0, Math.min(y, d1) - Math.max(x, d))); };
const withOpen = (ivs, open, now) => open !== null && open !== undefined && now - open <= LONG_SLEEP ? [...ivs, [open, now]] : ivs;
export function calendarSleep(ivs, open, now, d) { return clip(withOpen(ivs, open, now), d); }

// Números de cada dia d. `day`: o sono do dia de calendário (0h às 24h). Os outros, da manhã de d até a
// manhã seguinte (a noite que começa em d, contada em d).
export function dayRows(days, evs, now, rule) {
  if (!days.length) return [];
  const { out, open } = sleepIntervals(evs), ivs = out.filter(([x, y]) => y - x <= LONG_SLEEP);
  const nmap = new Map(nights(days[0], addDays(days.at(-1), 1), evs, out, now, rule).map(n => [n.d, n]));
  const marks = evs.filter(e => e.kind === 'sleep' || e.kind === 'wake');
  const joined = joinNaps(ivs, evs.filter(e => e.kind === 'feed').map(e => e.t), rule, now);   // o despertar no meio da soneca (item 111)
  return days.map(d => {
    const d1 = addDays(d, 1), { day0, w0, w1 } = bounds(rule, d);
    const naps = napsOf(joined, rule, d);
    const all = withOpen(ivs, open, now), day = clip(all, d), dayNap = clip(napsOf(all, rule, d), d);   // do dia de calendário, o que é soneca e o que é noite
    const n = nmap.get(d) || null, ns = n ? n.ns : [];
    const started = ivs.filter(([x]) => x >= day0 && x < bounds(rule, d1).day0);   // o dia e a noite que começa nele
    // A noite foi anotada do começo ao fim?
    let whole = !!(n && n.hasBed);
    if (whole && open !== null && open >= w0 && open < w1) whole = false;        // falta o acordou
    if (whole && out.some(([x, y]) => x >= w0 && x < w1 && y - x > LONG_SLEEP)) whole = false;
    if (whole) {
      let cur = n.t0;
      for (const [x, y] of ns) { if (x < n.t0) continue; if (x - cur > GAP) { whole = false; break; } cur = Math.max(cur, y); }
      if (whole && w1 - cur > GAP) whole = false;
    }
    const last = ns.length ? ns.at(-1)[1] : null;
    return {
      d, any: evs.some(e => e.t >= d && e.t < d1),
      few: marks.filter(e => e.t >= d && e.t < d1).length < FEW_DAY,
      day, dayNap, dayNight: day - dayNap,
      nap: sum(naps, n => n.asleep), naps: naps.length,
      night: sum(ns, ([x, y]) => y - x), hasNight: ns.length > 0, whole,
      desp: n ? n.wakes.length : 0,
      awake: n ? sum(n.wakes, w => w.awake) : 0,            // tempo acordado nos despertares, do acordou ao próximo dormiu
      wk: n ? n.wakes.map(w => w.at - d) : [],                 // cada despertar, na hora do acordou, desde 0h de d
      bed: n && n.hasBed ? n.t0 - d : null,                     // desde 0h de d
      wake: n && n.hasBed && last > n.t0 ? last - d1 : null,     // desde 0h do dia seguinte
      longest: started.length ? Math.max(...started.map(([x, y]) => y - x)) : 0,
    };
  });
}

// Cada barra: um dia ou a média de uma semana.
function items(win, evs, now, rule) {
  const rows = dayRows(win.days, evs, now, rule);
  const item = (r, few, nfew) => ({ ...r, total: r.day, napEach: r.naps ? r.nap / r.naps : 0, awakeEach: r.desp ? r.awake / r.desp : 0, sFew: few, nFew: nfew });
  const t0 = startOfDay(now);
  // A média por dia da tela (cartões Sono por dia e Sonecas, item 196): os dias com registro, sem hoje; a duração da soneca é a média de todas elas.
  const past = rows.filter(r => r.d !== t0 && r.any), pn = sum(past, r => r.naps);
  const avg = { total: mean(past, r => r.day), dayNight: mean(past, r => r.dayNight), dayNap: mean(past, r => r.dayNap), naps: mean(past, r => r.naps), napEach: pn ? sum(past, r => r.nap) / pn : 0 };
  // Despertares (item 196): todas as noites com sono anotado entram, mesmo pela metade; só a de hoje fica fora.
  // O tempo acordado é a média de todos os despertares dessas noites.
  const nts = rows.filter(r => r.d !== t0 && r.hasNight), wn = sum(nts, r => r.desp);
  Object.assign(avg, { desp: mean(nts, r => r.desp), awakeEach: wn ? sum(nts, r => r.awake) / wn : 0 });
  if (!win.weeks) return Object.assign(rows.map(r => r.d === t0 ? { ...item(r, true, true), today: true } : item(r, r.few, !r.whole)), { avg });
  return Object.assign(win.weeks.map(w => {
    const ds = rows.filter(r => r.d >= w.a && r.d <= w.e), rec = ds.filter(r => r.any), nl = ds.filter(r => r.hasNight);
    const beds = nl.filter(r => r.bed !== null), wakes = nl.filter(r => r.wake !== null), long = ds.filter(r => r.longest);
    const ok = ds.filter(r => !r.few).length, okN = ds.filter(r => r.whole).length, naps = sum(rec, r => r.naps), wakeN = sum(nl, r => r.desp);
    return {
      d: w.a, e: w.e, n: ds.length, ok, okN,
      night: mean(rec, r => r.night) || 0, nap: mean(rec, r => r.nap) || 0, dayNap: mean(rec, r => r.dayNap) || 0, dayNight: mean(rec, r => r.dayNight) || 0, total: mean(rec, r => r.day) || 0,
      naps: mean(rec, r => r.naps) || 0, napEach: naps ? sum(rec, r => r.nap) / naps : 0,
      desp: mean(nl, r => r.desp) || 0, hasNight: nl.length > 0, awakeEach: wakeN ? sum(nl, r => r.awake) / wakeN : 0,
      bed: mean(beds, r => r.bed), wake: mean(wakes, r => r.wake),
      longest: mean(long, r => r.longest) || 0,
      sFew: ok < FEW_WEEK, nFew: okN < FEW_WEEK,
    };
  }), { avg });
}

/* ---------- formatos ---------- */
const clock = ms => { const m = ((Math.round(ms / 60000) % 1440) + 1440) % 1440; return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
const dec = x => (Math.round(x * 10) / 10).toLocaleString('pt-BR');
const dLong = d0 => { const d = new Date(d0); return DIAS[d.getDay()].toLowerCase() + ', ' + d.getDate() + ' ' + MESES[d.getMonth()]; };
// O dia de cada coluna (na semana, o último dia dela), com o mês embaixo na primeira coluna e quando muda.
const tickDate = (it, w) => new Date(w ? it.e : it.d);
const f1 = v => v.toFixed(1);
const niceMax = (v, step) => Math.max(step, Math.ceil(v / step) * step);

/* ---------- gráficos ---------- */
const VW = 300, L = 28, R = 4, T = 8, B = 28;
const selBox = (x, bw, ch) => `<rect class="trsel" x="${f1(x - 2)}" y="${T - 2}" width="${f1(bw + 4)}" height="${ch + 4}" rx="4"/>`;
// Toda coluna leva a data. O mês vem embaixo do dia na primeira e quando muda (12 colunas de semana não
// cabem com "17/11" lado a lado a 375 px).
const label = (x, H, its, i, week, on) => {
  const d = tickDate(its[i], week), m = d.getMonth(), show = i === 0 || tickDate(its[i - 1], week).getMonth() !== m;
  return `<text x="${f1(x)}" y="${H - 14}" text-anchor="middle"${on ? ' class="on"' : ''}>${d.getDate()}</text>`
    + (its[i].today ? `<text x="${f1(x)}" y="${H - 4}" text-anchor="middle" class="mo">hoje</text>` : show ? `<text x="${f1(x)}" y="${H - 4}" text-anchor="middle" class="mo">${MESES[m]}</text>` : '');
};
const hit = (i, x, w, H, pick = '') => `<rect class="hit" ${pick ? `data-tin="${i}" data-k="${pick}"` : `data-ti="${i}"`} x="${f1(x)}" y="0" width="${f1(w)}" height="${H}"/>`;
// Barras, empilhadas quando há mais de uma série (a primeira embaixo).
// lite (Mamadas e Fraldas, item 231): hoje só mais claro, como nos cartões do item 196.
// pick (cartões Sono por dia e Sonecas, item 196): o dia tocado vem em cor mais forte, sem a moldura, hoje só mais
// claro, e o toque avisa de qual cartão foi (pick é o campo de t que guarda o dia dele). avg: a linha da média.
// zero: diz as colunas em que 0 é um número anotado, e não falta, e ganham um tracinho na base.
function bars({ its, series, max, step, fmt, sel, week, h = 96, name, few, pick = '', lite = !!pick, avg = null, zero = () => false, dates = true }) {
  const H = dates ? h : h - B + 8, cw = VW - L - R, ch = H - T - (dates ? B : 8), n = its.length, slot = cw / n, bw = Math.max(2, Math.min(22, slot * .66));
  let s = `<svg class="trc" viewBox="0 0 ${VW} ${H}" role="img" aria-label="${esc(name)}">`;
  for (let g = 0; g <= max; g += step) { const y = T + ch - ch * g / max; s += `<line class="gl" x1="${L}" x2="${VW - R}" y1="${f1(y)}" y2="${f1(y)}"/><text x="${L - 5}" y="${f1(y + 3)}" text-anchor="end">${fmt(g)}</text>`; }
  s += `<rect class="shelf-line" x="${L}" y="${T + ch}" width="${cw}" height="3" rx="1.5"/>`;   // a prateleira (item 214)
  its.forEach((it, i) => {
    const x = L + slot * i + (slot - bw) / 2; let acc = 0;
    s += `<g${pick && i === sel ? ' class="on"' : it.today ? ` class="today"${lite ? ' data-lite' : ''}` : few(it) ? ' class="few"' : ''}>`;
    for (const [k, cls] of series) {
      const v = it[k] || 0, y = T + ch - ch * (acc + v) / max; acc += v;
      if (v > 0) s += `<rect class="${cls}" x="${f1(x)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(ch * v / max)}" rx="${f1(Math.min(3, bw / 3))}"/>`;
    }
    if ((it.today || zero(it)) && series.every(([k]) => !(it[k] > 0))) s += `<rect class="${series[0][1]}" x="${f1(x)}" y="${T + ch - 3}" width="${f1(bw)}" height="3" rx="1.5"/>`;   // hoje sem número, ou noite com 0 despertares: o traço no chão marca a coluna
    s += '</g>';
    if (i === sel && !pick) s += selBox(x, bw, ch);
    if (dates) s += label(x + bw / 2, H, its, i, week, i === sel);
    s += hit(i, L + slot * i, slot, H, pick);
  });
  if (avg) { const y = f1(T + ch - ch * avg / max); s += `<line class="tavg" x1="${L}" x2="${VW - R}" y1="${y}" y2="${y}"/>`; }
  return s + '</svg>';
}
// A noite: uma faixa da hora de dormir até a de acordar, com os despertares marcados (no dia a dia).
function band({ its, sel, week }) {
  const H = 160, cw = VW - L - R, ch = H - T - B, n = its.length, slot = cw / n, bw = Math.max(3, Math.min(14, slot * .55));
  const vals = its.flatMap(it => it.bed !== null && it.wake !== null ? [it.bed / HOUR, 24 + it.wake / HOUR] : []);
  const y0 = vals.length ? Math.min(18, Math.floor(Math.min(...vals) / 3) * 3) : 18;
  const y1 = vals.length ? Math.max(33, Math.ceil(Math.max(...vals) / 3) * 3) : 33;
  const Y = hh => T + ch * (hh - y0) / (y1 - y0);
  let s = `<svg class="trc" viewBox="0 0 ${VW} ${H}" role="img" aria-label="Da hora de dormir até a de acordar">`;
  for (let hh = y0; hh <= y1; hh += 3) s += `<line class="gl" x1="${L}" x2="${VW - R}" y1="${f1(Y(hh))}" y2="${f1(Y(hh))}"/><text x="${L - 5}" y="${f1(Y(hh) + 3)}" text-anchor="end">${hh % 24}h</text>`;
  its.forEach((it, i) => {
    const x = L + slot * i + (slot - bw) / 2;
    if (it.bed !== null && it.wake !== null) {
      const a = Y(it.bed / HOUR), b = Y(24 + it.wake / HOUR), wk = week ? [] : it.wk;
      s += `<g${it.today ? ' class="today"' : it.nFew ? ' class="few"' : ''}><rect class="tb-night" x="${f1(x)}" y="${f1(a)}" width="${f1(bw)}" height="${f1(Math.max(1, b - a))}" rx="${f1(bw / 2)}"/>`;
      if (bw >= 6) for (const t of wk) s += `<circle class="tb-dot" cx="${f1(x + bw / 2)}" cy="${f1(Y(t / HOUR))}" r="1.8"/>`;
      s += '</g>';
    } else if (it.today) s += `<g class="today"><rect class="tb-night" x="${f1(x)}" y="${f1(T + ch - 3)}" width="${f1(bw)}" height="3" rx="1.5"/></g>`;
    if (i === sel) s += selBox(x, bw, ch);
    s += label(x + bw / 2, H, its, i, week, i === sel);
    s += hit(i, L + slot * i, slot, H);
  });
  return s + '</svg>';
}

/* ---------- textos ---------- */
// Os do botão i da guia Sono. Sono, Despertares, A noite e Sonecas: aprovados palavra por palavra pelo
// Patrick em 13/11 (item 65), no lugar dos que citavam 18h e 6h; o nome e os horários mudam com o bebê
// (de: "da Marina"; c: a noite de hoje, noite.js). Maior sono seguido: o de antes (item 58).
function defs(k, de, c) {
  const s = c.start + 'h', e = c.end + 'h';
  de = esc(de);
  return {
    sono: 'Todo o sono de cada dia, das 0h às 24h, com a parte da noite e a das sonecas separadas. Um sono que passa da meia-noite é dividido entre os dois dias. O dia de hoje conta até agora.',
    desp: `Despertar é acordar e voltar a dormir durante a noite ${de} (${s} às ${e}), depois do primeiro sono. Acordar de uma soneca não conta.`,
    faixa: `A família escolhe o começo e o fim da noite de cada bebê. A ${de} vai das ${s} às ${e}. Para mudar, toque em Noite do bebê, na aba Família.`,
    long: '<b>Vale qualquer sono</b>, da noite ou soneca. Quase sempre é o da noite. Conta no dia em que a noite começa.',
    naps: `Soneca é cada sono fora da noite ${de}, entre ${e} e ${s}.`,
  }[k];
}
const NIGHT_KEYS = ['faixa', 'long'];
function lightText(k, week) {
  if (NIGHT_KEYS.includes(k)) {
    const what = week ? 'uma semana com menos de 4 noites anotadas do começo ao fim' : 'uma noite em que o sono não foi anotado do começo ao fim';
    return 'A barra mais clara é ' + what + '. O número pode não mostrar a noite inteira.';
  }
  return 'A barra mais clara é ' + (week ? 'uma semana com menos de 4 dias anotados' : 'um dia com poucos registros') + '. O número pode ser menor do que o que aconteceu, porque nem tudo foi anotado.';
}
const infoBtn = (k, open) => `<button class="tri" data-tinfo="${k}" aria-expanded="${open}" aria-label="O que este gráfico mostra">i</button>`;
const infoBox = (k, cls, week, night) => k === 'desp' ? `<div class="trib" role="note"><div><p>${defs(k, night.de, night.c)}</p></div></div>`
  : `<div class="trib" role="note"><svg viewBox="0 0 44 36" aria-hidden="true"><rect class="${cls}" x="6" y="6" width="12" height="28" rx="3"/><rect class="${cls} fewr" x="26" y="18" width="12" height="16" rx="3"/></svg>`
  + `<div><p>${defs(k, night.de, night.c)}</p>${k === 'naps' ? '<p>Se o bebê acorda e volta a dormir logo, registramos o despertar, mas contamos como uma grande soneca. A janela de sono começa quando ela termina.</p>' : ''}<p>${lightText(k, week)}</p></div></div>`;
const read = (d, n, x = '', few = '') => `<div class="trd" aria-live="polite"><span class="td">${d}</span><b>${n}</b>${x ? `<span class="tx">${x}</span>` : ''}${few ? `<span class="tf">${few}</span>` : ''}</div>`;
const fewDay = (it, week) => it.sFew ? 'Poucos registros' + (week ? ` (${it.ok} de ${it.n} ${it.n === 1 ? 'dia' : 'dias'})` : '') + ': o número pode não ser fiel.' : '';
const fewNight = (it, week) => it.nFew ? (week ? `Poucas noites anotadas do começo ao fim (${it.okN} de ${it.n})` : 'Noite não anotada do começo ao fim') + ': o número pode não ser fiel.' : '';

// Cartões Sono por dia, Sonecas e Despertares (item 196, aprovados em 19/12): à esquerda a média da tela, sempre; à
// direita o dia (ou a semana) tocado no gráfico do próprio cartão. Abrem sem nenhum, e tocar de novo desfaz.
function picked(t, key, its, week) {
  if (t[key] >= its.length) t[key] = null;
  const sel = t[key] ?? null, cur = sel === null ? null : its[sel];
  return { sel, cur, when: !cur ? '' : cur.today ? 'hoje, até agora' : week ? rangeTitle(cur.d, cur.e) : dLong(cur.d) };
}
const col = (d, n, lines, cls = '') => `<div><span class="td">${d}</span><b${cls}>${n}</b>${lines.map(x => `<span class="tx">${x}</span>`).join('')}</div>`;
function pairBox(left, right, cur, week) {
  const few = cur && !cur.today ? fewDay(cur, week) : '';
  return `<div class="trd" aria-live="polite"><div class="trpair tpick">${left}${right}</div>${few ? `<span class="tf">${few}</span>` : ''}</div>`;
}
// "13h 20min" (texto aprovado; o dur() do app escreve "13h20").
const hmin = ms => { const m = Math.round(ms / 60000); return m < 60 ? m + 'min' : Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'min'; };

function sleepCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'ssel', its, week), avg = its.avg;
  const box = (d, x, cls) => col(d, hmin(x.total), [hmin(x.dayNight) + ' noite', hmin(x.dayNap) + ' sonecas'], cls);
  const left = avg.total === null ? col('média por dia', '—', []) : box('média por dia', avg);
  const max = niceMax(Math.max(...its.map(x => x.total / HOUR)), 6);
  return card('sono', 'Sono por dia', 'tb-night', pairBox(left, cur ? box(when, cur, ' class="sel"') : '', cur, week)
    + bars({ its: its.map(x => ({ ...x, dayNight: x.dayNight / HOUR, dayNap: x.dayNap / HOUR })), series: [['dayNight', 'tb-night'], ['dayNap', 'tb-nap']], max, step: 6, fmt: v => v + 'h', sel, week, h: 120, name: 'Horas de sono por dia, noite e sonecas', few: x => x.sFew, pick: 'ssel', avg: avg.total === null ? null : avg.total / HOUR })
    + '<div class="trl"><span><i class="tb-night"></i>noite</span><span><i class="tb-nap"></i>sonecas</span></div>', CAPI_ZZ);
}

function napsCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'nsel', its, week), { naps: avg, napEach } = its.avg;
  const count = n => n + (n === '1' || n === '1,0' ? ' soneca' : ' sonecas');
  const each = ms => ms ? [dur(ms) + ' cada'] : [];
  const left = col('média por dia', avg === null ? '—' : count(oneDec(avg)), each(napEach));
  const right = cur ? col(when, count(week ? dec(cur.naps) : String(cur.naps)), each(cur.napEach), ' class="sel"') : '';
  return card('naps', 'Sonecas', 'tb-nap', pairBox(left, right, cur, week)
    + bars({ its, series: [['naps', 'tb-nap']], max: niceMax(Math.max(...its.map(x => x.naps)), 2), step: 2, fmt: String, sel, week, name: 'Sonecas por dia', few: x => x.sFew, pick: 'nsel', avg }));
}

const oneDec = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Sem barra clara nem aviso: noite anotada pela metade conta como as outras (regra de 19/12).
function wakesCard({ t, its, week, card }) {
  const { sel, cur } = picked(t, 'dsel', its, week), { desp: avg, awakeEach } = its.avg;
  const lines = (n, ms) => [n === '1' || n === '1,0' ? 'despertar' : 'despertares', ...(ms ? [dur(ms) + ' acordado,', 'em média'] : [])];
  const box = (d, n, ms, cls) => n === null ? col(d, '—', [], cls) : col(d, n, lines(n, ms), cls);
  const left = box('média por noite', avg === null ? null : oneDec(avg), awakeEach);
  const right = cur ? box(week ? rangeTitle(cur.d, cur.e) : nightName(cur.d), !cur.hasNight ? null : week ? dec(cur.desp) : String(cur.desp), cur.awakeEach, ' class="selw"') : '';
  const max = niceMax(Math.max(...its.map(x => x.desp)), 2);
  return card('desp', 'Despertares à noite', 'tb-wake', pairBox(left, right, null, week)
    + bars({ its, series: [['desp', 'tb-wake']], max, step: max > 4 ? 2 : 1, fmt: String, sel, week, name: 'Despertares à noite', few: () => false, pick: 'dsel', avg, zero: x => x.hasNight }));
}

// RASCUNHO item 146. Ninando, colo e berço. Dia de calendário (0h às 24h), como o Sono por dia: as partes do
// sono somam o mesmo total; o ninando fica à parte.
function placeRows(days, evs, now) {
  const { out, open } = sleepIntervals(evs);
  const sleeps = withOpen(out.filter(([x, y]) => y - x <= LONG_SLEEP), open, now);
  const bySleep = new Map(evs.filter(e => e.kind === 'sleep').map(e => [e.t, e]));
  const parts = sleeps.flatMap(([x, y]) => placeParts(bySleep.get(x), x, y));
  const lulls = lullsOf(evs, now).map(l => [l.start, l.end]);
  return days.map(d => {
    const d1 = addDays(d, 1), cut = parts.map(([p, a, b]) => [p, Math.max(a, d), Math.min(b, d1)]).filter(([, a, b]) => b > a);
    const colo = placeSum(cut, 'colo'), berco = placeSum(cut, 'berco');
    return { d, colo, berco, sem: placeSum(cut, 'sem'), ninar: clip(lulls, d), marked: colo + berco > 0, slept: cut.length > 0 };
  });
}
function placeAvg(rows) {
  const marked = rows.filter(r => r.marked), base = marked.length ? marked : rows.filter(r => r.slept), lulled = rows.filter(r => r.ninar);
  return { berco: mean(marked, r => r.berco), colo: mean(marked, r => r.colo), sem: mean(base, r => r.sem) || 0, ninar: mean(lulled, r => r.ninar) };
}
const PLACE_ROWS = [['ninar', 'ninando', 'tb-lull'], ['colo', 'colo', 'tb-lap'], ['berco', 'berço', 'tb-crib'], ['sem', 'não anotado', 'tb-nowhere']];
function placeCol(when, x, cls = '', keys = null) {
  const lines = PLACE_ROWS.filter(([k]) => (!keys || keys.includes(k)) && (k !== 'sem' || (x?.sem > 0 && x.marked !== false))).map(([k, n, c]) =>
    `<span class="plr"><i class="${c}"></i><b${cls}>${x && x[k] !== null && (k === 'sem' || x[k] > 0 || k === 'ninar' || x.marked !== false) ? hmin(x[k]) : '—'}</b>${cls ? '' : ' ' + n}</span>`);
  return `<div><span class="td">${when}</span>${lines.join('')}</div>`;
}
function placeCard({ t, win, its, week, card, evs, now }) {
  const rows = placeRows(win.days, evs, now), t0 = startOfDay(now);
  const data = week ? win.weeks.map(w => { const ds = rows.filter(r => r.d >= w.a && r.d <= w.e && r.d !== t0), a = placeAvg(ds);
    return { d: w.a, e: w.e, berco: a.berco || 0, colo: a.colo || 0, sem: a.sem, ninar: a.ninar || 0, marked: ds.some(r => r.marked) }; })
    : rows.map(r => ({ ...r, today: r.d === t0 }));
  const { sel, cur, when } = picked(t, 'psel', data, week), avg = placeAvg(rows.filter(r => r.d !== t0));
  const show = cur && (cur.marked ? cur : { ...cur, berco: null, colo: null });
  const h = data.map(x => ({ ...x, colo: x.marked ? x.colo / HOUR : 0, berco: x.marked ? x.berco / HOUR : 0, sem: x.marked ? x.sem / HOUR : 0, ninar: x.ninar / MIN }));
  const places = data.some(x => x.marked), lulls = data.some(x => x.ninar);
  if (!places && !lulls) return '';
  const step = niceMax(Math.max(...h.map(x => x.ninar)), 60);
  const lullBars = bars({ its: h, series: [['ninar', 'tb-lull']], max: step, step, fmt: v => v ? v / 60 + 'h' : '0', sel, week, h: 64, name: 'Minutos ninando por dia', few: () => false, pick: 'psel' });
  const keys = places ? null : ['ninar'];
  return card('lugar', places ? 'Ninando, colo e berço' : 'Ninando', 'tb-night', `<div class="trd" aria-live="polite"><div class="trpair tpick">${placeCol('média por dia', avg, '', keys)}${cur ? placeCol(when, show, ' class="sel"', keys) : ''}</div></div>`
    + (places ? bars({ its: h, series: [['colo', 'tb-lap'], ['berco', 'tb-crib'], ['sem', 'tb-nowhere']], max: niceMax(Math.max(...h.map(x => x.colo + x.berco + x.sem)), 6), step: 6, fmt: v => v + 'h', sel, week, h: 112, name: 'Sono no colo e no berço por dia', few: () => false, pick: 'psel', dates: false }) : '')
    + lullBars, CAPI_ZZ);
}

/* ---------- Mamadas (item 59) ---------- */
// Os números de cada dia d da guia Mamadas. Cada mamada conta na hora em que começou. Dia de calendário
// (0h às 24h), dividido em noite e dia pela noite da família (noite.js). Hoje aparece, com o que já foi anotado
// (item 231), mas `today` o deixa fora das médias e de tudo que se decide pelos dias da tela.
// Intervalo: do começo de uma mamada ao começo da próxima (peito e mamadeira juntos); o de dia é o que
// começa entre o fim da noite e o começo da noite; o da noite, o que começa na noite que começa em d.
// Mamadeira sem `milk` (as antigas) conta como o padrão do bebê (babies.bottle_milk; "Leite + Fórmula"
// segue o que o app já põe numa mamadeira nova: leite materno). Sem número (minutos, ml), não soma.
const isBottle = e => e.src === 'bottle';
const MILK_DEF = { breast_milk: 'breast_milk', formula: 'formula', both: 'breast_milk' };
export function feedRows(days, evs, now, rule, milk) {
  const fs = evs.filter(e => e.kind === 'feed'), def = MILK_DEF[milk] || null, t0 = startOfDay(now);
  const gaps = fs.slice(0, -1).map((e, i) => ({ t: e.t, g: fs[i + 1].t - e.t }));
  const mlOf = e => +e.ml > 0 ? +e.ml : 0;
  return days.map(d => {
    const d1 = addDays(d, 1), any = evs.some(e => e.t >= d && e.t < d1);
    const { day0, w0, w1 } = bounds(rule, d), of = fs.filter(e => e.t >= d && e.t < d1);
    const bo = of.filter(isBottle), br = of.filter(e => !isBottle(e)), nDay = of.filter(e => e.t >= day0 && e.t < w0).length;
    const gDay = gaps.filter(x => x.t >= day0 && x.t < w0).map(x => x.g), gNight = gaps.filter(x => x.t >= w0 && x.t < w1).map(x => x.g);
    const ml = sum(bo, mlOf), nMl = bo.filter(mlOf).length;
    return { d, any, today: d >= t0, n: of.length, nBr: br.length, nBo: bo.length, nDay, nNight: of.length - nDay,
      minBr: sum(br, e => ((+e.left_min || 0) + (+e.right_min || 0)) * MIN),
      ml, nMl, mlEach: nMl ? ml / nMl : 0,
      mlMat: sum(bo.filter(e => (e.milk || def) === 'breast_milk'), mlOf), mlFor: sum(bo.filter(e => (e.milk || def) === 'formula'), mlOf),
      left: br.filter(e => e.side === 'left' || e.side === 'both').length, right: br.filter(e => e.side === 'right' || e.side === 'both').length,
      gDay, gNight, ivDay: mean(gDay, x => x) || 0, ivNight: gNight.length ? Math.max(...gNight) : 0 };
  });
}
const FEED_SUM = ['n', 'nBr', 'nBo', 'nDay', 'nNight', 'minBr', 'ml', 'mlMat', 'mlFor', 'left', 'right'];
function feedItems(win, rows) {
  if (!win.weeks) return rows;
  return win.weeks.map(w => {
    const ds = rows.filter(r => r.d >= w.a && r.d <= w.e), rec = ds.filter(r => r.any), o = { d: w.a, e: w.e, n: 0 };
    for (const k of FEED_SUM) o[k] = mean(rec, r => r[k]) || 0;
    const nMl = sum(rec, r => r.nMl);
    o.mlEach = nMl ? sum(rec, r => r.ml) / nMl : 0;
    o.ivDay = mean(rec.flatMap(r => r.gDay), x => x) || 0;
    o.ivNight = mean(rec.filter(r => r.gNight.length), r => r.ivNight) || 0;
    return o;
  });
}
// O i de 3 cartões das mamadas (item 149; texto A aprovado por Patrick em 09/12): título e uma frase, sem
// interruptor. Os outros cartões de mamadas não têm i.
const MAM_I = {
  'm-ml': 'ml de mamadeira anotados por dia.',
  'm-mle': 'Média de ml por mamadeira anotada.',
  'm-int': 'Do começo de uma mamada ao começo da próxima.',
};
const miBox = (k, title) => `<div class="trib"><div><b>${title}</b><p>${MAM_I[k]}</p></div></div>`;
const unit = (n, one, many) => (n === 1 ? one : many);

function mamCards({ t, win, evs, now, rule, milk }) {
  const week = t.mode === 'w', rows = feedRows(win.days, evs, now, rule, milk), past = rows.filter(r => !r.today);
  if (!past.some(r => r.n)) return '<div class="empty">Nada anotado nestes dias.</div>';
  const has = k => past.some(r => r[k]);
  const br = has('nBr'), bo = has('nBo'), both = br && bo, split = has('mlMat') && has('mlFor');
  const its = feedItems(win, rows);
  if (t.sel == null || t.sel >= its.length) t.sel = its.length - 1 - (its.at(-1).today && its.length > 1 ? 1 : 0);
  const cur = its[t.sel], sel = t.sel;
  const lab = week ? rangeTitle(cur.d, cur.e) : cur.today ? 'hoje, até agora' : dLong(cur.d), per = lab + (week ? ' · média por dia' : '');
  const num = v => week ? dec(v) : String(Math.round(v));
  const none = () => false;
  const chart = (series, key, max, step, fmt, name, h = 96, list = its) => bars({ its: list, series, max, step, fmt, sel, week, h, name, few: none, lite: true });
  const card = (k, title, body) => { const i = k in MAM_I; return `<section class="card trk"><h3>${title}${i ? infoBtn(k, t.info === k) : ''}</h3>${i && t.info === k ? miBox(k, title) : ''}${body}</section>`; };
  const leg = (...x) => '<div class="trl">' + x.map(([c, n]) => `<span><i class="${c}"></i>${n}</span>`).join('') + '</div>';
  const top = k => Math.max(...its.map(k));
  let h = '';
  // Mamadas
  const nTot = cur.nBr + cur.nBo, nn = week ? dec(cur.n) : String(cur.n), nMax = niceMax(top(x => x.n), 4);
  h += card('m-cnt', 'Mamadas', read(per, nn + ' ' + unit(nn, 'mamada', 'mamadas'), both ? `${num(cur.nBr)} no peito · ${num(cur.nBo)} na mamadeira` : `${num(cur.nNight)} à noite · ${num(cur.nDay)} de dia`)
    + chart(both ? [['nBr', 'tb-feed'], ['nBo', 'tb-feed2']] : [['nNight', 'tb-feed'], ['nDay', 'tb-feed2']], 0, nMax, nMax > 8 ? 4 : 2, String, 'Mamadas por dia', 120)
    + (both ? leg(['tb-feed', 'peito'], ['tb-feed2', 'mamadeira']) : leg(['tb-feed', 'à noite'], ['tb-feed2', 'de dia'])));
  // Tempo no peito
  if (has('minBr')) {
    const mx = niceMax(top(x => x.minBr / MIN), 60);
    h += card('m-min', 'Tempo no peito', read(per, cur.minBr ? dur(cur.minBr) : '—')
      + chart([['min', 'tb-feed']], 0, mx, mx > 120 ? 60 : 30, String, 'Minutos no peito por dia', 96, its.map(x => ({ ...x, min: x.minBr / MIN }))));
  }
  // Mamadeira (ml)
  if (has('ml')) {
    const mx = niceMax(top(x => x.ml), 100);
    h += card('m-ml', 'Mamadeira (ml)', read(per, cur.ml ? Math.round(cur.ml) + ' ml' : '—', split ? `${Math.round(cur.mlMat)} ml de leite materno · ${Math.round(cur.mlFor)} ml de fórmula` : '')
      + chart(split ? [['mlMat', 'tb-feed'], ['mlFor', 'tb-feed2']] : [['ml', 'tb-feed2']], 0, mx, mx > 400 ? 200 : 100, String, 'ml de mamadeira por dia')
      + (split ? leg(['tb-feed', 'leite materno'], ['tb-feed2', 'fórmula']) : ''));
    // ml por mamadeira
    const my = niceMax(top(x => x.mlEach), 50);
    h += card('m-mle', 'ml por mamadeira', read(per, cur.mlEach ? Math.round(cur.mlEach) + ' ml' : '—')
      + chart([['mlEach', 'tb-feed2']], 0, my, 50, String, 'ml por mamadeira'));
  }
  // Intervalo entre mamadas
  const hr = k => its.map(x => ({ ...x, [k]: x[k] / HOUR })), mi = niceMax(top(x => x.ivDay / HOUR), 2), mn = niceMax(top(x => x.ivNight / HOUR), 2);
  h += card('m-int', 'Intervalo entre mamadas', read(week ? lab + ' · em média' : lab, cur.ivDay ? dur(cur.ivDay) : '—', cur.ivNight ? 'maior da noite: ' + dur(cur.ivNight) : '')
    + leg(['tb-feed2', 'de dia, em média']) + chart([['ivDay', 'tb-feed2']], 0, mi, mi > 4 ? 2 : 1, v => v + 'h', 'Intervalo de dia entre mamadas', 96, hr('ivDay'))
    + leg(['tb-feed', 'maior da noite']) + chart([['ivNight', 'tb-feed']], 0, mn, mn > 4 ? 2 : 1, v => v + 'h', 'Maior intervalo da noite', 96, hr('ivNight')));
  // Lado do peito
  if (has('left') || has('right')) {
    const mx = niceMax(top(x => x.left + x.right), 4);
    h += card('m-lado', 'Lado do peito', `<div class="trd" aria-live="polite"><span class="td">${per}</span><div class="trpair"><div><b>${num(cur.left)}</b><span class="tx">esquerdo</span></div><div><b>${num(cur.right)}</b><span class="tx">direito</span></div></div></div>`
      + chart([['left', 'tb-feed'], ['right', 'tb-feed2']], 0, mx, mx > 8 ? 4 : 2, String, 'Mamadas por lado do peito', 96)
      + leg(['tb-feed', 'esquerdo'], ['tb-feed2', 'direito']));
  }
  return h;
}

/* ---------- Fraldas (item 59) ---------- */
// Cada fralda conta no dia em que foi trocada (0h às 24h). Hoje aparece, fora das médias (item 231). Alerta marrom:
// poo_alert; é uma contagem de vezes, não uma média, então hoje entra no total e o número bate com as marcas.
export function diaperRows(days, evs, now) {
  const ds = evs.filter(e => e.kind === 'diaper'), t0 = startOfDay(now);
  return days.map(d => {
    const d1 = addDays(d, 1), any = evs.some(e => e.t >= d && e.t < d1);
    const of = ds.filter(e => e.t >= d && e.t < d1);
    const both = of.filter(e => e.pee && e.poo).length, pee = of.filter(e => e.pee && !e.poo).length, poo = of.filter(e => e.poo && !e.pee).length;
    return { d, any, today: d >= t0, n: pee + poo + both, pee, poo, both, withPoo: poo + both, alert: of.filter(e => e.poo_alert).length };
  });
}
// Semana: média por dia, menos o alerta marrom, que é a contagem da semana.
function diaperItems(win, rows) {
  if (!win.weeks) return rows;
  return win.weeks.map(w => {
    const ds = rows.filter(r => r.d >= w.a && r.d <= w.e), rec = ds.filter(r => r.any), o = { d: w.a, e: w.e };
    for (const k of ['n', 'pee', 'poo', 'both', 'withPoo']) o[k] = mean(rec, r => r[k]) || 0;
    o.alert = sum(ds, r => r.alert);
    return o;
  });
}
// As colunas do alerta marrom: uma marca nos dias (ou semanas) em que houve; com mais de um, o número.
function marks({ its, sel, week }) {
  const H = 56, cw = VW - L - R, n = its.length, slot = cw / n, bw = Math.max(2, Math.min(22, slot * .66)), cy = 16;
  let s = `<svg class="trc" viewBox="0 0 ${VW} ${H}" role="img" aria-label="Dias com alerta marrom"><line class="gl" x1="${L}" x2="${VW - R}" y1="${cy}" y2="${cy}"/>`;
  its.forEach((it, i) => {
    const x = L + slot * i + slot / 2;
    const hj = it.today ? ' hj' : '';   // hoje, mais claro: o dia ainda não terminou
    if (it.alert) s += `<circle class="amark${hj}" cx="${f1(x)}" cy="${cy}" r="${f1(Math.min(8, slot * .44))}"/>` + (it.alert > 1 ? `<text class="anum${hj}" x="${f1(x)}" y="${cy + 3}" text-anchor="middle">${it.alert}</text>` : '');
    if (i === sel) s += `<rect class="trsel" x="${f1(x - bw / 2 - 2)}" y="3" width="${f1(bw + 4)}" height="26" rx="4"/>`;
    s += label(x, H, its, i, week, i === sel);
    s += hit(i, L + slot * i, slot, H);
  });
  return s + '</svg>';
}
function diaperCards({ t, win, evs, now }) {
  const week = t.mode === 'w', rows = diaperRows(win.days, evs, now), past = rows.filter(r => !r.today);
  if (!past.some(r => r.n)) return '<div class="empty">Nada anotado nestes dias.</div>';
  const its = diaperItems(win, rows);
  if (t.sel == null || t.sel >= its.length) t.sel = its.length - 1 - (its.at(-1).today && its.length > 1 ? 1 : 0);
  const cur = its[t.sel], sel = t.sel, per = week ? rangeTitle(cur.d, cur.e) + ' · média por dia' : cur.today ? 'hoje, até agora' : dLong(cur.d);
  const num = v => week ? dec(v) : String(v);
  const card = (title, body, cls = '', ico = '') => `<section class="card trk${cls}"><h3>${ico}${title}</h3>${body}</section>`;
  const leg = (...x) => '<div class="trl">' + x.map(([c, n]) => `<span><i class="${c}"></i>${n}</span>`).join('') + '</div>';
  const chart = (series, max, name, h) => bars({ its, series, max, step: max > 8 ? 4 : 2, fmt: String, sel, week, h, name, few: () => false, lite: true });
  const nn = num(cur.n);
  let h = card('Fraldas', read(per, nn + (nn === '1' ? ' fralda' : ' fraldas'), `${num(cur.pee)} só xixi · ${num(cur.poo)} só cocô · ${num(cur.both)} xixi e cocô`)
    + chart([['poo', 'tb-poo'], ['both', 'tb-both'], ['pee', 'tb-pee']], niceMax(Math.max(...its.map(x => x.n)), 4), 'Fraldas por dia', 120)
    + leg(['tb-pee', 'só xixi'], ['tb-poo', 'só cocô'], ['tb-both', 'xixi e cocô']));
  h += card('Cocô', read(per, num(cur.withPoo) + ' com cocô')
    + chart([['withPoo', 'tb-poo']], niceMax(Math.max(...its.map(x => x.withPoo)), 4), 'Fraldas com cocô por dia', 96));
  // Só aparece se houve algum nos dias da tela.
  const total = sum(rows, r => r.alert);
  if (total) h += card('Alerta marrom', `<div class="aread"><b>${total}</b><span>${total === 1 ? 'vez' : 'vezes'}</span></div>` + marks({ its, sel, week }), ' alerta', ICON.siren);
  return h;
}

/* ---------- Tarefas (item 59) ---------- */
// Um cartão por tarefa programada; cada quadrado é um dia. Hoje entra com contorno tracejado (item 231), só na
// janela mais recente. Cheio: feita; várias vezes por dia,
// o tom acompanha a parte feita; vazio: não marcada ("Hoje não" também, que fica só no celular); ponto: dia sem
// a tarefa programada (antes de ela ser criada). "Quando precisar" não é programada e não tem cartão.
export const taskCards = routines => routines.filter(r => r.schedule !== 'need');
export function taskDay(r, evs, d) {
  const made = startOfDay(Date.parse(r.created_at) || 0);
  if (d < made) return null;
  // A pomada na troca de fralda não tem número de vezes: feita se houve alguma no dia.
  const slots = r.schedule === 'diaper' ? [{ e: evs.some(e => e.kind === r.kind && !e.loose && e.t >= d && e.t < addDays(d, 1)) }] : daySlots(r, evs, d);
  return slots.length ? { done: slots.filter(x => x.e).length, of: slots.length } : null;
}
// A segunda-feira da primeira das 12 semanas; a última é a semana de `end`.
const tarStart = end => addDays(end, -((new Date(end).getDay() + 6) % 7) - 7 * (WEEKS - 1));
function taskCardsHtml({ t, evs, routines, start, end, today }) {
  const week = t.mode === 'w';
  // Dia a dia: 14 dias até ontem, mais hoje. Semana a semana: uma fileira por semana, de segunda a domingo; o que ainda
  // não chegou fica em branco. Na segunda-feira, hoje abre uma 13ª fileira, para nenhum dia sumir entre as janelas.
  const days = [];
  for (let d = start; d <= end || (week && days.length % 7); d = addDays(d, 1)) days.push(d);
  const head = week ? '<span></span>' + ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(x => `<span aria-hidden="true">${x}</span>`).join('') : '';
  const cell = r => d => {
    if (d > end) return '<span></span>';
    const x = taskDay(r, evs, d), p = x ? x.done / x.of : 0;
    const cls = !x ? 'off' : p === 1 ? 'full' : p ? 'part' : 'none';
    const now = d === today, say = (now ? 'hoje, até agora' : dLong(d)) + ': ' + (!x ? 'sem a tarefa' : !x.done ? 'não marcada' : x.of === 1 ? 'feita' : x.done + ' de ' + x.of);
    return `<i class="${cls}${now ? ' now' : ''}" role="img" aria-label="${say}"${cls === 'part' ? ` style="--p:${Math.round(p * 100)}%"` : ''}></i>`;
  };
  // O i: título e uma frase (texto aprovado por Patrick em 09/12), como nas Mamadas.
  const why = (r, name) => `<div class="trib"><div><b>${name}</b><p>Cada quadrado é um dia. ${(r.schedule === 'count' ? r.per_day : (r.times || []).length) > 1
    ? 'Quanto mais forte a cor, mais vezes a tarefa foi marcada.' : 'Pintado quando a tarefa foi marcada.'}</p></div></div>`;
  const grid = r => !week ? days.map(cell(r)).join('')
    : head + days.map((d, i) => (i % 7 ? '' : `<span class="wk">${new Date(d).getDate()} ${MESES[new Date(d).getMonth()]}</span>`) + cell(r)(d)).join('');
  return taskCards(routines).map(r => {
    const k = 'tar-' + r.id, name = esc(r.kind === 'care' ? r.name : r.label);
    return `<section class="card trk"><h3>${name}${infoBtn(k, t.info === k)}</h3>${t.info === k ? why(r, name) : ''}<div class="tkg ${week ? 'w' : 'd'}"${week || days.length === DAY_SPAN ? '' : ` style="--n:${days.length}"`}>${grid(r)}</div></section>`;
  }).join('')
    + '<div class="trl tkl"><span><i class="full"></i>feita</span><span><i class="part" style="--p:50%"></i>em parte</span><span><i class="none"></i>não marcada</span><span><i class="off"></i>sem a tarefa</span>' + (t.off ? '' : '<span><i class="none now"></i>hoje</span>') + '</div>';
}

const TABS = [['sono', 'Sono', '--c-sleep'], ['mam', 'Mamadas', '--c-feed'], ['fr', 'Fraldas', '--c-diaper'], ['ord', 'Ordenha', '--c-pump'], ['tar', 'Tarefas', '--c-care']];
const SUBJ = { mam: 'mamadas', fr: 'fraldas', ord: 'ordenha' };

// t: o estado da tela ({ tab, mode, off, sel, ssel, nsel, dsel, info }); o app guarda e troca.
// who: "Helena · 3 meses"; chips: os bebês da família, quando há mais de um.
// rule: a regra de cada dia (nightRule, noite.js); night: { de: "da Marina", c: a noite de hoje } para os textos do i.
export function trendsHtml({ t, evs, now, first, pump, milk = null, routines = [], who, chips = '', loading = '', rule = OLD_RULE, night = { de: 'do bebê', c: { start: 18, end: 6 } } }) {
  const tabs = TABS.filter(([k]) => (k !== 'ord' || pump) && (k !== 'tar' || taskCards(routines).length));
  if (!tabs.some(([k]) => k === t.tab)) t.tab = 'sono';
  let h = `<header class="trh"><h2>${CAPI}Tendências</h2>${who ? `<span>${esc(who)}</span>` : ''}</header>${chips}`;
  // As guias e, na guia Sono, "Dia a dia | Semana a semana" ficam presas no alto juntas (.trs).
  h += `<div class="trs"><div class="trt" role="tablist" aria-label="Assunto">${tabs.map(([k, name, c]) => `<button role="tab" data-ttab="${k}" aria-selected="${t.tab === k}"><i style="background:var(${c})"></i>${name}</button>`).join('')}</div>`;
  const arm = x => `<div class="arm">${x}</div>`;   // item 214
  if (t.tab === 'ord')
    return h + '</div>' + arm(`<section class="card trb">${CAPI_HAT}<h3>Em construção</h3><p>Os gráficos de ${SUBJ[t.tab]} chegam numa próxima versão. Por enquanto, Tendências mostra o sono.</p></section>`);
  const week = t.mode === 'w';
  h += `<div class="seg2" role="group" aria-label="Visão"><button data-tmode="d" class="${week ? '' : 'on'}" aria-pressed="${!week}">Dia a dia</button><button data-tmode="w" class="${week ? 'on' : ''}" aria-pressed="${week}">Semana a semana</button></div>`;
  // Ainda sem dias anotados que bastem para ver alguma mudança.
  const today = startOfDay(now), done = new Set(evs.filter(e => e.t < today).map(e => startOfDay(e.t)));
  if (done.size < EMPTY_DAYS || addDays(today, -1) < first)
    return h + '</div>' + arm(`<section class="card tre">${CAPI_ZZ}<h3>Os gráficos aparecem aqui</h3><p>Depois de alguns dias com sono, mamadas e fraldas anotados, dá para ver como a rotina vai mudando, dia a dia e semana a semana.</p></section>`);
  const win = trendWindow(t.mode, t.off, now, first);
  // Tarefas: os 14 dias (ou 12 semanas) se contam até ontem; a janela mais recente vai até hoje.
  const end = week ? addDays(today, -1 - 7 * WEEKS * t.off) : Math.min(win.z, addDays(today, -1)), last = t.off ? end : today;
  if (t.tab === 'tar') { win.z = last; win.a = week ? tarStart(end) : addDays(end, 1 - DAY_SPAN); }
  h += `<div class="trr"><button class="arr" data-tnav="-1" aria-label="${week ? 'Semanas anteriores' : 'Dias anteriores'}"${win.canBack ? '' : ' disabled'}>‹</button>`
    + `<span>${rangeTitle(win.a, win.z)}</span><button class="arr" data-tnav="1" aria-label="${week ? 'Semanas seguintes' : 'Dias seguintes'}"${win.canFwd ? '' : ' disabled'}>›</button></div></div></div>`;
  if (loading) return h + arm(`<div class="empty">${loading}</div>`);
  if (t.tab === 'tar') return h + arm(taskCardsHtml({ t, evs, routines, start: win.a, end: last, today }));
  if (t.tab === 'mam') return h + arm(mamCards({ t, win, evs, now, rule, milk }));
  if (t.tab === 'fr') return h + arm(diaperCards({ t, win, evs, now }));
  const its = items(win, evs, now, rule);
  if (!its.length) return h + arm('<div class="empty">Nada anotado nestes dias.</div>');
  if (t.sel == null || t.sel >= its.length) t.sel = its.length - 1 - (its.at(-1).today && its.length > 1 ? 1 : 0);   // abre em ontem, não em hoje
  const cur = its[t.sel], sel = t.sel;
  const lab = week ? rangeTitle(cur.d, cur.e) : dLong(cur.d), per = week ? ' · média por dia' : '';
  const nlab = week ? rangeTitle(cur.d, cur.e) + ' · média por noite' : nightName(cur.d);
  const card = (k, title, cls, body, capi = '') => `<section class="card trk"><h3>${capi}${title}${infoBtn(k, t.info === k)}</h3>${t.info === k ? infoBox(k, cls, week, night) : ''}${body}</section>`;
  const sF = it => it.sFew, nF = it => it.nFew;
  const maxL = niceMax(Math.max(...its.map(x => x.longest / HOUR)), 2);
  const hrs = k => its.map(x => ({ ...x, [k]: x[k] / HOUR }));

  const top = h.length;
  h += sleepCard({ t, its, week, card });
  h += wakesCard({ t, its, week, card });
  h += card('faixa', 'A noite', 'tb-night', read(nlab.replace('média por noite', 'em média'),
      cur.bed !== null && cur.wake !== null ? clock(cur.bed) + ' a ' + clock(cur.wake) : '—', 'da hora de dormir até a de acordar', fewNight(cur, week))
    + band({ its, sel, week }) + `<div class="trl"><span><i class="tb-night"></i>dormindo</span>${week ? '' : '<span><i class="tb-dot"></i>despertar</span>'}</div>`);
  h += card('long', 'Maior sono seguido', 'tb-night', read(lab + per, cur.longest ? dur(cur.longest) : '—', 'o sono mais longo sem acordar', fewNight(cur, week))
    + bars({ its: hrs('longest'), series: [['longest', 'tb-night']], max: maxL, step: 2, fmt: v => v + 'h', sel, week, name: 'Maior sono seguido', few: nF }));
  h += napsCard({ t, its, week, card });
  h += placeCard({ t, win, its, week, card: (k, title, cls, body) => `<section class="card trk"><h3>${title}</h3>${body}</section>`, evs, now });
  return h.slice(0, top) + arm(h.slice(top));
}
