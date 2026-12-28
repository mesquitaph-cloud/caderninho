// Item 34, "Sono todo": marcar com um toque que o sono inteiro foi no colo. Contas puras (util.js, report.js) e
// a tela do Sono no navegador (testes/servidor.mjs, Supabase de mentira, Helena fictícia, relógio nas 14h).
//   node testes/colo-todo.mjs
// Precisa do Playwright e do Chrome, como testes/toque.mjs. Sai com erro (código 1) se algum caso falhar.
// CAPTURAS=pasta grava também as telas para a prévia (360 e 390 px, claro e escuro).
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MIN, label, lapTotals } from '../util.js';
import { periodStats } from '../report.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };

// ---- contas
const T0 = new Date(2026, 11, 20, 8).getTime(), ev = (min, kind, x = {}) => ({ t: T0 + min * MIN, kind, ...x });
const curto = [ev(0, 'sleep', { lap_min: 30 }), ev(40, 'wake', { lap_min: 30 })];
ok(lapTotals(curto, curto).min === 40 && lapTotals(curto, curto).sleeps === 1, 'relatório: Dormiu 30 + Acordou 30 num sono de 40 min conta 40, num sono só');
const enc = [ev(0, 'sleep'), ev(20, 'wake', { lap_min: 90 })];
ok(label(enc[1], enc).endsWith('dormiu 20 min, 20 min no colo'), 'linha do tempo: colo 90 num sono de 20 aparece 20 (' + label(enc[1], enc) + ')');
const aberto = [ev(0, 'sleep', { lap_min: 25 })];
ok(label(aberto[0], aberto) === 'Dormiu · 25 min no colo', 'Dormiu sem Acordou mostra o que foi anotado');
const st = periodStats({ a: T0 - 8 * 60 * MIN, z: T0 + 16 * 60 * MIN, evs: curto, sleep: { out: [[curto[0].t, curto[1].t]], open: null }, now: T0 + 90 * MIN, weights: [], milestones: [] });
ok(st.lapMs === 40 * MIN && st.laps === 1, 'relatório para o pediatra usa a mesma conta');

// ---- tela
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

const PORT = 5234;
const srv = spawn(process.execPath, [path.join(REPO, 'testes/servidor.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const erros = [];
const AGORA = new Date(2026, 11, 28, 14, 0, 0);

// regs: [id, minutos antes das 14h, kind, extras]. Troca os registros do cenário pelos do caso.
async function abre(regs, { largura = 390, scheme = 'dark' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', colorScheme: scheme, reducedMotion: 'reduce', locale: 'pt-BR' });
  const page = await ctx.newPage();
  page.on('pageerror', e => erros.push(e.message));
  await page.clock.install({ time: AGORA });
  await page.route(/\/vendor\/supabase-js-/, async route => {
    const r = await route.fetch();
    const extra = `\n;entries.length = 0; for (const [id, ha, kind, x] of ${JSON.stringify(regs)}) entries.push({ id, family_id: F, baby_id: B, kind, at: new Date(NOW - ha * MIN).toISOString(), author_id: U.me, ...x }); window.testeRegistros = entries;\n`;
    await route.fulfill({ response: r, body: await r.text() + extra });
  });
  await page.goto('http://localhost:' + PORT + '/?cenario=normal');
  await page.locator('.rb').first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(1800);
  for (let i = 0; i < 4; i++) {   // fecha o que abre sozinho
    await page.evaluate(() => { const a = document.querySelector('#ask:not([hidden])'); if (a) a.hidden = true; else document.querySelector('#sheet:not([hidden]) .x')?.click(); });
    await page.waitForTimeout(200);
  }
  const q = s => page.locator('#sheetIn ' + s);
  const tela = {
    page,
    toca: async s => { await q(s).first().evaluate(b => b.click()); await page.waitForTimeout(120); },
    sono: async () => { await page.locator('.rb[data-k="sleep"]').first().evaluate(b => b.click()); await page.waitForTimeout(350); },
    edita: async id => { await page.locator(`[data-id="${id}"]`).first().evaluate(b => b.click()); await page.waitForTimeout(350); },
    chip: async () => (await q('[data-act="lapall"]').count()) ? q('[data-act="lapall"]').getAttribute('aria-pressed') : null,
    campo: async () => (await q('#durIn').count()) ? q('#durIn').inputValue() : null,
    digita: async v => { await q('#durIn').fill(v); },
    salva: async () => { await q('[data-act="save"]').evaluate(b => b.click()); await page.waitForTimeout(1800); },
    reg: (kind) => page.evaluate(k => window.testeRegistros.filter(e => e.kind === k).map(e => ({ id: e.id, lap: e.lap_min ?? null, t: Date.parse(e.at) })), kind),
    hora: async (h, m) => {   // relógio redondo: hora, depois minutos
      await tela.toca('[data-act="openT"]');
      for (const txt of [String(h), m]) { const b = await q('.tbox svg text').filter({ hasText: new RegExp('^' + txt + '$') }).first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(250); }
      await tela.toca('[data-act="tok"]');
    },
    fecha: () => ctx.close(),
  };
  return tela;
}
const durMin = async t => { const [s] = await t.reg('sleep'), [w] = await t.reg('wake'); return Math.round((w.t - s.t) / MIN); };

try {
  // Acordou (registro novo): marca, desmarca, o horário muda e o tempo acompanha.
  let t = await abre([['s1', 40, 'sleep', { lap_min: 10 }]]);
  await t.sono(); await t.toca('[data-act="openO"]');
  ok(await t.chip() === 'false' && await t.campo() === '', 'Acordou: opção desmarcada e campo vazio');
  await t.toca('[data-act="lapall"]');
  ok(await t.chip() === 'true' && await t.campo() === '40', 'um toque marca: 40 min');
  await t.toca('[data-act="lapall"]');
  ok(await t.chip() === 'false' && await t.campo() === '', 'outro toque desmarca');
  await t.toca('[data-act="lapall"]'); await t.toca('[data-act="back"][data-val="10"]');
  ok(await t.chip() === 'true' && await t.campo() === '30', 'horário do Acordou 10 min antes: 30 min');
  await t.toca('[data-act="dchip"][data-val="20"]');
  ok(await t.chip() === 'false' && await t.campo() === '20', 'tocar num atalho desmarca');
  await t.toca('[data-act="lapall"]'); await t.digita('5');
  ok(await t.chip() === 'false', 'digitar por cima desmarca');
  await t.toca('[data-act="lapall"]'); await t.salva();
  let [s] = await t.reg('sleep'), [w] = await t.reg('wake');
  ok(w?.lap === 30 && s.lap === null, `salvou 30 no Acordou e apagou os 10 do Dormiu (${w?.lap}, ${s.lap})`);
  await t.fecha();

  // O colo não passa do sono: atalho maior marca, + para na duração, digitado é reduzido ao salvar.
  t = await abre([['s1', 40, 'sleep']]);
  await t.sono(); await t.toca('[data-act="openO"]'); await t.toca('[data-act="dchip"][data-val="60"]');
  ok(await t.chip() === 'true' && await t.campo() === '40', '"1 h" num sono de 40 min marca o sono todo');
  await t.digita('90'); await t.salva(); [w] = await t.reg('wake');
  ok(w?.lap === 40, 'digitado 90 num sono de 40: grava 40 (' + w?.lap + ')');
  await t.edita(w.id); await t.toca('[data-act="lapstep"][data-val="5"]');
  ok(await t.chip() === 'true' && await t.campo() === '40', 'marcado, o + não muda nada');
  await t.toca('[data-act="lapstep"][data-val="-5"]'); await t.toca('[data-act="lapstep"][data-val="5"]'); await t.toca('[data-act="lapstep"][data-val="5"]');
  ok(await t.campo() === '40', 'o + para nos 40 (' + await t.campo() + ')');
  await t.fecha();

  // Acima de 600 minutos.
  t = await abre([['s1', 605, 'sleep']]);
  await t.sono(); await t.toca('[data-act="openO"]');
  ok(await t.chip() === null && await t.campo() === '', 'sono de 605 min: sem a opção');
  await t.toca('[data-act="back"][data-val="10"]');
  ok(await t.chip() === 'false', 'com 595 min a opção aparece');
  await t.toca('[data-act="lapall"]'); await t.hora(14, '00');
  ok(await t.chip() === null && await t.campo() === '', 'marcada e voltando a 605 min: some, sem valor cortado');
  await t.salva(); [w] = await t.reg('wake');
  ok(w && w.lap === null, 'salvou sem tempo no colo');
  await t.fecha();

  // Dormiu novo (sono não terminou) e Dormiu aberto na edição.
  t = await abre([['s0', 200, 'sleep'], ['w0', 150, 'wake']]);
  await t.sono(); await t.toca('[data-act="openO"]');
  ok(await t.campo() === '' && await t.chip() === null, 'Dormiu novo: campo de minutos sem a opção');
  await t.fecha();
  t = await abre([['s1', 30, 'sleep']]);
  await t.edita('s1');
  ok(await t.campo() === '' && await t.chip() === null, 'edição de Dormiu sem Acordou: sem a opção');
  await t.fecha();

  // Dormiu sozinho.
  t = await abre([['s1', 40, 'sleep', { self_settled: true }]]);
  await t.sono();
  ok(await t.campo() === null && await t.chip() === null, 'Acordou de sono em que dormiu sozinho: sem campo e sem opção');
  await t.fecha();
  t = await abre([['s1', 120, 'sleep'], ['w1', 60, 'wake']]);
  await t.edita('s1');
  await t.toca('[data-act="lapall"]'); await t.toca('[data-act="alone"]');
  ok(await t.campo() === null && await t.chip() === null, 'marcar "sozinha" esconde o campo e a opção');
  await t.toca('[data-act="alone"]');
  ok(await t.chip() === 'false' && await t.campo() === '', 'desmarcar "sozinha" volta sem a opção marcada');
  await t.fecha();

  // Edição de registro antigo com tempo digitado.
  t = await abre([['s1', 120, 'sleep'], ['w1', 60, 'wake', { lap_min: 20 }]]);
  await t.edita('w1');
  ok(await t.chip() === 'false' && await t.campo() === '20', 'registro antigo: 20 min digitados, opção desmarcada');
  await t.salva(); [w] = await t.reg('wake');
  ok(w.lap === 20, 'salvar sem mexer mantém os 20 min');
  await t.edita('w1'); await t.toca('[data-act="lapall"]');
  ok(await t.campo() === '60', 'marcar na edição: 60 min');
  await t.toca('[data-act="lapall"]');
  ok(await t.campo() === '20', 'desmarcar volta aos 20 digitados');
  await t.toca('[data-act="lapall"]'); await t.toca('[data-act="lapstep"][data-val="-5"]');
  ok(await t.chip() === 'false' && await t.campo() === '55', '− 5 parte do sono todo e desmarca');
  await t.fecha();
  t = await abre([['s1', 80, 'sleep'], ['w1', 60, 'wake', { lap_min: 90 }]]);
  await t.edita('w1');
  ok(await t.campo() === '20', 'colo maior que o sono: a edição mostra 20');
  await t.fecha();

  // Edição com a opção marcada: muda o horário e o tempo acompanha.
  t = await abre([['s1', 240, 'sleep'], ['w1', 120, 'wake', { lap_min: 120 }]]);
  await t.edita('w1');
  ok(await t.chip() === 'true' && await t.campo() === '120', 'reabrir o Acordou: já vem marcado');
  await t.hora(13, '00');
  ok(await t.campo() === '180', 'Acordou para 13h: 180 min (' + await t.campo() + ')');
  await t.salva(); [w] = await t.reg('wake');
  ok(w.lap === await durMin(t), 'salvou a duração nova: ' + w.lap);
  await t.edita('s1');
  ok(await t.chip() === 'true', 'no Dormiu do mesmo sono também vem marcado');
  await t.hora(11, '00');
  ok(await t.campo() === '120', 'Dormiu para 11h: 120 min (' + await t.campo() + ')');
  await t.salva(); [s] = await t.reg('sleep'); [w] = await t.reg('wake');
  ok(s.lap === 120 && w.lap === null, `o tempo fica num registro só (${s.lap}, ${w.lap})`);
  await t.fecha();

  // Capturas para a prévia e o patrick-check.
  if (process.env.CAPTURAS) {
    const dir = process.env.CAPTURAS; fs.mkdirSync(dir, { recursive: true });
    for (const largura of [360, 390]) for (const scheme of ['dark', 'light']) {
      const nome = (x) => path.join(dir, `${x}-${largura}-${scheme === 'dark' ? 'escuro' : 'claro'}.png`);
      const foto = async (tt, x) => { await tt.page.waitForTimeout(600); await tt.page.screenshot({ path: nome(x) }); };
      t = await abre([['s1', 80, 'sleep']], { largura, scheme });
      await t.sono(); await t.toca('[data-act="openO"]'); await foto(t, 'nova');
      await t.toca('[data-act="lapall"]'); await foto(t, 'nova-marcada'); await t.fecha();
      t = await abre([['s1', 200, 'sleep'], ['w1', 120, 'wake']], { largura, scheme });
      await t.edita('w1'); await foto(t, 'edicao');
      await t.toca('[data-act="lapall"]'); await foto(t, 'edicao-marcada'); await t.fecha();
      t = await abre([['s1', 200, 'sleep'], ['w1', 120, 'wake']], { largura, scheme });
      await t.edita('s1'); await t.toca('[data-act="lapall"]'); await foto(t, 'dormiu-marcada');
      await t.toca('[data-act="alone"]'); await foto(t, 'dormiu-sozinha'); await t.fecha();
      t = await abre([['s1', 200, 'sleep', { lap_min: 60 }], ['w1', 120, 'wake', { lap_min: 60 }]], { largura, scheme });
      await t.page.locator('[data-id="w1"]').first().evaluate(e => e.scrollIntoView({ block: 'center' })); await foto(t, 'diario'); await t.fecha();
    }
  }
} finally {
  await browser.close(); srv.kill();
}
ok(!erros.length, 'sem erro na página ' + erros.join(' | '));
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
process.exitCode = falhas ? 1 : 0;
