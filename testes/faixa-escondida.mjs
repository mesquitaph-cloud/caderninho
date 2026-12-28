// Teste de navegador do item 232: com a tela de registro fechada, a faixa (Dormindo ou Ninando) nunca fica
// escondida, deixando um espaço vazio no lugar dela. Soneca de teste (testes/servidor.mjs), Chrome como um celular.
//   node testes/faixa-escondida.mjs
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

const PORT = 5185, BASE = 'http://localhost:' + PORT + '/?cenario=ninar';
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };

async function abre() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(BASE); await page.waitForSelector('#timeline .row'); await page.waitForTimeout(1500);
  return page;
}
// Toques pelo código, para poderem cair no meio de uma animação, como o dedo rápido.
async function toca(page, passos) {
  for (const [sel, espera] of passos) {
    await page.evaluate(s => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; document.querySelector(s)?.click(); }, sel);
    await page.waitForTimeout(espera);
  }
}
const faixa = page => page.evaluate(() => {
  const e = document.querySelector('#strip .ext');
  return e ? { classe: e.className, visivel: getComputedStyle(e).visibility === 'visible' } : null;
});

const X = '#sheet .x', SONO = '#grid [data-k="sleep"]', MAMADA = '#grid [data-k="feed"]', SALVAR = '#sheet .save:not(.nstart)',
  ACORDOU = '#strip [data-strip="wake"]', DESFAZER = '.toast:not([hidden]) button';

// A sequência que prendia a faixa escondida: abrir o Sono com a faixa anterior ainda encolhendo.
let page = await abre();
await toca(page, [[X, 60], [SONO, 250], [SALVAR, 60], [X, 250], [SONO, 1600], [ACORDOU, 700], [MAMADA, 250], [X, 700],
  [DESFAZER, 250], [SONO, 1600], [SALVAR, 4000]]);
let f = await faixa(page);
ok(f?.visivel, 'depois de toques rápidos, a faixa do sono aparece ' + JSON.stringify(f));
await page.context().close();

await browser.close(); srv.kill();
process.exit(falhas ? 1 : 0);
