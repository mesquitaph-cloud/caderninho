// Teste de navegador do item 216: depois de 4 h fora, o app que ficou na memória volta ao Diário, no Dia de
// hoje, no alto. Soneca de teste (testes/servidor.mjs, Supabase de mentira), Chrome como um celular.
//   node testes/volta-hoje.mjs
// Precisa do Playwright e do Chrome, como testes/abertura.mjs. Sai com erro (código 1) se algum caso falhar.
// O relógio da página é fingido (page.clock.setFixedTime) e "sair do app" é o evento visibilitychange.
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

const PORT = 5186, URL0 = 'http://localhost:' + PORT + '/?cenario=';
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
const MIN = 60000, H = 60 * MIN;
// Hoje às 14h do computador: o banco de mentira monta a rotina pelo relógio da página.
const AS = (h, m = 0) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.getTime(); };

async function abre(agora = AS(14), cenario = 'normal') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(agora);
  await page.goto(URL0 + cenario); await page.waitForSelector('#timeline .row');
  await page.waitForTimeout(2500);
  for (let i = 0; i < 6; i++) {   // fecha o que abre sozinho (novidades e perguntas)
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await page.waitForTimeout(400);
  }
  const t = { ctx, page, agora };
  t.clica = async sel => { await page.evaluate(s => document.querySelector(s).click(), sel); await page.waitForTimeout(500); };
  // Sai do app, o relógio anda "fora" e volta.
  const esconde = v => page.evaluate(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  t.sai = () => esconde(true);
  t.volta = async fora => { t.agora += fora; await page.clock.setFixedTime(t.agora); await esconde(false); await page.waitForTimeout(900); };
  t.fora = async ms => { await t.sai(); await t.volta(ms); };
  t.tela = () => page.evaluate(() => ({
    aba: document.querySelector('#tabbar [data-tab][aria-selected="true"], #tabbar [data-tab].on, #tabbar [data-tab][aria-current]')?.dataset.tab,
    diario: !document.querySelector('#paneHome').hidden,
    visao: document.querySelector('[data-view][aria-selected="true"]')?.dataset.view,
    dia: document.querySelector('#dayText').textContent,
    y: Math.round(window.scrollY),
    folha: !document.querySelector('#sheet').hidden,
  }));
  return t;
}
const noHoje = c => { const r = c.diario && c.visao === 'day' && c.dia.startsWith('Hoje') && c.y === 0; if (!r) console.log('   tela:', JSON.stringify(c)); return r; };
async function caso(nome, fn, ...a) {
  const t = await abre(...a);
  try { await fn(t); } catch (e) { ok(false, nome + ' — ' + e.message.split('\n')[0]); }
  await t.ctx.close();
}
const emTendencias = async t => { await t.clica('#tabbar [data-tab="trends"]'); };
// Diário, dois dias atrás, rolado.
const emOutroDia = async t => { await t.clica('#prevDay'); await t.clica('#prevDay'); await t.page.evaluate(() => window.scrollTo(0, 300)); };

await caso('3h59', async t => {
  await emOutroDia(t); const antes = await t.tela();
  await t.fora(3 * H + 59 * MIN);
  const c = await t.tela(); ok(c.dia === antes.dia && !c.dia.startsWith('Hoje') && c.y === antes.y, '3h59: fica no dia e na altura em que estava (' + c.dia + ')');
  await emTendencias(t); await t.fora(3 * H + 59 * MIN);
  ok(!(await t.tela()).diario, '3h59: fica em Tendências');
}, AS(8));
await caso('4h, outro dia', async t => {
  await emOutroDia(t); await t.fora(4 * H);
  ok(noHoje(await t.tela()), '4h: Diário, Dia, Hoje, no alto');
}, AS(8));
await caso('4h, outra aba', async t => {
  await t.clica('#tabWeek'); await emTendencias(t); await t.fora(4 * H);
  ok(noHoje(await t.tela()), '4h: de Tendências volta ao Diário, mesmo tendo deixado a Semana');
}, AS(8));
await caso('folha aberta', async t => {
  await emOutroDia(t); const antes = await t.tela();
  await t.clica('#grid [data-k="diaper"]'); ok((await t.tela()).folha, 'folha da Fralda aberta');
  await t.fora(5 * H);
  const c = await t.tela(); ok(c.folha && c.dia === antes.dia, '5h com folha aberta: a folha continua, no mesmo dia');
}, AS(8));
await caso('texto digitado na folha', async t => {
  await t.clica('#tabbar [data-tab="trends"]');
  await t.clica('#tabbar [data-tab="home"]'); await t.clica('#grid [data-k="more"]'); await t.clica('#popIn [data-k="other"]');
  await t.page.fill('#noteIn', 'Consulta às 10h'); await t.fora(6 * H);
  ok(await t.page.inputValue('#noteIn') === 'Consulta às 10h' && (await t.tela()).folha, 'texto digitado continua lá');
}, AS(8));
await caso('cronômetro da mamada', async t => {
  await t.clica('#grid [data-k="feed"]'); await t.clica('#sheet [data-act="ftTap"]'); await t.page.waitForTimeout(1500);
  ok(await t.page.evaluate(() => !!document.querySelector('#strip .k-feed')), 'cronômetro na faixa');
  await emTendencias(t); await t.fora(4 * H);
  ok(!(await t.tela()).diario, 'com o cronômetro da mamada, fica onde está');
}, AS(8));
await caso('popup aberto', async t => {
  await emTendencias(t); await t.page.evaluate(() => { document.querySelector('#ask').hidden = false; });
  await t.fora(4 * H); ok(!(await t.tela()).diario, 'com popup aberto, fica onde está');
}, AS(8));
await caso('virada do dia, menos de 4h', async t => {
  const antes = (await t.tela()).dia;
  await t.fora(2 * H);
  ok((await t.tela()).dia.startsWith('Hoje') && (await t.tela()).dia !== antes && await t.page.evaluate(() => !document.querySelector('#nextDay:not([disabled])')), 'virou o dia em 2h: continua em Hoje (o novo)');
}, AS(23));
await caso('virada do dia, outro dia', async t => {
  await emOutroDia(t); const antes = (await t.tela()).dia; await t.fora(2 * H);
  const c = await t.tela(); ok(!/^(Hoje|Ontem)/.test(c.dia), 'virou o dia vendo ' + antes + ': continua num dia passado (' + c.dia + ')');
}, AS(23));
await caso('virada do dia, semana', async t => {
  await t.clica('#tabWeek'); await t.fora(2 * H);
  ok(await t.page.evaluate(() => document.querySelector('#toToday').hidden), 'virou o dia na Semana atual: continua na semana que termina hoje');
}, AS(23));
await caso('toque num aviso', async t => {
  await emTendencias(t); await t.sai();
  await t.page.evaluate(() => window.tocarAviso({ extra: { go: 'week' } }));
  await t.volta(5 * H);
  const c = await t.tela(); ok(c.diario && c.visao === 'week', '5h e toque num aviso que abre a Semana: fica a Semana');
  await t.fora(5 * H); ok(noHoje(await t.tela()), 'na volta seguinte, sem aviso, vai para Hoje');
}, AS(6), 'app-remedio');

await browser.close(); srv.kill();
console.log(falhas ? falhas + ' falha(s)' : 'tudo ok');
process.exit(falhas ? 1 : 0);
