// A retrospectiva em vídeo (item 150): os mesmos quadros da animação, desenhados num canvas 9:16 e codificados
// em MP4 (H.264, sem som) no próprio aparelho. As fotos e os dados não saem do celular. O tempo, a posição de cada
// item e o voo dos cartões vêm de frameState (retro.js): a tela e o vídeo fazem a mesma conta; aqui só se desenha.
import { CAPI } from './util.js';
import { retroShort, retroTimes, frameState, place, tOf, CARD_IMG } from './retro.js';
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

const VARS = ['bg', 'surface', 'surface2', 'line', 'ink', 'muted', 'accent', 'scrim', 'mascot', 'gorro', 'gorro-ink', 'gorro-pelo', 'gorro-pelo-ink'];
const readColors = () => { const css = getComputedStyle(document.documentElement); return Object.fromEntries(VARS.map(n => [n, css.getPropertyValue('--' + n).trim()])); };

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
export function retroPainter(data, { width = 720, height = 1280, colors = readColors(), natal = document.documentElement.classList.contains('natal') } = {}) {
  const { items, totals, months, name, tEnd } = data;
  const k = width / LW, W = LW, H = height / k;
  const yToday = place(items, items[0].t, tEnd), { tArrive, total } = retroTimes(items, yToday);
  const cv = document.createElement('canvas'); cv.width = width; cv.height = height;
  const g = cv.getContext('2d');
  const F = (w, px) => `${w} ${px}px "DM Sans", system-ui, sans-serif`;
  const LH = 1.45;
  const TRACK_L = 16, TRACK_W = W - 32, CW = TRACK_W / 2 - 14;
  const photos = new Map();           // índice do item → canvases das fotos (até 2; null se falhou)
  const loading = new Map();

  const round = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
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
  const cardLines = it => ({ t: wrap(it.title, CW - 2 - 24, F(500, 15)), s: wrap(it.sub, CW - 2 - 24, F(400, 13)) });
  const cardH = it => { const c = cardLines(it); return 2 + (it.img ? CARD_IMG : 0) + 8 + c.t.length * 15 * 1.25 + 2 + c.s.length * 13 * LH + 8; };
  const geom = new Map();
  items.forEach((it, i) => { if (!it.mes && !it.pill) geom.set(i, { x: it.lado === 'l' ? TRACK_L : W - TRACK_L - CW, y: it.y - 22, w: CW, h: cardH(it) }); });
  const slot = i => geom.get(i);

  const cover = (src, x, y, w, h) => {
    const s = Math.max(w / src.width, h / src.height), sw = w / s, sh = h / s;
    g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, x, y, w, h);
  };
  // Uma ou duas fotos lado a lado (2 px entre elas), cada uma cortada para preencher a sua metade.
  const coverRow = (arr, x, y, w, h) => {
    const n = arr.length; if (!n) return;
    const cw = (w - 2 * (n - 1)) / n;
    arr.forEach((p, j) => { if (!p) return; g.save(); g.beginPath(); g.rect(x + j * (cw + 2), y, cw, h); g.clip(); cover(p, x + j * (cw + 2), y, cw, h); g.restore(); });
  };
  const capy = (cx, top, w) => {
    const s = w / 120; g.save(); g.translate(cx - w / 2, top); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    for (const p of capiPaths) {
      if (natal ? p.cl === 'ear' : p.hat) continue;
      if (p.hat) { const gc = p.cl === 'gc'; g.fillStyle = colors[gc ? 'gorro' : 'gorro-pelo']; g.fill(p.d); g.strokeStyle = colors[gc ? 'gorro-ink' : 'gorro-pelo-ink']; }
      else g.strokeStyle = colors.mascot;
      g.lineWidth = 1.9 / s; g.stroke(p.d);
    }
    g.restore();
  };
  const card = (x, y, w, h, r, fill = colors.surface, stroke = colors.line) => { round(x, y, w, h, r); g.fillStyle = fill; g.fill(); round(x + .5, y + .5, w - 1, h - 1, r - .5); g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); };

  function smallCard(it, i, y0, wait) {
    const s = slot(i), x = s.x, y = s.y - y0;
    if (!wait) {
      card(x, y, s.w, s.h, 16);
      let ty = y + 1;
      if (it.img) {
        g.save(); round(x + 1, y + 1, s.w - 2, CARD_IMG, 15); g.clip(); round(x + 1, y + 1, s.w - 2, CARD_IMG, 0); g.fillStyle = colors.surface2; g.fill();
        coverRow(photos.get(i) || [], x + 1, y + 1, s.w - 2, CARD_IMG); g.restore(); ty += CARD_IMG;
      }
      const c = cardLines(it);
      ty = lines(c.t, x + 13, ty + 8, 15 * 1.25, F(500, 15), colors.ink);
      lines(c.s, x + 13, ty + 2, 13 * LH, F(400, 13), colors.muted);
    }
    // A bolinha e o risco que ligam o cartão à linha ficam mesmo enquanto o cartão grande voa.
    const left = it.lado === 'l';
    g.fillStyle = colors.line; g.fillRect(left ? x + s.w - 1 : x + 1 - 14, y + 22, 14, 2);
    g.beginPath(); g.arc(left ? x + s.w + 14 : x - 14, y + 23, 5, 0, 7); g.fillStyle = colors.accent; g.fill();
  }

  function bigCard(b, it) {
    const { left: x, top: y, width: w, height: h } = b;
    g.save(); g.globalAlpha = b.opacity; g.translate(x + w / 2, y + h / 2); g.scale(b.scale, b.scale); g.translate(-w / 2, -h / 2);
    if (b.shadow > 0) {   // a sombra some junto com o voo
      g.save(); g.globalAlpha *= b.shadow / 100; g.shadowColor = colors.scrim; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = '#000'; round(0, 0, w, h, b.radius); g.fill(); g.restore();
    }
    card(0, 0, w, h, b.radius);
    g.save(); round(1, 1, w - 2, h - 2, b.radius - 1); g.clip();
    if (it.img) {
      g.fillStyle = colors.surface2; g.fillRect(1, 1, w - 2, b.artH);
      coverRow(photos.get(b.i) || [], 1, 1, w - 2, b.artH);
    }
    const inner = w - 2 - 24, note = it.note ? (it.quote === false ? it.note : '“' + it.note + '”') : '';
    if (b.tbOp > 0) {
      g.save(); g.globalAlpha *= b.tbOp;
      let ty = 1 + b.artH + 8;
      ty = lines(wrap(it.title, inner, F(500, 15)), w / 2, ty, 15 * 1.25, F(500, 15), colors.ink, 'center');
      ty = lines(wrap(it.sub, inner, F(400, 13)), w / 2, ty + 2, 13 * LH, F(400, 13), colors.muted, 'center');
      if (note) lines(wrap(note, inner, F(400, 15)), w / 2, ty + 6, 15 * 1.35, F(400, 15), colors.ink, 'center');
      g.restore();
    }
    if (b.tsOp > 0) {
      g.save(); g.globalAlpha *= b.tsOp;
      const ty = lines(wrap(it.title, inner, F(500, 15)), 13, 1 + b.tsTop + 8, 15 * 1.25, F(500, 15), colors.ink);
      lines(wrap(it.sub, inner, F(400, 13)), 13, ty + 2, 13 * LH, F(400, 13), colors.muted);
      g.restore();
    }
    g.restore(); g.restore();
  }

  function endScreen(e) {
    g.save(); g.globalAlpha = e; g.fillStyle = colors.bg; g.fillRect(0, 0, W, H);
    const tw = (W - 32 - 8) / 2, title = wrap(retroShort(name, months), W - 32, F(500, 26));
    const tiles = totals.map(([v, l]) => ({ v, l: wrap(l, tw - 2 - 32, F(400, 13)) }));
    const rows = []; for (let i = 0; i < tiles.length; i += 2) { const r = tiles.slice(i, i + 2); rows.push({ r, h: 2 + 24 + 26 * 1.2 + Math.max(...r.map(t => t.l.length)) * 13 * LH }); }
    const headH = 80 * 70 / 120 + 8 + title.length * 26 * LH, gridH = rows.reduce((a, r) => a + r.h, 0) + 8 * Math.max(0, rows.length - 1), footH = 13 * LH;
    const all = headH + 24 + gridH + 24 + footH;
    let y = 48 + Math.max(0, (H - 48 - 16 - all) / 2);
    capy(W / 2, y, 80); lines(title, W / 2, y + 80 * 70 / 120 + 8, 26 * LH, F(500, 26), colors.ink, 'center'); y += headH + 24;
    for (const row of rows) {
      row.r.forEach((t, c) => {
        const x = 16 + c * (tw + 8); card(x, y, tw, row.h, 16);
        lines([String(t.v)], x + tw / 2, y + 1 + 12, 26 * 1.2, F(500, 26), colors.ink, 'center');
        lines(t.l, x + tw / 2, y + 1 + 12 + 26 * 1.2, 13 * LH, F(400, 13), colors.muted, 'center');
      }); y += row.h + 8;
    }
    lines(['soneca.app.br'], W / 2, y - 8 + 24, 13 * LH, F(400, 13), colors.muted, 'center');
    g.restore();
  }

  // As fotos que vão aparecer logo (ou ainda estão na tela) ficam carregadas; as outras são soltas.
  async function prepare(t) {
    const want = [];
    items.forEach((it, i) => { if (!it.img) return; const since = t - tOf(it.y); if (since > -2 && since < 30) want.push(i); });
    for (const i of [...photos.keys()]) if (!want.includes(i)) photos.delete(i);
    await Promise.all(want.filter(i => !photos.has(i)).map(i => loading.get(i) || (loading.set(i, Promise.all([items[i].img, items[i].img2].filter(Boolean).map(loadPhoto)).then(p => { photos.set(i, p); loading.delete(i); })), loading.get(i))));
  }

  function draw(t) {
    const f = frameState(t, { items, yToday, tArrive, W, H, slot });
    g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1;
    g.fillStyle = colors.bg; g.fillRect(0, 0, W, H);
    // A linha e tudo o que anda com ela.
    g.fillStyle = colors.line; g.fillRect(W / 2 - 1, -f.cam, 2, f.tipY);
    items.forEach((it, i) => {
      const n = f.nodes[i], y = it.y - f.cam;
      if (y < -200 || y > H + 200 || n.op <= 0) return;
      g.save(); g.globalAlpha = n.op;
      if (it.mes) {
        g.font = F(500, 13); const w = g.measureText(it.mes).width + 20, h = 13 * LH + 4;
        round(W / 2 - w / 2, y - h / 2, w, h, 999); g.fillStyle = colors.surface2; g.fill();
        lines([it.mes], W / 2, y - h / 2 + 2, 13 * LH, F(500, 13), colors.muted, 'center');
      } else if (it.pill) {
        const fs = it.hl ? 17 : 14, pd = it.hl ? 8 : 6;   // o peso tem realce: letra maior e borda caramelo
        g.font = F(500, fs); const w = Math.min(TRACK_W, Math.max(g.measureText(it.pill).width, (g.font = F(400, 12), g.measureText(it.small).width)) + (it.hl ? 42 : 34)), h = 2 + 2 * pd + 12 * LH + fs * LH;
        card(W / 2 - w / 2, y - h / 2, w, h, 14, colors.surface, it.hl ? colors.accent : colors.line);
        lines([it.small], W / 2, y - h / 2 + 1 + pd, 12 * LH, F(400, 12), colors.muted, 'center');
        lines([it.pill], W / 2, y - h / 2 + 1 + pd + 12 * LH, fs * LH, F(500, fs), colors.ink, 'center');
      } else smallCard(it, i, f.cam, n.wait);
      g.restore();
    });
    // A capivara na ponta, com a bolinha por cima da linha.
    g.beginPath(); g.arc(W / 2, f.tipY - f.cam, 5, 0, 7); g.fillStyle = colors.accent; g.fill();
    capy(W / 2, f.tipY - f.cam + 7, 64);
    if (f.atToday) lines(['Hoje'], W / 2, f.tipY - f.cam + 7 + 64 * 70 / 120 + 2, 13 * LH, F(500, 13), colors.muted, 'center');
    if (f.big) bigCard(f.big, items[f.big.i]);
    // A barra do alto.
    round(16, 22, W - 80, 3, 2); g.fillStyle = colors.line; g.fill();
    g.save(); round(16, 22, W - 80, 3, 2); g.clip(); g.fillStyle = colors.ink; g.fillRect(16, 22, (W - 80) * f.bar, 3); g.restore();
    if (f.end > 0) endScreen(f.end);
  }
  const fontsReady = () => Promise.all([400, 500].map(w => document.fonts.load(w + ' 16px "DM Sans"')));
  return { canvas: cv, draw, prepare, fontsReady, total, tArrive, yToday };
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
