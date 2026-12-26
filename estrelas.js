// As estrelas do quarto (item 214). Uma camada por cima da página, que não recebe toques. Cada estrela só
// pousa onde não há texto, botão nem desenho; fora do Diário, também não pousa nos armários (só na parede).
// À noite piscam devagar e mudam de lugar enquanto estão apagadas; de dia ficam paradas e claras. Com
// Reduzir Movimento, ficam paradas.
const PANES = { paneHome: 12, paneTrends: 8, paneFamily: 8, paneProfile: 8 };
const SHAPE = '<path d="M12 2.5l2.8 6 6.6.8-4.9 4.5 1.3 6.5-5.8-3.2-5.8 3.2 1.3-6.5L2.6 9.3l6.6-.8z"/>';
const SIZES = [14, 11, 9, 12, 10, 13];
const main = document.getElementById('scrMain');
const layer = Object.assign(document.createElement('div'), { className: 'estrelas' });
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);

let pane = null, stars = [], taken = null, timer = 0;

const openPane = () => main.hidden ? null : Object.keys(PANES).map(id => document.getElementById(id)).find(el => !el.hidden) || null;

// Onde não pode pousar, em coordenadas da página.
function obstacles() {
  const out = [], add = r => { if (r.width && r.height) out.push([r.left - 4, r.top + scrollY - 4, r.right + 4, r.bottom + scrollY + 4]); };
  const walk = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (walk.nextNode()) {
    if (!walk.currentNode.data.trim()) continue;
    range.selectNodeContents(walk.currentNode);
    for (const r of range.getClientRects()) add(r);
  }
  const solid = 'button,input,textarea,select,a,svg,img,.sw,.av,.fsh,.shelf' + (pane.id === 'paneHome' ? '' : ',.arm');
  for (const el of pane.querySelectorAll(solid)) add(el.getBoundingClientRect());
  return out;
}
const free = (x, y, s) => !taken.some(([a, b, c, d]) => x < c && x + s > a && y < d && y + s > b);

// Cada estrela tem a sua faixa de altura, para não juntarem num canto. Sem lugar livre, ela some.
function place(star) {
  const box = pane.getBoundingClientRect(), top = box.top + scrollY;
  const height = Math.min(box.height, document.documentElement.scrollHeight - top) - star.size;
  const band = height / stars.length, width = document.documentElement.clientWidth - star.size - 4;
  for (let i = 0; i < 40; i++) {
    const x = 2 + Math.random() * width, y = top + (i < 30 ? (star.i + Math.random()) * band : Math.random() * height);
    if (height > 0 && free(x, y, star.size)) {
      Object.assign(star, { x, y });
      Object.assign(star.el.style, { left: x + 'px', top: y + 'px', display: '' });
      return;
    }
  }
  star.x = null;
  star.el.style.display = 'none';
}

function draw() {
  const now = openPane();
  if (now !== pane) {
    pane = now; layer.textContent = ''; stars = [];
    if (!pane) return;
    stars = Array.from({ length: PANES[pane.id] }, (_, i) => {
      const size = SIZES[i % SIZES.length], el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('viewBox', '0 0 24 24'); el.setAttribute('width', size); el.setAttribute('height', size);
      el.innerHTML = SHAPE;
      // O ciclo de 17 a 25 s tem três aparições, cada uma num lugar.
      const t = (17 + (i * 5) % 9) / 3;
      el.style.setProperty('--t', t + 's'); el.style.setProperty('--d', -(i * 1.7) % t + 's');
      layer.append(el);
      const star = { i, size, el, x: null, y: null };
      el.addEventListener('animationiteration', () => { if (pane) { taken = obstacles(); place(star); } });
      return star;
    });
    layer.classList.add('anima');
  }
  if (!pane) return;
  taken = obstacles();
  // Só muda de lugar quem passou a cobrir alguma coisa (ou ainda não tem lugar).
  for (const star of stars) if (star.x === null || !free(star.x, star.y, star.size)) place(star);
}

const later = () => { clearTimeout(timer); timer = setTimeout(draw, 120); };
new MutationObserver(later).observe(main, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
addEventListener('resize', later);
document.fonts?.ready.then(later);
later();
