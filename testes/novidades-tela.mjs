// Teste de navegador do pop-up de novidades (item 194): quando aparece no app e se não se empilha com outras
// janelas. Soneca de teste (testes/servidor.mjs, Supabase de mentira), Chrome como um celular.
//   node testes/novidades-tela.mjs
// Precisa do Playwright e do Chrome, como testes/abertura.mjs. Sai com erro (código 1) se algum caso falhar.
// Com FOTOS=pasta, grava as capturas (360 e 390 px, noite e dia).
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

// A versão testada é a última com tópicos em NOVIDADES: o teste e as capturas servem para as próximas.
const { NOVIDADES } = await import('../novidades.js');
const COM = Object.keys(NOVIDADES).filter(v => NOVIDADES[v].items).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
const [ANTES, ATUAL] = [COM.at(-2), COM.at(-1)];
const PRIMEIRO = NOVIDADES[ATUAL].items[0];

const PORT = 5194;
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
const erros = [];

// Só no teste: a entrada em rascunho é servida como aprovada, para ver o pop-up que sairia depois do sim.
const RASCUNHO = fs.readFileSync(path.join(REPO, 'novidades.js'), 'utf8').replaceAll('approved: null', "approved: '2000-01-01'");

async function abre({ versao = ATUAL, marca = null, largura = 360, scheme = 'dark', cenario = 'app-versao', aprova = true, extra = '' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', colorScheme: scheme, locale: 'pt-BR' });
  if (aprova) await ctx.route('**/novidades.js', r => r.fulfill({ contentType: 'text/javascript', body: RASCUNHO }));
  if (marca) await ctx.addInitScript(m => { if (!sessionStorage.getItem('posta')) { localStorage.setItem('cad-novidades', m); sessionStorage.setItem('posta', '1'); } }, marca);
  const page = await ctx.newPage();
  page.on('pageerror', e => erros.push(e.message));
  const agora = new Date(); agora.setHours(14, 30, 0, 0);
  await page.clock.setFixedTime(agora);
  await page.goto(`http://localhost:${PORT}/?cenario=${cenario}&instalada=${versao}&semtabela=1${extra}`);
  await page.waitForTimeout(3000);
  return { ctx, page };
}
const nov = page => page.locator('#ask:not([hidden]) .cbox.nov');
const janelas = page => page.evaluate(() => [...document.querySelectorAll('#ask:not([hidden]) .cbox, #sheet:not([hidden])')].map(e => e.className || e.id));
const marcaDe = page => page.evaluate(() => localStorage.getItem('cad-novidades'));
const foto = async (page, nome) => { if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, nome + '.png') }); };

for (const largura of [360, 390]) for (const scheme of ['dark', 'light']) {
  const { ctx, page } = await abre({ largura, scheme });
  ok(await nov(page).count() === 1, `${largura} ${scheme}: o pop-up da ${ATUAL} aparece`);
  await foto(page, `novidades-${largura}-${scheme === 'dark' ? 'noite' : 'dia'}`);
  await ctx.close();
}
{
  const { ctx, page } = await abre({ marca: ANTES, extra: '&semana=1' });   // a Semana do bebê (item 156) também quer abrir
  ok((await janelas(page)).length === 1, 'uma janela só na tela');
  await page.locator('[data-nov="ok"]').click();
  await page.waitForTimeout(6000);
  ok((await janelas(page)).length === 0, 'depois do Entendi, nenhuma outra janela abre em seguida: ' + JSON.stringify(await janelas(page)));
  ok(await marcaDe(page) === ATUAL, 'guarda a versão vista');
  await page.reload(); await page.waitForTimeout(3000);
  await page.waitForTimeout(3000);
  ok(await nov(page).count() === 0, 'já visto: não volta');
  ok((await janelas(page)).length === 1, 'a outra janela só esperou a próxima abertura: ' + JSON.stringify(await janelas(page)));
  await ctx.close();
}
{
  const { ctx, page } = await abre({ marca: '1.0.0' });
  ok(await nov(page).count() === 1 && (await nov(page).textContent()).includes(PRIMEIRO), 'pulou versões: vê só as da ' + ATUAL);
  await ctx.close();
}
{
  const { ctx, page } = await abre({ aprova: false });
  // Depois do sim do Patrick, a entrada atual já vem aprovada e o app mostra.
  ok(await nov(page).count() === (NOVIDADES[ATUAL].approved ? 1 : 0), NOVIDADES[ATUAL].approved ? 'aprovada: aparece' : 'texto não aprovado: o app não mostra');
  await ctx.close();
}
for (const scheme of ['dark', 'light']) {
  // A captura "Hoje no app": o Diário da 1.0.8 sem o pop-up (fecha a apresentação da janela de sono, se abrir).
  const { ctx, page } = await abre({ marca: ATUAL, scheme });
  if (await page.locator('#sheet:not([hidden]) .x').count()) await page.locator('#sheet .x').first().click();
  await page.waitForTimeout(6000);
  await page.evaluate(() => { document.getElementById('ask').hidden = true; });   // as janelas que já existiam hoje
  await foto(page, `hoje-360-${scheme === 'dark' ? 'noite' : 'dia'}`);
  await ctx.close();
}
{
  // Aparelho sem conta: "Já tenho conta" e convite também não são novidade.
  const { ctx, page } = await abre({ cenario: 'onb-app' });
  ok(await nov(page).count() === 0, 'instalação nova: não mostra');
  ok(!!await marcaDe(page), 'instalação nova: grava a versão como vista (' + await marcaDe(page) + ')');
  await ctx.close();
}
ok(!erros.length, 'sem erro de página: ' + erros.join(' | '));
await browser.close(); srv.kill();
process.exitCode = falhas ? 1 : 0;
