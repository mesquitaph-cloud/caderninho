// Testes dos eventos de uso (item 173, eventos.js): a fila (sem navegador) e o caminho da entrada até o
// primeiro registro no Soneca de teste (testes/servidor.mjs, Supabase de mentira).
//   node testes/eventos.mjs
// A segunda parte precisa do Playwright e do Chrome, como testes/onboarding-rotas.mjs. Sai com erro
// (código 1) se algum caso falhar.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarEventos, passoDe, uuid, MAX_FILA } from '../eventos.js';

let falhas = 0;
const ok = (c, m) => { if (!c) { falhas++; console.log('FALHOU:', m); } else console.log('ok:', m); };

/* ---------- a fila ---------- */
const mem = new Map(), ler = k => mem.get(k) ?? null, gravar = (k, v) => v === null ? mem.delete(k) : mem.set(k, v);
let rede = false;
const lotes = [];
const ev = criarEventos({ ler, gravar, espera: 1e9, contexto: async () => ({ plataforma: 'web', versao: null }),
  enviar: async (aparelho, lote) => { if (rede) lotes.push({ aparelho, lote }); return rede; } });
const fila = () => JSON.parse(ler('cad-eventos') || '[]');

ev.umaVez('a', 'abriu', { logado: false }); ev.umaVez('a', 'abriu', { logado: false });
ok(fila().length === 1, 'umaVez não repete');
await ev.descarregar();
ok(fila().length === 1, 'sem rede, o evento fica na fila');
for (let i = 0; i < MAX_FILA + 20; i++) ev.registrar('tela', { passo: 'p' + i });
ok(fila().length === MAX_FILA, 'a fila tem teto');
rede = true; await ev.descarregar();
ok(!fila().length && lotes.every(l => l.lote.length <= 50) && lotes.flatMap(l => l.lote).length === MAX_FILA, 'com rede, vai tudo em lotes de até 50');
ok(lotes[0].lote[0].plataforma === 'web' && lotes[0].lote[0].id && lotes[0].lote[0].em, 'cada evento leva id, hora e plataforma');
ok(new Set(lotes.map(l => l.aparelho)).size === 1, 'o mesmo número de aparelho em todos');
ev.registrar('login'); ev.esquecer();
ok(!fila().length && !ler('cad-eventos-id'), 'conta apagada: some a fila e o número do aparelho');
const quebrado = criarEventos({ ler, gravar: () => { throw new Error('cheio'); }, espera: 1e9, contexto: async () => ({}), enviar: async () => true });
quebrado.registrar('abriu'); quebrado.umaVez('z', 'abriu'); await quebrado.descarregar();
ok(true, 'armazenamento com defeito não lança erro');
const n0 = fila().length;
ev.umaVezPorDia('sessao', { logado: false }, '2026-12-15'); ev.umaVezPorDia('sessao', { logado: false }, '2026-12-15');
ok(fila().length === n0 + 1, 'sessao: uma só no mesmo dia');
ev.umaVezPorDia('sessao', { logado: true }, '2026-12-16');
ok(fila().length === n0 + 2 && fila().at(-1).nome === 'sessao' && fila().at(-1).detalhes.logado === true, 'sessao: no dia seguinte grava de novo');
ev.esquecer(); ev.umaVezPorDia('sessao', {}, '2026-12-16');
ok(fila().length === 1, 'conta apagada: a marca do dia some junto');
ev.esquecer();
// abertura: 30 min desde a anterior, no máximo 20 por dia
{
  const t0 = new Date(2026, 11, 16, 8, 0, 0).getTime(), MIN = 60000, ab = () => fila().filter(e => e.nome === 'abertura').length;
  ok(ev.abertura({ logado: true }, t0) === true && ab() === 1, 'abertura: a primeira grava');
  ok(ev.abertura({ logado: true }, t0 + 10 * MIN) === false && ab() === 1, 'abertura: 10 min depois não grava');
  ev.saiu(t0 + 20 * MIN);
  ok(ev.abertura({ logado: true }, t0 + 40 * MIN) === false, 'abertura: 20 min depois de sair não grava');
  ok(ev.abertura({ logado: true }, t0 + 51 * MIN) === true && ab() === 2, 'abertura: 31 min depois de sair grava');
  let n = 2, t = t0 + 51 * MIN;
  for (let i = 0; i < 25; i++) { ev.saiu(t += 5 * MIN); if (ev.abertura({ logado: true }, t += 31 * MIN)) n++; }
  ok(n === 20 && ab() === 20 && new Date(t).getDate() === 16, 'abertura: no máximo 20 no mesmo dia (' + n + ')');
  ev.saiu(t + 5 * MIN);
  ok(ev.abertura({ logado: true }, new Date(2026, 11, 17, 8, 0, 0).getTime()) === true, 'abertura: no dia seguinte volta a gravar');
  ok(ev.abertura({ logado: false }, new Date(2026, 11, 17, 8, 5, 0).getTime()) === false, 'abertura: de novo logo depois não grava');
  ok(!/\d{4}-\d\d-\d\d.*nome/i.test(JSON.stringify(fila().filter(e => e.nome === 'abertura').map(e => e.detalhes))), 'abertura: só leva logado');
  // telas do app: uma por dia por tela
  const nt = fila().length;
  ev.umaVezPorDia('tela', { passo: 'app_tendencias' }, '2026-12-17', 'tela:app_tendencias');
  ev.umaVezPorDia('tela', { passo: 'app_diario' }, '2026-12-17', 'tela:app_diario');
  ev.umaVezPorDia('tela', { passo: 'app_tendencias' }, '2026-12-17', 'tela:app_tendencias');
  ev.umaVezPorDia('tela', { passo: 'app_tendencias' }, '2026-12-18', 'tela:app_tendencias');
  ok(fila().length === nt + 3, 'tela do app: uma por dia por tela');
  ev.esquecer();
  ok(!ler('cad-eventos-aberturas'), 'conta apagada: some a marca das aberturas');
}
ok(passoDe('mamadeira') === null && passoDe('comida') === null && passoDe('dormindo') === 'sono' && passoDe('acordada') === 'sono', 'o nome do passo não entrega resposta sobre o bebê');

/* ---------- número do aparelho e nome da foto ---------- */
// iPhone com iOS 15.0 a 15.3 e Android com WebView antigo não têm crypto.randomUUID: o app.js (nome da foto) usa o mesmo uuid().
{
  const orig = Object.getOwnPropertyDescriptor(globalThis.crypto, 'randomUUID') || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(globalThis.crypto), 'randomUUID');
  Object.defineProperty(globalThis.crypto, 'randomUUID', { value: undefined, configurable: true });
  const v4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  ok(v4.test(uuid()) && uuid() !== uuid(), 'sem crypto.randomUUID, uuid() ainda devolve um UUID v4 diferente a cada chamada');
  if (orig) Object.defineProperty(globalThis.crypto, 'randomUUID', orig); else delete globalThis.crypto.randomUUID;
}

/* ---------- a entrada até o primeiro registro ---------- */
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

const PORT = 5182, BASE = 'http://localhost:' + PORT + '/';
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
const page = await ctx.newPage();
const erros = []; page.on('pageerror', e => erros.push(e.message));
// Força o envio (o mesmo gatilho de voltar ao app) e devolve o que chegou ao "banco" nesta página.
async function chegou() {
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(400);
  return page.evaluate(() => (window.eventos || []).map(e => [e.nome, ...Object.values(e.detalhes)].join(':')));
}

try {
  await page.goto(BASE + '?cenario=onb-novo');
  await page.click('#wStart');
  await page.fill('#oName', 'Marina'); await page.click('[data-sex="F"]'); await page.click('#fOnb .save');
  await page.click('[data-pick="feed"][data-v="bottle"]');
  await page.click('[data-pick="milk"][data-v="formula"]');
  await page.click('[data-onb="next"]');
  await page.click('button:has-text("Sim, quero ajuda")');
  await page.click('[data-sleep="sleep"]'); await page.click('#fOnb .save'); await page.click('[data-onb="next"]');
  await page.fill('#emailIn', 'nova@exemplo.com'); await page.click('#sendBtn');
  await page.fill('#codeIn', '000000'); await page.click('#fCode .save');
  await page.click('[data-ask="no"]');
  const antes = await chegou();
  const esperado = ['abriu:false', 'sessao:false', 'abertura:false', 'tela:boas_vindas', 'tela:bebe', 'tela:mama', 'tela:quem', 'tela:gancho', 'tela:agora',
    'tela:sono', 'tela:janela', 'tela:login', 'entrar_toque:email', 'codigo_enviado', 'entrar_falhou:email'];
  ok(JSON.stringify(antes) === JSON.stringify(esperado), 'antes do login: ' + antes.join(', '));

  await page.fill('#codeIn', '123456'); await page.click('#fCode .save');
  await page.locator('#oPname').waitFor({ timeout: 6000 });
  await page.fill('#oPname', 'Nova Pessoa'); await page.fill('#oFam', 'Família Nova'); await page.check('#oOk', { force: true });
  await page.click('#fOnb .save');
  await page.locator('#scrMain').waitFor({ state: 'visible', timeout: 6000 });
  const depois = (await chegou()).slice(antes.length);
  ok(JSON.stringify(depois) === JSON.stringify(['login:email', 'tela:quase', 'familia_criada:false', 'primeiro_registro:perguntas', 'tela:app_diario']), 'depois do login: ' + depois.join(', '));

  // Dentro do app: a aba Tendências, um registro novo e um registro recusado pelo banco.
  const n1 = (await chegou()).length;
  await page.click('#tabbar [data-tab="trends"]');
  await page.click('#tabbar [data-tab="home"]');
  await page.click('#grid [data-k="diaper"]');
  await page.click('[data-act="pee"]'); await page.click('[data-act="save"]');
  await page.waitForTimeout(600);
  const dentro = (await chegou()).slice(n1);
  ok(dentro.includes('tela:app_tendencias') && dentro.includes('registro:diaper') && dentro.includes('primeiro_registro:app') && !dentro.includes('tela:app_diario'),
     'no app: Tendências, registro novo (só o tipo) e o Diário não repete no dia: ' + dentro.join(', '));
  const tudo = JSON.stringify(await page.evaluate(() => window.eventos));
  ok(!/Marina|nova@|Nova Pessoa|Família Nova|formula|bottle/i.test(tudo), 'nenhum nome, e-mail ou dado do bebê nos eventos');
  await page.reload(); await page.waitForTimeout(800);   // reabrir no mesmo dia não grava outra sessao
  ok(!(await chegou()).some(x => x.startsWith('sessao')), 'sessao: reabrir no mesmo dia não repete');
} catch (e) { falhas++; console.log('FALHOU (erro):', e.message.split('\n')[0]); }
ok(!erros.length, 'sem erro de JavaScript' + (erros.length ? ': ' + erros[0] : ''));

await browser.close(); srv.kill();
process.exitCode = falhas ? 1 : 0;
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
