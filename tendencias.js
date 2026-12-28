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
//   Só hoje tem a barra mais clara. Dia ou noite anotado pela metade conta como os outros, sem aviso
//   (regra de 19/12; Patrick, 27/12).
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
const EMPTY_DAYS = 3;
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
  const joined = joinNaps(ivs, evs.filter(e => e.kind === 'feed').map(e => e.t), rule, now);   // o despertar no meio da soneca (item 111)
  return days.map(d => {
    const d1 = addDays(d, 1), { day0, w0, w1 } = bounds(rule, d);
    const naps = napsOf(joined, rule, d);
    const all = withOpen(ivs, open, now), day = clip(all, d), dayNap = clip(napsOf(all, rule, d), d);   // do dia de calendário, o que é soneca e o que é noite
    const n = nmap.get(d) || null, ns = n ? n.ns : [];
    const started = ivs.filter(([x]) => x >= day0 && x < bounds(rule, d1).day0);   // o dia e a noite que começa nele
    // A noite de d ainda está em curso: antes do fim dela, ou com o sono aberto que começou no dia.
    const running = now < w1 || (open !== null && now - open <= LONG_SLEEP && open >= day0 && open < bounds(rule, d1).day0);
    const last = ns.length ? ns.at(-1)[1] : null;
    return {
      d, any: evs.some(e => e.t >= d && e.t < d1),
      day, dayNap, dayNight: day - dayNap,
      nap: sum(naps, n => n.asleep), naps: naps.length,
      night: sum(ns, ([x, y]) => y - x), hasNight: ns.length > 0, running,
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
  const item = r => ({ ...r, total: r.day, napEach: r.naps ? r.nap / r.naps : 0, awakeEach: r.desp ? r.awake / r.desp : 0 });
  const t0 = startOfDay(now);
  // A média por dia da tela (cartões Sono por dia e Sonecas, item 196): os dias com registro, sem hoje; a duração da soneca é a média de todas elas.
  const past = rows.filter(r => r.d !== t0 && r.any), pn = sum(past, r => r.naps);
  const avg = { total: mean(past, r => r.day), dayNight: mean(past, r => r.dayNight), dayNap: mean(past, r => r.dayNap), naps: mean(past, r => r.naps), napEach: pn ? sum(past, r => r.nap) / pn : 0 };
  // Maior sono seguido (item 196): os dias com sono anotado; a noite ainda em curso fica fora.
  const done = r => r.longest && !r.running;
  avg.longest = mean(past.filter(done), r => r.longest);
  // Despertares (item 196): todas as noites com sono anotado entram, mesmo pela metade; só a de hoje fica fora.
  // O tempo acordado é a média de todos os despertares dessas noites.
  const nts = rows.filter(r => r.d !== t0 && r.hasNight), wn = sum(nts, r => r.desp);
  Object.assign(avg, { desp: mean(nts, r => r.desp), awakeEach: wn ? sum(nts, r => r.awake) / wn : 0 });
  // A noite (item 196): a hora de dormir e a de acordar das mesmas noites; a ainda em curso fica fora. bed conta
  // desde 0h do dia da noite e wake desde 0h do seguinte, então 23h50 e 0h10 dão 0h00, sem conta de relógio.
  const hours = (xs, k) => mean(xs.filter(r => r[k] !== null && !r.running), r => r[k]);
  Object.assign(avg, { bed: hours(nts, 'bed'), wake: hours(nts, 'wake') });
  if (!win.weeks) return Object.assign(rows.map(r => r.d === t0 ? { ...item(r), today: true } : item(r)), { avg });
  return Object.assign(win.weeks.map(w => {
    const ds = rows.filter(r => r.d >= w.a && r.d <= w.e), rec = ds.filter(r => r.any), nl = ds.filter(r => r.hasNight);
    const long = ds.filter(done);
    const naps = sum(rec, r => r.naps), wakeN = sum(nl, r => r.desp);
    return {
      d: w.a, e: w.e,
      night: mean(rec, r => r.night) || 0, nap: mean(rec, r => r.nap) || 0, dayNap: mean(rec, r => r.dayNap) || 0, dayNight: mean(rec, r => r.dayNight) || 0, total: mean(rec, r => r.day) || 0,
      naps: mean(rec, r => r.naps) || 0, napEach: naps ? sum(rec, r => r.nap) / naps : 0,
      desp: mean(nl, r => r.desp) || 0, hasNight: nl.length > 0, awakeEach: wakeN ? sum(nl, r => r.awake) / wakeN : 0,
      bed: hours(nl, 'bed'), wake: hours(nl, 'wake'),
      longest: mean(long, r => r.longest) || 0,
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
// Toda coluna leva a data. O mês vem embaixo do dia na primeira e quando muda (12 colunas de semana não
// cabem com "17/11" lado a lado a 375 px).
const label = (x, H, its, i, week, on) => {
  const d = tickDate(its[i], week), m = d.getMonth(), show = i === 0 || tickDate(its[i - 1], week).getMonth() !== m;
  return `<text x="${f1(x)}" y="${H - 14}" text-anchor="middle"${on ? ' class="on"' : ''}>${d.getDate()}</text>`
    + (its[i].today ? `<text x="${f1(x)}" y="${H - 4}" text-anchor="middle" class="mo">hoje</text>` : show ? `<text x="${f1(x)}" y="${H - 4}" text-anchor="middle" class="mo">${MESES[m]}</text>` : '');
};
const hit = (i, x, w, H, pick = '') => `<rect class="hit" ${pick ? `data-tin="${i}" data-k="${pick}"` : `data-ti="${i}"`} x="${f1(x)}" y="0" width="${f1(w)}" height="${H}"/>`;
// Barras, empilhadas quando há mais de uma série (a primeira embaixo).
// pick (item 196): o dia tocado vem em cor mais forte, sem a moldura, hoje só mais
// claro (item 231), e o toque avisa de qual cartão foi (pick é o campo de t que guarda o dia dele). avg: a linha da média.
// zero: diz as colunas em que 0 é um número anotado, e não falta, e ganham um tracinho na base.
function bars({ its, series, max, step, fmt, sel, week, h = 96, name, pick, avg = null, zero = () => false, dates = true }) {
  const H = dates ? h : h - B + 8, cw = VW - L - R, ch = H - T - (dates ? B : 8), n = its.length, slot = cw / n, bw = Math.max(2, Math.min(22, slot * .66));
  let s = `<svg class="trc" viewBox="0 0 ${VW} ${H}" role="img" aria-label="${esc(name)}">`;
  for (let g = 0; g <= max; g += step) { const y = T + ch - ch * g / max; s += `<line class="gl" x1="${L}" x2="${VW - R}" y1="${f1(y)}" y2="${f1(y)}"/><text x="${L - 5}" y="${f1(y + 3)}" text-anchor="end">${fmt(g)}</text>`; }
  s += `<rect class="shelf-line" x="${L}" y="${T + ch}" width="${cw}" height="3" rx="1.5"/>`;   // a prateleira (item 214)
  its.forEach((it, i) => {
    const x = L + slot * i + (slot - bw) / 2; let acc = 0;
    s += `<g${i === sel ? ' class="on"' : it.today ? ' class="today" data-lite' : ''}>`;
    for (const [k, cls] of series) {
      const v = it[k] || 0, y = T + ch - ch * (acc + v) / max; acc += v;
      if (v > 0) s += `<rect class="${cls}" x="${f1(x)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(ch * v / max)}" rx="${f1(Math.min(3, bw / 3))}"/>`;
    }
    if ((it.today || zero(it)) && series.every(([k]) => !(it[k] > 0))) s += `<rect class="${series[0][1]}" x="${f1(x)}" y="${T + ch - 3}" width="${f1(bw)}" height="3" rx="1.5"/>`;   // hoje sem número, ou noite com 0 despertares: o traço no chão marca a coluna
    s += '</g>';
    if (dates) s += label(x + bw / 2, H, its, i, week, i === sel);
    s += hit(i, L + slot * i, slot, H, pick);
  });
  if (avg) { const y = f1(T + ch - ch * avg / max); s += `<line class="tavg" x1="${L}" x2="${VW - R}" y1="${y}" y2="${y}"/>`; }
  return s + '</svg>';
}
// A noite: uma faixa da hora de dormir até a de acordar, com os despertares marcados (no dia a dia). A noite
// tocada vem em cor mais forte, sem a moldura; hoje, mais claro.
function band({ its, sel, week }) {
  const H = 160, cw = VW - L - R, ch = H - T - B, n = its.length, slot = cw / n, bw = Math.max(3, Math.min(14, slot * .55));
  const vals = its.flatMap(it => it.bed !== null && it.wake !== null ? [it.bed / HOUR, 24 + it.wake / HOUR] : []);
  const y0 = vals.length ? Math.min(18, Math.floor(Math.min(...vals) / 3) * 3) : 18;
  const y1 = vals.length ? Math.max(33, Math.ceil(Math.max(...vals) / 3) * 3) : 33;
  const Y = hh => T + ch * (hh - y0) / (y1 - y0);
  const mark = (it, i) => i === sel ? ' class="on"' : it.today ? ' class="today" data-lite' : '';
  let s = `<svg class="trc" viewBox="0 0 ${VW} ${H}" role="img" aria-label="Da hora de dormir até a de acordar">`;
  for (let hh = y0; hh <= y1; hh += 3) s += `<line class="gl" x1="${L}" x2="${VW - R}" y1="${f1(Y(hh))}" y2="${f1(Y(hh))}"/><text x="${L - 5}" y="${f1(Y(hh) + 3)}" text-anchor="end">${hh % 24}h</text>`;
  its.forEach((it, i) => {
    const x = L + slot * i + (slot - bw) / 2;
    if (it.bed !== null && it.wake !== null) {
      const a = Y(it.bed / HOUR), b = Y(24 + it.wake / HOUR), wk = week ? [] : it.wk;
      s += `<g${mark(it, i)}><rect class="tb-night" x="${f1(x)}" y="${f1(a)}" width="${f1(bw)}" height="${f1(Math.max(1, b - a))}" rx="${f1(bw / 2)}"/>`;
      if (bw >= 6) for (const t of wk) s += `<circle class="tb-dot" cx="${f1(x + bw / 2)}" cy="${f1(Y(t / HOUR))}" r="1.8"/>`;
      s += '</g>';
    } else if (it.today) s += `<g${mark(it, i)}><rect class="tb-night" x="${f1(x)}" y="${f1(T + ch - 3)}" width="${f1(bw)}" height="3" rx="1.5"/></g>`;
    s += label(x + bw / 2, H, its, i, week, i === sel);
    s += hit(i, L + slot * i, slot, H, 'asel');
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
    faixa: `A família escolhe o começo e o fim da noite de cada bebê. A ${de} vai das ${s} às ${e}. Para mudar, toque em Noite do bebê, na aba Time\u00a0&\u00a0Tarefas.`,
    long: '<b>Vale qualquer sono</b>, da noite ou soneca. Conta no dia em que a noite começa.',
    naps: `Soneca é cada sono fora da noite ${de}, entre ${e} e ${s}.`,
  }[k];
}
const infoBtn = (k, open) => `<button class="tri" data-tinfo="${k}" aria-expanded="${open}" aria-label="O que este gráfico mostra">i</button>`;
const infoBox = (k, night) => `<div class="trib" role="note"><div><p>${defs(k, night.de, night.c)}</p>${k === 'naps' ? '<p>Se o bebê acorda e volta a dormir logo, registramos o despertar, mas contamos como uma grande soneca. A janela de sono começa quando ela termina.</p>' : ''}</div></div>`;

// Cartões Sono por dia, Sonecas e Despertares (item 196, aprovados em 19/12): à esquerda a média da tela, sempre; à
// direita o dia (ou a semana) tocado no gráfico do próprio cartão. Abrem sem nenhum, e tocar de novo desfaz.
function picked(t, key, its, week) {
  if (t[key] >= its.length) t[key] = null;
  const sel = t[key] ?? null, cur = sel === null ? null : its[sel];
  return { sel, cur, when: !cur ? '' : cur.today ? 'hoje, até agora' : week ? rangeTitle(cur.d, cur.e) : dLong(cur.d) };
}
const col = (d, n, lines, cls = '') => `<div><span class="td">${d}</span><b${cls}>${n}</b>${lines.map(x => `<span class="tx">${x}</span>`).join('')}</div>`;
const pairBox = (left, right, cls = '') => `<div class="trd" aria-live="polite"><div class="trpair tpick${cls}">${left}${right}</div></div>`;
// "13h 20min" (texto aprovado; o dur() do app escreve "13h20").
const hmin = ms => { const m = Math.round(ms / 60000); return m < 60 ? m + 'min' : Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'min'; };

function sleepCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'ssel', its, week), avg = its.avg;
  const box = (d, x, cls) => col(d, hmin(x.total), [hmin(x.dayNight) + ' noite', hmin(x.dayNap) + ' sonecas'], cls);
  const left = avg.total === null ? col('média por dia', '—', []) : box('média por dia', avg);
  const max = niceMax(Math.max(...its.map(x => x.total / HOUR)), 6);
  return card('sono', 'Sono por dia', pairBox(left, cur ? box(when, cur, ' class="sel"') : '')
    + bars({ its: its.map(x => ({ ...x, dayNight: x.dayNight / HOUR, dayNap: x.dayNap / HOUR })), series: [['dayNight', 'tb-night'], ['dayNap', 'tb-nap']], max, step: 6, fmt: v => v + 'h', sel, week, h: 120, name: 'Horas de sono por dia, noite e sonecas', pick: 'ssel', avg: avg.total === null ? null : avg.total / HOUR })
    + '<div class="trl"><span><i class="tb-night"></i>noite</span><span><i class="tb-nap"></i>sonecas</span></div>', CAPI_ZZ);
}

function napsCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'nsel', its, week), { naps: avg, napEach } = its.avg;
  const count = n => n + (n === '1' || n === '1,0' ? ' soneca' : ' sonecas');
  const each = ms => ms ? [dur(ms) + ' cada'] : [];
  const left = col('média por dia', avg === null ? '—' : count(oneDec(avg)), each(napEach));
  const right = cur ? col(when, count(week ? dec(cur.naps) : String(cur.naps)), each(cur.napEach), ' class="sel"') : '';
  return card('naps', 'Sonecas', pairBox(left, right)
    + bars({ its, series: [['naps', 'tb-nap']], max: niceMax(Math.max(...its.map(x => x.naps)), 2), step: 2, fmt: String, sel, week, name: 'Sonecas por dia', pick: 'nsel', avg }));
}

const oneDec = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function wakesCard({ t, its, week, card }) {
  const { sel, cur } = picked(t, 'dsel', its, week), { desp: avg, awakeEach } = its.avg;
  const lines = (n, ms) => [n === '1' || n === '1,0' ? 'despertar' : 'despertares', ...(ms ? [dur(ms) + ' acordado,', 'em média'] : [])];
  const box = (d, n, ms, cls) => n === null ? col(d, '—', [], cls) : col(d, n, lines(n, ms), cls);
  const left = box('média por noite', avg === null ? null : oneDec(avg), awakeEach);
  const right = cur ? box(week ? rangeTitle(cur.d, cur.e) : nightName(cur.d), !cur.hasNight ? null : week ? dec(cur.desp) : String(cur.desp), cur.awakeEach, ' class="selw"') : '';
  const max = niceMax(Math.max(...its.map(x => x.desp)), 2);
  return card('desp', 'Despertares à noite', pairBox(left, right)
    + bars({ its, series: [['desp', 'tb-wake']], max, step: max > 4 ? 2 : 1, fmt: String, sel, week, name: 'Despertares à noite', pick: 'dsel', avg, zero: x => x.hasNight }));
}

// A noite (item 196): a hora de dormir e a de acordar em duas linhas, porque lado a lado não cabem em 360 px.
function nightCard({ t, its, week, card }) {
  const { sel, cur } = picked(t, 'asel', its, week), avg = its.avg;
  const hora = v => v === null ? '—' : clock(v);
  const box = (d, bed, wake, cls = '') => `<div><span class="td">${d}</span><div class="tnt"><span class="tx">dormiu</span><b${cls}>${hora(bed)}</b><span class="tx">acordou</span><b${cls}>${hora(wake)}</b></div></div>`;
  // Noite ainda em curso (dormindo depois do fim dela): o último "acordou" não é o de levantar.
  const right = cur ? box(week ? rangeTitle(cur.d, cur.e) : nightName(cur.d), cur.bed, cur.running ? null : cur.wake, ' class="sel"') : '';
  return card('faixa', 'A noite', pairBox(box('em média', avg.bed, avg.wake), right)
    + band({ its, sel, week }) + `<div class="trl"><span><i class="tb-night"></i>dormindo</span>${week ? '' : '<span><i class="tb-dot"></i>despertar</span>'}</div>`);
}

// Maior sono seguido (item 196): o sono mais longo que começou no dia (o dia e a noite que começa nele).
function longCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'lsel', its, week), avg = its.avg.longest;
  const left = col('média por dia', avg === null ? '—' : hmin(avg), []);
  const right = cur ? col(when, cur.longest ? hmin(cur.longest) : '—', [], ' class="sel"') : '';
  const max = niceMax(Math.max(...its.map(x => x.longest / HOUR)), 2);
  return card('long', 'Maior sono seguido', pairBox(left, right)
    + bars({ its: its.map(x => ({ ...x, longest: x.longest / HOUR })), series: [['longest', 'tb-night']], max, step: 2, fmt: v => v + 'h', sel, week, name: 'Maior sono seguido', pick: 'lsel', avg: avg === null ? null : avg / HOUR }));
}

// Item 146. Ninando, colo e berço. Dia de calendário (0h às 24h), como o Sono por dia: as partes do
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
  const { sel, cur, when } = picked(t, 'usel', data, week), avg = placeAvg(rows.filter(r => r.d !== t0));
  const show = cur && (cur.marked ? cur : { ...cur, berco: null, colo: null });
  const h = data.map(x => ({ ...x, colo: x.marked ? x.colo / HOUR : 0, berco: x.marked ? x.berco / HOUR : 0, sem: x.marked ? x.sem / HOUR : 0, ninar: x.ninar / MIN }));
  const places = data.some(x => x.marked), lulls = data.some(x => x.ninar);
  if (!places && !lulls) return '';
  const step = niceMax(Math.max(...h.map(x => x.ninar)), 60);
  const lullBars = bars({ its: h, series: [['ninar', 'tb-lull']], max: step, step, fmt: v => v ? v / 60 + 'h' : '0', sel, week, h: 64, name: 'Minutos ninando por dia', pick: 'usel' });
  const keys = places ? null : ['ninar'];
  return card('lugar', places ? 'Ninando, colo e berço' : 'Ninando', 'tb-night', `<div class="trd" aria-live="polite"><div class="trpair tpick">${placeCol('média por dia', avg, '', keys)}${cur ? placeCol(when, show, ' class="sel"', keys) : ''}</div></div>`
    + (places ? bars({ its: h, series: [['colo', 'tb-lap'], ['berco', 'tb-crib'], ['sem', 'tb-nowhere']], max: niceMax(Math.max(...h.map(x => x.colo + x.berco + x.sem)), 6), step: 6, fmt: v => v + 'h', sel, week, h: 112, name: 'Sono no colo e no berço por dia', pick: 'usel', dates: false }) : '')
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
      gDay, gNight, nightOn: now < w1, ivDay: mean(gDay, x => x) || 0, ivNight: gNight.length ? Math.max(...gNight) : 0 };
  });
}
const FEED_SUM = ['n', 'nBr', 'nBo', 'nDay', 'nNight', 'minBr', 'ml', 'mlMat', 'mlFor', 'left', 'right'];
// avg: a média por dia da tela (item 196), com os dias com registro e sem hoje, igual no dia a dia e na semana.
function feedItems(win, rows) {
  const past = rows.filter(r => !r.today && r.any), avg = {};
  for (const k of FEED_SUM) avg[k] = mean(past, r => r[k]);
  // Cada mamadeira: todo o ml dividido pelo número de mamadeiras com ml, e não a média das médias dos dias.
  const nAll = sum(past, r => r.nMl);
  avg.mlEach = nAll ? sum(past, r => r.ml) / nAll : 0;
  // Intervalo entre mamadas: de dia, a média de todos os intervalos (não a das médias); à noite, a média do maior
  // de cada noite. Noite sem intervalo ou ainda em curso não entra.
  const nightly = rs => mean(rs.filter(r => r.gNight.length && !r.nightOn), r => r.ivNight) || 0;
  avg.ivDay = mean(past.flatMap(r => r.gDay), x => x) || 0;
  avg.ivNight = nightly(past);
  if (!win.weeks) return Object.assign([...rows], { avg });
  return Object.assign(win.weeks.map(w => {
    const ds = rows.filter(r => r.d >= w.a && r.d <= w.e), rec = ds.filter(r => r.any), o = { d: w.a, e: w.e, n: 0 };
    for (const k of FEED_SUM) o[k] = mean(rec, r => r[k]) || 0;
    const nMl = sum(rec, r => r.nMl);
    o.mlEach = nMl ? sum(rec, r => r.ml) / nMl : 0;
    o.ivDay = mean(rec.flatMap(r => r.gDay), x => x) || 0;
    o.ivNight = nightly(rec);
    return o;
  }), { avg });
}
// O i do cartão Intervalo (item 149; texto A aprovado por Patrick em 09/12): título e uma frase, sem
// interruptor. Os outros cartões de mamadas não têm i.
const MAM_I = {
  'm-int': 'Do começo de uma mamada ao começo da próxima.',
};
const miBox = (k, title) => `<div class="trib"><div><b>${title}</b><p>${MAM_I[k]}</p></div></div>`;
const unit = (n, one, many) => (n === 1 ? one : many);

// Cartão Mamadas (item 196): a média da tela à esquerda e o dia tocado à direita, com a divisão embaixo do número:
// peito e mamadeira quando o bebê usa os dois; noite e dia quando usa só um.
function countCard({ t, its, week, card, both }) {
  const { sel, cur, when } = picked(t, 'csel', its, week), avg = its.avg;
  const parts = both ? [['nBr', 'tb-feed', 'no peito', 'peito'], ['nBo', 'tb-feed2', 'na mamadeira', 'mamadeira']]
    : [['nNight', 'tb-feed', 'à noite'], ['nDay', 'tb-feed2', 'de dia']];
  const box = (d, x, fmt, cls) => { const n = fmt(x.n); return col(d, n + ' ' + unit(n === '1' || n === '1,0' ? 1 : 2, 'mamada', 'mamadas'), parts.map(([k, , say]) => fmt(x[k]) + ' ' + say), cls); };
  const right = cur ? box(when, cur, week ? dec : String, ' class="selm"') : '';
  const max = niceMax(Math.max(...its.map(x => x.n)), 4);
  return card('m-cnt', 'Mamadas', pairBox(box('média por dia', avg, oneDec), right, ' tcnt')
    + bars({ its, series: parts.map(([k, cls]) => [k, cls]), max, step: max > 8 ? 4 : 2, fmt: String, sel, week, h: 120, name: 'Mamadas por dia', pick: 'csel', avg: avg.n })
    + '<div class="trl">' + parts.map(([, cls, say, leg = say]) => `<span><i class="${cls}"></i>${leg}</span>`).join('') + '</div>');
}

// Cartão Tempo no peito (item 196): o tempo médio por dia à esquerda e o dia tocado à direita; o eixo é em horas,
// como o número. Dia sem minutos anotados conta como os outros na média e, tocado, mostra "—".
function minCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'psel', its, week), avg = its.avg.minBr;
  const right = cur ? col(when, cur.minBr ? hmin(cur.minBr) : '—', [], ' class="selm"') : '';
  const max = niceMax(Math.max(...its.map(x => x.minBr / HOUR)), 2);
  return card('m-min', 'Tempo no peito', pairBox(col('média por dia', hmin(avg), []), right)
    + bars({ its: its.map(x => ({ ...x, min: x.minBr / HOUR })), series: [['min', 'tb-feed']], max, step: max > 4 ? 2 : 1, fmt: v => v + 'h', sel, week, name: 'Tempo no peito por dia', pick: 'psel', avg: avg / HOUR }));
}

// Cartão Total ml por dia (item 196): o total de ml por dia na média da tela à esquerda e o do dia tocado à
// direita, com leite materno e fórmula embaixo quando o bebê toma os dois. Dia sem ml anotado conta como os
// outros na média e, tocado, mostra "—".
function mlCard({ t, its, week, card, split }) {
  const { sel, cur, when } = picked(t, 'msel', its, week), avg = its.avg;
  const parts = split ? [['mlMat', 'tb-feed', 'de leite materno', 'leite materno'], ['mlFor', 'tb-feed2', 'de fórmula', 'fórmula']] : [['ml', 'tb-feed2']];
  // A fórmula é o que falta para o total quando não há mamadeira sem tipo: arredondadas sozinhas, as duas linhas
  // podiam somar 1 ml a menos que o número de cima.
  const lines = x => { const mat = Math.round(x.mlMat), known = Math.abs(x.mlMat + x.mlFor - x.ml) < .001;
    return [mat + ' ml ' + parts[0][2], (known ? Math.round(x.ml) - mat : Math.round(x.mlFor)) + ' ml ' + parts[1][2]]; };
  const box = (d, x, cls) => col(d, x.ml ? Math.round(x.ml) + ' ml' : '—', split && x.ml ? lines(x) : [], cls);
  const right = cur ? box(when, cur, ' class="selm"') : '';
  const max = niceMax(Math.max(...its.map(x => x.ml)), 100);
  return card('m-ml', 'Total ml por dia', pairBox(box('média por dia', avg), right, ' tml')
    + bars({ its, series: parts.map(([k, cls]) => [k, cls]), max, step: max > 400 ? 200 : 100, fmt: String, sel, week, h: 120, name: 'Total ml por dia', pick: 'msel', avg: avg.ml })
    + (split ? '<div class="trl">' + parts.map(([, cls, , leg]) => `<span><i class="${cls}"></i>${leg}</span>`).join('') + '</div>' : ''));
}

// Cartão Média ml por mamadeira (item 196): quanto ml tem uma mamadeira, na média dos dias da tela à esquerda e no dia
// tocado à direita. Dia sem mamadeira com ml não entra na conta e, tocado, mostra "—".
function mleCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'esel', its, week), avg = its.avg.mlEach;
  const ml = v => v ? Math.round(v) + ' ml' : '—';
  const right = cur ? col(when, ml(cur.mlEach), [], ' class="selm"') : '';
  const max = niceMax(Math.max(...its.map(x => x.mlEach)), 50);
  return card('m-mle', 'Média ml por mamadeira', pairBox(col('nestes dias', ml(avg), []), right)
    + bars({ its, series: [['mlEach', 'tb-feed2']], max, step: max > 200 ? 100 : 50, fmt: String, sel, week, h: 120, name: 'Média ml por mamadeira', pick: 'esel', avg }));
}

// Cartão Intervalo entre mamadas (item 196): duas partes, de dia e o mais tempo sem mamar à noite, cada uma com a média
// da tela à esquerda, o dia tocado à direita e o seu gráfico. O toque em qualquer um dos gráficos vale para os dois.
function gapCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'isel', its, week), avg = its.avg;
  const gap = v => v ? hmin(v) : '—';
  const part = (k, cls, title, name) => {
    const max = niceMax(Math.max(...its.map(x => x[k] / HOUR)), 2);
    return `<h4 class="tsec"><i class="${cls}"></i>${title}</h4>`
      + pairBox(col('em média', gap(avg[k]), []), cur ? col(when, gap(cur[k]), [], ' class="selm"') : '')
      + bars({ its: its.map(x => ({ ...x, [k]: x[k] / HOUR })), series: [[k, cls]], max, step: max > 4 ? 2 : 1, fmt: v => v + 'h', sel, week, name, pick: 'isel', avg: avg[k] / HOUR });
  };
  return card('m-int', 'Intervalo entre mamadas', part('ivDay', 'tb-feed2', 'De dia', 'Intervalo de dia entre mamadas')
    + part('ivNight', 'tb-feed', 'Mais tempo sem mamar à noite', 'Mais tempo sem mamar à noite'));
}

// Cartão Lado do peito (item 196): quantas mamadas em cada lado, uma linha para cada, na média da tela à esquerda e
// no dia tocado à direita. A mamada nos dois peitos conta nos dois, por isso não há total nem linha da média.
function sideCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'bsel', its, week), avg = its.avg;
  const box = (d, x, fmt, cls = '') => `<div><span class="td">${d}</span><div class="tnt"><span class="tx">esquerdo</span><b${cls}>${fmt(x.left)}</b><span class="tx">direito</span><b${cls}>${fmt(x.right)}</b></div></div>`;
  const right = cur ? box(when, cur, week ? oneDec : String, ' class="selm"') : '';
  const max = niceMax(Math.max(...its.map(x => x.left + x.right)), 4);
  return card('m-lado', 'Lado do peito', pairBox(box('mamadas por dia', avg, oneDec), right, ' tlado')
    + bars({ its, series: [['left', 'tb-feed'], ['right', 'tb-feed2']], max, step: max > 8 ? 4 : 2, fmt: String, sel, week, h: 120, name: 'Mamadas por lado do peito', pick: 'bsel' })
    + '<div class="trl"><span><i class="tb-feed"></i>esquerdo</span><span><i class="tb-feed2"></i>direito</span></div>');
}

function mamCards({ t, win, evs, now, rule, milk }) {
  const week = t.mode === 'w', rows = feedRows(win.days, evs, now, rule, milk), past = rows.filter(r => !r.today);
  if (!past.some(r => r.n)) return '<div class="empty">Nada anotado nestes dias.</div>';
  const has = k => past.some(r => r[k]);
  const br = has('nBr'), bo = has('nBo'), both = br && bo, split = has('mlMat') && has('mlFor');
  const its = feedItems(win, rows);
  const card = (k, title, body) => { const i = k in MAM_I; return `<section class="card trk"><h3>${title}${i ? infoBtn(k, t.info === k) : ''}</h3>${i && t.info === k ? miBox(k, title) : ''}${body}</section>`; };
  let h = '';
  h += countCard({ t, its, week, card, both });
  if (has('minBr')) h += minCard({ t, its, week, card });
  if (has('ml')) {
    h += mlCard({ t, its, week, card, split });
    h += mleCard({ t, its, week, card });
  }
  h += gapCard({ t, its, week, card });
  if (has('left') || has('right')) h += sideCard({ t, its, week, card });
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
    return { d, any, today: d >= t0, n: pee + poo + both, pee, poo, both, alert: of.filter(e => e.poo_alert).length };
  });
}
// Semana: média por dia, menos o alerta marrom, que é a contagem da semana.
// avg: a média por dia da tela (item 196), com os dias com registro e sem hoje, igual no dia a dia e na semana.
function diaperItems(win, rows) {
  const past = rows.filter(r => !r.today && r.any), avg = {};
  for (const k of ['n', 'pee', 'poo', 'both']) avg[k] = mean(past, r => r[k]);
  if (!win.weeks) return Object.assign([...rows], { avg });
  return Object.assign(win.weeks.map(w => {
    const ds = rows.filter(r => r.d >= w.a && r.d <= w.e), rec = ds.filter(r => r.any), o = { d: w.a, e: w.e };
    for (const k of ['n', 'pee', 'poo', 'both']) o[k] = mean(rec, r => r[k]) || 0;
    o.alert = sum(ds, r => r.alert);
    return o;
  }), { avg });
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
// Cartão Fraldas (item 196): a média da tela à esquerda e o dia tocado à direita, cada um com o total e a divisão
// em três linhas. A cor ao lado de cada nome faz as vezes da legenda do gráfico.
const DIAPER = [['pee', 'tb-pee', 'só xixi'], ['poo', 'tb-poo', 'só cocô'], ['both', 'tb-both', 'xixi e cocô']];
// Com uma casa decimal, as três partes são arredondadas para somar o total escrito em cima (maior resto).
function diaperParts(x) {
  const v = DIAPER.map(([k]) => x[k] * 10), u = v.map(n => Math.floor(n + 1e-9));
  const left = Math.round(x.n * 10) - sum(u, n => n);
  v.map((n, i) => [n - u[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => u[i]++);
  return u.map(n => n / 10);
}
function diaperCard({ t, its, week, card }) {
  const { sel, cur, when } = picked(t, 'fsel', its, week), avg = its.avg;
  const box = (d, x, fmt, cls = '') => { const n = fmt(x.n), parts = fmt === oneDec ? diaperParts(x) : DIAPER.map(([k]) => x[k]);
    // Com cocô = só cocô + xixi e cocô, as partes como estão escritas logo abaixo (somadas em décimos).
    const poo = (Math.round(parts[1] * 10) + Math.round(parts[2] * 10)) / 10;
    return `<div><span class="td">${d}</span><b${cls}>${n} ${unit(n === '1' || n === '1,0' ? 1 : 2, 'fralda', 'fraldas')}</b><span class="tx">${fmt(poo)} com cocô</span><div class="tnt">`
      + DIAPER.map(([, c, say], i) => `<span class="tx"><i class="${c}"></i>${say}</span><span class="tv">${fmt(parts[i])}</span>`).join('') + '</div></div>'; };
  const right = cur ? box(when, cur, week ? oneDec : String, ' class="self"') : '';
  const max = niceMax(Math.max(...its.map(x => x.n)), 4);
  return card('Fraldas', pairBox(box('média por dia', avg, oneDec), right, ' tfr')
    + bars({ its, series: [['poo', 'tb-poo'], ['both', 'tb-both'], ['pee', 'tb-pee']], max, step: max > 8 ? 4 : 2, fmt: String, sel, week, h: 120, name: 'Fraldas por dia', pick: 'fsel', avg: avg.n }));
}
function diaperCards({ t, win, evs, now }) {
  const week = t.mode === 'w', rows = diaperRows(win.days, evs, now), past = rows.filter(r => !r.today);
  if (!past.some(r => r.n)) return '<div class="empty">Nada anotado nestes dias.</div>';
  const its = diaperItems(win, rows);
  if (t.sel == null || t.sel >= its.length) t.sel = its.length - 1 - (its.at(-1).today && its.length > 1 ? 1 : 0);
  const sel = t.sel;
  const card = (title, body, cls = '', ico = '') => `<section class="card trk${cls}"><h3>${ico}${title}</h3>${body}</section>`;
  let h = diaperCard({ t, its, week, card });
  // Só aparece se houve algum nos dias da tela.
  const total = sum(rows, r => r.alert);
  if (total) h += card('Alerta marrom', `<div class="aread"><b>${total}</b><span>${total === 1 ? 'vez' : 'vezes'}</span></div>` + marks({ its, sel, week }), ' alerta', ICON.siren);
  return h;
}

/* ---------- Tarefas (item 59) ---------- */
// Um cartão por tarefa programada; cada quadrado é um dia, com a data embaixo no dia a dia, como nos gráficos (item
// 196). Hoje entra com contorno tracejado (item 231), só na janela mais recente. A legenda só traz o que aparece. Cheio: feita; várias vezes por dia,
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
  const seen = new Set();   // os estados desenhados, para a legenda
  const cell = r => d => {
    if (d > end) return '<span></span>';
    const x = taskDay(r, evs, d), p = x ? x.done / x.of : 0;
    const cls = !x ? 'off' : p === 1 ? 'full' : p ? 'part' : 'none';
    const now = d === today, say = (now ? 'hoje, até agora' : dLong(d)) + ': ' + (!x ? 'sem a tarefa' : !x.done ? 'não marcada' : x.of === 1 ? 'feita' : x.done + ' de ' + x.of);
    seen.add(cls);
    return `<i class="${cls}${now ? ' now' : ''}" role="img" aria-label="${say}"${cls === 'part' ? ` style="--p:${Math.round(p * 100)}%"` : ''}></i>`;
  };
  // A data de cada coluna, com o mês na primeira e quando muda; "hoje" no lugar do mês (como label()).
  const dates = week ? '' : days.map((d, i) => {
    const x = new Date(d), mo = d === today ? 'hoje' : !i || new Date(days[i - 1]).getMonth() !== x.getMonth() ? MESES[x.getMonth()] : '';
    return `<span aria-hidden="true">${x.getDate()}${mo ? `<small>${mo}</small>` : ''}</span>`;
  }).join('');
  const grid = r => !week ? days.map(cell(r)).join('') + dates
    : head + days.map((d, i) => (i % 7 ? '' : `<span class="wk">${new Date(d).getDate()} ${MESES[new Date(d).getMonth()]}</span>`) + cell(r)(d)).join('');
  const cards = taskCards(routines).map(r => {
    const name = esc(r.kind === 'care' ? r.name : r.label);
    return `<section class="card trk"><h3>${name}</h3><div class="tkg ${week ? 'w' : 'd'}"${week || days.length === DAY_SPAN ? '' : ` style="--n:${days.length}"`}>${grid(r)}</div></section>`;
  }).join('');
  // No dia a dia, "hoje" está escrito embaixo do quadrado; na semana, só a legenda o diz.
  const key = [['full', 'feita'], ['part', 'em parte', ' style="--p:50%"'], ['none', 'não marcada'], ['off', 'sem a tarefa']]
    .filter(([k]) => seen.has(k)).map(([k, say, st = '']) => `<span><i class="${k}"${st}></i>${say}</span>`).join('');
  return cards + `<div class="trl tkl">${key}${week && !t.off ? '<span><i class="none now"></i>hoje</span>' : ''}</div>`;
}

const TABS = [['sono', 'Sono', '--c-sleep'], ['mam', 'Mamadas', '--c-feed'], ['fr', 'Fraldas', '--c-diaper'], ['ord', 'Ordenha', '--c-pump'], ['tar', 'Tarefas', '--c-care']];
const SUBJ = { mam: 'mamadas', fr: 'fraldas', ord: 'ordenha' };

// t: o estado da tela ({ tab, mode, off, sel, ssel, nsel, dsel, asel, lsel, csel, psel, usel, msel, esel, isel, bsel, fsel, info }); o app guarda e troca.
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
  const card = (k, title, body, capi = '') => `<section class="card trk"><h3>${capi}${title}${infoBtn(k, t.info === k)}</h3>${t.info === k ? infoBox(k, night) : ''}${body}</section>`;

  const top = h.length;
  h += sleepCard({ t, its, week, card });
  h += wakesCard({ t, its, week, card });
  h += nightCard({ t, its, week, card });
  h += longCard({ t, its, week, card });
  h += napsCard({ t, its, week, card });
  h += placeCard({ t, win, its, week, card: (k, title, cls, body) => `<section class="card trk"><h3>${title}</h3>${body}</section>`, evs, now });
  return h.slice(0, top) + arm(h.slice(top));
}
