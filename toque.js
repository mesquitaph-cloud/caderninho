// Resposta ao toque (item 222). Um efeito só para tudo o que se toca: um véu do tamanho e do formato do item,
// por cima dele, que aparece com o dedo ainda na tela e fica um instante mesmo num toque rápido. O véu é um
// elemento solto no body, por isso não muda tamanho nem posição de nada e continua à vista quando a tela
// redesenha o botão. Rolar ou arrastar não conta como toque.
// Quando a ação demora (busy() no app.js), o próprio botão troca o texto por um círculo girando.
const TOCAVEL = 'button,a[href],summary,[role="button"],[role="tab"],[role="radio"],[role="switch"],[role="checkbox"],[data-act],[data-vac],'
  + 'label:has(input[type="checkbox"],input[type="radio"],input[type="file"]),.datrow,.dayrow,.tlc[data-id]';
const PARADO = ':disabled,[aria-disabled="true"],.ocupado';
const SEM_EFEITO = '.tscrim,.scrim,.viewer';   // fundos que fecham ao toque: não são botão
const ESPERA = 60, MINIMO = 180, SOME = 120, MEXEU = 8, DEMORA = 400;

// Botão que salva já tem o seu efeito (o check do confirmSave, marcado pelo .sgi): o véu dobraria. Com
// movimento reduzido não há check, e ele volta. "Registrar um momento" só abre o formulário.
const parado = matchMedia('(prefers-reduced-motion: reduce)');
// O "Acordou" da faixa só ganha o .sgi no clique (wakeStrip), por isso entra pelo nome.
const jaConfirma = el => !parado.matches && el.dataset.act !== 'mbNew' && (!!el.querySelector('.sgi') || el.matches('[data-strip="wake"]'));

function alvo(t) {
  const el = t instanceof Element ? t.closest(TOCAVEL) : null;
  return el && !el.matches(SEM_EFEITO) && !el.closest(PARADO) && !jaConfirma(el) ? el : null;
}

// Fundo escuro pede véu claro, e o contrário. Sobe até o primeiro fundo pintado.
function escuro(el) {
  for (let n = el; n; n = n.parentElement) {
    const cor = getComputedStyle(n).backgroundColor, v = cor.match(/[\d.]+/g)?.map(Number);
    if (!v || (v.length > 3 && v[3] < .5)) continue;
    const k = cor.startsWith('color(') ? 255 : 1;
    return (.299 * v[0] + .587 * v[1] + .114 * v[2]) * k < 128;
  }
  return false;
}

const mesmoLugar = (a, b) => Math.abs(a.left - b.left) < 3 && Math.abs(a.top - b.top) < 3 && Math.abs(a.width - b.width) < 3 && Math.abs(a.height - b.height) < 3;

let toque = null, veu = null;
function tirar() {
  if (!veu) return;
  clearTimeout(veu.fim); cancelAnimationFrame(veu.quadro); veu.no.remove(); veu = null;
}
function soltarVeu() {
  if (!veu || veu.saindo) return;
  const v = veu; v.saindo = true;
  clearTimeout(v.fim);
  v.fim = setTimeout(() => {
    v.no.classList.add('some');
    v.fim = setTimeout(() => { if (veu === v) tirar(); }, SOME);
  }, Math.max(0, MINIMO - (performance.now() - v.t)));
}
function mostrar(el, x, y) {
  tirar();
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
  const s = getComputedStyle(el), no = document.createElement('div');
  no.className = 'toque-veu' + (escuro(el) ? ' claro' : '');
  no.setAttribute('aria-hidden', 'true');
  Object.assign(no.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
    borderRadius: parseFloat(s.borderTopLeftRadius) ? s.borderRadius : '12px' });
  document.body.appendChild(no);
  veu = { no, t: performance.now() };
  // Se outra coisa cobriu o lugar (folha, popup) ou o item saiu dali, o véu não fica boiando.
  const meu = veu;
  const olhar = () => {
    if (veu !== meu) return;
    const hit = document.elementFromPoint(x, y), outro = hit?.closest(TOCAVEL);
    const ali = el.contains(hit) ? mesmoLugar(el.getBoundingClientRect(), r) : !!outro && mesmoLugar(outro.getBoundingClientRect(), r);
    if (!ali) return tirar();
    meu.quadro = requestAnimationFrame(olhar);
  };
  meu.quadro = requestAnimationFrame(olhar);
}

function desistir() {
  if (toque) { clearTimeout(toque.espera); toque = null; }
  tirar();
}
document.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button > 0) return desistir();
  desistir();
  const el = alvo(e.target); if (!el) return;
  const t = toque = { el, id: e.pointerId, x: e.clientX, y: e.clientY };
  t.espera = setTimeout(() => { t.visto = true; mostrar(el, t.x, t.y); }, ESPERA);
}, { capture: true, passive: true });
document.addEventListener('pointermove', e => {
  if (toque && e.pointerId === toque.id && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > MEXEU) desistir();
}, { capture: true, passive: true });
document.addEventListener('pointerup', e => {
  if (!toque || e.pointerId !== toque.id) return;
  const t = toque; toque = null; clearTimeout(t.espera);
  if (!t.visto) mostrar(t.el, t.x, t.y);   // toque rápido: aparece na soltura
  soltarVeu();
}, { capture: true, passive: true });
document.addEventListener('pointercancel', desistir, { capture: true, passive: true });
// Só com o dedo na tela: depois de soltar, o próprio toque pode rolar a tela, e quem cuida é o olhar().
addEventListener('scroll', () => { if (toque) desistir(); }, { capture: true, passive: true });
// Teclado e leitor de tela: não há dedo, o véu vem no clique.
document.addEventListener('click', e => {
  if (!e.isTrusted || e.detail) return;
  const el = alvo(e.target); if (!el) return;
  const r = el.getBoundingClientRect();
  mostrar(el, r.left + r.width / 2, r.top + r.height / 2); soltarVeu();
}, true);

// Ação que demora: depois de um instante, o botão mostra que está trabalhando. Quem confirma com o check
// (confirmSave) já mostra o seu e não ganha o círculo.
const esperas = new WeakMap();
export function trabalhando(btn, on) {
  if (!btn) return;
  clearTimeout(esperas.get(btn)); esperas.delete(btn);
  if (!on) {
    btn.querySelector(':scope > .girando')?.remove();
    btn.classList.remove('ocupado', 'ocupado-pos'); btn.removeAttribute('aria-busy');
    return;
  }
  btn.setAttribute('aria-busy', 'true');
  esperas.set(btn, setTimeout(() => {
    if (!btn.isConnected || !btn.disabled || btn.querySelector('.sgok')) return;
    const s = getComputedStyle(btn), roda = document.createElement('span');
    roda.className = 'girando'; roda.setAttribute('aria-hidden', 'true'); roda.style.borderColor = s.color;
    btn.classList.add('ocupado'); if (s.position === 'static') btn.classList.add('ocupado-pos');
    btn.appendChild(roda);
  }, DEMORA));
}
