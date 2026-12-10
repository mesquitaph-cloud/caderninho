// Ajustar foto (item 153): dois dedos aproximam, um dedo arrasta. A moldura é redonda (foto do bebê) ou 4:3
// (momentos). Devolve a foto já cortada, a inteira reduzida e o enquadramento, para reajustar depois.
const SIDE = 1280, BYTES = 300 * 1024, SRC = 2560, ZOOM = 6;

function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
async function jpeg(c) {
  let blob;
  for (let q = 0.85; q >= 0.4; q -= 0.1) { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (!blob || blob.size <= BYTES) break; }
  if (!blob) throw new Error('foto');
  return blob;
}
// Abre o arquivo já na posição certa; o desenho refeito sai sem os dados de local da câmera.
export async function loadPhoto(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, SRC / Math.max(bmp.width, bmp.height));
  const c = canvas(bmp.width * k, bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return c;
}
const reduce = (src, x, y, w, h) => { const k = Math.min(1, SIDE / Math.max(w, h)), c = canvas(w * k, h * k); c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return jpeg(c); };

let current = null, saving = false;
export const cropOpen = () => !!current;
export function closeCrop(force) { if (!current || saving && !force) return; const done = current; current = null; done(); }

// shape: 'round' ou 'rect'; rect: [x, y, w] em milésimos (o enquadramento anterior); save(foto) devolve se deu certo.
export function openCrop(src, { shape, rect, save, confirm }) {
  closeCrop(true); saving = false;
  const el = document.createElement('div'); el.id = 'crop'; el.className = 'crop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'cropT');
  el.innerHTML = `<h3 id="cropT">Ajustar foto</h3><div class="cstage"><div class="cframe ${shape}"></div></div>
    <div class="cfoot"><button class="ghost" data-crop="no">Cancelar</button><button class="save sgo" data-crop="yes"><span class="sgi">Salvar</span></button></div>`;
  document.body.appendChild(el);
  const stage = el.querySelector('.cstage'), frame = el.querySelector('.cframe'); src.className = 'cimg'; stage.prepend(src);
  let fw, fh, min, max, s, x, y; // moldura, escalas e o canto da foto dentro da moldura
  const clamp = () => { s = Math.min(max, Math.max(min, s)); x = Math.min(0, Math.max(fw - src.width * s, x)); y = Math.min(0, Math.max(fh - src.height * s, y)); };
  const draw = () => { clamp(); src.style.transform = `translate(${frame.offsetLeft + x}px,${frame.offsetTop + y}px) scale(${s})`; };
  const fit = keep => {
    const W = stage.clientWidth - 32, H = stage.clientHeight - 32, ratio = shape === 'round' ? 1 : 4 / 3;
    fw = Math.min(W, H * ratio); fh = fw / ratio; frame.style.width = fw + 'px'; frame.style.height = fh + 'px';
    min = Math.max(fw / src.width, fh / src.height); max = min * ZOOM;
    if (keep) { s = fw / (keep[2] / 1000 * src.width); x = -keep[0] / 1000 * src.width * s; y = -keep[1] / 1000 * src.height * s; }
    else { s = min; x = (fw - src.width * s) / 2; y = (fh - src.height * s) / 2; }
    draw();
  };
  fit(rect);
  const zoom = (k, cx, cy) => { const n = Math.min(max, Math.max(min, s * k)); x = cx - (cx - x) * n / s; y = cy - (cy - y) * n / s; s = n; };
  const local = e => { const r = frame.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const pts = new Map();
  stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e)); });
  stage.addEventListener('pointermove', e => {
    const prev = pts.get(e.pointerId); if (!prev) return;
    const now = local(e), other = [...pts].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const mid = p => [(p[0] + other[0]) / 2, (p[1] + other[1]) / 2], d = p => Math.hypot(p[0] - other[0], p[1] - other[1]);
      const a = mid(prev), b = mid(now); x += b[0] - a[0]; y += b[1] - a[1]; if (d(prev) > 0) zoom(d(now) / d(prev), b[0], b[1]);
    } else { x += now[0] - prev[0]; y += now[1] - prev[1]; }
    pts.set(e.pointerId, now); draw();
  });
  const up = e => pts.delete(e.pointerId);
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { e.preventDefault(); const [cx, cy] = local(e); zoom(Math.exp(-e.deltaY / 500), cx, cy); draw(); }, { passive: false });
  const resize = () => fit(now()); window.addEventListener('resize', resize);
  const now = () => [Math.round(-x / s / src.width * 1000), Math.round(-y / s / src.height * 1000), Math.round(fw / s / src.width * 1000)];
  current = () => { window.removeEventListener('resize', resize); el.remove(); };
  const no = el.querySelector('[data-crop="no"]'), yes = el.querySelector('[data-crop="yes"]');
  no.onclick = () => closeCrop();
  yes.onclick = async () => {
    yes.disabled = no.disabled = saving = true; const conf = confirm(yes), mine = current;
    let ok = false;
    try { ok = await save({ blob: await reduce(src, -x / s, -y / s, fw / s, fh / s), orig: await reduce(src, 0, 0, src.width, src.height), rect: now() }); } catch { ok = false; }
    if (!ok) { conf?.cancel(); yes.disabled = no.disabled = saving = false; return; }
    await conf?.done; saving = false; if (current === mine) closeCrop();
  };
}
