// Teste de navegador do item 200: no cartão da rotina da noite, tocar no próximo passo sem esperar o check do
// anterior. Cada passo é gravado uma vez, na ordem, também com internet lenta ou falha ao salvar. Soneca de teste
// (testes/servidor.mjs, Supabase de mentira), Chrome como um celular.
//   node testes/noite82-toques.mjs
// Precisa do Playwright e do Chrome, como testes/abertura.mjs. Sai com erro (código 1) se algum caso falhar.
// Com FOTOS=pasta, grava também as capturas da prévia (390 e 360 px, noite e dia).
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

const PORT = 5189;
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
const erros = [];
const CALM = 'Deixar o ambiente calmo: menos luz, barulho e estímulos';
const PASSOS = [CALM, 'Banho', 'Massagem'];

async function abre({ largura = 390, scheme = 'dark', reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', colorScheme: scheme, reducedMotion, locale: 'pt-BR' });
  const page = await ctx.newPage();
  page.on('pageerror', e => erros.push(e.message));
  // Relógio parado às 17:25 de hoje (noite às 18h, bebê acordado desde as 17:20): vale a qualquer hora do dia.
  const agora = new Date(); agora.setHours(17, 25, 0, 0);
  await page.clock.setFixedTime(agora);
  await page.goto('http://localhost:' + PORT + '/?cenario=noite82&passos=1&hora=17:25&acordado=1');
  await page.locator('.card.n82').waitFor({ timeout: 8000 });
  await page.waitForTimeout(1200);
  for (let i = 0; i < 4; i++) {   // fecha o que abre sozinho (novidades e perguntas)
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await page.waitForTimeout(250);
  }
  // Conta o que chega ao "banco": cada registro gravado avisa a tela (window.gravados).
  await page.evaluate(() => { window.gravados = []; const push = Array.prototype.push;
    Array.prototype.push = function (...a) { for (const r of a) if (r && r.family_id && r.kind && r.at && r.created_at && !window.gravados.includes(r)) push.call(window.gravados, r); return push.apply(this, a); }; });
  return { ctx, page };
}
const passo = (page, n) => page.locator('.n82t', { hasText: n });
// Toca sem esperar o Playwright achar o botão "parado": é o dedo, no meio da animação do outro.
const toca = (page, n) => passo(page, n).click({ force: true, timeout: 2000 });
const gravados = page => page.evaluate(() => window.gravados.map(r => [r.kind, r.note]));
const marcados = page => page.evaluate(() => [...document.querySelectorAll('.n82t')].map(b => b.getAttribute('aria-checked') === 'true'));
const animando = (page, n) => passo(page, n).evaluate(b => !!b.querySelector('.sgok'));
const pendentes = page => page.evaluate(() => JSON.parse(localStorage.getItem('cad-noite82-marcas') || '{"l":[]}').l);
const ESPERADO = [['care', CALM], ['bath', 'Rotina da noite'], ['massage', 'Rotina da noite']];
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

try {
  {  // dois toques em sequência: o segundo entra durante a animação do primeiro
    const { ctx, page } = await abre();
    await toca(page, CALM); await page.waitForTimeout(120);
    await toca(page, 'Banho'); await page.waitForTimeout(60);
    ok(await animando(page, CALM) && await animando(page, 'Banho'), 'o segundo passo confirma enquanto o primeiro ainda anima');
    ok(igual(await pendentes(page), [CALM, 'Banho']), 'as duas marcas ficam guardadas no toque, na ordem');
    await page.waitForTimeout(1600);
    ok(igual(await marcados(page), [true, true, false]) && !(await page.locator('.n82 .sgok').count()), 'as animações terminam e os dois ficam marcados');
    ok(igual(await gravados(page), []), 'nada vai para o banco antes do último passo');
    await ctx.close();
  }
  {  // toque duplo no mesmo passo não desfaz
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const { ctx, page } = await abre({ reducedMotion });
      await toca(page, 'Banho'); await page.waitForTimeout(150); await toca(page, 'Banho'); await page.waitForTimeout(1400);
      ok(igual(await marcados(page), [false, true, false]) && igual(await pendentes(page), ['Banho']), 'toque duplo mantém marcado (movimento: ' + reducedMotion + ')');
      await toca(page, 'Banho'); await page.waitForTimeout(400);
      ok(igual(await marcados(page), [false, false, false]) && igual(await pendentes(page), []), 'depois, um toque ainda desmarca (' + reducedMotion + ')');
      await ctx.close();
    }
  }
  {  // desmarcar um passo já pronto durante a animação de outro
    const { ctx, page } = await abre();
    await toca(page, CALM); await page.waitForTimeout(1300);
    await toca(page, 'Banho'); await page.waitForTimeout(100); await toca(page, CALM); await page.waitForTimeout(60);
    ok(await animando(page, 'Banho'), 'desmarcar outro não corta a animação');
    await page.waitForTimeout(1400);
    ok(igual(await marcados(page), [false, true, false]) && igual(await pendentes(page), ['Banho']), 'fica só o que continuou marcado');
    await ctx.close();
  }
  {  // o × no meio da animação: o cartão sai na hora e o passo marcado é gravado uma vez
    const { ctx, page } = await abre();
    await toca(page, 'Banho'); await page.waitForTimeout(100);
    await page.locator('.n82 > .x').click({ force: true }); await page.waitForTimeout(150);
    ok(!(await page.locator('.card.n82').count()), 'o × tira o cartão sem esperar a animação');
    await page.waitForTimeout(1200);
    ok(igual(await gravados(page), [['bath', 'Rotina da noite']]) && !(await page.locator('.card.n82').count()), 'o passo marcado vai uma vez, e o cartão não volta');
    await ctx.close();
  }
  for (const lenta of [0, 2500]) {  // os três seguidos, com internet normal e lenta
    const { ctx, page } = await abre();
    await page.evaluate(ms => { window.testeGravaLenta = ms; }, lenta);
    for (const n of PASSOS) { await toca(page, n); await page.waitForTimeout(100); }
    if (lenta) {
      await page.waitForTimeout(1200);
      await toca(page, CALM); await toca(page, 'Massagem');   // toques enquanto grava: ignorados
      ok(igual(await marcados(page), [true, true, false]) || igual(await marcados(page), [true, true, true]), 'enquanto grava, os toques não desmarcam');
    }
    await page.locator('.n82pop').waitFor({ timeout: 15000 });
    ok(true, 'a lua aparece no fim' + (lenta ? ' (internet lenta)' : ''));
    await page.waitForTimeout(2300);
    ok(igual(await gravados(page), ESPERADO), 'cada passo gravado uma vez, na ordem: ' + JSON.stringify((await gravados(page)).map(r => r[0])));
    ok(!(await page.locator('.card.n82').count()) && igual(await pendentes(page), []), 'o cartão sai e não sobra marca');
    await ctx.close();
  }
  {  // falha ao salvar: nada gravado, os anteriores continuam marcados, e o toque de novo grava tudo
    const { ctx, page } = await abre();
    await page.evaluate(() => { window.testeGravaFalha = true; window.testeGravaLenta = 300; });
    for (const n of PASSOS) { await toca(page, n); await page.waitForTimeout(100); }
    await page.waitForTimeout(2000);
    ok(igual(await gravados(page), []) && igual(await marcados(page), [true, true, false]), 'falhou: nada gravado; o último volta desmarcado');
    await page.evaluate(() => { window.testeGravaFalha = false; window.testeGravaLenta = 0; });
    await toca(page, 'Massagem'); await page.waitForTimeout(2500);
    ok(igual(await gravados(page), ESPERADO), 'tocando de novo, grava os três uma vez');
    await ctx.close();
  }
  if (process.env.FOTOS) {
    fs.mkdirSync(process.env.FOTOS, { recursive: true });
    for (const largura of [390, 360]) for (const scheme of ['dark', 'light']) {
      const { ctx, page } = await abre({ largura, scheme });
      const foto = nome => page.screenshot({ path: path.join(process.env.FOTOS, `${nome}-${largura}-${scheme === 'dark' ? 'noite' : 'dia'}.png`), animations: 'allow' });
      const congela = () => page.evaluate(() => document.getAnimations().forEach(a => a.pause()));
      const solta = () => page.evaluate(() => document.getAnimations().forEach(a => a.play()));
      await foto('1-antes');
      await toca(page, CALM); await page.waitForTimeout(380); await congela(); await foto('2-primeiro'); await solta();
      await toca(page, 'Banho'); await page.waitForTimeout(260); await congela(); await foto('3-juntos'); await solta();
      await page.waitForTimeout(1600); await foto('4-dois-marcados');
      await ctx.close();
    }
  }
} catch (e) { falhas++; console.log('FALHOU (erro):', e.message.split('\n')[0]); }
ok(!erros.length, 'sem erro de JavaScript' + (erros.length ? ': ' + erros[0] : ''));

await browser.close(); srv.kill();
process.exitCode = falhas ? 1 : 0;
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
