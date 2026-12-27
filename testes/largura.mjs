// A tela fica na largura do celular (item 226). Sem navegador nem banco: `node testes/largura.mjs`.
// Confere as travas. A medida das telas em si pede um navegador e não entra aqui.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { rulerHtml } from '../janela.js';

const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

const viewport = ler('index.html').match(/<meta name="viewport" content="([^"]*)"/)[1].split(',');
for (const v of ['width=device-width', 'minimum-scale=1', 'maximum-scale=1', 'user-scalable=no', 'viewport-fit=cover'])
  assert.ok(viewport.includes(v), 'viewport sem ' + v);
console.log('ok: a página não amplia nem cresce para os lados');

const regra = ler('styles.css').match(/^\[data-quarto\] \.hwb b\{([^}]*)\}/m)[1];
assert.ok(!regra.includes('nowrap') && regra.includes('max-width:calc(100vw'));
console.log('ok: a frase da janela de sono quebra quando não cabe na tela');

// Acordado muito além da janela: o ponto da régua para antes da borda.
assert.ok(rulerHtml(10 * 36e5, [36e5, 2 * 36e5]).includes('class="now" style="left:min(100.0%, calc(100% - 8px))"'));
console.log('ok: o ponto da régua não sai da tela');

assert.ok(ler('styles.css').includes('html[data-quarto]{touch-action:pan-y}'));
console.log('ok: no app o dedo não leva a tela para os lados');
