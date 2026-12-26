// Testes de navegador da assinatura (item 169): cada situação no iPhone e no Android, com o banco e a compra de
// mentira (testes/cenarios.js, &assinatura=; testes/compra-mentira.js, &compra=).
//   node testes/assinatura.mjs            (FOTOS=pasta grava capturas das telas)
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

let falhas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { falhas++; console.log('FALHOU:', m); } };
async function caso(nome, fn, { width = 390, height = 844, escuro = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, locale: 'pt-BR', colorScheme: escuro ? 'dark' : 'light' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => { window.testeNovDesde = 1; });   // sem o aviso de novidade da janela (item 119) por cima
  const erros = []; page.on('pageerror', e => erros.push(e.message));
  try { await fn(page); console.log('feito:', nome); } catch (e) { falhas++; console.log('FALHOU (erro):', nome, '-', e.message.split('\n')[0]); }
  if (erros.length) { falhas++; console.log('FALHOU: erro de JavaScript em', nome, '-', erros[0]); }
  await ctx.close();
}
const vis = (page, id) => page.locator('#' + id).isVisible();
const esperaTela = (page, id) => page.locator('#' + id).waitFor({ state: 'visible', timeout: 6000 });
const passo = page => page.locator('#scrOnb').getAttribute('data-step');
// Sem o "abriu o app" (item 93, rpc:log_open), que sai em toda abertura com login e não é dado da família.
const escritas = page => page.evaluate(() => window.escritas.filter(x => x !== 'rpc:log_open'));
const abrir = (page, cen, q = '') => page.goto(BASE + '?cenario=' + cen + q);
const ls = (page, k) => page.evaluate(k => localStorage.getItem(k), k);

// Do começo às perguntas do bebê e do sono, até a tela do login. ramo: 'acordada' | 'dormindo' | 'pular'.
async function perguntas(page, { ramo = 'acordada', sexo = 'Menina', conta = false } = {}) {
  await esperaTela(page, 'scrOnb');
  ok(await passo(page) === 'bebe', 'abre em "Sobre o bebê"');
  const nasc = new Date(); nasc.setMonth(nasc.getMonth() - 2); nasc.setDate(nasc.getDate() - 3);
  await page.fill('#oName', 'Marina');
  await page.fill('#oBirth', nasc.toISOString().slice(0, 10));
  await page.click(`[data-sex="${sexo === 'Menina' ? 'F' : 'M'}"]`);
  await page.click('#fOnb .save');
  ok(await passo(page) === 'mama', '"Como mama hoje?" depois do bebê');
  await page.click('[data-pick="feed"][data-v="breast"]');
  if (!conta) {
    ok(await passo(page) === 'quem', 'quem começa por "Começar" vê "Quem fez o Soneca"');
    ok((await page.locator('#scrOnb').innerText()).includes('CRM-SP 192.379 · RQE 92.300'), 'a tela 4 traz CRM-SP 192.379 · RQE 92.300');
    await page.click('[data-onb="next"]');
  } else ok(await passo(page) === 'gancho', 'quem já tem conta não vê "Quem fez o Soneca"');
  ok(await passo(page) === 'gancho', 'gancho do sono');
  await page.click('button:has-text("Sim, quero ajuda")');
  ok(await passo(page) === 'agora', '"acordada ou dormindo agora?"');
  if (ramo === 'pular') { await page.click('[data-onb="skip"]'); return; }
  if (ramo === 'acordada') {
    await page.click('[data-sleep="wake"]');
    ok(await passo(page) === 'acordada', 'ramo Acordada');
    const ha = new Date(Date.now() - 50 * 60000), hh = String(ha.getHours()).padStart(2, '0') + ':' + String(ha.getMinutes()).padStart(2, '0');
    await page.fill('#oAt', hh);
    await page.click('[data-nap="60"]');
    await page.click('[data-night="20"]');
    await page.click('#fOnb .save');
    ok(await passo(page) === 'janela', 'tela da janela de sono');
    const t = await page.locator('#scrOnb').innerText();
    ok(/A próxima janela de sono começa em \d+ minutos? e termina às \d+h/.test(t), 'a frase da janela: ' + t.split('\n').find(l => l.includes('próxima')));
    ok(t.includes('depois das 17h'), 'aviso da soneca tardia usa a noite menos 3 h (20h → 17h)');
    await page.click('[data-onb="next"]');
  } else {
    await page.click('[data-sleep="sleep"]');
    ok(await passo(page) === 'dormindo', 'ramo Dormindo');
    await page.click('#fOnb .save');   // campo vazio: 30 minutos atrás
    ok(await passo(page) === 'dormindo2', 'tela "está dormindo"');
    ok((await page.locator('#scrOnb').innerText()).includes('Dormindo há 30 min'), 'sem horário, o Soneca usa 30 min atrás');
    await page.click('[data-onb="next"]');
  }
}
const foto = async (page, nome) => { if (process.env.FOTOS) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(process.env.FOTOS, nome + '.png') }); } };
const texto = (page, sel) => page.locator(sel).innerText();
const compras = page => page.evaluate(() => window.compras.join(','));
const AVISO = 'Não foi possível abrir a loja agora. Tente de novo.';
const SEM_PRECO = /R\$|Assinar\b|Anual|Mensal|Restaurar|Gerenciar|Economize|cobrança/;
const APARELHOS = [['Android', ''], ['iPhone', '&ios=1']];
const casa = async page => { await esperaTela(page, 'scrMain'); await page.waitForTimeout(4600); await fecharOutra(page); };   // no app, o cartão espera 3,8 s
// Outras janelas do app (mamadeira, semana do bebê, criador) podem abrir depois: fecha, para não tapar o toque.
const fecharOutra = async page => { if (await page.locator('#ask').isVisible() && !await temCartao(page)) await page.keyboard.press('Escape'); };
const perfil = async page => { await page.click('#tabbar [data-tab="profile"]'); await page.waitForTimeout(300); };
const temCartao = async page => await page.locator('#ask .c169').count() === 1;
async function criar(page, q, cen = 'onb-app') {
  await abrir(page, cen, q);
  await esperaTela(page, 'scrWelcome'); await page.click('#wStart');
  await perguntas(page, { ramo: 'dormindo' });
  await esperaTela(page, 'scrLogin'); await page.click('#googleBtn');
  await esperaTela(page, 'scrOnb');
  await page.fill('#oPname', 'Marina Pai'); await page.click('[data-role="mae"]'); await page.fill('#oFam', 'Teste'); await page.check('#oOk');
  await page.click('#fOnb .save');
}

for (const [ap, ios] of APARELHOS) {
  // 1. Sem data de corte (o banco de hoje): nada aparece em lugar nenhum.
  await caso(ap + ': sem corte', async page => {
    await abrir(page, 'app-janela', ios + '&compra=1'); await casa(page);
    ok(!await temCartao(page), 'sem corte: sem cartão');
    await perfil(page);
    ok(await page.locator('#profAssina').count() === 0, 'sem corte: sem linha Assinatura');
  });
  await caso(ap + ': sem corte, criar família', async page => {
    await criar(page, ios + '&compra=1');
    await esperaTela(page, 'scrMain');
    ok(await page.locator('[data-oferta]').count() === 0, 'sem corte: sem oferta no onboarding');
  });

  // 2. Perfil, por situação, sem compra e com compra.
  for (const [sit, linha] of [['gratis', /Tudo aberto até \d+ de /], ['basico', /Plano básico/], ['pioneira', /Grátis, sem prazo para acabar/],
    ['antes', /Grátis, sem prazo para acabar/], ['assinante', /Ativa para a família toda/], ['membro', /Ativa para a família toda/]]) {
    for (const compra of ['0', '1']) {
      await caso(`${ap}: ${sit}, compra ${compra}`, async page => {
        await abrir(page, 'app-janela', `${ios}&assinatura=${sit}&compra=${compra}`); await casa(page);
        ok(await temCartao(page) === (sit === 'pioneira'), sit + ': cartão só para pioneira depois do corte');
        if (sit === 'pioneira') {
          ok((await texto(page, '#ask .c169')).includes('para você continua grátis'), 'texto do cartão');
          await foto(page, ap + '-cartao');
          await page.click('[data-c169]');
          await page.reload(); await casa(page);
          ok(!await temCartao(page), 'cartão fechado não volta');
        }
        await perfil(page);
        ok(linha.test(await texto(page, '#profAssina')), sit + ': linha do Perfil: ' + await texto(page, '#profAssina'));
        await page.click('#profAssina');
        const t = await texto(page, '#sheet');
        await foto(page, `${ap}-perfil-${sit}-${compra}`);
        if (sit === 'gratis' || sit === 'basico') {
          // compra 0: a loja não entregou preços; no app valem os de reserva.
          if (compra === '0') ok(['R$ 99,90', 'R$ 14,90', 'R$ 8,33', 'Economize 44%', 'Assinar'].every(x => t.replace(/\u00a0/g, ' ').includes(x)), sit + ' sem loja: preços de reserva: ' + t);
          else {
            ok(t.includes('R$ 99,90') && t.includes('Economize 44%') && t.includes('R$ 14,90') && t.includes('Restaurar compra'), sit + ': planos da loja: ' + t);
            ok(t.includes('Você já tem tudo grátis até') === (sit === 'gratis'), 'aviso dos 30 dias só em quem está neles');
            await page.click('#sheet [data-val="mensal"]'); await page.click('[data-act="asAssinar"]');
            await page.waitForFunction(() => document.querySelector('#sheet').innerText.includes('está ativa'));
            ok(await compras(page) === 'assinar:mensal', 'assinou o mensal');
            ok((await texto(page, '#sheet')).includes('Renova em'), 'depois de assinar: "Renova em"');
          }
        }
        if (sit === 'pioneira') ok(t.includes('Sua família tem tudo grátis') && !SEM_PRECO.test(t), 'pioneira: sem botão de pagar');
        if (sit === 'membro') ok(t.includes('Você já tem tudo.') && !SEM_PRECO.test(t), 'outro membro: sem botão de pagar: ' + t);
        if (sit === 'assinante') {
          ok(t.includes('Renova em') && t.includes('Gerenciar') === (compra === '1'), 'assinante: Gerenciar só onde há compra: ' + t);
          if (compra === '1') { await page.click('[data-act="asGerir"]'); ok(await compras(page) === 'gerenciar', 'gerenciar abre a loja'); }
        }
      });
    }
  }
  // Ativa mostra quando renova; cancelada com tempo pago mostra até quando vale (23/12).
  for (const [sit, tem, naoTem] of [['assinante', /Renova em \d+ de /, /Vale até/], ['cancelada', /está ativa\.\s+Vale até \d\d\/\d\d(\/\d{4})?\./, /Renova em/]]) {
    await caso(`${ap}: folha da assinatura ${sit}`, async page => {
      await abrir(page, 'app-janela', `${ios}&assinatura=${sit}&compra=1`); await casa(page);
      await perfil(page); await page.click('#profAssina');
      const t = await texto(page, '#sheet');
      ok(tem.test(t) && !naoTem.test(t), sit + ': ' + t);
      await foto(page, `${ap}-folha-${sit}`);
    });
  }
  // A loja confirmou e o aviso ainda não chegou ao banco: a tela já mostra a assinatura.
  await caso(ap + ': aviso atrasado', async page => {
    await abrir(page, 'app-janela', ios + '&assinatura=basico&compra=atrasa'); await casa(page);
    await perfil(page); await page.click('#profAssina'); await page.click('[data-act="asAssinar"]');
    await page.waitForFunction(() => document.querySelector('#sheet').innerText.includes('está ativa'));
    const t = await texto(page, '#sheet');
    ok(t.includes('Renova em') && t.includes('Gerenciar') && !/R\$|Assinar\b/.test(t), 'aviso atrasado: assinante, sem preço: ' + t);
  });
  // A loja que não responde não segura a linha Assinatura: ela e a folha aparecem, sem preços.
  await caso(ap + ': loja sem resposta', async page => {
    await abrir(page, 'app-janela', ios + '&assinatura=gratis&compra=trava'); await casa(page);
    await perfil(page);
    ok(/Tudo aberto até/.test(await texto(page, '#profAssina')), 'loja travada: linha Assinatura aparece');
    await page.click('#profAssina');
    const t = await texto(page, '#sheet');
    ok(t.includes('R$ 99,90') && t.includes('R$ 14,90') && t.includes('Assinar'), 'loja travada: preços de reserva: ' + t);
    const t0 = Date.now();
    await page.click('[data-act="asAssinar"]');
    await page.locator('#toast').waitFor();
    ok(await texto(page, '#toast') === AVISO, 'loja travada: aviso ao assinar');
    ok(Date.now() - t0 < 2500, 'loja travada: o toque não espera a loja antes de tentar: ' + (Date.now() - t0) + ' ms');
  });
  await caso(ap + ': loja sem resposta, criar família', async page => {
    await criar(page, ios + '&assinatura=gratis&compra=trava');
    await page.locator('[data-oferta="gratis"]').waitFor({ timeout: 7000 });
    ok((await texto(page, '#scrOnb')).includes('R$ 99,90'), 'loja travada: oferta com preços de reserva');
    await page.click('[data-oferta="gratis"]'); await esperaTela(page, 'scrMain');
  });
  // A loja não abre: aviso, a folha fica, e o segundo toque funciona. Um toque, uma compra.
  await caso(ap + ': falha ao assinar', async page => {
    await abrir(page, 'app-janela', ios + '&assinatura=basico&compra=falha'); await casa(page);
    await perfil(page); await page.click('#profAssina'); await page.click('[data-act="asAssinar"]');
    await page.locator('#toast').waitFor();
    ok(await texto(page, '#toast') === AVISO, 'aviso aprovado: ' + await texto(page, '#toast'));
    await foto(page, ap + '-aviso-loja');
    ok(await compras(page) === 'assinar:anual', 'um toque, uma tentativa');
    await page.click('[data-act="asAssinar"]');
    await page.waitForFunction(() => document.querySelector('#sheet').innerText.includes('está ativa'));
    ok(await compras(page) === 'assinar:anual,assinar:anual', 'tentou de novo e assinou');
  });
  await caso(ap + ': cancelou, sem aviso', async page => {
    await abrir(page, 'app-janela', ios + '&assinatura=basico&compra=cancela'); await casa(page);
    await perfil(page); await page.click('#profAssina'); await page.click('[data-act="asAssinar"]');
    await page.waitForTimeout(700);
    ok(await compras(page) === 'assinar:anual' && await page.locator('#toast').isHidden(), 'cancelou: sem mensagem');
  });
  // Preços que chegam tarde substituem os de reserva, sem trocar o plano escolhido.
  await caso(ap + ': preços tarde no onboarding', async page => {
    await criar(page, ios + '&assinatura=gratis&compra=demora');
    await page.locator('[data-oferta="anual"]').waitFor({ timeout: 7000 });
    ok((await texto(page, '#scrOnb')).includes('R$ 99,90'), 'antes da loja responder: preços de reserva');
  });

  await caso(ap + ': preços da loja no lugar da reserva', async page => {
    await abrir(page, 'app-janela', ios + '&assinatura=basico&compra=demora&preco=outro'); await casa(page);
    await perfil(page); await page.click('#profAssina');
    ok((await texto(page, '#sheet')).includes('R$ 99,90'), 'primeiro a reserva');
    await page.click('#sheet [data-val="mensal"]');
    await page.waitForFunction(() => document.querySelector('#sheet').innerText.includes('R$ 89,90'), null, { timeout: 9000 });
    ok(await page.locator('#sheet [data-val="mensal"]').getAttribute('aria-checked') === 'true', 'o plano escolhido continua');
  });

  // 3. Nada fica fechado (a trava é de outra etapa).
  await caso(ap + ': plano básico, nada fechado', async page => {
    await abrir(page, 'app-janela', ios + '&assinatura=basico&compra=1'); await casa(page);
    await page.click('#tabbar [data-tab="trends"]');
    ok(await page.locator('#sheet').isHidden(), 'Tendências continua abrindo');
  });

  // 4. Onboarding depois do corte.
  for (const compra of ['0', '1', 'cancela']) {
    await caso(`${ap}: criar família, compra ${compra}`, async page => {
      await criar(page, `${ios}&assinatura=gratis&compra=${compra}`);
      await page.locator('[data-oferta="gratis"]').waitFor();
      const t = await texto(page, '#scrOnb');
      await foto(page, `${ap}-onboarding-${compra}`);
      if (compra === '0') {
        ok(t.includes('R$ 99,90') && t.includes('Se assinar agora'), 'sem loja: preços de reserva: ' + t);
        await page.click('[data-oferta="gratis"]');
      } else {
        ok(t.includes('R$ 99,90') && t.includes('Se assinar agora') && !t.includes('ou assina para manter'), 'com compra: planos e frase curta');
        await page.click('[data-oferta="anual"]');
        if (compra === 'cancela') {
          await page.waitForTimeout(400);
          ok(await page.locator('#scrOnb').isVisible(), 'desistiu da compra: fica na tela');
          await page.click('[data-oferta="gratis"]');
        }
      }
      await esperaTela(page, 'scrMain');
      ok(await compras(page) === (compra === '0' ? '' : 'assinar:anual'), 'compras: ' + await compras(page));
    });
  }
  // Restaurar sem assinatura: aviso aprovado, e a folha fica onde estava.
  await caso(ap + ': restaurar sem assinatura', async page => {
    await abrir(page, 'app-janela', ios + '&assinatura=basico&compra=nada'); await casa(page);
    await perfil(page); await page.click('#profAssina');
    const rolagem = () => page.evaluate(() => document.querySelector('#sheetIn .sbody').scrollTop);
    await page.locator('[data-act="asRestaurar"]').scrollIntoViewIfNeeded();
    const antes = await rolagem();
    ok(antes > 0, 'a folha rola em tela baixa: ' + antes);
    await page.click('[data-act="asRestaurar"]');
    await page.locator('#toast').waitFor();
    ok(await texto(page, '#toast') === 'Nenhuma assinatura para restaurar.', 'aviso de restaurar: ' + await texto(page, '#toast'));
    await page.waitForTimeout(300);
    ok(await rolagem() === antes, 'a folha não volta ao começo: ' + antes + ' -> ' + await rolagem());
  }, { width: 360, height: 560 });
  await caso(ap + ': restaurar sem assinatura no onboarding', async page => {
    await criar(page, ios + '&assinatura=gratis&compra=nada');
    await page.click('[data-oferta="restaurar"]');
    await page.locator('#toast').waitFor();
    ok(await texto(page, '#toast') === 'Nenhuma assinatura para restaurar.' && await page.locator('#scrOnb').isVisible(), 'onboarding: aviso e fica na tela');
  });
  await caso(ap + ': restaurar no onboarding', async page => {
    await criar(page, ios + '&assinatura=gratis&compra=1');
    await page.click('[data-oferta="restaurar"]');
    await esperaTela(page, 'scrMain');
    ok(await compras(page) === 'restaurar', 'restaurou');
  });
}

// No site nada muda: sem plano, preço nem botão, no Perfil e no onboarding.
await caso('site: folha sem planos', async page => {
  await abrir(page, 'janela', '&assinatura=basico&compra=0'); await casa(page);
  await perfil(page); await page.click('#profAssina');
  const t = await texto(page, '#sheet');
  ok(t.includes('O Soneca completo') && !SEM_PRECO.test(t), 'site: sem planos: ' + t);
});
await caso('site: criar família sem planos', async page => {
  await criar(page, '&assinatura=gratis&compra=0', 'onb-novo');
  await page.locator('[data-oferta="gratis"]').waitFor();
  const t = await texto(page, '#scrOnb');
  ok(t.includes('ou assina para manter tudo.') && !SEM_PRECO.test(t), 'site: oferta sem preços: ' + t);
});

// 5. Quem entra por convite não passa pela oferta.
await caso('convite', async page => {
  await abrir(page, 'app-convite', '&assinatura=gratis&compra=1');
  await page.locator('#scrInvite input[type="checkbox"]').check();
  await page.click('#acceptInvite');
  await esperaTela(page, 'scrMain');
  ok(await page.locator('[data-oferta]').count() === 0, 'convite: sem oferta');
});

// 6. Capturas para conferir contra a v06: celular pequeno e à noite.
if (process.env.FOTOS) for (const [nome, op] of [['pequeno', { width: 360, height: 640 }], ['noite', { escuro: true }]]) {
  await caso('fotos ' + nome, async page => {
    await abrir(page, 'app-janela', '&assinatura=gratis&compra=1'); await casa(page);
    await perfil(page); await page.click('#profAssina'); await foto(page, nome + '-perfil');
  }, op);
  await caso('fotos onboarding ' + nome, async page => {
    await criar(page, '&assinatura=gratis&compra=1');
    await page.locator('[data-oferta="gratis"]').waitFor(); await foto(page, nome + '-onboarding');
  }, op);
  await caso('fotos cartão ' + nome, async page => {
    await abrir(page, 'app-janela', '&assinatura=pioneira'); await casa(page); await foto(page, nome + '-cartao');
  }, op);
}

await browser.close(); srv.kill();
console.log(falhas ? `\n${falhas} falha(s) em ${total} conferências` : `\ntodas as ${total} conferências passaram`);
process.exit(falhas ? 1 : 0);
