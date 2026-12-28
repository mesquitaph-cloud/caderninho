// Teste de navegador do item 222 (resposta ao toque, toque.js): toque rápido, dedo parado, rolagem e arrasto
// sobre um botão, ação lenta e falha. Soneca de teste (testes/servidor.mjs, Supabase de mentira), Chrome como
// um celular, com toques de verdade (CDP). Não substitui o teste num iPhone.
//   node testes/toque.mjs
// Precisa do Playwright e do Chrome, como testes/abertura.mjs. Sai com erro (código 1) se algum caso falhar.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function achaPlaywright() {
  if (process.env.PLAYWRIGHT_DIR) return process.env.PLAYWRIGHT_DIR;
  const npx = path.join(os.homedir(), 'AppData/Local/npm-cache/_npx'), alt = path.join(os.homedir(), '.npm/_npx');
  for (const raiz of [npx, alt]) {
    if (!fs.existsSync(raiz)) continue;
    for (const d of fs.readdirSync(raiz)) { const p = path.join(raiz, d, 'node_modules/playwright-core'); if (fs.existsSync(p)) return p; }
  }
  throw new Error('Playwright não encontrado: defina PLAYWRIGHT_DIR');
}
const { chromium } = createRequire(import.meta.url)(achaPlaywright());

const PORT = 5222;
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
const erros = [];

async function abre({ largura = 390, scheme = 'dark', reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', colorScheme: scheme, reducedMotion, locale: 'pt-BR' });
  const page = await ctx.newPage();
  page.on('pageerror', e => erros.push(e.message));
  await page.goto('http://localhost:' + PORT + '/?cenario=normal');
  await page.locator('.rb').first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(2000);
  for (let i = 0; i < 5; i++) {   // fecha o que abre sozinho
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await page.waitForTimeout(250);
  }
  await page.evaluate(() => {
    window.veus = [];
    new MutationObserver(ms => { for (const m of ms) {
      for (const n of m.addedNodes) if (n.classList?.contains('toque-veu')) window.veus.push({ n, de: performance.now() });
      for (const n of m.removedNodes) { const v = window.veus.find(v => v.n === n); if (v) v.ate = performance.now(); }
    } }).observe(document.body, { childList: true });
    window.gravados = []; const push = Array.prototype.push;
    Array.prototype.push = function (...a) { for (const r of a) if (r && r.family_id && r.kind && r.at && r.created_at && !window.gravados.includes(r)) push.call(window.gravados, r); return push.apply(this, a); };
  });
  const cdp = await ctx.newCDPSession(page);
  return { ctx, page, cdp };
}
const veus = page => page.evaluate(() => window.veus.map(v => (v.ate ?? performance.now()) - v.de));
const zera = page => page.evaluate(() => { window.veus.length = 0; });
const centro = async loc => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };
const touch = (cdp, type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const toca = async (cdp, loc) => { const { x, y } = await centro(loc); await touch(cdp, 'touchStart', x, y); await touch(cdp, 'touchEnd'); };

try {
  for (const scheme of ['dark', 'light']) for (const reducedMotion of ['no-preference', 'reduce']) {
    const { ctx, page, cdp } = await abre({ scheme, reducedMotion });
    const nome = `(${scheme}, movimento ${reducedMotion})`;
    const aba = page.locator('#tabbar [data-tab="trends"]');
    const antes = await aba.boundingBox();
    await toca(cdp, aba); await page.waitForTimeout(600);
    const d = await veus(page);
    ok(d.length === 1 && d[0] >= 170 && d[0] < 500, `toque rápido na barra de baixo: um véu, ${Math.round(d[0])} ms ${nome}`);
    ok(JSON.stringify(await aba.boundingBox()) === JSON.stringify(antes) && !(await page.locator('.toque-veu').count()), 'o botão não mexe e o véu sai ' + nome);
    await ctx.close();
  }
  {  // dedo parado: o véu aparece antes de soltar, do tamanho do botão
    const { ctx, page, cdp } = await abre();
    const b = page.locator('.rb[data-k="diaper"]').first(), { x, y, b: caixa } = await centro(b);
    await touch(cdp, 'touchStart', x, y); await page.waitForTimeout(150);
    const v = await page.locator('.toque-veu').boundingBox();
    ok(!!v && Math.abs(v.x - caixa.x) < 1 && Math.abs(v.width - caixa.width) < 1 && Math.abs(v.height - caixa.height) < 1, 'com o dedo na tela o véu já cobre o botão');
    ok(await b.evaluate(el => getComputedStyle(el).transform === 'none'), 'o botão não encolhe');
    await touch(cdp, 'touchEnd'); await page.waitForTimeout(500);
    await ctx.close();
  }
  {  // rolar a tela começando num botão
    const { ctx, page, cdp } = await abre();
    await page.evaluate(() => { document.body.style.minHeight = '2000px'; });
    const { x, y } = await centro(page.locator('.rb[data-k="diaper"]').first());
    await touch(cdp, 'touchStart', x, y);
    for (let i = 1; i <= 10; i++) { await touch(cdp, 'touchMove', x, y - i * 30); await page.waitForTimeout(8); }
    await touch(cdp, 'touchEnd');
    await page.waitForTimeout(400);
    ok(await page.evaluate(() => scrollY) > 100, 'a tela rolou');
    ok((await veus(page)).length === 0 && !(await page.locator('#sheet:not([hidden])').count()), 'rolar rápido sobre o botão não mostra toque nem abre nada');
    await ctx.close();
  }
  {  // dedo que para um instante e depois arrasta: o véu some assim que anda
    const { ctx, page, cdp } = await abre();
    const { x, y } = await centro(page.locator('.rb[data-k="diaper"]').first());
    await touch(cdp, 'touchStart', x, y); await page.waitForTimeout(120);
    await touch(cdp, 'touchMove', x + 30, y); await page.waitForTimeout(50);
    ok(!(await page.locator('.toque-veu').count()), 'arrastar tira o véu na hora');
    await touch(cdp, 'touchEnd'); await ctx.close();
  }
  // Salvar: com movimento, só o check (sem véu); com movimento reduzido, sem check, o véu.
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const { ctx, page, cdp } = await abre({ reducedMotion });
    await page.locator('.rb[data-k="diaper"]').first().click(); await page.locator('#sheet [data-act="pee"]').click();
    await page.waitForTimeout(500); await zera(page);
    await toca(cdp, page.locator('#sheet .save').first()); await page.waitForTimeout(300);
    const n = (await veus(page)).length;
    ok(n === (reducedMotion === 'reduce' ? 1 : 0), `Salvar, movimento ${reducedMotion}: ${n} véu`);
    await ctx.close();
  }
  for (const reducedMotion of ['no-preference', 'reduce']) {   // o "Acordou" da faixa também tem o seu check
    const { ctx, page, cdp } = await abre({ reducedMotion });
    await toca(cdp, page.locator('#strip [data-strip="wake"]')); await page.waitForTimeout(100);
    const n = (await veus(page)).length;
    ok(n === (reducedMotion === 'reduce' ? 1 : 0), `Acordou, movimento ${reducedMotion}: ${n} véu`);
    await ctx.close();
  }
  // Ação lenta e falha. Com movimento reduzido o Salvar não tem o check, então é o círculo que aparece.
  for (const reducedMotion of ['reduce', 'no-preference']) for (const falha of [false, true]) {
    const { ctx, page, cdp } = await abre({ reducedMotion });
    const nome = `(movimento ${reducedMotion}${falha ? ', com falha' : ''})`;
    await page.evaluate(f => { window.testeGravaLenta = 2000; window.testeGravaFalha = f; }, falha);
    await page.locator('.rb[data-k="diaper"]').first().click();
    const salvar = page.locator('#sheet .save').first(); await salvar.waitFor();
    await page.locator('#sheet [data-act="pee"]').click();
    await page.waitForTimeout(500);
    const antes = await salvar.boundingBox();
    await toca(cdp, salvar); await page.waitForTimeout(900);
    ok(await salvar.isDisabled(), 'enquanto grava, o botão fica travado ' + nome);
    const roda = await salvar.locator('.girando').count(), check = await salvar.locator('.sgok').count();
    ok(reducedMotion === 'reduce' ? roda === 1 && !check : check === 1 && !roda, `um sinal só: ${roda} círculo, ${check} check ${nome}`);
    ok(JSON.stringify(await salvar.boundingBox()) === JSON.stringify(antes), 'o botão não muda de tamanho nem de lugar ' + nome);
    await zera(page); await toca(cdp, salvar); await page.waitForTimeout(300);
    ok((await veus(page)).length === 0, 'o segundo toque não tem efeito ' + nome);
    await page.waitForTimeout(2000);
    const n = await page.evaluate(() => window.gravados.length);
    if (falha) {
      ok(n === 0 && !(await salvar.isDisabled()) && !(await salvar.locator('.girando,.sgok').count()) && await salvar.getAttribute('aria-busy') === null,
        'se falhar, o botão volta ao normal e nada é gravado ' + nome);
    } else ok(n === 1 && !(await page.locator('#sheet:not([hidden])').count()), `um registro só (${n}) e a folha fecha ${nome}`);
    await ctx.close();
  }
  ok(!erros.length, 'sem erros na página' + (erros.length ? ': ' + erros.join(' | ') : ''));
} finally {
  await browser.close(); srv.kill();
}
console.log(falhas ? falhas + ' caso(s) falharam' : 'todos os casos passaram');
process.exit(falhas ? 1 : 0);
