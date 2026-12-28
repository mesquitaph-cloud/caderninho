// Teste de navegador das vacinas por idade (item 28): a entrada em Meu bebê, a tela em 360 e 390 px, de dia e de
// noite, recém-nascido, meio da faixa, acima dela, sem nascimento e sem internet. Soneca de teste (Supabase de
// mentira, bebê fictício). `node testes/vacinas-tela.mjs`. Precisa do Playwright e do Chrome.
//   FOTOS=pasta          grava as capturas
//   REPO_HOJE=pasta      grava também a aba Meu bebê de outra cópia do repositório ("Hoje no app")
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function achaPlaywright() {
  if (process.env.PLAYWRIGHT_DIR) return process.env.PLAYWRIGHT_DIR;
  for (const raiz of [path.join(os.homedir(), 'AppData/Local/npm-cache/_npx'), path.join(os.homedir(), '.npm/_npx')]) {
    if (!fs.existsSync(raiz)) continue;
    for (const d of fs.readdirSync(raiz)) { const p = path.join(raiz, d, 'node_modules/playwright-core'); if (fs.existsSync(p)) return p; }
  }
  throw new Error('Playwright não encontrado: defina PLAYWRIGHT_DIR');
}
const { chromium } = createRequire(import.meta.url)(achaPlaywright());

const FOTOS = process.env.FOTOS;
const servir = (repo, porta) => spawn(process.execPath, [path.join(repo, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(porta) }, stdio: 'ignore' });
const srv = [servir(REPO, 5228)];
if (process.env.REPO_HOJE) srv.push(servir(process.env.REPO_HOJE, 5229));
await new Promise(r => setTimeout(r, 900));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
const erros = [];
const nasc = dias => { const d = new Date(Date.now() - dias * 864e5); return d.toLocaleDateString('sv'); };

async function abre({ porta = 5228, largura = 390, altura = 800, scheme = 'dark', birth = nasc(125) } = {}) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', colorScheme: scheme, locale: 'pt-BR' });
  const page = await ctx.newPage();
  page.on('pageerror', e => erros.push(e.message));
  // O bebê fictício de cada caso.
  await page.route(/vendor\/supabase-js-/, async r => { const res = await r.fetch(); await r.fulfill({ response: res, body: await res.text() + `\nT.babies[0].birth_date = ${JSON.stringify(birth)};` }); });
  await page.goto('http://localhost:' + porta + '/?cenario=normal');
  await page.locator('.rb').first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(1500);
  const limpa = async () => { for (let i = 0; i < 5; i++) {
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await page.waitForTimeout(200);
  } };
  await limpa();
  await page.locator('#tabbar [data-tab="mb"]').click();
  await page.waitForTimeout(900);
  await limpa();
  return { ctx, page };
}
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };
const lista = page => page.evaluate(() => {
  const s = document.querySelector('#sheet'), box = s.querySelector('.sbody'), top = box.getBoundingClientRect().top;
  const h4 = [...box.querySelectorAll('h4')], vis = h4.find(h => h.getBoundingClientRect().bottom > top);
  return { aberta: !s.hidden, linhas: box.querySelectorAll('.vl').length, rolou: box.scrollTop, primeiro: vis?.textContent,
    hoje: box.querySelector('.vhoje')?.textContent || '', lado: box.scrollWidth - box.clientWidth,
    sai: [...box.querySelectorAll('.vc, .vn b, .vn em')].filter(e => { const r = e.getBoundingClientRect(), c = e.closest('.card').getBoundingClientRect(); return r.right > c.right - 6 || r.left < c.left; }).length };
});

try {
  for (const largura of [360, 390]) for (const scheme of ['dark', 'light']) {
    const nome = `${largura}-${scheme === 'dark' ? 'noite' : 'dia'}`;
    const { ctx, page } = await abre({ largura, scheme });
    await foto(page, 'meubebe-' + nome);
    ok(await page.locator('#paneMb [data-act="mbVac"]').isVisible(), `entrada em Meu bebê ${nome}`);
    ok(await page.locator('#tabbar [data-tab]').count() === 5, `a barra continua com cinco abas ${nome}`);
    await ctx.setOffline(true);
    await page.locator('[data-act="mbVac"]').click();
    await page.waitForTimeout(700);
    const l = await lista(page);
    ok(l.aberta && l.linhas > 40 && l.primeiro === '4 meses' && l.hoje.startsWith('Helena hoje: 4 meses'), `sem internet, abre na idade (4 meses) ${nome}: ${l.primeiro}, ${l.linhas} linhas`);
    ok(l.lado <= 0 && l.sai === 0, `nada sai do cartão nem rola para o lado ${nome} (${l.lado}, ${l.sai})`);
    ok(await page.locator('#sheet .sfoot').isVisible(), `a fonte e a data ficam à vista ${nome}`);
    await foto(page, 'vacinas-' + nome);
    for (const [g, t] of [['topo', 'Ao nascer'], ['6m', '6 meses'], ['fim', '5 anos']]) {
      await page.evaluate(([g, t]) => { const box = document.querySelector('#sheet .sbody');
        if (g === 'topo') box.scrollTop = 0; else if (g === 'fim') box.scrollTop = box.scrollHeight;
        else box.scrollTop += [...box.querySelectorAll('h4')].find(h => h.textContent === t).closest('.arm').getBoundingClientRect().top - box.getBoundingClientRect().top; }, [g, t]);
      await page.waitForTimeout(200);
      await foto(page, `vacinas-${nome}-${g}`);
    }
    await page.locator('#sheet .x').click();
    await page.waitForTimeout(400);
    ok(await page.locator('#sheet').isHidden() && await page.locator('#paneMb').isVisible(), `o × volta para Meu bebê ${nome}`);
    await ctx.close();
  }
  for (const [caso, birth, primeiro, hoje] of [['recem', nasc(3), 'Ao nascer', 'Helena hoje: 3 dias'], ['meio', nasc(312), '9 meses', 'Helena hoje: 10 meses'],
    ['acima', nasc(7 * 366), 'Ao nascer', ''], ['semdata', null, 'Ao nascer', '']]) {
    const { ctx, page } = await abre({ birth, largura: 360 });
    await page.locator('[data-act="mbVac"]').click();
    await page.waitForTimeout(700);
    const l = await lista(page);
    ok(l.primeiro === primeiro && (hoje ? l.hoje.startsWith(hoje) : l.hoje === ''), `${caso}: começa em "${l.primeiro}", marca "${l.hoje}"`);
    await foto(page, 'caso-' + caso);
    if (caso === 'semdata') { await page.locator('#sheet .x').click(); await page.waitForTimeout(400); await foto(page, 'meubebe-semdata'); }
    await ctx.close();
  }
  // Marcar, guardar a data e o lote, editar e desmarcar (item 28); o cartão passa às próximas.
  for (const [largura, scheme] of [[360, 'dark'], [360, 'light'], [390, 'dark']]) {
    const nome = `${largura}-${scheme === 'dark' ? 'noite' : 'dia'}`;
    const { ctx, page } = await abre({ largura, scheme });
    const card = page.locator('#paneMb [data-act="mbVac"]');
    ok((await card.innerText()).includes('Próximas · 4 meses') && !(await card.innerText()).includes('por idade'), `o cartão diz as próximas ${nome}`);
    await foto(page, 'cartao-' + nome);
    await card.click(); await page.waitForTimeout(600);
    await page.locator('[data-vac="penta-4"] .vn b').click(); await page.waitForTimeout(250);
    await foto(page, 'marcar-' + nome);
    ok(await page.locator('#vacDia').inputValue() === new Date().toLocaleDateString('sv'), `a data já vem de hoje ${nome}`);
    await page.locator('#vacLote').fill('AB1234');
    await page.locator('.vdlg [data-v="ok"]').click(); await page.waitForTimeout(1500);
    ok(await page.locator('.vdlg').count() === 0 && (await page.locator('#sheet .vdt').first().innerText()).includes('lote AB1234'), `salva a data e o lote ${nome}`);
    await page.locator('[data-vac="vip-4"]').click(); await page.locator('.vdlg [data-v="ok"]').click(); await page.waitForTimeout(1500);
    ok(await page.locator('#sheet .vdt').count() === 2, `o lote é opcional ${nome}`);
    ok(await page.locator('#sheet [data-vac="penta-4"] .vatr').count() === 0 && await page.locator('#sheet [data-vac="penta-2"] .vatr').count() === 1, `marcada não fica atrasada; a de 2 meses sem marca fica ${nome}`);
    await foto(page, 'marcadas-' + nome);
    await page.locator('#sheet .x').click(); await page.waitForTimeout(500);
    ok(!(await card.innerText()).includes('Penta') && (await card.innerText()).includes('Rotavírus'), `o cartão tira o que foi marcado ${nome}`);
    await foto(page, 'cartao-depois-' + nome);
    await card.click(); await page.waitForTimeout(600);
    await page.locator('[data-vac="penta-4"]').click(); await page.waitForTimeout(250);
    ok(await page.locator('#vacLote').inputValue() === 'AB1234', `reabre com o que foi salvo ${nome}`);
    await foto(page, 'editar-' + nome);
    await page.locator('.vdlg [data-v="del"]').click(); await page.waitForTimeout(800);
    ok(await page.locator('#sheet .vdt').count() === 1, `desmarcar tira a data ${nome}`);
    await ctx.setOffline(true);
    await page.locator('[data-vac="vip-4"]').click(); await page.locator('.vdlg [data-v="no"]').click();
    ok(await page.locator('.vdlg').count() === 0 && await page.locator('#sheet .vdt').count() === 1, `Cancelar não muda nada ${nome}`);
    await ctx.close();
  }
  for (const scheme of ['dark', 'light']) {
    const { ctx, page } = await abre({ largura: 360, scheme, birth: nasc(142) });
    const t = await page.locator('#paneMb [data-act="mbVac"]').innerText();
    ok(t.includes('atrasada') && !t.includes('Próximas'), `cartão com atrasada (${scheme})`);
    await foto(page, 'cartao-atrasada-360-' + (scheme === 'dark' ? 'noite' : 'dia'));
    await ctx.close();
  }
  if (process.env.REPO_HOJE) {
    const { ctx, page } = await abre({ porta: 5229 });
    await foto(page, 'hoje-meubebe-390-noite');
    await ctx.close();
  }
  ok(erros.length === 0, 'sem erro de JavaScript' + (erros.length ? ': ' + erros.join(' | ') : ''));
} finally {
  await browser.close();
  srv.forEach(s => s.kill());
}
process.exitCode = falhas ? 1 : 0;
