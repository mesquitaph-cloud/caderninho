// Capturas do caminho das fotos na aba Meu bebê: node testes/previa-meu-bebe-fotos.mjs (SAIDA, FOTO = um JPG de exemplo).
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.env.SAIDA;
const raiz = path.join(os.homedir(), 'AppData/Local/npm-cache/_npx');
const pw = process.env.PLAYWRIGHT_DIR || fs.readdirSync(raiz).map(d => path.join(raiz, d, 'node_modules/playwright-core')).find(fs.existsSync);
const { chromium } = createRequire(import.meta.url)(pw);
fs.mkdirSync(OUT, { recursive: true });
const PORT = 5182, srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
const page = await ctx.newPage(); page.on('pageerror', e => console.error('pageerror', e.message));
page.on('filechooser', f => f.setFiles(process.env.FOTO));
const shot = async n => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log(n); };
try {
  await page.goto(`http://localhost:${PORT}/?cenario=meu-bebe-v03-3m`);
  await page.waitForSelector('#scrMain:not([hidden])'); await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelector('[data-tab="mb"]').click());
  await page.waitForSelector('#sheet button.save[data-act=close]', { timeout: 8000 }).then(b => b.click()).catch(() => console.log('sem aviso'));
  await page.waitForTimeout(800);
  await shot('foto-1-aba');
  await page.click('#paneMb [data-act="mbNew"]'); await page.fill('#mbTitle', 'Primeiro passeio');
  await shot('foto-2-novo-momento');
  await page.click('#sheetIn [data-act="mbSave"]'); await page.waitForSelector('.mbyes', { timeout: 6000 });
  await shot('foto-3-aviso');
  await page.click('.mbyes'); await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('.tlbox')?.scrollIntoView({ block: 'start' }));
  await shot('foto-4-linha-do-tempo');
  await page.evaluate(() => window.scrollTo(0, 0)); await page.click('.mbaf'); await page.waitForTimeout(1500);
  await shot('foto-5-foto-do-bebe');
} finally { await browser.close(); srv.kill(); }
