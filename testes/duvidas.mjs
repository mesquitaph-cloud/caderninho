// Teste de navegador do item 237: a dúvida nova nasce em branco, a bolinha quer dizer "já perguntei" e grava na
// hora, e o relatório leva as dúvidas ainda não perguntadas. Soneca de teste (testes/servidor.mjs, Supabase de
// mentira), Chrome como um celular. Dúvidas e bebê fictícios.
//   node testes/duvidas.mjs
// Precisa do Playwright e do Chrome. Sai com erro (código 1) se algum caso falhar. Com FOTOS=pasta, grava as
// capturas (390 e 360 px, noite e dia). Com SO_FOTOS=1 e REPO=outra/pasta, só fotografa a versão de lá ("Hoje").
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = process.env.REPO || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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

const PORT = +(process.env.PORT_TESTE || 5197);
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
const erros = [];
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function fechaAvisos(page) {
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await page.waitForTimeout(200);
  }
}
async function entra(page) {
  await page.locator('[data-tab="family"]').waitFor({ timeout: 8000 });
  await page.waitForTimeout(1200);
  await fechaAvisos(page);
  await page.locator('[data-tab="family"]').click({ force: true });
  await page.locator('[data-act="openConsulta"]').waitFor();
}
const abreTela = async page => { await page.locator('[data-act="openConsulta"]').click(); await page.locator('#cDuv').waitFor(); await page.waitForTimeout(500); };
const fechaTela = async page => { await page.locator('#sheet .x').click(); await page.waitForTimeout(500); };
async function abre({ largura = 390, scheme = 'dark' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block', colorScheme: scheme, locale: 'pt-BR' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage();
  page.on('pageerror', e => erros.push(e.message));
  await page.goto('http://localhost:' + PORT + '/?cenario=app-fam223-consulta');
  await entra(page);
  return { ctx, page };
}

// Cada linha de dúvida: texto, se a bolinha está marcada (null: sem bolinha) e em qual grupo.
const linhas = (page, grupo) => page.evaluate(g => [...document.querySelectorAll(g + ' .crow')].map(r => {
  const m = r.querySelector('.cmark'); return [r.querySelector('.ctxt b').textContent, m ? m.getAttribute('aria-checked') === 'true' : null];
}), grupo);
const bolinha = (page, texto) => page.locator('.crow', { hasText: texto }).locator('.cmark');
const topo = (page, texto) => page.locator('.crow', { hasText: texto }).evaluate(e => Math.round(e.getBoundingClientRect().top));
const gravou = page => page.evaluate(() => window.testeDuvGravou || []);
const banco = (page, texto) => page.evaluate(t => { const q = JSON.parse(sessionStorage.getItem('teste-duvidas') || '[]').find(x => x.body === t); return q ? { asked_on: q.asked_on ?? null, answer: q.answer ?? null } : null; }, texto);
const naFamilia = page => page.locator('[data-act="openConsulta"] .fval').textContent();
const anota = async (page, texto) => { await page.fill('#duvNew', texto); await page.locator('[data-act="duvAdd"]').click(); await page.locator('.crow', { hasText: texto }).waitFor(); await page.waitForTimeout(900); };
async function textoCopiado(page) { await page.locator('[data-act="rpCopy"]').click(); await page.waitForTimeout(400); return page.evaluate(() => navigator.clipboard.readText()); }
async function papel(page) {
  await page.locator('[data-act="rpView"]').click(); await page.waitForTimeout(500);
  const t = await page.locator('#rpPaper').innerText();
  await page.locator('#rpBack').click(); await page.waitForTimeout(500);
  return t;
}
const trecho = (t, ini) => { const i = t.toLowerCase().indexOf(ini); return i < 0 ? '' : t.slice(i); };

const A = 'Quando começar a introdução alimentar?', B = 'Pode usar protetor solar?', NOVA = 'O umbigo ainda pode molhar no banho?';
const R = 'É normal ficar 3 dias sem cocô?', R_TXT = 'Se estiver mamando bem e a barriga mole, pode esperar.';

async function casos() {
  {
    const { ctx, page } = await abre();
    ok((await naFamilia(page)) === '2 dúvidas', 'aba: 2 dúvidas por perguntar');
    await abreTela(page);
    await anota(page, NOVA);
    ok(igual(await linhas(page, '#cDuv'), [[A, false], [B, false], [NOVA, false]]), 'dúvida nova nasce em branco');
    ok((await gravou(page)).every(g => !('asked_on' in g)), 'anotar não grava data de pergunta');
    ok((await linhas(page, '#cOrient')).every(([, m]) => m === null), 'com resposta não há bolinha');

    const y = await topo(page, A), antes = (await gravou(page)).length;
    await bolinha(page, A).click(); await page.waitForTimeout(100); await bolinha(page, A).click(); await page.waitForTimeout(900);
    const g = (await gravou(page)).slice(antes);
    ok(g.length === 1 && !!g[0].asked_on, 'toque duplo grava uma vez: ' + JSON.stringify(g));
    ok(igual(await linhas(page, '#cDuv'), [[A, true], [B, false], [NOVA, false]]) && (await topo(page, A)) === y, 'marcada, a linha não sai do lugar');
    ok(!!(await banco(page, A)).asked_on, 'banco: data gravada');

    let t = await textoCopiado(page), p = await papel(page);
    const duv = s => trecho(s, 'dúvidas da família').split(/orientações do pediatra/i)[0];
    ok(duv(t).includes(B) && duv(t).includes(NOVA) && !t.includes(A), 'texto: só as não perguntadas, sem escolher');
    ok(duv(p).includes(B) && duv(p).includes(NOVA) && !p.includes(A), 'Ver antes e PDF: só as não perguntadas');
    ok(!/orientações do pediatra/i.test(t + p), 'sem escolher, nenhuma orientação vai');
    ok(igual(await linhas(page, '#cDuv'), [[A, true], [B, false], [NOVA, false]]), 'voltar do Ver antes mantém o lugar');

    await page.locator('.crow', { hasText: R }).locator('.crp').click(); await page.waitForTimeout(300);
    t = await textoCopiado(page); p = await papel(page);
    ok(t.includes(R) && t.includes(R_TXT) && p.includes(R_TXT), 'orientação marcada vai no texto e no PDF');

    await fechaTela(page);
    ok((await naFamilia(page)) === '2 dúvidas', 'aba: a perguntada saiu da conta e a nova entrou');
    await abreTela(page);
    ok(igual(await linhas(page, '#cDuv'), [[B, false], [NOVA, false]]), 'ao reabrir a tela, a perguntada saiu de Dúvidas');
    ok((await linhas(page, '#cOrient')).some(([b, m]) => b === A && m === true), 'e está em Orientações, ainda marcada');

    await page.reload(); await entra(page); await abreTela(page);
    ok((await linhas(page, '#cOrient')).some(([b, m]) => b === A && m === true), 'depois de reabrir o app, continua marcada');

    const y2 = await topo(page, A);
    await bolinha(page, A).click(); await page.waitForTimeout(900);
    ok((await linhas(page, '#cOrient')).some(([b, m]) => b === A && m === false) && (await topo(page, A)) === y2, 'desmarcar em Orientações não tira a linha do lugar');
    ok((await banco(page, A)).asked_on === null, 'banco: data apagada');
    await fechaTela(page);
    ok((await naFamilia(page)) === '3 dúvidas', 'aba: volta a contar');
    await abreTela(page);
    ok((await linhas(page, '#cDuv')).some(([b, m]) => b === A && m === false), 'ao reabrir, a desmarcada volta para Dúvidas');
    await ctx.close();
  }
  {  // falha e internet lenta
    const { ctx, page } = await abre(); await abreTela(page);
    await page.evaluate(() => { window.testeGravaLenta = 1200; window.testeGravaFalha = true; });
    await bolinha(page, B).click(); await page.waitForTimeout(200);
    ok((await bolinha(page, B).getAttribute('aria-checked')) === 'true', 'internet lenta: marca na hora');
    await bolinha(page, B).click(); await page.waitForTimeout(1600);
    ok((await gravou(page)).length === 1, 'toque enquanto grava é ignorado');
    ok((await bolinha(page, B).getAttribute('aria-checked')) === 'false', 'falhou: a bolinha volta');
    ok((await page.locator('body').innerText()).includes('Não foi possível salvar. Confira a conexão.'), 'falhou: o app avisa');
    await page.evaluate(() => { window.testeGravaLenta = 0; window.testeGravaFalha = false; });
    await bolinha(page, B).click(); await page.waitForTimeout(900);
    ok(!!(await banco(page, B)).asked_on, 'tocando de novo, grava');
    await ctx.close();
  }
  {  // tela da dúvida: salvar o texto não mexe na marca; resposta leva para Orientações sem ser apagada
    const { ctx, page } = await abre(); await abreTela(page);
    await page.locator('.crow', { hasText: B }).locator('.ctxt').click(); await page.locator('#qBody').waitFor();
    // outra pessoa da família marca enquanto a tela está aberta
    await page.evaluate(t => { window.testeT && (window.testeT.questions.find(q => q.body === t).asked_on = '2026-01-02'); }, B);
    await page.locator('[data-act="saveQ"]').click(); await page.locator('#cDuv').waitFor(); await page.waitForTimeout(600);
    ok((await gravou(page)).every(g => !('asked_on' in g)), 'salvar sem mexer na resposta não grava data');
    await page.locator('.crow', { hasText: A }).locator('.ctxt').click(); await page.locator('#qAnswer').waitFor();
    await page.fill('#qAnswer', 'Aos seis meses.');
    await page.locator('[data-act="saveQ"]').click(); await page.locator('#cDuv').waitFor(); await page.waitForTimeout(600);
    ok((await linhas(page, '#cOrient')).some(([b, m]) => b === A && m === null), 'com resposta, vai para Orientações, sem bolinha');
    ok((await banco(page, A)).answer === 'Aos seis meses.', 'resposta gravada');
    await ctx.close();
  }
}

async function fotos(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const antes = !!process.env.SO_FOTOS;
  for (const largura of [390, 360]) for (const scheme of ['dark', 'light']) {
    const { ctx, page } = await abre({ largura, scheme }); await abreTela(page);
    await anota(page, NOVA);
    await page.evaluate(() => { document.activeElement?.blur(); document.querySelector('#toast')?.setAttribute('hidden', ''); });
    await page.setViewportSize({ width: largura, height: 1000 });
    const foto = async n => { await page.waitForTimeout(2800); await page.screenshot({ path: path.join(dir, `${n}-${largura}-${scheme === 'dark' ? 'noite' : 'dia'}.png`) }); };
    await foto('1-nova');
    if (!antes) {
      await bolinha(page, A).click(); await page.locator('.crow', { hasText: R }).locator('.crp').click(); await foto('2-marcada');
      await fechaTela(page); await abreTela(page); await foto('3-reaberta');
    }
    await ctx.close();
  }
}

try {
  if (!process.env.SO_FOTOS) await casos();
  if (process.env.FOTOS) await fotos(process.env.FOTOS);
  ok(!erros.length, 'sem erros de JavaScript ' + erros.join(' | '));
} finally { await browser.close(); srv.kill(); }
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
process.exit(falhas ? 1 : 0);
