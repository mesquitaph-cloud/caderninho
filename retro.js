// Retrospectiva do bebê (item 150). A linha desce a velocidade constante do nascimento até hoje; cada
// destaque (foto ou texto) surge grande e voa para o lugar, sem a linha parar; no fim, os totais. Só junta o que
// foi anotado: sem avaliar, sem "faltou" e sem comparar. Textos aprovados pelo Patrick em 15/12.
// Tudo é desenhado em função do tempo (draw(t)): nos testes (`test`), draw fica à mão em window.__retro.
import { esc, ageText, shortDate, CAPI, sleepIntervals, localDate, dur, reduceMotion } from './util.js';
import { kg, cmText } from './growth.js';

const V = 80;                 // velocidade da linha, px por segundo
const PXD = 12;               // px por dia, quando não há nada apertado
const INTRO = .4, POP = .35, HOLD = 1.7, FLY = .9, BIG_GAP = V * (POP + HOLD + FLY) + 16;
const CARD_IMG = 104;         // altura da foto no cartão pequeno (o mesmo da linha do tempo)
const at12 = ymd => Date.parse(ymd + 'T12:00');
const br = ymd => ymd.split('-').reverse().join('/');
const num = v => v.toLocaleString('pt-BR');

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
    const img = photoOf(m);
    items.push({ big: true, t: at12(m.happened_on), ymd: m.happened_on, title: m.title, sub: when(m.happened_on), note: m.note, img });
  }
  const first = ok => evs.find(ok);
  const alert = first(e => e.poo_alert);
  if (alert) items.push({ big: true, t: alert.t, ymd: day(alert.t), title: 'Primeiro alerta marrom', sub: when(day(alert.t)), note: 'Coragem!', quote: false });
  const sleeps = sleepIntervals(evs).out.filter(([a, z]) => z - a <= 14 * 36e5);
  const longest = sleeps.reduce((m, s) => !m || s[1] - s[0] > m[1] - m[0] ? s : m, null);
  if (longest) items.push({ big: true, t: longest[1], ymd: day(longest[1]), title: 'Maior sono seguido: ' + dur(longest[1] - longest[0]), sub: when(day(longest[1])), note: 'A casa agradece.', quote: false });
  const coco = first(e => e.poo_size === 'gigante');
  if (coco) items.push({ t: coco.t, ymd: day(coco.t), pill: 'Primeiro cocolossal', small: 'Que fralda!' });
  for (const m of members) {
    const d = day(Date.parse(m.joined_at));
    if (m.user_id !== creator && inside(d) && names[m.user_id]) items.push({ t: at12(d), ymd: d, pill: `${names[m.user_id]} começou a anotar`, small: shortDate(d) });
  }
  for (const w of measures) if (w.measured_on > birth && inside(w.measured_on)) {
    const txt = [w.grams != null ? kg(w.grams) : '', w.cm != null ? cmText(w.cm) : ''].filter(Boolean).join(' · ');
    if (txt) items.push({ t: at12(w.measured_on), ymd: w.measured_on, pill: txt, small: shortDate(w.measured_on) });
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

// A altura de cada item: proporcional à data, afastando só o que encostaria (assim a linha nunca muda de
// velocidade). Os cartões alternam esquerda e direita; o resto vai no meio da linha.
function place(items, t0, tEnd) {
  const Y0 = 0, bottom = { l: 0, r: 0 };
  let lastY = 0, lastBig = -BIG_GAP, side = 'l';
  for (const it of items) {
    let y = Math.max(Y0 + (it.t - t0) / 864e5 * PXD, lastY + 34, 0);
    if (it.side || it.big) {
      it.lado = side; side = side === 'l' ? 'r' : 'l';
      y = Math.max(y, bottom[it.lado] + 30);
      if (it.big) { y = Math.max(y, lastBig + BIG_GAP); lastBig = y; }
      bottom[it.lado] = y + (it.img ? CARD_IMG + 62 : 62);
    } else {
      const h = it.mes ? 24 : 48;
      y = Math.max(y, bottom.l + h / 2 + 10, bottom.r + h / 2 + 10);
      bottom.l = bottom.r = y + h / 2;
    }
    it.y = lastY = y;
  }
  return Math.max(bottom.l, bottom.r, Y0 + (tEnd - t0) / 864e5 * PXD) + 40;
}

const art = it => it.img ? `<img src="${esc(it.img)}" alt="">` : '';
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = v => v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
const mix = (a, z, k) => a + (z - a) * k;

export function openRetro(data, { test = false, onClose } = {}) {
  const { items, totals, months, name, tEnd } = data;
  const yToday = place(items, items[0].t, tEnd);
  const el = document.createElement('div');
  el.className = 'rtov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', retroTitle(name, months));
  el.innerHTML = `<div class="rt-track"><span class="rt-line"></span>
      ${items.map((it, i) => it.mes ? `<span class="rt-mes" data-i="${i}" style="top:${it.y}px">${it.mes}</span>`
        : it.pill ? `<div class="rt-pill" data-i="${i}" style="top:${it.y}px"><small>${esc(it.small)}</small><b>${esc(it.pill)}</b></div>`
        : `<article class="rt-card ${it.lado}" data-i="${i}" style="top:${it.y - 22}px"><i></i>${it.img ? `<div class="rt-art">${art(it)}</div>` : ''}<div class="rt-txt"><b>${esc(it.title)}</b><span>${esc(it.sub)}</span></div></article>`).join('')}
      <div class="rt-tip">${CAPI}<span hidden>Hoje</span></div></div>
    <div class="rt-bar"><i></i></div><button class="rt-x" aria-label="Fechar">×</button>
    <div class="rt-big" hidden><div class="rt-art"></div><div class="rt-txt rt-tb"><b></b><span></span><p></p></div><div class="rt-txt rt-ts"><b></b><span></span></div></div>
    <div class="rt-end" hidden><div class="rt-head">${CAPI}<h2>${esc(retroShort(name, months))}</h2></div>
      <div class="rt-grid">${totals.map(([v, l]) => `<div class="rt-tile"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
      <div class="rt-foot"><button class="save" data-rt="again">Ver de novo</button><button class="ghost" data-rt="close">Fechar</button><small>soneca.app.br</small></div></div>`;
  document.body.appendChild(el);
  const $ = s => el.querySelector(s), track = $('.rt-track'), line = $('.rt-line'), tip = $('.rt-tip'), big = $('.rt-big'), end = $('.rt-end'), bar = $('.rt-bar i');
  const nodes = [...track.querySelectorAll('[data-i]')];
  // A ponta da linha chega em y no instante INTRO + y / V, sempre na mesma velocidade.
  const when = y => INTRO + y / V;
  const lastBig = items.filter(i => i.big).pop();
  const tArrive = Math.max(when(yToday), lastBig ? when(lastBig.y) + POP + HOLD + FLY + .2 : 0);
  const total = tArrive + 1.6;
  let cur = -1;
  function draw(t) {
    const W = el.clientWidth, H = el.clientHeight, anchor = Math.round(H * .76);
    const tipY = Math.min(yToday, Math.max(0, (t - INTRO) * V)), cam = tipY - anchor;
    track.style.transform = `translateY(${-cam}px)`;
    line.style.height = tipY + 'px';
    tip.style.top = tipY + 'px'; tip.querySelector('span').hidden = tipY < yToday;
    bar.style.width = clamp(t / tArrive) * 100 + '%';
    let show = -1;
    for (const n of nodes) {
      const it = items[+n.dataset.i], since = t - when(it.y);
      if (it.big) {
        n.style.opacity = since >= 0 ? 1 : 0;
        n.classList.toggle('wait', since < POP + HOLD + FLY);
        if (since >= 0 && since < POP + HOLD + FLY) show = +n.dataset.i;
      } else n.style.opacity = clamp(since / .3);
    }
    if (show < 0) big.hidden = true;
    else {
      const it = items[show], since = t - when(it.y);
      if (cur !== show) {
        cur = show;
        big.className = 'rt-big'; big.querySelector('.rt-art').style.display = it.img ? '' : 'none';
        big.querySelector('.rt-art').innerHTML = art(it);
        for (const t of big.querySelectorAll('.rt-txt')) { t.querySelector('b').textContent = it.title; t.querySelector('span').textContent = it.sub; }
        big.querySelector('.rt-tb p').textContent = it.note ? (it.quote === false ? it.note : '“' + it.note + '”') : '';
      }
      big.hidden = false;
      // Grande no alto; no voo, o mesmo cartão encolhe até o lugar dele, que continua subindo com a linha.
      const slot = nodes.find(n => +n.dataset.i === show), k = ease(clamp((since - POP - HOLD) / FLY));
      const bw = Math.min(W - 48, 342), bImg = it.img ? Math.min(bw, H * .42) : 0, bx = (W - bw) / 2, by = it.img ? 56 : 150;
      const sx = slot.offsetLeft + track.offsetLeft, sy = slot.offsetTop - cam, sw = slot.offsetWidth, sh = slot.offsetHeight;
      const pop = clamp(since / POP), capH = it.note ? 116 : 84;
      Object.assign(big.style, { left: mix(bx, sx, k) + 'px', top: mix(by, sy, k) + 'px', width: mix(bw, sw, k) + 'px', height: mix(bImg + capH, sh, k) + 'px', opacity: pop, transform: `scale(${.92 + .08 * ease(pop)})` });
      // O texto grande some na primeira metade do voo e o do cartão pequeno (o mesmo do lugar) entra na segunda:
      // assim não há salto no meio e o fim é igual ao cartão da linha.
      const artH = it.img ? mix(bImg, CARD_IMG, k) : 0;
      big.querySelector('.rt-art').style.height = artH + 'px';
      big.style.borderRadius = mix(20, 16, k) + 'px';
      big.style.boxShadow = `0 14px 40px color-mix(in srgb, var(--scrim) ${Math.round(100 * (1 - k))}%, transparent)`;
      big.querySelector('.rt-tb').style.opacity = 1 - clamp(k / (it.img ? .4 : .5));
      const ts = big.querySelector('.rt-ts'); ts.style.top = artH + 'px'; ts.style.opacity = it.img ? clamp((k - .35) / .4) : clamp((k - .25) / .5);
    }
    const e = clamp((t - tArrive - .8) / .6);
    end.hidden = e <= 0; end.style.opacity = e;
  }
  let start = null, raf = 0, at = 0;
  const frame = now => { start ??= now - at * 1000; at = (now - start) / 1000; draw(Math.min(at, total)); if (at < total) raf = requestAnimationFrame(frame); };
  const play = () => { cancelAnimationFrame(raf); start = null; raf = requestAnimationFrame(frame); };
  const close = () => { cancelAnimationFrame(raf); el.remove(); delete window.__retro; onClose?.(); };
  $('.rt-x').onclick = close;
  el.tabIndex = -1; el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); $('.rt-x').focus({ preventScroll: true });
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-rt]')?.dataset.rt;
    if (a === 'close') close();
    else if (a === 'again') { at = 0; cur = -1; play(); }
  });
  if (test) window.__retro = { total, tArrive, seek: t => { cancelAnimationFrame(raf); at = t; draw(t); }, play,
    bigs: items.filter(i => i.big).map(i => ({ title: i.title, t: when(i.y) })) };
  draw(0);
  if (reduceMotion() && !test) draw(total);   // sem movimento: direto nos totais
  else if (!test) play();
  return close;
}

export { allEntries };
