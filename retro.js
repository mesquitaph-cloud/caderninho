// Retrospectiva do bebê (item 150). Um armário de madeira no quarto, com um barbante: o nascimento fica embaixo, o
// mais novo entra por cima e a capivara vai na ponta, a velocidade constante. Cada destaque (foto ou texto) surge
// grande e voa para o lugar, preso com fita ou alfinete; no fim, os totais. Só junta o que foi anotado: sem avaliar,
// sem "faltou" e sem comparar. Textos aprovados pelo Patrick em 15/12; visual aprovado em 23/12.
// Tudo é desenhado em função do tempo (draw(t)): nos testes (`test`), draw fica à mão em window.__retro.
import { esc, ageText, shortDate, CAPI, sleepIntervals, localDate, dur, reduceMotion } from './util.js';
import { kg, cmText } from './growth.js';

export const V = 80;          // velocidade do barbante, px por segundo
const PXD = 12;               // px por dia, quando não há nada apertado
export const INTRO = .4, POP = .35, HOLD = 1.7, FLY = .9, CARD_W = 150, CARD_IMG = 100, BIG_GAP = V * (POP + HOLD + FLY) + 16;
const at12 = ymd => Date.parse(ymd + 'T12:00');
const br = ymd => ymd.split('-').reverse().join('/');
const num = v => v.toLocaleString('pt-BR');

// Textos do vídeo (PROVISÓRIOS, à espera do OK do Patrick, palavra por palavra).
export const VIDEO_TEXTO = { botao: 'Compartilhar em vídeo', fazendo: 'Preparando o vídeo…', cancelar: 'Cancelar', salvo: 'Compartilhar vídeo salvo', refazer: 'Gerar de novo', titulo: 'Seu vídeo está pronto', compartilhar: 'Compartilhar', agoraNao: 'Agora não', erro: 'Não foi possível fazer o vídeo. Tente de novo.' };

export const retroTitle = (name, m) => m === 12 ? `O primeiro ano de ${name}` : m === 1 ? `O primeiro mês de ${name}` : `Os ${m} primeiros meses de ${name}`;
export const retroShort = (name, m) => (m === 12 ? '1 ano' : m === 1 ? '1 mês' : m + ' meses') + ' de ' + name;
// A retrospectiva mais recente que já pode ser vista (1, 3, 6 meses e 1 ano), ou 0.
export function retroAge(birth, now = Date.now()) {
  let got = 0;
  for (const m of [1, 3, 6, 12]) { const d = new Date(birth + 'T00:00'); d.setMonth(d.getMonth() + m); if (+d <= now) got = m; }
  return got;
}

async function allEntries(sb, babyId, since) {
  // A primeira página traz também o total; as demais vêm todas ao mesmo tempo, não uma depois da outra.
  const page = from => sb.from('entries').select('*', from ? undefined : { count: 'exact' }).eq('baby_id', babyId).gte('at', since).order('at').range(from, from + 999);
  const first = await page(0);
  if (first.error) return null;
  const rest = [];
  for (let from = 1000; from < (first.count || 0); from += 1000) rest.push(page(from));
  const more = await Promise.all(rest);
  if (more.some(r => r.error)) return null;
  return [first, ...more].flatMap(r => r.data).map(e => ({ ...e, t: Date.parse(e.at) }));
}

// O que entra na linha e nos totais. O que não foi anotado não aparece.
export function retroData({ sb, baby: b, entries, moments, photoOf, birthPhoto, measures, members, creator, names, months }) {
  const birth = b.birth_date, t0 = at12(birth);
  const end = new Date(birth + 'T00:00'); end.setMonth(end.getMonth() + months); end.setHours(23, 59, 59);
  const tEnd = Math.min(+end, Date.now()), dayEnd = localDate(tEnd);
  const inside = ymd => ymd >= birth && ymd <= dayEnd;
  const evs = entries.filter(e => e.t >= Date.parse(birth + 'T00:00') && e.t <= tEnd);
  const day = t => localDate(t);
  const when = ymd => shortDate(ymd) + (ageText(birth, ymd) && ymd !== birth ? ' · ' + ageText(birth, ymd) : '');
  const items = [{ big: true, t: t0 - 1, ymd: birth, title: `${b.name} nasceu`, sub: br(birth), img: birthPhoto }];
  for (const m of moments) if (inside(m.happened_on)) {
    const [img, img2] = [].concat(photoOf(m)).filter(Boolean);   // até 2 fotos por momento
    items.push({ big: true, t: at12(m.happened_on), ymd: m.happened_on, title: m.title, sub: when(m.happened_on), note: m.note, img, img2 });
  }
  const first = ok => evs.find(ok);
  const alert = first(e => e.poo_alert);
  if (alert) items.push({ big: true, t: alert.t, ymd: day(alert.t), title: 'Primeiro alerta marrom', sub: when(day(alert.t)), note: 'Coragem!', quote: false });
  const sleeps = sleepIntervals(evs).out.filter(([a, z]) => z - a <= 14 * 36e5);
  const longest = sleeps.reduce((m, s) => !m || s[1] - s[0] > m[1] - m[0] ? s : m, null);
  if (longest) items.push({ big: true, t: longest[1], ymd: day(longest[1]), title: 'Maior sono seguido: ' + dur(longest[1] - longest[0]), sub: when(day(longest[1])), note: 'A casa agradece.', quote: false });
  const coco = first(e => e.poo_size === 'gigante');
  if (coco) items.push({ big: true, t: coco.t, ymd: day(coco.t), title: 'Primeiro cocolossal', sub: when(day(coco.t)), note: 'Que fralda!', quote: false });
  for (const m of members) {
    const d = day(Date.parse(m.joined_at));
    if (m.user_id !== creator && inside(d) && names[m.user_id]) items.push({ t: at12(d), ymd: d, pill: `${names[m.user_id]} começou a anotar`, small: shortDate(d) });
  }
  for (const w of measures) if (w.measured_on > birth && inside(w.measured_on)) {
    const txt = [w.grams != null ? kg(w.grams) : '', w.cm != null ? cmText(w.cm) : ''].filter(Boolean).join(' · ');
    if (txt) items.push({ t: at12(w.measured_on), ymd: w.measured_on, pill: txt, small: shortDate(w.measured_on), hl: true });
  }
  for (let n = 1; n <= months; n++) {
    const d = new Date(t0); d.setMonth(d.getMonth() + n);
    if (+d <= tEnd) items.push({ t: +d, mes: n === 12 ? '1 ano' : n === 1 ? '1 mês' : n + ' meses' });
  }
  items.sort((a, b) => a.t - b.t);
  const count = ok => evs.filter(ok).length;
  const hours = Math.round(sleeps.reduce((s, [a, z]) => s + z - a, 0) / 36e5);
  const last = measures.filter(w => inside(w.measured_on)).sort((a, b) => a.measured_on < b.measured_on ? -1 : 1).pop();
  const totals = [
    [count(e => e.kind === 'feed'), 'mamadas'],
    [count(e => e.kind === 'diaper'), 'fraldas'],
    [hours && num(hours) + ' h', 'de sono anotadas'],
    [longest && dur(longest[1] - longest[0]), 'maior sono seguido'],
    [count(e => ['bath', 'tummy', 'sunbath', 'massage'].includes(e.kind)), 'tarefas feitas'],
    [count(e => e.poo_alert), 'alertas marrons'],
    [members.length > 1 && members.length, 'pessoas anotando'],
    [last?.grams != null && kg(last.grams), last?.cm != null ? cmText(last.cm) + ' em ' + shortDate(last.measured_on) : 'em ' + shortDate(last?.measured_on || birth)],
  ].filter(([v]) => v).map(([v, l]) => [typeof v === 'number' ? num(v) : v, l]);
  return { items, totals, tEnd, months, name: b.name };
}

// Daqui até openRetro é a conta que serve à animação (DOM, abaixo) e ao vídeo (canvas, em retro-video.js), assim os
// dois nunca divergem: só o desenho é de cada um. `u` é a altura de uma coisa no armário, contada do nascimento
// (embaixo) para cima; na tela, o que está em u fica em y = anchor + (ponta - u).
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = v => v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
const mix = (a, z, k) => a + (z - a) * k;

// O armário e a janela dele numa tela W×H (sat e sab: barras do sistema). Tela larga: uma coluna de 430 no meio.
export function geometry(W, H, sat = 0, sab = 0) {
  const LW = Math.min(W, 430), ox = (W - LW) / 2;
  const cab = { x: ox + 16, y: 60 + sat, w: LW - 32, h: H - 60 - 32 - sat - sab };
  const win = { x: cab.x + 8, y: cab.y + 8, w: cab.w - 16, h: cab.h - 16 };
  return { W, H, LW, ox, sat, cab, win, anchor: Math.round(win.y + win.h * .22) };
}

// Como cada evento é preso, em sequência: f = fita, p = alfinete; c = no meio, l/r = fora do meio (entorta), 2 = dois.
const FIX = ['f c', 'p l', 'f 2', 'p c', 'f r', 'p 2', 'f 2', 'f l', 'p c', 'p 2', 'p r', 'f c'];
const TILT = { c: 0, l: 4, r: -4, 2: 0 };
export const ORIGIN = { c: .5, l: .23, r: .77, 2: .5 };   // o cartão torto gira em volta de onde está preso
export function fixes({ fix, pos }) {
  const xs = { c: [CARD_W / 2], l: [34], r: [CARD_W - 34], 2: [13, CARD_W - 13] }[pos];
  return xs.map((x, n) => fix === 'p' ? { pin: true, x: x - 11, y: -13 }
    : { pin: false, x: x - 15, y: pos === '2' ? -2 : -5, ang: pos === '2' ? (n ? 40 : -40) : pos === 'r' ? 7 : -5 });
}

// A altura de cada coisa: proporcional à data, afastando só o que encostaria (assim a velocidade nunca muda).
// `hOf(i)` é a altura do cartão i, que cada desenho mede. Os marcos de mês ficam no vão entre um evento e outro.
export function place(items, t0, tEnd, LW, hOf) {
  let prev = null, lastBig = -BIG_GAP, side = 'l', months = [], n = 0;
  for (const [i, it] of items.entries()) {
    if (it.mes) { months.push(it); continue; }
    [it.fix, it.pos] = FIX[n++ % FIX.length].split(' ');
    it.rot = TILT[it.pos]; it.h = hOf(i); it.lado = side; side = side === 'l' ? 'r' : 'l';
    it.x = LW / 2 + (it.lado === 'l' ? -28 : 28);
    let u = 0;
    if (prev) {
      u = Math.max((it.t - t0) / 864e5 * PXD, prev.u + (Math.max(prev.h, it.h) / 2 + 16) / .43);
      if (months.length) u = Math.max(u, prev.u + prev.h / 2 + it.h / 2 + 40 + 26 * months.length);
      if (it.big) u = Math.max(u, lastBig + BIG_GAP);
    }
    it.u = Math.round(u);
    if (months.length) {
      const lo = prev.u + prev.h / 2, hi = it.u - it.h / 2;
      months.forEach((m, k) => m.u = Math.round(lo + (hi - lo) * (k + 1) / (months.length + 1)));
      months = [];
    }
    if (it.big) lastBig = it.u;
    prev = it;
  }
  const top = prev.u + prev.h / 2, uEnd = Math.round(Math.max(top + 160, (tEnd - t0) / 864e5 * PXD));
  months.forEach((m, k) => m.u = Math.round(top + 32 + (uEnd - top - 120) * k / months.length));
  return uEnd;
}

// O barbante frouxo: vai de alfinete em alfinete passando pelo meio de cada evento, que fica por cima dele. Devolve
// os alfinetes, as curvas (y contado do alto: y = uEnd - u) e xAt(u), onde a capivara está quando a ponta chega em u.
export function twine(items, uEnd, LW) {
  const evs = items.filter(i => !i.mes), pins = [], nodes = [];
  const pin = u => { const p = { x: pins.length % 2 ? LW - 46 : 46, u: Math.round(u) }; pins.push(p); nodes.push(p); };
  pin(evs[0].u - 130);
  evs.forEach((e, i) => {
    nodes.push(e);
    const next = i < evs.length - 1 ? evs[i + 1].u : uEnd, k = Math.max(1, Math.round((next - e.u) / 260));
    if (i === evs.length - 1 && k === 1) return pin(e.u + 100);
    for (let j = 0; j < k; j++) pin(e.u + (next - e.u) * (j + .5) / k);
  });
  nodes.push({ x: LW / 2, u: uEnd });
  const segs = nodes.slice(1).map((b, n) => {
    const a = nodes[n], y0 = uEnd - a.u, y1 = uEnd - b.u, dx = b.x - a.x, sag = n < nodes.length - 3 ? 30 : 10;
    return [a.x, y0, a.x + dx * .15, y0 + (y1 - y0) * .2 + sag, b.x - dx * .45, y1 - (y1 - y0) * .2 + sag, b.x, y1];
  });
  const xs = [], ys = [];
  for (const [ax, ay, bx, by, cx, cy, dx, dy] of segs) for (let k = 0; k <= 40; k++) {
    const t = k / 40, v = 1 - t;
    xs.push(v * v * v * ax + 3 * v * v * t * bx + 3 * v * t * t * cx + t * t * t * dx);
    ys.push(v * v * v * ay + 3 * v * v * t * by + 3 * v * t * t * cy + t * t * t * dy);
  }
  const low = ys.slice();   // o maior y dali para a frente: a barriga da curva desce um pouco antes de subir
  for (let i = low.length - 2; i >= 0; i--) low[i] = Math.max(low[i], low[i + 1]);
  const xAt = u => {
    const goal = uEnd - u - .5;
    let lo = 0, hi = low.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (low[m] >= goal) lo = m; else hi = m - 1; }
    return xs[lo];
  };
  return { pins, segs, xAt };
}

// As estrelas da parede: [x, y, tamanho, salto x, salto y] numa tela de 390×844. À noite piscam devagar e mudam de
// lugar enquanto estão apagadas; de dia ficam paradas.
export const STARS = [[70, 42, 10, 26, 0], [168, 40, 12, -30, 1], [262, 43, 10, 24, -1], [3, 96, 10, 0, 40], [378, 150, 9, 0, 36], [3, 262, 9, 0, -34],
  [377, 330, 10, 0, 44], [3, 430, 10, 0, 30], [378, 520, 9, 0, -40], [4, 610, 9, 0, 36], [377, 700, 10, 0, 30], [3, 742, 10, 0, -30], [110, 828, 10, 30, 0], [268, 829, 9, -28, 0]];
export const STAR = 'M12 2.5l2.8 6 6.6.8-4.9 4.5 1.3 6.5-5.8-3.2-5.8 3.2 1.3-6.5L2.6 9.3l6.6-.8z';
export const starAt = (n, geo) => { const [x, y, size] = STARS[n]; return { x: geo.ox + x * geo.LW / 390, y: y * geo.H / 844 + (y < 60 ? geo.sat : 0), size }; };
export const starTime = n => ({ dur: 17 + n % 7, delay: (n * 4.7) % 17 });
export function starState(n, t) {
  const { dur, delay } = starTime(n), p = ((t + delay) % dur) / dur, moved = p > .46;
  const op = p < .12 ? .9 * p / .12 : p < .34 ? .9 : p < .46 ? .9 * (.46 - p) / .12 : p < .6 ? .9 * (p - .46) / .14 : p < .84 ? .9 : .9 * (1 - p) / .16;
  const grow = p < .12 ? p / .12 : p < .34 ? 1 : p < .46 ? (.46 - p) / .12 : p < .6 ? (p - .46) / .14 : p < .84 ? 1 : (1 - p) / .16;
  return { op, scale: .6 + .4 * grow, dx: moved ? STARS[n][3] : 0, dy: moved ? STARS[n][4] : 0 };
}

export const tOf = u => INTRO + u / V;   // a ponta do barbante chega em u neste instante, sempre na mesma velocidade
export function retroTimes(items, uEnd) {
  const lastBig = items.filter(i => i.big).pop();
  const tArrive = Math.max(tOf(uEnd), lastBig ? tOf(lastBig.u) + POP + HOLD + FLY + .2 : 0);
  return { tArrive, total: tArrive + 1.6 };
}
export const pinOp = (t, u) => u <= 0 ? 1 : clamp((t - tOf(u) + .05) / .2);
// Tudo o que muda a cada instante, sem tocar na tela. `capH(i, largura)` é a altura do texto do cartão grande i.
export function frameState(t, { items, uEnd, xAt, tArrive, geo, capH }) {
  const { anchor, ox, LW, H, sat } = geo;
  const tip = Math.min(uEnd, Math.max(0, (t - INTRO) * V));
  let show = -1;
  const nodes = items.map((it, i) => {
    const since = t - tOf(it.u);
    if (!it.big) return { op: clamp(since / .3) };
    const landed = since >= POP + HOLD + FLY;
    if (since >= 0 && !landed) show = i;
    return { op: landed ? 1 : 0 };
  });
  let big = null;
  if (show >= 0) {
    const it = items[show], since = t - tOf(it.u);
    // Grande no alto; no voo, o mesmo cartão encolhe até o lugar dele, que continua descendo com o barbante.
    const k = ease(clamp((since - POP - HOLD) / FLY));
    const bw = Math.min(LW - 48, 342), bImg = it.img ? Math.min(it.img2 ? bw * .8 : bw, H * .42) : 0;
    const bx = ox + (LW - bw) / 2, by = sat + (it.img ? 90 : Math.round(H * .3));
    const sx = ox + it.x - CARD_W / 2, sy = anchor + tip - it.u - it.h / 2, pop = clamp(since / POP);
    // O texto grande some na primeira metade do voo e o do cartão pequeno (o mesmo do lugar) entra na segunda:
    // assim não há salto no meio e o fim é igual ao cartão do armário.
    const artH = it.img ? mix(bImg, CARD_IMG, k) : 0;
    big = { i: show, k, left: mix(bx, sx, k), top: mix(by, sy, k), width: mix(bw, CARD_W, k), height: mix(bImg + capH(show, bw), it.h, k), bw,
      opacity: pop, scale: .92 + .08 * ease(pop), rot: it.rot * k, artH, radius: mix(20, 16, k), shadow: Math.round(100 * (1 - k)),
      tbOp: 1 - clamp(k / (it.img ? .4 : .5)), tsTop: artH, tsOp: it.img ? clamp((k - .35) / .4) : clamp((k - .25) / .5) };
  }
  const end = clamp((t - tArrive - .8) / .6);
  return { tip, tipX: ox + xAt(tip), dy: anchor + tip - uEnd, atToday: tip >= uEnd, bar: clamp(t / tArrive), nodes, big, end };
}

const art = it => [it.img, it.img2].filter(Boolean).map(u => `<img src="${esc(u)}" alt="">`).join('');
const photo = it => it.img ? `<div class="rt-art${it.img2 ? ' dois' : ''}">${art(it)}</div>` : '';
const caption = it => it.pill ? `<div class="rt-txt rt-pill"><span>${esc(it.small)}</span><b>${esc(it.pill)}</b></div>`
  : `<div class="rt-txt"><b>${esc(it.title)}</b><span>${esc(it.sub)}</span></div>`;
const PIN = '<svg viewBox="0 0 24 28"><path d="M12 12L17 24"/><circle class="h" cx="11" cy="10" r="8"/><circle class="s" cx="8.5" cy="7.5" r="2.2"/></svg>';
const RING = '<circle class="o" cx="16" cy="16" r="10"/><circle class="h" cx="16" cy="16" r="6.5"/><circle class="s" cx="14" cy="14" r="1.8"/>';

// video (opcional): o gerenciador do app { pode, estado, iniciar, cancelar, compartilhar, assinar, aberto }.
// O botão só aparece se o aparelho consegue; o menu de compartilhar só abre num toque.
export function openRetro(data, { test = false, onClose, video = null } = {}) {
  const { items, totals, months, name, tEnd } = data;
  const el = document.createElement('div');
  el.className = 'rtov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', retroTitle(name, months));
  const stars = `<div class="rt-sky">${STARS.map(() => `<svg class="rt-star" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`).join('')}</div>`;
  el.innerHTML = `${stars}<div class="rt-cab"><i></i><i></i></div>
    <div class="rt-win"><div class="rt-clip"><div class="rt-move rt-str"></div></div>
      <div class="rt-move rt-things">${items.map((it, i) => it.mes ? `<div class="rt-mes" data-i="${i}"><span>${it.mes}</span></div>` : '').join('')}<div class="rt-pins"></div>
        ${items.map((it, i) => it.mes ? '' : `<article class="rt-ev" data-i="${i}"><div class="rt-tilt"><div class="rt-face">${photo(it)}${caption(it)}</div></div></article>`).join('')}</div>
      <div class="rt-tip">${CAPI}<span hidden>Hoje</span></div></div>
    <div class="rt-bar"><i></i></div><button class="rt-x" aria-label="Fechar">×</button>
    <div class="rt-big" hidden><div class="rt-art"></div><div class="rt-txt rt-tb"><b></b><span></span><p></p></div><div class="rt-ts"></div></div>
    <div class="rt-end" hidden>${stars}<div class="rt-sum"><div class="rt-head">${CAPI}<h2>${esc(retroShort(name, months))}</h2></div>
      ${totals.length ? `<div class="rt-grid">${totals.map(([v, l]) => `<div class="rt-tile"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>` : ''}
      <div class="rt-foot"><button class="save" data-rt="again">Ver de novo</button>${video ? `<div class="rt-prog"><button class="ghost rt-vb" data-rt="video" hidden><i></i><span>${VIDEO_TEXTO.botao}</span></button><button class="ghost" data-rt="cancel" hidden>${VIDEO_TEXTO.cancelar}</button></div><button class="ghost" data-rt="refazer" hidden>${VIDEO_TEXTO.refazer}</button>` : ''}<button class="ghost" data-rt="close">Fechar</button><small>soneca.app.br</small></div></div></div>`;
  document.body.appendChild(el);
  const $ = s => el.querySelector(s), big = $('.rt-big'), end = $('.rt-end'), bar = $('.rt-bar i'), tip = $('.rt-tip'), today = tip.querySelector('span');
  const nodes = new Map([...el.querySelectorAll('[data-i]')].map(n => [+n.dataset.i, n]));
  const bigText = it => {
    big.querySelector('.rt-tb b').textContent = it.title; big.querySelector('.rt-tb span').textContent = it.sub;
    big.querySelector('.rt-tb p').textContent = it.note ? (it.quote === false ? it.note : '“' + it.note + '”') : '';
  };
  const px = (n, o) => { for (const k in o) n.style[k] = o[k] + 'px'; };
  let geo, uEnd, line, times, capCache, size = '', cur = -1;
  const capH = (i, bw) => {
    if (!capCache.has(i)) {
      const was = big.hidden; big.hidden = false; big.style.width = bw + 'px'; bigText(items[i]);
      capCache.set(i, big.querySelector('.rt-tb').offsetHeight); big.hidden = was; cur = -1;
    }
    return capCache.get(i);
  };
  // Monta o armário para o tamanho da tela (de novo se ela mudar): mede os cartões e põe cada coisa no lugar.
  function build() {
    const sat = $('.rt-bar').offsetTop - 22, sab = parseFloat(getComputedStyle(el).paddingBottom) || 0;
    geo = geometry(el.clientWidth, el.clientHeight, sat, sab); capCache = new Map(); cur = -1;
    const { LW, ox, cab, win, anchor } = geo;
    uEnd = place(items, items[0].t, tEnd, LW, i => nodes.get(i).querySelector('.rt-face').offsetHeight);
    line = twine(items, uEnd, LW); times = retroTimes(items, uEnd);
    px($('.rt-cab'), { left: cab.x, top: cab.y, width: cab.w, height: cab.h });
    px($('.rt-win'), { left: win.x, top: win.y, width: win.w, height: win.h });
    $('.rt-clip').style.clipPath = `inset(${anchor - win.y - 2}px 0 0 0)`;   // o barbante só existe até a ponta
    for (const n of el.querySelectorAll('.rt-move')) n.style.left = ox - win.x + 'px';
    px(tip, { top: anchor - win.y - 43 });
    px($('.rt-bar'), { left: ox + 16, width: LW - 70 }); px($('.rt-x'), { right: ox + 6 });
    // Cada curva num desenho pequeno próprio: um SVG do tamanho de um ano pesaria no celular.
    $('.rt-str').innerHTML = line.segs.map(([ax, ay, bx, by, cx, cy, dx, dy]) => {
      const x = Math.min(ax, bx, cx, dx) - 4, y = Math.min(ay, by, cy, dy) - 4, w = Math.max(ax, bx, cx, dx) + 4 - x, h = Math.max(ay, by, cy, dy) + 4 - y;
      return `<svg style="left:${x}px;top:${y}px" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><path d="M${ax} ${ay}C${bx} ${by} ${cx} ${cy} ${dx} ${dy}"/></svg>`;
    }).join('');
    $('.rt-pins').innerHTML = line.pins.map(p => `<svg class="rt-ring" viewBox="0 0 32 32" style="left:${p.x - 16}px;top:${uEnd - p.u - 16}px">${RING}</svg>`).join('');
    items.forEach((it, i) => {
      const n = nodes.get(i);
      if (it.mes) return void px(n, { top: uEnd - it.u - 13, width: LW });
      px(n, { left: it.x - CARD_W / 2, top: uEnd - it.u - it.h / 2 });
      const tilt = n.firstElementChild;
      tilt.style.transform = it.rot ? `rotate(${it.rot}deg)` : ''; tilt.style.transformOrigin = `${ORIGIN[it.pos] * 100}% 5px`;
      tilt.querySelectorAll('.rt-fix').forEach(f => f.remove());
      tilt.insertAdjacentHTML('beforeend', fixes(it).map(f => `<span class="rt-fix ${f.pin ? 'rt-pino' : 'rt-fita'}" style="left:${f.x}px;top:${f.y}px${f.pin ? '' : `;transform:rotate(${f.ang}deg)`}">${f.pin ? PIN : ''}</span>`).join(''));
    });
    for (const sky of el.querySelectorAll('.rt-sky')) [...sky.children].forEach((n, i) => {
      const s = starAt(i, geo), { dur, delay } = starTime(i);
      px(n, { left: s.x, top: s.y, width: s.size, height: s.size });
      n.style.setProperty('--bx', STARS[i][3] + 'px'); n.style.setProperty('--by', STARS[i][4] + 'px');
      n.style.animationDuration = dur + 's'; n.style.animationDelay = -delay + 's';
    });
  }
  function draw(t) {
    const now = el.clientWidth + 'x' + el.clientHeight;
    if (now !== size) { size = now; build(); }
    const f = frameState(t, { items, uEnd, xAt: line.xAt, tArrive: times.tArrive, geo, capH });
    for (const n of el.querySelectorAll('.rt-move')) n.style.transform = `translateY(${f.dy - geo.win.y}px)`;
    tip.style.left = f.tipX - geo.win.x - 40 + 'px'; today.hidden = !f.atToday;
    bar.style.width = f.bar * 100 + '%';
    nodes.forEach((n, i) => { n.style.opacity = f.nodes[i].op; });
    const rings = $('.rt-pins').children;
    line.pins.forEach((p, i) => { rings[i].style.opacity = pinOp(t, p.u); });
    const g = f.big;
    if (!g) big.hidden = true;
    else {
      const it = items[g.i], box = big.querySelector('.rt-art'), ts = big.querySelector('.rt-ts');
      if (cur !== g.i) {
        cur = g.i;
        box.style.display = it.img ? '' : 'none'; box.innerHTML = art(it); box.classList.toggle('dois', !!it.img2);
        bigText(it); big.querySelector('.rt-tb').style.width = g.bw + 'px'; ts.innerHTML = caption(it);
      }
      big.hidden = false;
      Object.assign(big.style, { left: g.left + 'px', top: g.top + 'px', width: g.width + 'px', height: g.height + 'px', opacity: g.opacity,
        transformOrigin: `${ORIGIN[it.pos] * 100}% 5px`, transform: `rotate(${g.rot}deg) scale(${g.scale})`, borderRadius: g.radius + 'px',
        boxShadow: `0 14px 34px color-mix(in srgb, var(--rt-shadow) ${g.shadow}%, transparent)` });
      box.style.height = g.artH + 'px';
      big.querySelector('.rt-tb').style.opacity = g.tbOp; big.querySelector('.rt-tb').style.top = g.artH + 'px';
      ts.style.top = g.tsTop + 'px'; ts.style.opacity = g.tsOp;
    }
    end.hidden = f.end <= 0; end.style.opacity = f.end;
  }
  let start = null, raf = 0, at = 0;
  const frame = now => { start ??= now - at * 1000; at = (now - start) / 1000; draw(Math.min(at, times.total)); if (at < times.total) raf = requestAnimationFrame(frame); };
  const play = () => { cancelAnimationFrame(raf); start = null; raf = requestAnimationFrame(frame); };
  // Vídeo (gerenciador global em app.js): botão → progresso (com Cancelar) → vídeo salvo. Fechar esta tela não cancela:
  // a geração continua e a faixa do topo mostra o andamento.
  const vBtn = $('[data-rt="video"]'), vRef = $('[data-rt="refazer"]'), vCan = $('[data-rt="cancel"]');
  let vOff = null, vOk = false;
  const vRender = () => {
    if (!vBtn || !vOk) return;
    const e = video.estado(), fazendo = e.fase === 'fazendo';
    vBtn.hidden = false; vCan.hidden = !fazendo; vRef.hidden = fazendo || !e.salvo;
    vBtn.classList.toggle('fazendo', fazendo); vBtn.disabled = fazendo;
    if (fazendo) vBtn.setAttribute('aria-busy', 'true'); else vBtn.removeAttribute('aria-busy');
    vBtn.querySelector('i').style.width = fazendo ? e.pct + '%' : '0';
    vBtn.querySelector('span').textContent = fazendo ? VIDEO_TEXTO.fazendo + ' ' + e.pct + ' %' : e.salvo ? VIDEO_TEXTO.salvo : VIDEO_TEXTO.botao;
  };
  if (video) {
    video.aberto?.(true);
    video.pode().then(ok => { if (ok && el.isConnected) { vOk = true; vOff = video.assinar(vRender); vRender(); } }, () => {});
  }
  const close = () => { vOff?.(); video?.aberto?.(false); cancelAnimationFrame(raf); el.remove(); delete window.__retro; onClose?.(); };
  $('.rt-x').onclick = close;
  el.tabIndex = -1; el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); $('.rt-x').focus({ preventScroll: true });
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-rt]')?.dataset.rt;
    if (a === 'close') close();
    else if (a === 'again') { at = 0; cur = -1; play(); }
    else if (a === 'video') { if (video.estado().salvo) video.compartilhar(); else video.iniciar(data); }
    else if (a === 'refazer') video.iniciar(data);
    else if (a === 'cancel') video.cancelar();
  });
  draw(0);
  if (test) window.__retro = { data, ...times, seek: t => { cancelAnimationFrame(raf); at = t; draw(t); }, play,
    bigs: items.filter(i => i.big).map(i => ({ title: i.title, t: tOf(i.u) })) };
  if (reduceMotion() && !test) draw(times.total);   // sem movimento: direto nos totais
  else if (!test) play();
  return close;
}

export { allEntries };
