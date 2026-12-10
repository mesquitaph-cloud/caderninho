// "Semana do bebê" (item 156): popup semanal, a partir de domingo às 11h, para a família toda, com os
// números do sono e o prêmio Hipnotizador de Bebê (o mesmo título e a mesma conta do division, no
// report.js), e a imagem de stories para compartilhar. Quem cuida sozinho também ganha. Sem ninguém
// com 3 sonos na semana, não aparece.
import { MIN, HOUR, esc, dur, rangeTitle, startOfDay, addDays, localDate, CAPI } from './util.js';
import { periodStats, division } from './report.js';
import { deName } from './noite.js';

const ART = CAPI.replace('viewBox="0 0 120 70"', 'viewBox="0 -16 120 86"')
  .replace('</svg>', '<g class="zz"><path vector-effect="non-scaling-stroke" d="M93 4H99L93 10H99"/><path vector-effect="non-scaling-stroke" d="M103 -14H112L103 -5H112"/></g></svg>');

export const seenKey = babyId => 'cad-semana156-' + babyId;

// A semana contada, de domingo a sábado: a que fechou antes do último domingo às 11h.
export function weekWindow(now) {
  const today = startOfDay(now);
  let sun = addDays(today, -new Date(today).getDay());
  if (now < new Date(sun).setHours(11)) sun = addDays(sun, -7);
  const a = addDays(sun, -7);
  return { a, z: sun, key: localDate(a) };
}

// null quando não há prêmio para mostrar.
export function weekData({ evs, sleep, now, weights = [], milestones = [], baby, name }) {
  const { a, z, key } = weekWindow(now);
  const t = division({ a, z, evs, now, name, solo: true })?.titles.find(x => x.k === 'sleep');
  if (!t) return null;
  const s = periodStats({ a, z, evs, sleep, now, weights, milestones });
  return {
    baby, key, dates: rangeTitle(a, addDays(z, -1)),
    slept: Math.round(s.slept / HOUR) + ' h',
    longest: s.longest ? dur(s.longest[1] - s.longest[0]) : '',
    who: t.winners.join(' e '),
    count: t.n + ' ' + t.unit[t.n === 1 ? 0 : 1],
    title: t.title,
  };
}
const heading = (d, hide) => 'Semana ' + (hide ? 'do bebê' : deName(d.baby));

// share: dá para mandar a imagem (no app, sempre; no navegador, só onde ele compartilha arquivos).
export function weekPopHtml(d, share) {
  return `<div class="cbox sem" role="dialog" aria-modal="true" aria-labelledby="semT" tabindex="-1">
    <button class="x" data-ask="no" aria-label="Fechar">×</button>
    <div class="semhd"><h3 id="semT">${esc(heading(d))}</h3><p>${esc(d.dates)}</p></div>
    <div class="semnum"><div><b>${esc(d.slept)}</b><span>de sono</span></div><div><b>${esc(d.longest)}</b><span>maior sono seguido</span></div></div>
    <div class="semaw">${ART}<p class="semt">${esc(d.title)}</p><p class="semw">${esc(d.who)}</p><p class="semc">${esc(d.count)}</p></div>
    ${share ? '<button class="save" data-sem="share">Compartilhar</button><label class="semhide"><input type="checkbox" id="semHide"> Esconder nome do bebê</label>' : ''}
  </div>`;
}

export function canShareImage() {
  try { return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; }
}

// A imagem de stories (1080 x 1920), sempre no tema claro.
export async function weekImage(d, hide) {
  await Promise.all([400, 500].map(w => document.fonts.load(w + ' 48px "DM Sans"')));
  // Sempre com as cores de dia (decisão de 10/12): lê as variáveis com o tema claro e devolve o do celular.
  const root = document.documentElement, theme = root.getAttribute('data-theme');
  root.setAttribute('data-theme', 'light');
  const css = getComputedStyle(root);
  const cores = Object.fromEntries(['bg', 'ink', 'muted', 'surface', 'sleep', 'sleep-ink', 'gorro', 'gorro-ink', 'gorro-pelo', 'gorro-pelo-ink']
    .map(n => ['--' + n, css.getPropertyValue('--' + n).trim()]));
  if (theme === null) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', theme);
  const col = n => cores[n];
  const icon = new Image(); icon.src = 'icons/icon-192.png'; await icon.decode();
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d'); g.textAlign = 'center';
  // Cantos redondos à mão: o roundRect só existe do iOS 16 em diante.
  const round = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const box = (x, y, w, h, r, fill) => { g.fillStyle = fill; round(x, y, w, h, r); g.fill(); };
  const text = (s, x, y, size, fill, weight = 400, max = 920) => {
    for (; size > 24; size -= 2) { g.font = weight + ' ' + size + 'px "DM Sans"'; if (g.measureText(s).width <= max) break; }
    g.fillStyle = fill; g.fillText(s, x, y);
  };
  g.fillStyle = col('--bg'); g.fillRect(0, 0, 1080, 1920);
  // Logo: o ícone do app e o nome.
  g.save(); round(364, 150, 112, 112, 26); g.clip(); g.drawImage(icon, 364, 150, 112, 112); g.restore();
  g.textAlign = 'left'; text('Soneca', 504, 232, 72, col('--ink'), 500); g.textAlign = 'center';
  text(heading(d, hide), 540, 396, 84, col('--ink'), 500);
  text(d.dates, 540, 462, 42, col('--muted'));
  box(80, 530, 920, 880, 56, col('--sleep'));
  // A capivara: os mesmos traços do desenho da tela.
  const svg = new DOMParser().parseFromString(ART.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  const natal = document.documentElement.classList.contains('natal'), k = 5.6;
  g.save(); g.translate(540 - 60 * k, 590 + 16 * k); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
  for (const p of svg.querySelectorAll('path')) {
    const cl = p.getAttribute('class') || '', hat = p.closest('.gorro');
    if (natal ? cl === 'ear' : hat) continue;
    const path = new Path2D(p.getAttribute('d'));
    if (hat) { const gc = cl === 'gc'; g.fillStyle = col(gc ? '--gorro' : '--gorro-pelo'); g.fill(path); g.strokeStyle = col(gc ? '--gorro-ink' : '--gorro-pelo-ink'); }
    else g.strokeStyle = col('--sleep-ink');
    // A mesma espessura do popup (2,2 px; gorro 1,4 px num desenho de 168 px), na proporção da imagem.
    g.lineWidth = (hat ? 1.4 : 2.2) * (120 / 168);
    g.save();
    if (natal && p.closest('.zz')) g.translate(13, -5);
    g.stroke(path); g.restore();
  }
  g.restore();
  const ink = col('--sleep-ink');
  text(d.title, 540, 1118, 56, ink, 500);
  text(d.who, 540, 1270, 140, ink, 500, 840);
  text(d.count, 540, 1344, 46, ink);
  [[80, d.slept, 'de sono'], [552, d.longest, 'maior sono seguido']].forEach(([x, big, small]) => {
    box(x, 1446, 448, 220, 40, col('--surface'));
    text(big, x + 224, 1560, 76, col('--ink'), 500, 400);
    text(small, x + 224, 1622, 36, col('--muted'), 400, 400);
  });
  text('soneca.app.br', 540, 1786, 52, col('--ink'), 500);
  return c;
}

// O arquivo fica pronto antes do toque: o iPhone só abre o menu de compartilhar logo depois dele.
export async function weekFile(d, hide) {
  const c = await weekImage(d, hide);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  return new File([blob], 'soneca-semana.png', { type: 'image/png' });
}
