// Capturas reais da aba Meu bebê (prévia v02, item 89): servidor de teste, Supabase falso, 390×844 e 360×800, tema escuro.
// PNGs em SAIDA (padrão: ./saida-v03). Precisa do Playwright (PLAYWRIGHT_DIR ou o cache do npx) e do Chrome.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.env.SAIDA || path.join(REPO, 'saida-v03');
function acha() {
  if (process.env.PLAYWRIGHT_DIR) return process.env.PLAYWRIGHT_DIR;
  for (const raiz of [path.join(os.homedir(), 'AppData/Local/npm-cache/_npx'), path.join(os.homedir(), '.npm/_npx')]) {
    if (!fs.existsSync(raiz)) continue;
    for (const d of fs.readdirSync(raiz)) { const p = path.join(raiz, d, 'node_modules/playwright-core'); if (fs.existsSync(p)) return p; }
  }
  throw new Error('Playwright não encontrado');
}
const { chromium } = createRequire(import.meta.url)(acha());
fs.mkdirSync(OUT, { recursive: true });
const PORT = 5181, srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
async function abre(cen, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: 'dark', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
  const page = await ctx.newPage(); page.on('pageerror', e => console.error('pageerror', e.message));
  await page.goto(`http://localhost:${PORT}/?cenario=${cen}`);
  await page.waitForSelector('#scrMain:not([hidden])');
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: '*{caret-color:transparent!important}' });
  await page.evaluate(() => document.querySelector('nav [data-tab="mb"], [data-tab="mb"]')?.click());
  await page.getByRole('button', { name: 'Entendi' }).click({ timeout: 1500 }).catch(() => {});
  await page.waitForTimeout(400);
  return { ctx, page };
}
const shot = async (page, name) => { await page.waitForTimeout(300); await page.screenshot({ path: path.join(OUT, name + '.png') }); };
// A página inteira da aba, em pedaços do tamanho da tela.
async function pedacos(page, prefixo) {
  const sc = await page.evaluate(() => { const e = document.querySelector('#paneMb'); let p = e; while (p && p.scrollHeight <= p.clientHeight + 1) p = p.parentElement; return p ? 'ok' : null; });
  return sc;
}
for (const [w, h] of [[390, 844], [360, 800]]) {
  for (const cen of ['meu-bebe-v02', 'meu-bebe-v03-3m', 'meu-bebe-v02-7m']) {
    const { ctx, page } = await abre(cen, w, h);
    const ok = await page.evaluate(() => !!document.querySelector('#paneMb') && !document.querySelector('#paneMb').hidden);
    console.log(cen, w, 'aba aberta:', ok);
    await page.evaluate(() => window.scrollTo(0, 0));
    const alturaTotal = await page.evaluate(() => document.documentElement.scrollHeight);
    let i = 0;
    for (let y = 0; y < alturaTotal; y += h - 120, i++) { await page.evaluate(yy => window.scrollTo(0, yy), y); await shot(page, `v02-${w}-${cen.replace('meu-bebe-', '')}-${String(i + 1).padStart(2, '0')}`); }
    if (w === 390 && cen === 'meu-bebe-v02') {
      for (const [k, nome] of [['length', 'comprimento'], ['head', 'cabeca']]) {
        await page.evaluate(() => window.scrollTo(0, 0)); await page.click(`[data-act="gKind"][data-val="${k}"]`); await shot(page, `v02-390-guia-${nome}`);
      }
      await page.evaluate(() => document.querySelector('.mbph')?.scrollIntoView({ block: 'center' }));
      await page.click('.mbrow [data-act="mbQuick"]'); await page.waitForTimeout(250); await shot(page, 'v02-390-registrando');
    }
    await ctx.close();
  }
}
await browser.close(); srv.kill();
