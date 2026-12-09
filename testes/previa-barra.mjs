// A barra de baixo nova (Diário no meio), com o Meu bebê e com o Diário abertos.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.env.SAIDA;
const raiz = path.join(os.homedir(), 'AppData/Local/npm-cache/_npx');
const pw = process.env.PLAYWRIGHT_DIR || fs.readdirSync(raiz).map(d => path.join(raiz, d, 'node_modules/playwright-core')).find(fs.existsSync);
const { chromium } = createRequire(import.meta.url)(pw);
const PORT = 5183, srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
const page = await ctx.newPage(); page.on('pageerror', e => console.error('pageerror', e.message));
try {
  await page.goto(`http://localhost:${PORT}/?cenario=meu-bebe-v03-3m`);
  await page.waitForSelector('#scrMain:not([hidden])'); await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector('#sheet button.save[data-act=close]', { timeout: 8000 }).then(b => b.click()).catch(() => {});
  for (const t of ['mb', 'home']) {
    await page.evaluate(x => document.querySelector(`[data-tab="${x}"]`).click(), t); await page.waitForTimeout(900); for (let i = 0; i < 3; i++) { await page.evaluate(() => document.querySelector('.x, [data-act=close], [aria-label=Fechar]')?.click()); await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    await page.screenshot({ path: path.join(OUT, `barra-${t}.png`) });
  }
} finally { await browser.close(); srv.kill(); }
