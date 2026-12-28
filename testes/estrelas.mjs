// Teste de navegador do item 229: de dia nenhuma estrela; à noite, em várias rolagens, nenhuma sobre texto, botão,
// ícone ou gráfico, nenhuma cortada, e a página não cresce. Soneca de teste (testes/servidor.mjs, Supabase de
// mentira), Chrome como um celular.
//   node testes/estrelas.mjs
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

const PORT = 5187;
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };

async function abre(largura, scheme = 'dark', q = 'cenario=normal') {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', colorScheme: scheme });
  const page = await ctx.newPage();
  await page.goto('http://localhost:' + PORT + '/?' + q); await page.waitForSelector('#tabbar', { state: 'visible' });
  await page.waitForTimeout(1800);
  for (let i = 0; i < 6; i++) {   // fecha o que abre sozinho (novidades e perguntas)
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await page.waitForTimeout(300);
  }
  return { ctx, page };
}
const aba = async (page, t) => { await page.evaluate(t => { scrollTo(0, 0); document.querySelector('#tabbar [data-tab="' + t + '"]').click(); }, t); await page.waitForTimeout(700); };

// Olha cada estrela que aparece. "cortada": algum pedaço dela está fora da tela ou coberto por outra coisa.
// "em cima": encosta em texto, ícone, gráfico, botão pintado, "há quanto tempo" ou gráfico do dia.
const olha = page => page.evaluate(() => {
  const W = document.documentElement.clientWidth, H = innerHeight;
  const proibido = [], range = document.createRange();
  const walk = document.createTreeWalker(document.querySelector('#scrMain'), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const n = walk.currentNode; if (!n.data.trim() || n.parentElement.closest('[hidden]')) continue; range.selectNodeContents(n); proibido.push(...range.getClientRects()); }
  for (const el of document.querySelectorAll('#scrMain *')) {
    if (el.closest('.estrelas')) continue;
    if (el.matches('svg,img,input,textarea,select,.av,#lastRow,.daycard,.shelf') || (el.matches('button,a') && getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)')) proibido.push(el.getBoundingClientRect());
  }
  const toque = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.estrelas,.estrelas *{pointer-events:auto!important;visibility:visible}' }));
  // Para os lados de texto e ícone, 24 px; e nunca duas na mesma linha de registro ou de lista.
  const texto = [], vizinhas = document.createTreeWalker(document.querySelector('#scrMain'), NodeFilter.SHOW_TEXT);
  while (vizinhas.nextNode()) { const n = vizinhas.currentNode; if (!n.data.trim() || n.parentElement.closest('[hidden]')) continue; range.selectNodeContents(n); texto.push(...range.getClientRects()); }
  for (const el of document.querySelectorAll('#scrMain svg,#scrMain img,#scrMain .av')) if (!el.closest('.estrelas')) texto.push(el.getBoundingClientRect());
  const linhas = [...document.querySelectorAll('#scrMain .row,#scrMain .li,#scrMain .fc')].map(e => e.getBoundingClientRect()).filter(r => r.height);
  const ocupadas = new Map(), coladas = [], repetidas = [];
  let vis = 0, corpo = 0; const cortadas = [], emCima = [];
  for (const desenho of document.querySelectorAll('.estrelas svg')) {
    const el = desenho.closest('span') || desenho, forca = +(el.style.opacity || 1);
    const r = el.getBoundingClientRect(); if (!r.width || !el.getClientRects().length) continue;
    if (forca < .05 || r.bottom <= 0 || r.top >= H) continue;
    vis++; if (r.left > 24 && r.right < W - 24) corpo++;
    desenho.style.setProperty('transform', 'none'); desenho.style.setProperty('animation', 'none');
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (const [x, y] of [[cx, cy], [cx, r.top + 1], [cx, r.bottom - 1], [r.left + 1, cy], [r.right - 1, cy]]) {
      const t = x < 0 || x >= W || y < 0 || y >= H ? null : document.elementFromPoint(x, y);
      if (!t || !el.contains(t)) { cortadas.push(`${Math.round(x)},${Math.round(y)} sob ${t ? t.tagName + '.' + (t.className.baseVal ?? t.className) : 'a borda'}`); break; }
    }
    desenho.style.removeProperty('transform'); desenho.style.removeProperty('animation');
    if (forca > .99 && proibido.some(p => p.width && p.height && r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top)) emCima.push(`${Math.round(cx)},${Math.round(cy)}`);
    if (forca > .99) {
      if (texto.some(p => p.width && p.height && r.left < p.right + 23.5 && r.right > p.left - 23.5 && r.top < p.bottom && r.bottom > p.top)) coladas.push(`${Math.round(cx)},${Math.round(cy)}`);
      const i = linhas.findIndex(l => cy >= l.top && cy < l.bottom);
      if (i >= 0) { if (ocupadas.has(i)) repetidas.push(`${Math.round(cx)},${Math.round(cy)}`); ocupadas.set(i, 1); }
    }
  }
  toque.remove();
  return { vis, corpo, cortadas, emCima, coladas, repetidas };
});
// Altura e largura da página com e sem a camada das estrelas.
const cresce = page => page.evaluate(() => {
  const m = () => [document.documentElement.scrollHeight, document.documentElement.scrollWidth].join('x');
  const com = m(), l = document.querySelector('.estrelas'); l.style.setProperty('display', 'none', 'important'); const sem = m(); l.style.removeProperty('display');
  return com === sem ? '' : `${com} com e ${sem} sem`;
});
const quantas = page => page.evaluate(() => [...document.querySelectorAll('.estrelas svg')].filter(e => e.getClientRects().length).length);

// Rola a aba do começo ao fim: olha em movimento (logo depois de rolar) e parada (depois que as estrelas voltam).
async function percorre(page, nome, passo = 190) {
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const erros = []; let paradas = 0, corpo = 0, n = 0;
  for (let y = 0; y <= Math.min(max, 1400); y += passo) {
    await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(40);
    const andando = await olha(page);
    await page.waitForTimeout(450);
    const parada = await olha(page), c = await cresce(page);
    for (const [quando, m] of [['rolando', andando], ['parada', parada]]) {
      if (m.cortadas.length) erros.push(`y=${y} ${quando}: cortada em ${m.cortadas[0]}`);
    }
    if (parada.emCima.length) erros.push(`y=${y}: sobre texto ou desenho em ${parada.emCima[0]}`);
    if (parada.coladas.length) erros.push(`y=${y}: a menos de 24 px de um texto ou ícone em ${parada.coladas[0]}`);
    if (parada.repetidas.length) erros.push(`y=${y}: duas na mesma linha em ${parada.repetidas[0]}`);
    if (c) erros.push(`y=${y}: a página cresceu (${c})`);
    paradas += parada.vis; corpo += parada.corpo; n++;
  }
  ok(!erros.length, `${nome}: nenhuma cortada, sobre texto, colada ou repetida na linha, página do mesmo tamanho (${n} posições)` + (erros.length ? ' — ' + erros[0] : ''));
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
  return { media: paradas / n, corpo: corpo / n };
}

const ABAS = [['home', 'Diário'], ['trends', 'Tendências'], ['family', 'Time & Tarefas'], ['profile', 'Perfil']];

// De dia: nenhuma estrela em nenhuma aba.
let t = await abre(390, 'light');
for (const [id, nome] of ABAS) { await aba(t.page, id); ok(!await quantas(t.page), `de dia, ${nome}: nenhuma estrela`); }
// O celular escurece e clareia com o app aberto; depois a escolha no app.
await aba(t.page, 'home');
await t.page.emulateMedia({ colorScheme: 'dark' }); await t.page.waitForTimeout(500);
ok(await quantas(t.page) > 0, 'o celular escureceu com o app aberto: as estrelas acendem');
await t.page.emulateMedia({ colorScheme: 'light' }); await t.page.waitForTimeout(300);
ok(!await quantas(t.page), 'o celular clareou: as estrelas saem');
await t.page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await t.page.waitForTimeout(500);
ok(await quantas(t.page) > 0, 'tema Escuro escolhido no app: estrelas');
await t.page.emulateMedia({ colorScheme: 'dark' });
await t.page.evaluate(() => { document.documentElement.dataset.theme = 'light'; }); await t.page.waitForTimeout(300);
ok(!await quantas(t.page), 'tema Claro escolhido no app, com o celular escuro: nenhuma estrela');
await t.ctx.close();

// À noite, nas três larguras.
for (const largura of [360, 390, 412]) {
  t = await abre(largura);
  for (const [id, nome] of ABAS) {
    await aba(t.page, id);
    const r = await percorre(t.page, `${largura} px, ${nome}`, id === 'home' ? 45 : 190);
    ok(r.media >= 1 && r.corpo >= 1, `${largura} px, ${nome}: em média ${r.media.toFixed(1)} à vista, ${r.corpo.toFixed(1)} no corpo`);
  }
  // Depois de um dia longo, Hoje não ganha rolagem vazia.
  await aba(t.page, 'home');
  const altura = () => t.page.evaluate(() => document.documentElement.scrollHeight);
  const antes = await altura();
  await t.page.click('#prevDay'); await t.page.waitForTimeout(800);
  await percorre(t.page, `${largura} px, dia passado`);
  await t.page.click('#toToday'); await t.page.waitForTimeout(800);
  ok(await altura() === antes, `${largura} px: de volta a Hoje, a página tem a mesma altura (${antes} → ${await altura()})`);
  await t.ctx.close();
}

// Bebê dormindo (o cartão em cima dos botões).
t = await abre(390, 'dark', 'cenario=janela&bebe=dormindo');
await percorre(t.page, 'dormindo, Diário', 60);

// Folha aberta por cima: nada se mexe.
await t.page.evaluate(() => { document.querySelector('#sheet').hidden = false; }); await t.page.waitForTimeout(300);
const estado = () => t.page.evaluate(() => getComputedStyle(document.querySelector('.estrelas svg')).animationPlayState);
ok(await estado() === 'paused', 'com uma folha aberta, as estrelas param');
await t.page.evaluate(() => { document.querySelector('#sheet').hidden = true; }); await t.page.waitForTimeout(300);
ok(await estado() === 'running', 'fechada a folha, voltam a piscar');
await t.page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
ok(await t.page.evaluate(() => getComputedStyle(document.querySelector('.estrelas svg')).animationName) === 'none', 'com Reduzir Movimento, paradas');
await t.ctx.close();

await browser.close(); srv.kill();
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
process.exit(falhas ? 1 : 0);
