// Teste de navegador do item 230: arrastar o dedo (ou tocar nas setas) tem de mexer na tela do mesmo jeito para
// os dois lados. Soneca de teste (testes/servidor.mjs, Supabase de mentira), Chrome como um celular.
//   node testes/deslize-tela.mjs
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

const PORT = 5184, BASE = 'http://localhost:' + PORT + '/?cenario=normal';
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-features=OverscrollHistoryNavigation'] });

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };

async function abre(largura) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  // Sem a página em branco no histórico: no Chrome, o arrasto para a direita voltaria para ela.
  await page.evaluate(u => location.replace(u), BASE); await page.waitForURL(BASE); await page.waitForSelector('#timeline .row');
  await page.waitForTimeout(2500);
  for (let i = 0; i < 6; i++) {   // fecha o que abre sozinho (novidades e perguntas)
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await page.waitForTimeout(400);
  }
  // Sem as estrelas: depois de um dia longo elas ficam lá embaixo e deixam rolar Hoje no vazio (assunto do
  // estrelas.js, fora do item 230), o que soltaria os cartões antes de qualquer troca.
  await page.addStyleTag({ content: '.estrelas{display:none}' });
  return { ctx, page, cdp };
}
// Onde está cada coisa. A largura da janela e a barra de abas mostram se a página inteira mudou de tamanho.
const mede = page => page.evaluate(() => {
  const r = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top) : null; };
  const d = document.querySelector('#dayView'), x = e => e ? Math.round(new DOMMatrix(getComputedStyle(e).transform).m41) : 0;
  return { largura: innerWidth, abas: r('#tabbar'), botoes: r('#dock'), cabeca: r('.hcard'), data: r('#paneHome .daynav'), cartoes: r('#lastRow'),
    dia: d && !d.hidden ? x(d) : 0, classe: d.className, dataTxt: document.querySelector('#dayText').textContent, sy: Math.round(scrollY),
    tend: x(document.querySelector('#paneTrends .trs ~ *')), guia: document.querySelector('#paneTrends [data-ttab][aria-selected="true"]')?.dataset.ttab };
});
// dedo 1: para a direita (o anterior); -1: para a esquerda (o seguinte). Mede logo, ainda no meio da entrada.
async function arrasta({ page, cdp }, dedo, y = 500) {
  const w = page.viewportSize().width, x0 = dedo > 0 ? 60 : w - 60, x1 = dedo > 0 ? w - 60 : 60;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= 3; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 3, y }] }); await page.waitForTimeout(30); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const meio = await mede(page);
  await page.waitForTimeout(450);
  return { meio, fim: await mede(page) };
}
const rola = async (page, y) => { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(150); return mede(page); };
const parado = (a, b) => ['largura', 'abas', 'botoes', 'cabeca', 'data', 'cartoes'].filter(k => a[k] !== b[k]).map(k => `${k} ${a[k]}→${b[k]}`).join(', ');

for (const largura of [390, 360]) {
  const t = await abre(largura), { page } = t;
  // Diário: anteontem e a volta, no alto, um pouco rolado, antes e depois de os cartões grudarem.
  for (const y of [0, 30, 90, 400]) {
    await rola(page, 0);
    const erros = [], lados = [];
    for (const dedo of [1, 1, -1, -1]) {
      const antes = await rola(page, y), { meio, fim } = await arrasta(t, dedo);
      lados.push(Math.sign(meio.dia) === -dedo);
      // Passado o ponto em que os cartões grudam, a data já está atrás do cabeçalho: valem os cartões.
      for (const m of [meio, fim]) { const e = parado(antes, antes.sy > 60 ? { ...m, data: antes.data } : m); if (e) erros.push(`${antes.dataTxt} → ${m.dataTxt}: ${e}`); }
      if (antes.dataTxt === fim.dataTxt) erros.push('não trocou o dia em ' + antes.dataTxt);
    }
    ok(!erros.length, `${largura} px, rolagem ${y}: nos dois sentidos só os registros se mexem` + (erros.length ? ' — ' + erros[0] : ''));
    ok(lados.every(Boolean), `${largura} px, rolagem ${y}: cada dia entra pelo seu lado`);
  }
  // Em Hoje não há dia seguinte.
  let antes = await rola(page, 0), r = await arrasta(t, -1);
  ok(r.meio.dataTxt === antes.dataTxt && !r.meio.dia && !parado(antes, r.meio), `${largura} px: em Hoje, arrastar para o seguinte não mexe em nada`);
  // As setas fazem o mesmo que o dedo.
  const erros = [];
  for (const id of ['#prevDay', '#prevDay', '#nextDay', '#nextDay']) {
    antes = await mede(page); await page.evaluate(s => document.querySelector(s).click(), id);
    const meio = await mede(page), e = parado(antes, meio); await page.waitForTimeout(450);
    if (e || Math.sign(meio.dia) !== (id === '#nextDay' ? 1 : -1)) erros.push(id + ' ' + e);
  }
  ok(!erros.length, `${largura} px: as setas fazem o mesmo que o arrasto` + (erros.length ? ' — ' + erros[0] : ''));
  // Tendências, Dia a dia: o arrasto troca o tipo.
  await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('#tabbar [data-tab="trends"]').click(); });
  await page.waitForTimeout(800);
  const tend = [];
  for (const dedo of [-1, -1, 1, 1]) {
    const a = await mede(page), { meio } = await arrasta(t, dedo, 450);
    if (a.guia === meio.guia || meio.largura !== largura || meio.abas !== a.abas || Math.sign(meio.tend) !== -dedo) tend.push(`${a.guia} → ${meio.guia}: largura ${meio.largura}, abas ${a.abas}→${meio.abas}, entrada ${meio.tend}`);
  }
  ok(!tend.length, `${largura} px: nas Tendências, os dois sentidos são iguais` + (tend.length ? ' — ' + tend[0] : ''));
  await t.ctx.close();
}

// Reduzir Movimento: troca o dia sem animar.
const t = await abre(390);
await t.page.emulateMedia({ reducedMotion: 'reduce' });
const a = await mede(t.page), { meio } = await arrasta(t, 1);
ok(meio.dataTxt !== a.dataTxt && !meio.dia && !/in-[lr]/.test(meio.classe), 'com Reduzir Movimento, troca o dia sem animação');

await browser.close(); srv.kill();
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
process.exit(falhas ? 1 : 0);
