// Arrastar o dedo para o lado troca o dia no Diário e o tipo de tendência no Dia a dia das Tendências
// (item 198, pedido do Patrick em 19/12; item 199 o refez). Para a direita, o anterior (-1); para a esquerda,
// o seguinte (1). Só escuta (passive): a rolagem da tela e o toque nos registros continuam do navegador,
// que já não "clica" quando o dedo anda.
export const EDGE = 30;    // faixa de cada lado que fica com o gesto de voltar do iPhone e do Android
const LOCK = 10;           // com quantos px andados o gesto decide se é para o lado ou rolagem
const MIN_X = 60;          // quanto precisa andar para o lado para trocar
const FLAT = 1.5;          // o lado tem de ser tantas vezes maior que a subida ou descida

const sideways = (dx, dy) => Math.abs(dx) > FLAT * Math.abs(dy);
export const swipeStep = (dx, dy) => Math.abs(dx) >= MIN_X && sideways(dx, dy) ? (dx > 0 ? -1 : 1) : 0;

// O toque começou numa fileira ou gráfico que rola para o lado? Então o gesto é dela.
function inScroller(el) {
  for (; el && el.nodeType === 1; el = el.parentElement)
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  return false;
}

// can(alvo): a tela do momento aceita o gesto? go(-1 | 1): troca. follow(dx): a tela anda junto com o dedo
// (dx em px, já com o sinal); follow(null): o gesto acabou sem troca, a tela volta.
export function onSwipe(can, go, root = window, follow = null) {
  let s = null;
  // Solta o gesto; se a tela já vinha andando com o dedo, ela volta.
  const drop = () => { if (s?.locked) follow?.(null); s = null; };
  root.addEventListener('touchstart', e => {
    drop();
    if (e.touches.length !== 1) return;
    const { clientX: x, clientY: y } = e.touches[0];
    if (x < EDGE || x > root.innerWidth - EDGE || !can(e.target) || inScroller(e.target)) return;
    s = { x, y, locked: false };
  }, { passive: true });
  root.addEventListener('touchmove', e => {
    if (!s) return;
    if (e.touches.length !== 1) return drop();
    const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (s.locked) return follow?.(dx);
    if (Math.hypot(dx, dy) < LOCK) return;
    if (sideways(dx, dy)) { s.locked = true; follow?.(dx); }
    else s = null;   // começou subindo ou descendo: é rolagem
  }, { passive: true });
  root.addEventListener('touchend', e => {
    if (!s) return;
    const t = e.changedTouches[0], n = swipeStep(t.clientX - s.x, t.clientY - s.y), locked = s.locked;
    s = null;
    if (n) go(n);
    else if (locked) follow?.(null);
  }, { passive: true });
  root.addEventListener('touchcancel', drop, { passive: true });
}
