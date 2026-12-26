// A retrospectiva em vídeo (item 150): os mesmos quadros da animação, desenhados num canvas 9:16 e codificados
// em MP4 (H.264, sem som) no próprio aparelho. As fotos e os dados não saem do celular. O tempo, a posição de cada
// item e o voo dos cartões vêm de retro.js: a tela e o vídeo fazem a mesma conta; aqui só se desenha.
import { CAPI } from './util.js';
import { retroShort, retroTimes, frameState, place, twine, geometry, fixes, pinOp, starAt, starState, STARS, STAR, ORIGIN, tOf, CARD_W, CARD_IMG } from './retro.js';
import { mp4Head } from './mp4.js';

const LW = 390;                         // largura lógica do desenho (a de um iPhone comum); o vídeo só amplia
const FPS = 30;
const SIZES = [[720, 1280], [1080, 1920]];
const CODECS = ['avc1.42001f', 'avc1.42002a', 'avc1.4d002a'];   // Baseline 3.1 e 4.2, Main 4.2

// Escolhe o menor tamanho e o primeiro codec que o aparelho codifica; null se nenhum.
// seconds: a duração do vídeo. O WhatsApp só aceita vídeo de até ~16 MB sem pedir para cortar; como a família não quer
// corte nem aceleração, o que dá para ajustar é a taxa: a mais alta possível, mas com o arquivo abaixo de ~14 MB.
export const MAX_BYTES = 14e6;
export const bitrateFor = (width, height, seconds) => Math.round(Math.min(width * height * FPS * .1, Math.max(MIN_BPS, MAX_BYTES * 8 * .94 / Math.max(1, seconds))));
const MIN_BPS = 5e5;
export async function videoConfig(size = 0, seconds = 20) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  const [width, height] = SIZES[size];
  for (const codec of CODECS) {
    const c = { codec, width, height, bitrate: bitrateFor(width, height, seconds), framerate: FPS, avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch { /* tenta o próximo */ }
  }
  return null;
}
let podeCache;
export const canMakeVideo = () => podeCache ??= videoConfig().then(c => !!c, () => false);

const VARS = [...['wall', 'niche', 'wood', 'frame', 'ink', 'mute', 'twine', 'tape', 'pin', 'pin-shine', 'pin-ink', 'chip', 'star', 'capi', 'shadow'].map(n => 'rt-' + n), 'gorro', 'gorro-ink', 'gorro-pelo', 'gorro-pelo-ink'];
const readColors = () => { const css = getComputedStyle(document.documentElement); return Object.fromEntries(VARS.map(n => [n, css.getPropertyValue('--' + n).trim()])); };

// Mesmo critério do CSS: o tema escolhido no app ou, sem escolha, o do aparelho. Só à noite as estrelas piscam.
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

// Cada foto é buscada só perto da hora de aparecer e solta depois: sem limite de fotos, a memória não cresce.
// fetch (e não <img crossorigin>) para o erro de CORS vir claro; a foto vai para um canvas pequeno.
async function loadPhoto(url) {
  let obj = '';
  try {
    // Endereço do próprio aparelho (blob:, data:) vai direto; o do Supabase vai por fetch (a política do app só deixa ele).
    if (!/^(blob|data):/.test(url)) obj = URL.createObjectURL(await (await fetch(url)).blob());
    const im = new Image(); im.src = obj || url; await im.decode();
    const w = im.naturalWidth || 400, h = im.naturalHeight || 400, k = Math.min(1, 900 / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c;
  } catch { return null; } finally { if (obj) URL.revokeObjectURL(obj); }
}

const capiPaths = (() => {
  if (typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(CAPI.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  return [...doc.querySelectorAll('path')].map(p => ({ d: new Path2D(p.getAttribute('d')), cl: p.getAttribute('class') || '', hat: !!p.closest('.gorro') }));
})();

// O desenhista: draw(t) pinta o quadro do instante t, como a tela faria. Sem tocar na página.
export function retroPainter(data, { width = 720, height = 1280, colors = readColors(), natal = document.documentElement.classList.contains('natal'),
  night = isDark() } = {}) {
  const { items, totals, months, name, tEnd } = data;
  const k = width / LW, W = LW, H = height / k;
  const geo = geometry(W, H), { cab, win, anchor, ox } = geo;
  const cv = document.createElement('canvas'); cv.width = width; cv.height = height;
  const g = cv.getContext('2d');
  const C = n => colors['rt-' + n];
  const F = (w, px) => `${w} ${px}px "DM Sans", system-ui, sans-serif`;
  const photos = new Map();           // índice do item → canvases das fotos (até 2; null se falhou)
  const loading = new Map();

  const round = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const box = (x, y, w, h, r, fill) => { round(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  const circle = (x, y, r, fill, stroke, lw) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
  // Quebra o texto em linhas que cabem em max (palavra maior que a linha é partida, como overflow-wrap:anywhere).
  const wrap = (s, max, font) => {
    g.font = font; const out = []; let line = '';
    for (const w of String(s).split(/\s+/).filter(Boolean)) {
      let cand = line ? line + ' ' + w : w;
      if (g.measureText(cand).width <= max) { line = cand; continue; }
      if (line) out.push(line);
      line = w;
      while (g.measureText(line).width > max && line.length > 1) { let n = line.length - 1; while (n > 1 && g.measureText(line.slice(0, n)).width > max) n--; out.push(line.slice(0, n)); line = line.slice(n); }
    }
    if (line) out.push(line);
    return out.length ? out : [''];
  };
  const lines = (arr, x, y, lh, font, fill, align = 'left') => { g.font = font; g.fillStyle = fill; g.textAlign = align; g.textBaseline = 'alphabetic'; arr.forEach((l, i) => g.fillText(l, x, y + i * lh + lh * .5 + 0.34 * parseFloat(font.match(/(\d+(\.\d+)?)px/)[1]))); return y + arr.length * lh; };

  // O cartão pequeno: a altura vem do texto (o mesmo que o CSS faz na tela).
  const cache = new Map();
  const small = i => {
    if (!cache.has(i)) {
      const it = items[i], w = CARD_W - (it.pill ? 16 : 20);
      const t = wrap(it.pill || it.title, w, F(500, 14)), sub = wrap(it.pill ? it.small : it.sub, w, F(400, 12));
      const h = (it.img ? CARD_IMG : 0) + (it.pill ? 14 + sub.length * 16 + t.length * 20 + 10 : (it.img ? 8 : 17) + t.length * 18 + 2 + sub.length * 16 + 8);
      cache.set(i, { t, sub, h });
    }
    return cache.get(i);
  };
  const uEnd = place(items, items[0].t, tEnd, geo.LW, i => small(i).h), line = twine(items, uEnd, geo.LW), { tArrive, total } = retroTimes(items, uEnd);
  const noteOf = it => it.note ? (it.quote === false ? it.note : '“' + it.note + '”') : '';
  const bigLines = (i, bw) => { const it = items[i], n = noteOf(it); return { t: wrap(it.title, bw - 32, F(500, 19)), s: wrap(it.sub, bw - 32, F(400, 14)), n: n ? wrap(n, bw - 32, F(400, 16)) : [] }; };
  const capH = (i, bw) => { const c = bigLines(i, bw); return 28 + c.t.length * 25 + c.s.length * 20 + (c.n.length ? 8 + c.n.length * 22 : 0); };

  const cover = (src, x, y, w, h) => {
    const s = Math.max(w / src.width, h / src.height), sw = w / s, sh = h / s;
    g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, x, y, w, h);
  };
  // Uma ou duas fotos lado a lado (2 px entre elas), cada uma cortada para preencher a sua metade.
  const coverRow = (i, x, y, w, h) => {
    g.fillStyle = C('chip'); g.fillRect(x, y, w, h);
    const arr = photos.get(i) || [], n = arr.length; if (!n) return;
    const cw = (w - 2 * (n - 1)) / n;
    arr.forEach((p, j) => { if (!p) return; g.save(); g.beginPath(); g.rect(x + j * (cw + 2), y, cw, h); g.clip(); cover(p, x + j * (cw + 2), y, cw, h); g.restore(); });
  };
  const capy = (cx, top, w) => {
    const s = w / 120; g.save(); g.translate(cx - w / 2, top); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    for (const p of capiPaths) {
      if (natal ? p.cl === 'ear' : p.hat) continue;
      if (p.hat) { const gc = p.cl === 'gc'; g.fillStyle = colors[gc ? 'gorro' : 'gorro-pelo']; g.fill(p.d); g.strokeStyle = colors[gc ? 'gorro-ink' : 'gorro-pelo-ink']; }
      else g.strokeStyle = C('capi');
      g.lineWidth = 1.9 / s; g.stroke(p.d);
    }
    g.restore();
  };
  const starPath = typeof Path2D === 'undefined' ? null : new Path2D(STAR);
  function wall(t) {
    g.fillStyle = C('wall'); g.fillRect(0, 0, W, H);
    STARS.forEach((_, n) => {
      const s = starAt(n, geo), tw = night ? starState(n, t) : { op: 1, scale: 1, dx: 0, dy: 0 };
      if (tw.op <= 0) return;
      g.save(); g.globalAlpha *= tw.op; g.translate(s.x + s.size / 2 + tw.dx, s.y + s.size / 2 + tw.dy); g.scale(tw.scale * s.size / 24, tw.scale * s.size / 24); g.translate(-12, -12);
      g.fillStyle = g.strokeStyle = C('star'); g.lineWidth = 2; g.lineJoin = 'round'; g.fill(starPath); g.stroke(starPath); g.restore();
    });
  }
  // Fita ou alfinete que prende um cartão, nas medidas do cartão.
  const fixing = f => {
    if (!f.pin) { g.save(); g.translate(f.x + 15, f.y + 6); g.rotate(f.ang * Math.PI / 180); box(-15, -6, 30, 12, 3, C('tape')); g.restore(); return; }
    g.strokeStyle = C('twine'); g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(f.x + 12, f.y + 12); g.lineTo(f.x + 17, f.y + 24); g.stroke();
    circle(f.x + 11, f.y + 10, 8, C('pin'), C('pin-ink'), 1.5); circle(f.x + 8.5, f.y + 7.5, 2.2, C('pin-shine'));
  };
  // A legenda do cartão pequeno, a partir de (0, y): data em cima na medida, título em cima no resto.
  function caption(i, y) {
    const it = items[i], c = small(i);
    if (it.pill) { const ty = lines(c.sub, CARD_W / 2, y + 14, 16, F(400, 12), C('mute'), 'center'); lines(c.t, CARD_W / 2, ty, 20, F(500, 14), C('ink'), 'center'); return; }
    const ty = lines(c.t, 10, y + (it.img ? 8 : 17), 18, F(500, 14), C('ink'));
    lines(c.sub, 10, ty + 2, 16, F(400, 12), C('mute'));
  }
  function smallCard(i, x, y) {
    const it = items[i], h = it.h;
    g.save(); g.translate(x + CARD_W * ORIGIN[it.pos], y + 5); g.rotate(it.rot * Math.PI / 180); g.translate(-CARD_W * ORIGIN[it.pos], -5);
    g.save(); round(0, 0, CARD_W, h, 16); g.clip(); g.fillStyle = C('niche'); g.fillRect(0, 0, CARD_W, h);
    if (it.img) coverRow(i, 0, 0, CARD_W, CARD_IMG);
    caption(i, it.img ? CARD_IMG : 0); g.restore();
    fixes(it).forEach(fixing); g.restore();
  }

  function bigCard(b) {
    const { left: x, top: y, width: w, height: h } = b, it = items[b.i], o = w * ORIGIN[it.pos];
    g.save(); g.globalAlpha = b.opacity; g.translate(x + o, y + 5); g.rotate(b.rot * Math.PI / 180); g.scale(b.scale, b.scale); g.translate(-o, -5);
    if (b.shadow > 0) {   // a sombra some junto com o voo
      g.save(); g.globalAlpha *= b.shadow / 100; g.shadowColor = C('shadow'); g.shadowBlur = 34 * k; g.shadowOffsetY = 14 * k; box(0, 0, w, h, b.radius, C('niche')); g.restore();
    }
    box(0, 0, w, h, b.radius, C('niche'));
    round(0, 0, w, h, b.radius); g.clip();
    if (it.img) coverRow(b.i, 0, 0, w, b.artH);
    if (b.tbOp > 0) {
      const c = bigLines(b.i, b.bw), mid = b.bw / 2;
      g.save(); g.globalAlpha *= b.tbOp;
      let ty = lines(c.t, mid, b.artH + 14, 25, F(500, 19), C('ink'), 'center');
      ty = lines(c.s, mid, ty, 20, F(400, 14), C('mute'), 'center');
      if (c.n.length) lines(c.n, mid, ty + 8, 22, F(400, 16), C('ink'), 'center');
      g.restore();
    }
    if (b.tsOp > 0) { g.save(); g.globalAlpha *= b.tsOp; caption(b.i, b.tsTop); g.restore(); }
    g.restore();
  }

  function endScreen(e, t) {
    g.save(); g.globalAlpha = e; wall(t);
    const gw = geo.LW - 32, tw = (gw - 16 - 8) / 2, title = wrap(retroShort(name, months), gw, F(500, 26));
    const tiles = totals.map(([v, l]) => ({ v, l: wrap(l, tw - 16, F(400, 13)) }));
    const rows = []; for (let i = 0; i < tiles.length; i += 2) { const r = tiles.slice(i, i + 2); rows.push({ r, h: Math.max(74, 16 + 28 + 2 + Math.max(...r.map(t => t.l.length)) * 18) }); }
    const capH = 88 * 70 / 120, headH = capH + 8 + title.length * 32, gridH = rows.length ? 16 + rows.reduce((a, r) => a + r.h, 0) + 8 * (rows.length - 1) : 0, footH = 18;
    let y = 48 + Math.max(0, (H - 64 - headH - gridH - footH - 40) / 2);
    capy(W / 2, y, 88); lines(title, W / 2, y + capH + 8, 32, F(500, 26), C('ink'), 'center'); y += headH + 20;
    if (rows.length) {
      box(ox + 16, y, gw, gridH, 26, C('wood'));
      let ty = y + 8;
      for (const row of rows) {
        row.r.forEach((t, c) => {
          const x = ox + 24 + c * (tw + 8), top = ty + (row.h - 28 - 2 - t.l.length * 18) / 2;
          box(x, ty, tw, row.h, 18, C('niche'));
          lines([String(t.v)], x + tw / 2, top, 28, F(500, 24), C('ink'), 'center');
          lines(t.l, x + tw / 2, top + 30, 18, F(400, 13), C('mute'), 'center');
        }); ty += row.h + 8;
      }
      y += gridH + 20;
    }
    lines(['soneca.app.br'], W / 2, y, 18, F(400, 13), C('mute'), 'center');
    g.restore();
  }

  // As fotos que vão aparecer logo (ou ainda estão na tela) ficam carregadas; as outras são soltas.
  async function prepare(t) {
    const want = [];
    items.forEach((it, i) => { if (!it.img) return; const since = t - tOf(it.u); if (since > -2 && since < 30) want.push(i); });
    for (const i of [...photos.keys()]) if (!want.includes(i)) photos.delete(i);
    await Promise.all(want.filter(i => !photos.has(i)).map(i => loading.get(i) || (loading.set(i, Promise.all([items[i].img, items[i].img2].filter(Boolean).map(loadPhoto)).then(p => { photos.set(i, p); loading.delete(i); })), loading.get(i))));
  }

  function draw(t) {
    const f = frameState(t, { items, uEnd, xAt: line.xAt, tArrive, geo, capH });
    const dy = f.dy, seen = (y, h) => y + h > win.y - 40 && y < win.y + win.h + 40;
    g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1;
    wall(t);
    // O armário.
    for (const x of [cab.x + 32, cab.x + cab.w - 60]) box(x, cab.y + cab.h - 4, 28, 16, 8, C('frame'));
    box(cab.x, cab.y, cab.w, cab.h, 26, C('frame')); box(win.x, win.y, win.w, win.h, 18, C('wood'));
    g.save(); round(win.x, win.y, win.w, win.h, 18); g.clip();
    // O barbante só existe até a ponta.
    g.save(); g.beginPath(); g.rect(0, anchor - 2, W, H); g.clip(); g.translate(ox, dy);
    g.strokeStyle = C('twine'); g.lineWidth = 3; g.lineCap = 'round';
    for (const [ax, ay, bx, by, cx, cy, ex, ey] of line.segs) {
      if (!seen(Math.min(ay, ey) + dy, Math.abs(ay - ey))) continue;
      g.beginPath(); g.moveTo(ax, ay); g.bezierCurveTo(bx, by, cx, cy, ex, ey); g.stroke();
    }
    g.restore();
    items.forEach((it, i) => {
      if (!it.mes) return;
      const y = uEnd - it.u - 13 + dy, op = f.nodes[i].op;
      if (op <= 0 || !seen(y, 26)) return;
      g.save(); g.globalAlpha = op; box(ox + 30, y + 9, geo.LW - 60, 8, 4, C('frame'));
      g.font = F(500, 13); const w = Math.max(72, g.measureText(it.mes).width + 20);
      box(W / 2 - w / 2, y + 1, w, 24, 12, C('chip')); lines([it.mes], W / 2, y + 1, 24, F(500, 13), C('mute'), 'center'); g.restore();
    });
    for (const p of line.pins) {
      const y = uEnd - p.u + dy, op = pinOp(t, p.u);
      if (op <= 0 || !seen(y - 16, 32)) continue;
      g.save(); g.globalAlpha = op; circle(ox + p.x, y, 10, null, C('twine'), 3); circle(ox + p.x, y, 6.5, C('pin'), C('pin-ink'), 1.5); circle(ox + p.x - 2, y - 2, 1.8, C('pin-shine')); g.restore();
    }
    items.forEach((it, i) => {
      if (it.mes) return;
      const y = uEnd - it.u - it.h / 2 + dy, op = f.nodes[i].op;
      if (op <= 0 || !seen(y, it.h)) return;
      g.save(); g.globalAlpha = op; smallCard(i, ox + it.x - CARD_W / 2, y); g.restore();
    });
    // A capivara na ponta.
    capy(f.tipX, anchor - 43, 80);
    if (f.atToday) lines(['Hoje'], f.tipX, anchor - 62, 18, F(500, 13), C('ink'), 'center');
    g.restore();
    // A barra do alto.
    box(ox + 16, 22, geo.LW - 70, 4, 2, C('wood'));
    g.save(); round(ox + 16, 22, geo.LW - 70, 4, 2); g.clip(); g.fillStyle = C('ink'); g.fillRect(ox + 16, 22, (geo.LW - 70) * f.bar, 4); g.restore();
    if (f.big) bigCard(f.big);
    if (f.end > 0) endScreen(f.end, t);
  }
  const fontsReady = () => Promise.all([400, 500].map(w => document.fonts.load(w + ' 16px "DM Sans"')));
  return { canvas: cv, draw, prepare, fontsReady, total, tArrive, uEnd };
}

// Uma pausa curta que o navegador não atrasa quando a página está em segundo plano (o setTimeout atrasa).
const pausa = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

// Gera o MP4. onProgress(0..1); signal cancela. Devolve { head, chunks, size, frames, seconds, width, height }
// (o arquivo é head + chunks, na ordem).
export async function makeRetroVideo(data, { size = 0, onProgress, signal } = {}) {
  const base = await videoConfig(size);
  if (!base) throw new Error('sem codificador de vídeo');
  const p = retroPainter(data, { width: base.width, height: base.height });
  const cfg = { ...base, bitrate: bitrateFor(base.width, base.height, p.total) };
  await p.fontsReady();
  const frames = Math.ceil(p.total * FPS) + 1, chunks = [], keys = [];
  let desc = null, err = null;
  const enc = new VideoEncoder({
    output: (c, meta) => { if (meta?.decoderConfig?.description) desc ||= new Uint8Array(meta.decoderConfig.description).slice(); const b = new Uint8Array(c.byteLength); c.copyTo(b); if (c.type === 'key') keys.push(chunks.length); chunks.push(b); },
    error: e => { err = e; },
  });
  enc.configure(cfg);
  try {
    for (let i = 0; i < frames; i++) {
      if (signal?.aborted) throw new DOMException('cancelado', 'AbortError');
      if (err) throw err;
      const t = Math.min(i / FPS, p.total);
      await p.prepare(t); p.draw(t);
      const vf = new VideoFrame(p.canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      enc.encode(vf, { keyFrame: i % (FPS * 2) === 0 }); vf.close();
      while (enc.encodeQueueSize > 6) await pausa();
      if (i % 4 === 0) { onProgress?.(i / frames); await pausa(); }   // deixa a tela respirar
    }
    await enc.flush();
    if (err) throw err;
  } finally { if (enc.state !== 'closed') enc.close(); }
  if (!desc) throw new Error('vídeo sem configuração');
  onProgress?.(1);
  const { head, dataSize } = mp4Head({ width: cfg.width, height: cfg.height, fps: FPS, description: desc, sizes: chunks.map(c => c.length), keys });
  return { head, chunks, size: head.length + dataSize, frames, seconds: frames / FPS, width: cfg.width, height: cfg.height };
}

export const videoBlob = v => new Blob([v.head, ...v.chunks], { type: 'video/mp4' });
