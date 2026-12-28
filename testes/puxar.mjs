// Teste de navegador do item 233: a capivara do "puxar para atualizar" sempre some. Soneca de teste
// (testes/servidor.mjs, Supabase de mentira), Chrome como um celular.
//   node testes/puxar.mjs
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

const PORT = 5185, BASE = 'http://localhost:' + PORT + '/?cenario=normal';
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
const espera = ms => new Promise(r => setTimeout(r, ms));

async function abre() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await page.goto(BASE); await page.waitForSelector('#timeline .row');
  await espera(2500);
  for (let i = 0; i < 6; i++) {   // fecha o que abre sozinho (novidades e perguntas)
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await espera(400);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  const toque = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  return { ctx, page, toque };
}
const Y = 500;
// Põe o dedo num registro da lista e puxa até dy px abaixo.
async function puxa({ toque }, dy = 220, x = 195) {
  await toque('touchStart', [x, Y]);
  for (let i = 1; i <= 4; i++) { await toque('touchMove', [x, Y + dy * i / 4]); await espera(30); }
}
const solta = t => t.toque('touchEnd');
const capivara = ({ page }) => page.evaluate(() => ({ visivel: !document.querySelector('#ptr').hidden, classes: document.body.className,
  girando: document.querySelector('#ptr').classList.contains('spin') }));
const sumiu = async t => { const c = await capivara(t); return !c.visivel && !/pull/.test(c.classes); };
async function caso(nome, fn) {
  const t = await abre();
  try { await fn(t); } catch (e) { ok(false, nome + ' — ' + e.message.split('\n')[0]); }
  await t.ctx.close();
}

await caso('puxar normal', async t => {
  await puxa(t); ok((await capivara(t)).visivel, 'puxando, a capivara aparece');
  await solta(t); await espera(2000);
  const c = await capivara(t); ok(c.visivel && c.girando, 'ao soltar, continua girando pela volta mínima');
  await espera(1200); ok(await sumiu(t), 'puxar normal: some depois de 2,4 s');
});
await caso('puxar pouco', async t => { await puxa(t, 80); await solta(t); await espera(600); ok(await sumiu(t), 'puxar pouco e soltar: some'); });
await caso('volta o dedo', async t => {
  await puxa(t);
  await t.toque('touchMove', [195, Y - 40]); await espera(30); await t.toque('touchMove', [195, Y - 80]); await espera(30);
  await solta(t); await espera(600);
  ok(await sumiu(t), 'puxar, voltar o dedo para cima do começo e soltar: some');
});
await caso('segundo dedo', async t => {
  await puxa(t);
  await t.toque('touchStart', [195, Y + 220], [300, 400]); await t.toque('touchEnd'); await espera(600);
  ok(await sumiu(t), 'um segundo dedo no meio do puxão: some');
});
for (const [nome, dy] of [['pouco', 80], ['até o fim', 220]]) await caso('tela redesenhada', async t => {
  await t.page.evaluate(([x, y]) => { window.alvo = document.elementFromPoint(x, y); }, [195, Y]);
  await puxa(t, dy);
  // O que o render() de 30 em 30 s e o das mudanças ao vivo fazem com o que está sob o dedo.
  await t.page.evaluate(() => window.alvo.remove());
  await solta(t); await espera(3500);
  ok(await sumiu(t), `o que estava sob o dedo sai da tela no meio do puxão (${nome}): some`);
});
await caso('busca pendurada', async t => {
  await t.page.evaluate(() => { window.testeLento = 1e9; });
  await puxa(t); await solta(t); await espera(12000);
  ok(await sumiu(t), 'busca que nunca responde: some assim mesmo');
  await t.page.evaluate(() => { window.testeLento = 0; window.scrollTo(0, 0); });
  await puxa(t); ok((await capivara(t)).visivel, 'depois dela, dá para puxar de novo');
  await solta(t); await espera(3200); ok(await sumiu(t), 'e o puxão seguinte termina normalmente');
});
await caso('busca com erro', async t => {
  await t.page.evaluate(() => { window.testeFalha = true; });
  await puxa(t); await solta(t); await espera(3200); ok(await sumiu(t), 'busca com erro: some');
});
await caso('troca de aba', async t => {
  await t.page.evaluate(() => { window.testeLento = 1e9; });
  await puxa(t); await solta(t); await espera(300);
  await t.page.evaluate(() => document.querySelector('#tabbar [data-tab="trends"]').click()); await espera(600);
  ok(await sumiu(t), 'trocar de aba enquanto busca: some na hora');
});
await caso('folha', async t => {
  await t.page.evaluate(() => { window.testeLento = 1e9; });
  await puxa(t); await solta(t); await espera(300);
  await t.page.evaluate(() => document.querySelector('#grid button').click()); await t.page.waitForTimeout(900);
  const aberta = await t.page.evaluate(() => !document.querySelector('#sheet').hidden || !document.querySelector('#strip').hidden);
  ok(aberta && await sumiu(t), 'abrir um registro enquanto busca: some na hora');
});
await caso('segundo plano', async t => {
  const esconde = v => t.page.evaluate(v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await puxa(t); await esconde(true); await espera(400); await esconde(false); await espera(200);
  ok(await sumiu(t), 'sair do app com o dedo na tela e voltar: some');
});

await browser.close(); srv.kill();
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
process.exit(falhas ? 1 : 0);
