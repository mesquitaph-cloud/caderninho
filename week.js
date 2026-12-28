// Painel da semana: os 7 dias que terminam no dia escolhido.
// Só junta o que foi registrado: não avalia o bebê. A referência para a idade vem pronta em "ref".
import { MIN, startOfDay, addDays, hm, dur, esc, dayTitle, shortDay, DIAS, label, detail, CARE, n1, lullsOf, cribSpans } from './util.js';
import { OLD_RULE, napsOf } from './noite.js';

// "Dia a dia": uma barra por dia do que estiver escolhido. Em fraldas, a parte de baixo é das com cocô.
// Mamadeira é o leite dado na mamadeira, em ml; só aparece se a semana tiver alguma com ml.
export const METRICS = {
  sleep:  { name: 'Sono',     cls: 'm-sleep',  val: s => s.slept,        fmt: v => dur(v) },
  feed:   { name: 'Mamadas',  cls: 'm-feed',   val: s => s.feeds.length, fmt: String },
  bottle: { name: 'Mamadeira', cls: 'm-feed',  val: s => s.ml,           fmt: v => v ? v + ' ml' : '0' },
  diaper: { name: 'Fraldas',  cls: 'm-diaper', val: s => s.dia.length,   fmt: String, sub: s => s.poo, subCls: 'm-poo' },
  pump:   { name: 'Ordenhas', cls: 'm-pump',   val: s => s.pumpMl,       fmt: v => v ? v + ' ml' : '0' },
};
const FILTERS = [['sleep', 'Sono'], ['feed', 'Mamada'], ['diaper', 'Fralda'], ['pump', 'Ordenha'],
                 ['symptom', 'Sintomas'], ['med', 'Remédio'], ['care', 'Tarefas']];

// Os gráficos levam só os botões que a família escolheu (Mamada, Sono e Fralda são fixos). Lugar de
// cada marca na linha: fralda embaixo, mamada no meio, todo o resto em cima.
export const shownKinds = on => ({ sleep: true, feed: true, diaper: true, pump: on('pump'), symptom: on('symptom'),
  med: on('med'), care: on('care') });
// Grupo da marca de cima (ou null): sintomas levam o vômito junto; dose pulada não vira marca.
function topKind(e, k) {
  if (e.kind === 'pump') return k.pump ? 'pump' : null;
  if (e.kind === 'symptom' || e.kind === 'vomit') return k.symptom ? 'symptom' : null;
  if (e.kind === 'med') return k.med && !e.skipped ? 'med' : null;
  // A pomada não ganha marca própria (prévia de 08/11): a da Fralda já aparece na troca.
  if (e.kind === 'ointment') return null;
  if (CARE[e.kind]) return k.care ? 'care' : null;
  return null;
}
// Marcas de cima, centradas em (x, y), com meia largura r.
const TOP_MARK = {
  pump: (x, y, r) => `<rect class="m-pump" x="${f1(x - r)}" y="${f1(y - r)}" width="${f1(2 * r)}" height="${f1(2 * r)}" rx="1.2"/>`,
  symptom: (x, y, r) => `<path class="m-vomit dot" d="M${x} ${f1(y - r * 1.2)}L${f1(x + r * 1.2)} ${f1(y)}L${x} ${f1(y + r * 1.2)}L${f1(x - r * 1.2)} ${f1(y)}Z"/>`,
  // Remédio em cápsula: divide o salmão com os sintomas (losango) e não se confunde com a mamada (bolinha)
  med: (x, y, r) => `<rect class="m-med dot" x="${f1(x - r * 1.3)}" y="${f1(y - r * 0.65)}" width="${f1(r * 2.6)}" height="${f1(r * 1.3)}" rx="${f1(r * 0.65)}"/>`,
  care: (x, y, r) => `<path class="m-care dot" d="M${x} ${f1(y - r * 1.2)}L${f1(x + r * 1.2)} ${f1(y + r)}L${f1(x - r * 1.2)} ${f1(y + r)}Z"/>`,
};
const f1 = v => +v.toFixed(1);
// Ícone de legenda: a mesma forma que a marca tem no gráfico. Serve à legenda do dia e aos filtros da semana.
const key = shape => `<svg viewBox="0 0 12 12" aria-hidden="true">${shape}</svg>`;
const KEY = {
  sleep: () => key('<rect class="m-sleep" x="0" y="3" width="12" height="6" rx="2"/>'),
  feed: () => key('<circle class="m-feed" cx="6" cy="6" r="5"/>'),
  diaper: () => key('<circle class="m-diaper" cx="6" cy="6" r="5"/>'),
  pump: () => key(TOP_MARK.pump(6, 6, 5)),
  symptom: () => key(TOP_MARK.symptom(6, 6, 4.6)),
  med: () => key(TOP_MARK.med(6, 6, 5)),
  care: () => key(TOP_MARK.care(6, 6, 4.6)),
};

// Números de um dia. "sleeps" são os sonos [início, fim]; o sono em andamento termina agora.
function dayStats(d0, evs, sleeps, now, rule = OLD_RULE) {
  const d1 = addDays(d0, 1), end = Math.min(d1, now);
  const day = evs.filter(e => e.t >= d0 && e.t < d1);
  const feeds = day.filter(e => e.kind === 'feed'), pumps = day.filter(e => e.kind === 'pump'), dia = day.filter(e => e.kind === 'diaper');
  return {
    d0, d1, day, feeds, pumps, dia,
    slept: sleeps.reduce((s, [a, z]) => s + Math.max(0, Math.min(z, end) - Math.max(a, d0)), 0),
    // Sono de dia: os sonos que começam entre 6h e 18h, inteiros, como na aba Mês (napDay em report.js).
    // Desde o item 65, as sonecas da noite de cada bebê (noite.js); os dias de antes, a regra antiga.
    nap: napsOf(sleeps, rule, d0).reduce((s, [a, z]) => s + z - a, 0),
    ml: feeds.reduce((s, e) => s + (e.ml || 0), 0),
    breastMin: feeds.reduce((s, e) => s + (e.left_min || 0) + (e.right_min || 0), 0),
    pumpMl: pumps.reduce((s, e) => s + e.ml, 0),
    poo: dia.filter(e => e.poo).length,
  };
}

// Ninar (item 121): o bloco vem antes do sono, na mesma barra, na cor do Ninar, e fica fora do total de sono.
const lullKey = () => key('<rect class="m-lull" x="0" y="3" width="12" height="6" rx="2"/>');

// Zoom (30/10): dois toques no gráfico mostram só 6 horas (das 0h, 6h, 12h ou 18h), com a hora de hora
// em hora; z é a hora em que o trecho começa, ou null para o dia inteiro. O app guarda e troca o z.
export const ZOOM_H = 6;
const zSpan = z => z == null ? [0, 24] : [z, z + ZOOM_H];
const zTicks = z => z == null ? [0, 6, 12, 18, 24] : Array.from({ length: ZOOM_H + 1 }, (_, i) => z + i);
// Um momento do dia (h horas depois das 0h), contando o dia como ele é (d0 a d1).
const at = (d0, d1, h) => d0 + h / 24 * (d1 - d0);
const ARROW = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
// No alto do gráfico: a dica, ou o trecho aproximado com as setas e "Dia inteiro".
export const zoomHead = (z, cap) => z == null ? `<p class="cap">${cap}</p>`
  : `<div class="zb"><button class="zarr" data-zoom="prev" aria-label="6 horas antes"${z === 0 ? ' disabled' : ''}>${ARROW('M15 5l-7 7 7 7')}</button>`
    + `<span class="zr">${z}h às ${z + ZOOM_H}h</span>`
    + `<button class="zarr" data-zoom="next" aria-label="6 horas depois"${z === 24 - ZOOM_H ? ' disabled' : ''}>${ARROW('M9 5l7 7-7 7')}</button>`
    + '<button class="zfull" data-zoom="full">Dia inteiro</button></div>';
const ticks = (z, x, top, H, ly) => zTicks(z).map((h, i, all) => `<line class="gl" x1="${x(h)}" x2="${x(h)}" y1="${top - 4}" y2="${H}"/><text class="ax" x="${x(h)}" y="${ly}" text-anchor="${i === 0 ? 'start' : i === all.length - 1 ? 'end' : 'middle'}">${h}h</text>`).join('');

// "Como foram os dias": uma linha por dia, de 0h a 24h (ou o trecho aproximado), com hoje no alto.
function routineChart(all, sleeps, lulls, now, show, k, zoom) {
  const today = startOfDay(now), [h0, h1] = zSpan(zoom);
  const W = 360, LW = 58, CW = W - LW - 6, RH = 28, TOP = 20, H = TOP + all.length * RH + 2;
  const x = f => +(LW + f * CW).toFixed(1);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="group" aria-label="Como foram os dias, de ${h0}h a ${h1}h" data-zchart data-w="${W}" data-lw="${LW}" data-cw="${CW}">`;
  s += ticks(zoom, h => x((h - h0) / (h1 - h0)), TOP, H, TOP - 8);
  all.slice().reverse().forEach((d, i) => {
    const y = TOP + i * RH, mid = y + RH / 2, a0 = at(d.d0, d.d1, h0), a1 = at(d.d0, d.d1, h1), end = Math.min(a1, now);
    const f = t => (t - a0) / (a1 - a0);   // parte do trecho, de 0 a 1
    const inZ = t => t >= a0 && t <= a1;
    s += `<g class="dayrow" data-day="${d.d0}" tabindex="0" role="button" aria-label="Abrir ${esc(dayTitle(d.d0))}"><rect class="hit" x="0" y="${y}" width="${W}" height="${RH}" rx="6"/>`;
    s += `<text class="dl" x="4" y="${mid + 4}">${d.d0 === today ? 'hoje' : shortDay(d.d0)}</text><line class="base" x1="${LW}" x2="${LW + CW}" y1="${mid}" y2="${mid}"/>`;
    if (show.sleep !== false) for (const [a, z] of sleeps) {
      const A = Math.max(a, a0), Z = Math.min(z, end);
      if (Z > A) s += `<rect class="m-sleep" x="${x(f(A))}" y="${y + 7}" width="${Math.max(1.5, (f(Z) - f(A)) * CW).toFixed(1)}" height="${RH - 14}" rx="3"/>`;
    }
    if (show.sleep !== false) for (const [a, z] of sleeps) for (const [p, q] of cribSpans(all.flatMap(x => x.day), a, z)) {
      const A = Math.max(p, a0), Z = Math.min(q, end);
      if (Z > A) s += `<rect class="m-crib" x="${x(f(A))}" y="${y + 7}" width="${Math.max(1.5, (f(Z) - f(A)) * CW).toFixed(1)}" height="${RH - 14}" rx="3"/>`;
    }
    for (const e of d.day) {
      if (!inZ(e.t)) continue;
      const cx = x(f(e.t));
      if (e.kind === 'feed' && show.feed !== false) s += `<circle class="m-feed" cx="${cx}" cy="${mid}" r="3.6"/>`;
      // Fralda: o mesmo ponto verde. Com cocô, ganha um miolo marrom.
      if (e.kind === 'diaper' && show.diaper !== false) {
        s += `<circle class="m-diaper dot" cx="${cx}" cy="${y + RH - 4.3}" r="4"/>`;
        if (e.poo) s += `<circle class="m-poo dot" cx="${cx}" cy="${y + RH - 4.3}" r="2.4"/>`;
      }
      const t = topKind(e, k);
      if (t && show[t] !== false) s += TOP_MARK[t](cx, y + 3.8, 2.6);
    }
    for (const l of lulls) {
      const A = Math.max(l.start, a0), Z = Math.min(l.end, end);
      if (Z > A) s += `<rect class="m-lull" x="${x(f(A))}" y="${y + 7}" width="${Math.max(3, (f(Z) - f(A)) * CW).toFixed(1)}" height="${RH - 14}" rx="1.5"/>`;
    }
    if (d.d0 === today && inZ(now)) s += `<line class="now" x1="${x(f(now))}" x2="${x(f(now))}" y1="${y + 3}" y2="${y + RH - 3}"/>`;
    s += '</g>';
  });
  return s + '</svg>';
}

// O gráfico do dia (aba Dia): o dia aberto numa linha só, com as mesmas marcas do painel da semana, um
// pouco maiores. Só o desenho; um toque abre a legenda (item 130). on: se a família usa o botão.
export function dayLine({ d0, evs, sleeps, now, on }) {
  const k = shownKinds(on);
  const d1 = addDays(d0, 1), end = Math.min(d1, now), day = evs.filter(e => e.t >= d0 && e.t < d1);
  const K = 1.45, RH = 50, W = 360, LW = 8, CW = W - 2 * LW, TOP = 16, H = TOP + RH + 4, y = TOP, mid = y + RH / 2;
  const x = t => +(LW + (t - d0) / (d1 - d0) * CW).toFixed(1);
  const mark = (e, shape) => `<g>${shape}<title>${esc(hm(e.t) + ' · ' + [label(e, evs), detail(e)].filter(Boolean).join(' · '))}</title></g>`;
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="button" aria-label="Gráfico do dia, de 0h a 24h. Tocar mostra a legenda" tabindex="0">`;
  s += ticks(null, h => x(at(d0, d1, h)), TOP, H, TOP - 6);
  s += `<line class="base" x1="${LW}" x2="${LW + CW}" y1="${mid}" y2="${mid}"/>`;
  for (const [a, z] of sleeps) {
    const A = Math.max(a, d0), Z = Math.min(z, end); if (Z <= A) continue;
    s += `<rect class="m-sleep" x="${x(A)}" y="${(y + 7 * K).toFixed(1)}" width="${Math.max(2, x(Z) - x(A)).toFixed(1)}" height="${(RH - 14 * K).toFixed(1)}" rx="3"><title>${esc('Sono das ' + hm(A) + ' às ' + hm(Z) + ' · ' + dur(Z - A))}</title></rect>`;
  }
  // No berço: o mesmo bloco do sono, num azul próprio.
  for (const [a, z] of sleeps) for (const [p, q] of cribSpans(evs, a, z)) {
    const A = Math.max(p, d0), Z = Math.min(q, end);
    if (Z > A) s += `<rect class="m-crib" x="${x(A)}" y="${(y + 7 * K).toFixed(1)}" width="${Math.max(2, x(Z) - x(A)).toFixed(1)}" height="${(RH - 14 * K).toFixed(1)}" rx="3"><title>${esc('No berço das ' + hm(A) + ' às ' + hm(Z) + ' · ' + dur(Z - A))}</title></rect>`;
  }
  // O Ninar, no mesmo lugar do sono.
  for (const l of lullsOf(evs, now)) {
    const A = Math.max(l.start, d0), Z = Math.min(l.end, end); if (Z <= A) continue;
    s += `<rect class="m-lull" x="${x(A)}" y="${(y + 7 * K).toFixed(1)}" width="${Math.max(3, x(Z) - x(A)).toFixed(1)}" height="${(RH - 14 * K).toFixed(1)}" rx="1.5"><title>${esc('Ninar das ' + hm(A) + ' às ' + hm(Z))}</title></rect>`;
  }
  const dy = (y + RH - 4.3 * K).toFixed(1), top = y + 3.8 * K;
  for (const e of day) {
    const cx = x(e.t);
    if (e.kind === 'feed') s += mark(e, `<circle class="m-feed" cx="${cx}" cy="${mid}" r="${(3.6 * K).toFixed(1)}"/>`);
    if (e.kind === 'diaper') s += mark(e, `<circle class="m-diaper dot" cx="${cx}" cy="${dy}" r="${(4 * K).toFixed(1)}"/>` + (e.poo ? `<circle class="m-poo dot" cx="${cx}" cy="${dy}" r="${(2.4 * K).toFixed(1)}"/>` : ''));
    const t = topKind(e, k);
    if (t) s += mark(e, TOP_MARK[t](cx, top, 2.6 * K));
  }
  if (d0 === startOfDay(now)) s += `<line class="now" x1="${x(now)}" x2="${x(now)}" y1="${TOP - 2}" y2="${H - 2}"/>`;
  s += '</svg>';
  return `<div class="svgbox">${s}</div>`;
}
// A legenda do gráfico do dia, só cor e nome (item 130): vai no popup.
export function dayLegend({ d0, evs, now, on }) {
  const k = shownKinds(on);
  const items = [
    [KEY.sleep(), 'Sono'],
    [KEY.feed(), 'Mamada'],
    [KEY.diaper(), 'Xixi'],
    [key('<circle class="m-diaper" cx="6" cy="6" r="5"/><circle class="m-poo" cx="6" cy="6" r="3"/>'), 'Cocô'],
  ];
  if (lullsOf(evs, now).some(l => l.end > d0 && l.start < addDays(d0, 1))) items.splice(1, 0, [lullKey(), 'Ninar']);
  const d1 = addDays(d0, 1);
  if (evs.some(e => e.kind === 'sleep' && e.places?.some(x => x.p === 'berco') && e.t >= addDays(d0, -1) && e.t < d1))
    items.splice(1, 0, [key('<rect class="m-crib" x="0" y="3" width="12" height="6" rx="2"/>'), 'No berço']);
  if (k.pump) items.push([KEY.pump(), 'Ordenha']);
  if (k.symptom) items.push([KEY.symptom(), 'Sintomas']);
  if (k.med) items.push([KEY.med(), 'Remédio']);
  if (k.care) items.push([KEY.care(), 'Tarefas']);
  return `<div class="lgd daykey">${items.map(([i, t]) => `<span>${i}${t}</span>`).join('')}</div>`;
}

// "Dia a dia": hoje fica mais claro, porque ainda não terminou.
function barChart(all, now, metric) {
  const m = METRICS[metric], today = startOfDay(now);
  const W = 340, H = 150, TOP = 20, BOT = 32, PH = H - TOP - BOT, slot = W / all.length, bw = slot * .56;
  const vals = all.map(m.val), max = Math.max(1, ...vals);
  const aria = all.map((d, i) => shortDay(d.d0) + ' ' + m.fmt(vals[i]) + (m.sub ? ', ' + m.sub(d) + ' com cocô' : '')).join('; ');
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(m.name)} por dia: ${esc(aria)}"><line class="base" x1="0" x2="${W}" y1="${TOP + PH}" y2="${TOP + PH}"/>`;
  all.forEach((d, i) => {
    const v = vals[i], h = v / max * PH, bx = i * slot + (slot - bw) / 2, cx = i * slot + slot / 2, isToday = d.d0 === today;
    const X = bx.toFixed(1), BW = bw.toFixed(1);
    let bar = '', inner = '';
    if (h > 0) bar += `<rect class="${m.cls}" x="${X}" y="${(TOP + PH - h).toFixed(1)}" width="${BW}" height="${h.toFixed(1)}" rx="4"/>`;
    // A parte de baixo, com o topo reto quando há barra acima; o número vai dentro se couber.
    const p = m.sub ? m.sub(d) : 0, hp = p / max * PH;
    if (hp > 0) {
      bar += `<rect class="${m.subCls}" x="${X}" y="${(TOP + PH - hp).toFixed(1)}" width="${BW}" height="${hp.toFixed(1)}" rx="4"/>`;
      if (hp < h) bar += `<rect class="${m.subCls}" x="${X}" y="${(TOP + PH - hp).toFixed(1)}" width="${BW}" height="${Math.min(4, hp / 2).toFixed(1)}"/>`;
      if (hp >= 15 && !isToday) inner = `<text class="vi" x="${cx.toFixed(1)}" y="${(TOP + PH - hp / 2 + 3.5).toFixed(1)}" text-anchor="middle">${p}</text>`;
    }
    // Hoje fica mais claro de uma vez só, para as duas partes não se somarem.
    s += (isToday && bar ? `<g class="part">${bar}</g>` : bar) + inner;
    s += `<text class="vl" x="${cx.toFixed(1)}" y="${(TOP + PH - h - 5).toFixed(1)}" text-anchor="middle">${esc(m.fmt(v))}</text>`;
    const dt = new Date(d.d0);
    s += `<text class="ax" x="${cx.toFixed(1)}" y="${H - 17}" text-anchor="middle">${isToday ? 'hoje' : DIAS[dt.getDay()].toLowerCase()}</text><text class="ax" x="${cx.toFixed(1)}" y="${H - 4}" text-anchor="middle">${dt.getDate()}</text>`;
  });
  return s + '</svg>';
}

const span = ([a, z]) => dur(z - a) + ' · ' + shortDay(startOfDay(a)) + ', das ' + hm(a) + ' às ' + hm(z);
// Intervalo que pode passar de um dia: "1 dia e 5h · de seg 21, 07:30 a ter 22, 12:40".
function durLong(ms) {
  const m = Math.round(ms / MIN); if (m < 24 * 60) return dur(ms);
  const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return (d === 1 ? '1 dia' : d + ' dias') + (h ? ' e ' + h + 'h' : '');
}
const spanLong = ([a, z]) => startOfDay(a) === startOfDay(z) ? span([a, z])
  : durLong(z - a) + ' · de ' + shortDay(startOfDay(a)) + ', ' + hm(a) + ' a ' + shortDay(startOfDay(z)) + ', ' + hm(z);
// "Os maiores sonos": os 3 sonos mais longos que começaram nestes dias e, para cada um, a última
// mamada e o último cocô registrados antes de dormir. Só põe lado a lado; não tira conclusão.
export function before(list, t) { let b = null; for (const e of list) { if (e.t >= t) break; b = e; } return b; }
const agoFrom = (e, t) => startOfDay(e.t) === startOfDay(t) ? hm(e.t) : shortDay(startOfDay(e.t)) + ', ' + hm(e.t);
// Uma linha do que veio antes: "Última mamada: 20:40, 30 min antes" (também nas noites de noites.js).
export const beforeLine = (k, what, e, s0, more = '') => `<span class="lsl"><i style="--sw:var(${k})"></i><span><em>${what}:</em> ${e
  ? esc(agoFrom(e, s0) + ', ' + durLong(s0 - e.t) + ' antes' + more) : 'sem registro antes'}</span></span>`;
function longSleeps(sleeps, evs, a, z) {
  const top = sleeps.filter(([s0]) => s0 >= a && s0 < z).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, 3);
  if (!top.length) return '';
  const feeds = evs.filter(e => e.kind === 'feed'), poos = evs.filter(e => e.kind === 'diaper' && e.poo);
  const line = beforeLine;
  return `<div class="card"><h3>Os maiores sonos e o que veio antes</h3><p class="cap">Os 3 sonos mais longos destes 7 dias, com a última mamada e o último cocô registrados antes de dormir. Toque para ver o dia.</p>
    <div class="ls">${top.map(iv => `<button class="lsi" data-open="${startOfDay(iv[0])}"><b>${esc(span(iv))}</b>
      ${(f => line('--c-feed', 'Última mamada', f, iv[0], f ? ' · ' + label(f, evs) : ''))(before(feeds, iv[0]))}${line('--c-poo', 'Último cocô', before(poos, iv[0]), iv[0])}</button>`).join('')}</div>
    <p class="foot">Mostra só o que foi registrado antes de cada sono. Não tira conclusão sobre o que fez dormir mais.</p></div>`;
}

const LGD_CRIB = '<div class="lgd"><span><svg viewBox="0 0 12 12" aria-hidden="true"><rect class="m-crib" x="0" y="3" width="12" height="6" rx="2"/></svg>no berço</span></div>';
const LGD_DIAPER = '<div class="lgd"><span><svg viewBox="0 0 12 12" aria-hidden="true"><circle class="m-diaper dot" cx="6" cy="6" r="5"/></svg>fralda só xixi</span>'
  + '<span><svg viewBox="0 0 12 12" aria-hidden="true"><circle class="m-diaper dot" cx="6" cy="6" r="5"/><circle class="m-poo dot" cx="6" cy="6" r="3"/></svg>fralda com cocô</span></div>';

// end: último dia dos 7 (início do dia). sleep: o que sleepIntervals devolve.
export function weekHtml({ end, evs, sleep, now, show, metric, on, zoom = null, ref = '', rule = OLD_RULE }) {
  const k = shownKinds(on);
  const today = startOfDay(now), a = addDays(end, -6), z = Math.min(addDays(end, 1), now);
  const sleeps = sleep.open === null ? sleep.out : [...sleep.out, [sleep.open, now]];
  const all = []; for (let d = a; d <= end; d = addDays(d, 1)) all.push(dayStats(d, evs, sleeps, now, rule));
  if (all.every(d => !d.day.length && !d.slept)) return '<div class="card"><div class="empty">Nada registrado nestes 7 dias.</div></div>';
  const mets = { ...k, bottle: all.some(d => d.ml) };
  if (!mets[metric]) metric = 'sleep';

  // Média: só dias que já terminaram e têm algum registro (dia sem nada anotado não é dia sem mamada).
  const done = all.filter(d => d.d0 < today), full = done.filter(d => d.day.length), n = full.length, hasToday = done.length < all.length;
  const avg = f => full.reduce((s, d) => s + f(d), 0) / n;
  const cap = n === done.length ? (hasToday ? 'Sem contar hoje, que ainda não terminou.' : '')
    : (n ? `Só dos ${n} ${n === 1 ? 'dia' : 'dias'} com registros` : 'Nenhum dia com registros para a média') + (hasToday ? ', sem contar hoje.' : '.');

  // Destaques: o sono é do dia em que começou; o intervalo, do dia do registro que o encerrou.
  const longest = sleep.out.filter(([s0]) => s0 >= a && s0 < z).reduce((b, iv) => !b || iv[1] - iv[0] > b[1] - b[0] ? iv : b, null);
  const gapOf = list => {
    let g = null;
    for (let i = 1; i < list.length; i++) {
      const p = list[i - 1].t, q = list[i].t;
      if (q >= a && q < z && (!g || q - p > g[1] - g[0])) g = [p, q];
    }
    return g;
  };
  const gap = gapOf(evs.filter(e => e.kind === 'feed')), pooGap = gapOf(evs.filter(e => e.kind === 'diaper' && e.poo));
  const sides = { left: 0, right: 0, both: 0 }; for (const d of all) for (const e of d.feeds) if (e.side) sides[e.side]++;
  const pumps = all.reduce((s, d) => s + d.pumps.length, 0), pumpMl = all.reduce((s, d) => s + d.pumpMl, 0);

  const tile = (c, k, big, sub) => `<div class="tile" style="--sw:var(${c})"><span class="k"><i></i>${k}</span><b>${n ? big : '—'}</b><span>${n ? sub : ''}</span></div>`;
  const feedSub = [avg(d => d.breastMin) >= 1 ? dur(avg(d => d.breastMin) * MIN) + ' no peito' : '',
                   avg(d => d.ml) >= 1 ? Math.round(avg(d => d.ml)) + ' ml na mamadeira' : ''].filter(Boolean).join(' · ');

  let h = `<div class="card"><h3>Como foram os dias</h3>${zoomHead(zoom, 'Cada linha é um dia, de 0h a 24h. Toque num dia para ver os registros. Toque duas vezes para aproximar.')}
    <div class="flts">${FILTERS.filter(([f]) => k[f]).map(([f, t]) => `<button class="flt" data-flt="${f}" aria-pressed="${show[f] !== false}">${KEY[f]()}${t}</button>`).join('')}</div>
    <div class="svgbox">${routineChart(all, sleeps, lullsOf(evs, now), now, show, k, zoom)}</div>${show.diaper !== false ? LGD_DIAPER : ''}${show.sleep !== false && evs.some(e => e.t >= a && e.t < z && e.places?.some(x => x.p === 'berco')) ? LGD_CRIB : ''}</div>`;

  h += `<div class="card"><h3>Média por dia</h3>${cap ? `<p class="cap">${cap}</p>` : ''}<div class="tiles">
    ${tile('--c-sleep', 'Sono', dur(avg(d => d.slept)), (avg(d => d.nap) >= MIN ? 'de dia: ' + dur(avg(d => d.nap)) + ' · ' : '') + 'maior sono seguido: ' + (longest ? dur(longest[1] - longest[0]) : '—'))}
    ${tile('--c-feed', 'Mamadas', n1(avg(d => d.feeds.length)), feedSub)}
    ${tile('--c-diaper', 'Fraldas', n1(avg(d => d.dia.length)), n1(avg(d => d.poo)) + ' com cocô')}
    ${k.pump ? tile('--c-pump', 'Ordenhas', n1(avg(d => d.pumps.length)), Math.round(avg(d => d.pumpMl)) + ' ml por dia') : ''}
  </div></div>` + ref;

  h += `<div class="card"><h3>Dia a dia</h3><div class="mets">${Object.entries(METRICS).filter(([m]) => mets[m]).map(([m, v]) => `<button class="met" data-met="${m}" aria-pressed="${metric === m}">${v.name}</button>`).join('')}</div>
    <div class="svgbox">${barChart(all, now, metric)}</div>
    ${METRICS[metric].sub ? '<div class="lgd"><span style="--sw:var(--c-poo)"><i></i>com cocô</span><span style="--sw:var(--c-diaper)"><i></i>só xixi</span></div>' : ''}${hasToday ? '<p class="foot">A barra mais clara é hoje, até agora.</p>' : ''}</div>`;

  h += `<div class="card"><h3>Nestes 7 dias</h3><div class="hl">
    <div><b>Maior sono seguido</b><span>${longest ? span(longest) : '—'}</span></div>
    <div><b>Maior intervalo entre mamadas</b><span>${gap ? span(gap) : '—'}</span></div>
    <div><b>Maior intervalo entre cocôs</b><span>${pooGap ? spanLong(pooGap) : '—'}</span></div>
    <div><b>Peito nas mamadas</b><span>${sides.left + sides.right + sides.both ? `esquerdo ${sides.left}× · direito ${sides.right}× · os dois ${sides.both}×` : '—'}</span></div>
    ${k.pump ? `<div><b>Ordenhas</b><span>${pumps ? `${pumps} ${pumps === 1 ? 'ordenha' : 'ordenhas'} · ${pumpMl} ml no total` : '—'}</span></div>` : ''}
  </div><p class="foot">O painel só junta o que foi registrado. Não avalia o bebê.</p></div>`;
  h += longSleeps(sleep.out, evs, a, z);
  return h;
}
