// As estrelas do quarto (itens 214 e 229). Só à noite: de dia a camada fica vazia e nada roda. A camada mora dentro
// do #scrMain, do tamanho dele e com o que sobra cortado, para nunca aumentar a página; não recebe toques. As
// estrelas ficam só na parte da tela que está à vista, entre o que está preso no alto e o que está preso embaixo, e
// só pousam onde não há texto, botão, ícone nem gráfico. Ao chegar perto de uma faixa presa ou da borda, cada uma
// some aos poucos antes de ser coberta; quando a rolagem para, as que sumiram voltam em outro lugar da tela.
// Com Reduzir Movimento, ficam paradas.
// Nas telas de entrada (onboarding, item 214) a camada mora dentro da própria tela, e as estrelas ficam só na parede:
// fora dos armários, das prateleiras e dos botões.
const ENTRADA = ['scrWelcome', 'scrLogin', 'scrOnb', 'scrName', 'scrPaste', 'scrInvite'];
const PAREDE = ',.arm,.prat,.save,.opt,.field,.consent,.zz';   // .zz: os z da capivara dormindo saem da caixa do desenho
const PANES = ['paneHome', 'paneTrends', 'paneFamily', 'paneProfile'];
const QTD = 5, QTD_ENTRADA = 7; // estrelas à vista ao mesmo tempo
const FOLGA = 8;                // px livres em cima e embaixo de texto, botão, ícone e gráfico
const LADO = 24;                // px livres para os lados de texto e ícone: colada no nome, parece marca de favorito
const LINHA = '.row,.li,.fc';   // linhas de registro e de lista: no máximo uma estrela em cada
const RESERVA = 4, SOME = 28;   // some por completo a 4 px da faixa e fica inteira a 32 px
const SHAPE = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 6 6.6.8-4.9 4.5 1.3 6.5-5.8-3.2-5.8 3.2 1.3-6.5L2.6 9.3l6.6-.8z"/></svg>';
const SIZES = [14, 11, 9, 12, 10, 13];
// Onde não pousa em nenhuma hipótese: o que é controle, desenho ou foto; os três "há quanto tempo" e o gráfico do dia,
// que são pequenos e cheios; a Semana e o Mês. Nas Tendências, o cartão tem lugar em volta dos números, mas não no
// gráfico nem na legenda, e com folga maior (um ponto dourado perto dali passaria por registro).
const SOLIDO = 'svg,img,canvas,video,input,textarea,select,progress,.sw,.av,.fsh,.shelf,.hcard,.trs,.last,.daycard,.trl,.tkl,#weekView>*,#monthView>*';
const CONTROLE = 'button,a,input,textarea,select,label,summary,[role="button"]';
// Faixas presas no alto (cobrem as estrelas quando grudam) e o que abre por cima da tela.
const PRESAS = '#paneHome .hcard,#lastRow,#paneFamily .hcard,#paneTrends .trs';
const POR_CIMA = '#sheet:not([hidden]),#ask:not([hidden]),#pop:not([hidden]),#rpView:not([hidden]),.rtov,.crop,.viewer,.tdlg';

const root = document.documentElement;
const main = document.getElementById('scrMain');
const escuro = matchMedia('(prefers-color-scheme: dark)');
const noite = () => root.dataset.theme ? root.dataset.theme === 'dark' : escuro.matches;
const layer = Object.assign(document.createElement('div'), { className: 'estrelas' });
layer.setAttribute('aria-hidden', 'true');
main.append(layer);
const entrada = ENTRADA.map(id => document.getElementById(id)).filter(Boolean);
const host = () => entrada.includes(pane) ? pane : main;

let pane = null, stars = [], timer = 0, rolando = 0;

const openPane = () => !noite() ? null : (main.hidden ? entrada : PANES.map(id => document.getElementById(id))).find(el => !el.hidden) || null;
const visivel = el => el && el.getClientRects().length > 0;
const coberta = () => document.hidden || [...document.querySelectorAll(POR_CIMA)].some(visivel);

// A parte livre da tela agora: abaixo do que está grudado no alto e acima dos botões e das abas.
function limites() {
  let top = parseFloat(getComputedStyle(root).paddingTop) || 0, bottom = root.clientHeight;
  for (const el of document.querySelectorAll(PRESAS)) {
    if (!visivel(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.top <= parseFloat(getComputedStyle(el).top) + 1) top = Math.max(top, r.bottom);
  }
  const aviso = document.getElementById('toast');   // o aviso que desce no alto
  if (visivel(aviso)) top = Math.max(top, aviso.getBoundingClientRect().bottom);
  for (const id of ['dock', 'tabbar']) {
    const el = document.getElementById(id);
    if (visivel(el)) bottom = Math.min(bottom, el.getBoundingClientRect().top);
  }
  return { top, bottom };
}

// Onde não pode pousar, em coordenadas da tela (só o que está à vista).
function obstaculos() {
  const out = [], H = root.clientHeight;
  const add = (l, t, r, b, folga = FOLGA, lado = folga) => { if (r >= l && b >= t && b > -folga && t < H + folga) out.push([l - lado, t - folga, r + lado, b + folga]); };
  const range = document.createRange(), walk = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    if (!walk.currentNode.data.trim()) continue;
    range.selectNodeContents(walk.currentNode);
    for (const r of range.getClientRects()) add(r.left, r.top, r.right, r.bottom, FOLGA, LADO);
  }
  const largura = pane.clientWidth, solido = entrada.includes(pane) ? SOLIDO + PAREDE : SOLIDO;
  for (const el of pane.querySelectorAll('*')) {
    if (layer.contains(el)) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < -FOLGA || r.top > H + FOLGA) continue;
    if (el.matches(solido)) { add(r.left, r.top, r.right, r.bottom, el.matches('.zz') ? LADO : el.matches('.trk svg') ? 14 : FOLGA, el.matches('svg,img,.av,.sw,.fsh,.zz') ? LADO : FOLGA); continue; }
    const s = getComputedStyle(el);
    const fundo = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none';
    const lados = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(s['border' + k + 'Width']) > 0 && s['border' + k + 'Style'] !== 'none');
    // Um cartão é uma superfície grande: dentro dele há lugar, só a beirada não. Botão pintado e peça pequena
    // pintada são proibidos por inteiro. Linha sem pintura (a da lista do Diário) só proíbe o que tem dentro.
    if (fundo || lados.every(Boolean)) {
      if (el.matches(CONTROLE) || r.height < 40 || r.width < largura / 2) { add(r.left, r.top, r.right, r.bottom); continue; }
      add(r.left, r.top, r.right, r.top, 6); add(r.left, r.bottom, r.right, r.bottom, 6);
      add(r.left, r.top, r.left, r.bottom, 4); add(r.right, r.top, r.right, r.bottom, 4);
    } else {
      if (lados[0]) add(r.left, r.top, r.right, r.top + 1);
      if (lados[2]) add(r.left, r.bottom - 1, r.right, r.bottom);
    }
  }
  return out;
}
const livre = (obs, x, y, s) => !obs.some(([a, b, c, d]) => x < c && x + s > a && y < d && y + s > b);
// A linha em que a altura y cai, e se outra estrela já está nela.
const ocupada = (y, outras) => [...pane.querySelectorAll(LINHA)].some(el => {
  const r = el.getBoundingClientRect(), dentro = v => v >= r.top && v < r.bottom;
  return dentro(y) && outras.some(o => dentro((o.top + o.bottom) / 2));
});

// Quanto a estrela aparece: inteira longe das faixas, sumindo ao chegar perto delas.
const forca = (r, lim) => Math.max(0, Math.min(1, (Math.min(r.top - lim.top, lim.bottom - r.bottom) - RESERVA) / SOME));
const esconde = star => { star.x = null; star.el.style.display = 'none'; };

// Cada estrela tem a sua faixa de altura na parte livre, para se espalharem. Primeiro tenta o corpo da tela; a beirada
// só quando o corpo não tem lugar. Sem lugar nenhum, ela fica fora.
function pousa(star, obs, lim) {
  const base = layer.getBoundingClientRect(), W = root.clientWidth, s = star.size;
  const top = Math.max(lim.top, base.top) + RESERVA + SOME, bottom = Math.min(lim.bottom, base.bottom) - RESERVA - SOME - s;
  const faixa = (bottom - top) / stars.length;
  const outras = stars.filter(o => o !== star && o.x !== null).map(o => o.el.getBoundingClientRect());
  for (let i = 0; bottom > top && i < 260; i++) {
    const margem = i < 200 ? 28 : 6;
    const x = margem + Math.random() * (W - 2 * margem - s);
    const y = i < 100 ? top + (star.i + Math.random()) * faixa : top + Math.random() * (bottom - top);
    if (!livre(obs, x, y, s) || outras.some(r => Math.hypot(r.left - x, r.top - y) < 64) || ocupada(y + s / 2, outras)) continue;
    star.x = x;
    Object.assign(star.el.style, { left: x - base.left + 'px', top: y - base.top + 'px', display: '', opacity: 1 });
    star.el.animate?.([{ opacity: 0 }, { opacity: 1 }], 500);
    return;
  }
  esconde(star);
}

function ajusta() {
  // Do tamanho da tela na largura, mesmo com o #scrMain mais estreito que ela.
  layer.style.left = layer.style.right = '';
  const r = host().getBoundingClientRect();
  layer.style.left = -r.left + 'px';
  layer.style.width = root.clientWidth + 'px';
}

function draw() {
  const now = openPane();
  if (now !== pane) {
    pane = now; layer.textContent = ''; stars = [];
    if (!pane) return;
    stars = Array.from({ length: entrada.includes(pane) ? QTD_ENTRADA : QTD }, (_, i) => {
      const size = SIZES[i % SIZES.length], el = document.createElement('span');
      el.style.width = el.style.height = size + 'px'; el.style.display = 'none';
      el.innerHTML = SHAPE;
      // O ciclo de 17 a 25 s tem três aparições, cada uma num lugar.
      const t = (17 + (i * 5) % 9) / 3;
      el.style.setProperty('--t', t + 's'); el.style.setProperty('--d', -(i * 1.7) % t + 's');
      layer.append(el);
      const star = { i, size, el, x: null };
      el.addEventListener('animationiteration', () => { if (pane && !rolando && !coberta()) pousa(star, obstaculos(), limites()); });
      return star;
    });
    layer.classList.add('anima');
  }
  if (!pane) return;
  // A tela de entrada é redesenhada inteira a cada passo: a camada volta para dentro dela.
  if (layer.parentNode !== host()) { host().append(layer); for (const star of stars) esconde(star); }
  const parada = coberta();
  layer.classList.toggle('parada', parada);
  if (parada) return;
  ajusta();
  const obs = obstaculos(), lim = limites();
  // Fica quem continua à vista e sem cobrir nada; as outras mudam de lugar.
  const ficam = [];
  for (const star of stars) {
    if (star.x !== null) {
      const r = star.el.getBoundingClientRect(), f = forca(r, lim);
      if (f > .6 && livre(obs, r.left, r.top, star.size) && !ocupada((r.top + r.bottom) / 2, ficam)) { star.el.style.opacity = f; ficam.push(r); continue; }
      esconde(star);
    }
  }
  for (const star of stars) if (star.x === null) pousa(star, obs, lim);
}

const later = () => { clearTimeout(timer); timer = setTimeout(draw, 120); };

// Rolando, só muda a força de cada estrela (nada de medir a página); ao parar, as que sumiram voltam.
addEventListener('scroll', () => {
  if (!pane || !stars.length) return;
  const lim = limites();
  for (const star of stars) if (star.x !== null) star.el.style.opacity = forca(star.el.getBoundingClientRect(), lim);
  clearTimeout(rolando);
  rolando = setTimeout(() => { rolando = 0; draw(); }, 220);
}, { passive: true });

const telas = new MutationObserver(records => { if (records.some(r => !layer.contains(r.target) && [...r.addedNodes].every(n => n !== layer))) later(); });
for (const el of [main, ...entrada]) telas.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
// Folhas, avisos e telas por cima: entram no body ou só trocam o "hidden".
const corpo = new MutationObserver(later);
corpo.observe(document.body, { childList: true });
for (const id of ['sheet', 'ask', 'pop', 'rpView', 'toast']) { const el = document.getElementById(id); if (el) corpo.observe(el, { attributes: true, attributeFilter: ['hidden'] }); }
// Tema: a escolha no app (data-theme) ou, sem escolha, o do celular. De dia as estrelas saem na hora.
new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
escuro.addEventListener('change', draw);
document.addEventListener('visibilitychange', draw);
// Cartão que muda de tamanho sem mudar o conteúdo, foto que chega, fim de uma entrada animada.
const tamanho = window.ResizeObserver && new ResizeObserver(later);
for (const el of [main, ...entrada]) {
  tamanho?.observe(el);
  for (const ev of ['load', 'transitionend']) el.addEventListener(ev, later, true);
  el.addEventListener('animationend', e => { if (!layer.contains(e.target)) later(); });
}
addEventListener('resize', later);
document.fonts?.ready.then(later);
later();
