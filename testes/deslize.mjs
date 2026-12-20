// Testes do gesto de arrastar para trocar de dia (item 198). Sem navegador nem banco:
// `node --no-warnings testes/deslize.mjs`. Sai com erro (código 1) se algum caso falhar.
import { onSwipe, swipeStep, EDGE } from '../deslize.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

ok(swipeStep(80, 5) === -1, 'para a direita: dia anterior');
ok(swipeStep(-80, 5) === 1, 'para a esquerda: dia seguinte');
ok(swipeStep(40, 0) === 0, 'arrasto curto: nada');
ok(swipeStep(80, 70) === 0, 'na diagonal: nada');

// Uma tela de mentira de 390 px: guarda os ouvintes e recebe os toques.
const heard = {}, root = { innerWidth: 390, addEventListener: (t, f) => { heard[t] = f; } };
let went = [], allow = true;
onSwipe(() => allow, n => went.push(n), root);
globalThis.getComputedStyle = el => ({ overflowX: el.overflowX || 'visible' });
const el = (o = {}) => ({ nodeType: 1, scrollWidth: 300, clientWidth: 300, parentElement: null, ...o });
const at = ([x, y]) => ({ clientX: x, clientY: y });
function drag(points, { target = el(), end = 'touchend', fingers = 1 } = {}) {
  went = [];
  heard.touchstart({ target, touches: Array(fingers).fill(at(points[0])) });
  for (const p of points.slice(1)) heard.touchmove({ touches: [at(p)] });
  heard[end]({ changedTouches: [at(points.at(-1))], touches: [] });
  return went.join();
}

ok(drag([[100, 300], [130, 302], [220, 305]]) === '-1', 'arrasto para a direita troca para o anterior, uma vez');
ok(drag([[300, 300], [260, 298], [180, 296]]) === '1', 'arrasto para a esquerda troca para o seguinte');
ok(drag([[200, 300], [203, 340], [320, 345]]) === '', 'começou descendo: é rolagem, mesmo que depois vá para o lado');
ok(drag([[EDGE - 10, 300], [200, 300]]) === '' && drag([[390 - EDGE + 10, 300], [200, 300]]) === '', 'começou na borda: fica com o gesto de voltar');
ok(drag([[100, 300], [220, 300]], { fingers: 2 }) === '', 'dois dedos: nada');
ok(drag([[100, 300], [220, 300]], { end: 'touchcancel' }) === '', 'gesto cancelado pelo sistema: nada');
const fileira = el({ scrollWidth: 600, overflowX: 'auto' });
ok(drag([[100, 300], [220, 300]], { target: el({ parentElement: fileira }) }) === '', 'dentro de uma fileira que rola para o lado: nada');
ok(drag([[100, 300], [220, 300]], { target: el({ parentElement: el({ scrollWidth: 600 }) }) }) === '-1', 'conteúdo largo sem rolagem não atrapalha');
allow = false;
ok(drag([[100, 300], [220, 300]]) === '', 'tela que não é de dia: nada');

// Tela que anda com o dedo (item 199): follow recebe o deslocamento e, ao soltar sem troca, null.
const h2 = {}, root2 = { innerWidth: 390, addEventListener: (t, f) => { h2[t] = f; } };
let moves = [], wentTo = [];
onSwipe(() => true, n => wentTo.push(n), root2, dx => moves.push(dx));
const run = (points, end = 'touchend') => {
  moves = []; wentTo = [];
  h2.touchstart({ target: el(), touches: [at(points[0])] });
  for (const p of points.slice(1)) h2.touchmove({ touches: [at(p)] });
  h2[end]({ changedTouches: [at(points.at(-1))], touches: [] });
  return { moves: moves.map(String).join(), went: wentTo.join() };
};
let r = run([[100, 300], [130, 302], [220, 305]]);
ok(r.moves === '30,120' && r.went === '-1', 'anda com o dedo só depois de decidir que é para o lado, e troca ao soltar');
r = run([[100, 300], [120, 302], [130, 303]]);
ok(r.moves === '20,30,null' && r.went === '', 'arrasto curto: a tela anda e, ao soltar sem chegar em 60 px, volta');
r = run([[100, 300], [130, 302], [140, 302]]);
ok(r.moves === '30,40,null' && r.went === '', 'sem chegar em 60 px, a tela volta (follow(null) ao soltar)');
moves = []; h2.touchstart({ target: el(), touches: [at([100, 300])] }); h2.touchmove({ touches: [at([140, 301])] }); h2.touchmove({ touches: [at([150, 301])] }); h2.touchcancel({});
ok(moves.map(String).join() === "40,50,null", 'gesto cancelado com a tela andando: ela volta');
r = run([[200, 300], [203, 340], [320, 345]]);
ok(r.moves === '' && r.went === '', 'rolagem para baixo: a tela não anda');
