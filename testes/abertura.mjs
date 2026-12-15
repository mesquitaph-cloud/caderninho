// Testes de navegador do onboarding v02 (18/11): o login no FIM, as respostas só no aparelho e cada rota de
// Teste de navegador do que o app grava ao abrir (itens 93, 172 e 148): permissão de notificação, chave "Todas
// as notificações" e plataforma, sem pedir permissão. Soneca de teste (testes/servidor.mjs, Supabase de mentira).
//   node testes/abertura.mjs
// Precisa do Playwright e do Chrome, como testes/onboarding-rotas.mjs. Sai com erro (código 1) se algum caso falhar.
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

const PORT = 5181, BASE = 'http://localhost:' + PORT + '/';
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });

let falhas = 0;
const ok = (c, m) => { if (!c) { falhas++; console.log('FALHOU:', m); } else console.log('ok:', m); };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
const page = await ctx.newPage();
const erros = []; page.on('pageerror', e => erros.push(e.message));
async function abre(q) {
  await page.goto(BASE + q);
  await page.locator('#scrMain').waitFor({ state: 'visible', timeout: 6000 });
  await page.waitForTimeout(500);
  return page.evaluate(() => ({ a: window.aberturas || [], p: window.permissoes || 0 }));
}
// Voltar ao app sem recarregar a página.
async function volta() {
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(300);
  return page.evaluate(() => window.aberturas || []);
}
const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const dado = (notif, on, plat = 'android') => ({ p_platform: plat, p_notif: notif, p_all_on: on });

let r = await abre('?cenario=app-lembrete');
ok(igual(r.a, [dado('prompt', true)]), 'nunca pedida: ' + JSON.stringify(r.a));
ok(r.p === 0, 'não pede permissão');
ok((await volta()).length === 1, 'voltar sem mudança não grava de novo');
await page.evaluate(() => localStorage.setItem('cad-avisos', '0'));
ok(igual((await volta()).at(-1), dado('prompt', false)), 'chave desligada no mesmo dia grava de novo');
r = await abre('?cenario=app-lembrete&perm=denied');
ok(igual(r.a, [dado('denied', false)]), 'negada: ' + JSON.stringify(r.a));
r = await abre('?cenario=app-lembrete&perm=prompt-with-rationale');
ok(r.a.length === 0, 'recusada uma vez (Android) conta como negada, já gravada');
await page.evaluate(() => localStorage.removeItem('cad-avisos'));
r = await abre('?cenario=app-lembrete&perm=granted');
ok(igual(r.a, [dado('granted', true)]), 'permitida: ' + JSON.stringify(r.a));
await page.evaluate(() => localStorage.removeItem('cad-aberto'));
r = await abre('?cenario=app-lembrete&perm=granted&antes045=1');
ok(igual(r.a, [dado('granted', true), null]), 'banco sem o 045: grava só o dia');
ok(await page.evaluate(() => localStorage.getItem('cad-aberto')) === null, 'e tenta os dados de novo na próxima abertura');
r = await abre('?cenario=normal');
ok(igual(r.a, [null]), 'no site: só o dia, sem plataforma: ' + JSON.stringify(r.a));
ok(!erros.length, 'sem erro de JavaScript' + (erros.length ? ': ' + erros[0] : ''));

await browser.close(); srv.kill();
process.exitCode = falhas ? 1 : 0;
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
