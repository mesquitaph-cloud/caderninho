// Testes da calculadora de vacinas do site (item 246). Sem navegador: `node --no-warnings testes/vacinas-site.mjs`.
import fs from 'node:fs';
import { GRUPOS } from '../vacinas.js';
import { TABELA, TEXTOS, calcular, dataDe, html } from '../ferramentas/vacinas-do-bebe/calculadora.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
const H = '2026-12-28', ks = bs => bs.flatMap(b => b.l.map(l => l.k)), ult = r => r.ate.at(-1)?.t, prox = r => r.prox[0]?.t;
const todas = GRUPOS.flatMap(g => g.l), daPagina = TABELA.flatMap(g => g.l);

ok(todas.filter(l => !daPagina.some(x => x.k === l.k)).map(l => l.k).join() === 'hepa-15,varicela-48', 'só saem as duas linhas que são apenas do SUS');
ok(daPagina.every(l => l.sus === Boolean(todas.find(x => x.k === l.k).pni)), 'marca do SUS só no que o SUS dá na idade');
ok(daPagina.filter(l => l.alguns).map(l => l.k).join() === 'rota-6,fa-6,hib-15,acwy-60' && daPagina.filter(l => l.alguns).every(l => l.obs), 'as quatro de alguns casos têm a marca e a condição');
ok(Object.keys(TEXTOS).every(k => daPagina.some(l => l.k === k)), 'nenhuma frase trocada ficou sem linha');
ok(!daPagina.some(l => /SBP:/.test(l.obs)), 'nenhuma frase do app que comparava com a SBP');

let r = calcular(H, H);
ok(ult(r) === 'Ao nascer' && r.ate.length === 1 && prox(r) === '2 meses' && r.prox[0].data === '2027-02-28', 'recém-nascido de hoje');
ok(ult(calcular('2026-10-28', H)) === '2 meses', 'no dia em que completa 2 meses, já entra');
ok(ult(calcular('2026-10-29', H)) === 'Ao nascer', 'na véspera, ainda não');
ok(dataDe('2026-01-31', 3) === '2026-04-30' && dataDe('2026-12-31', 2) === '2027-02-28' && dataDe('2027-12-31', 2) === '2028-02-29', 'fim de mês: último dia do mês mais curto');
ok(dataDe('2024-02-29', 12) === '2025-02-28' && dataDe('2024-02-29', 48) === '2028-02-29', 'nascido em 29 de fevereiro');
ok(ult(calcular('2026-12-31', '2027-02-28')) === '2 meses', 'nascido em 31/12: 2 meses em 28/02');
r = calcular('2025-12-28', H); ok(ult(r) === '12 meses' && prox(r) === '15 meses' && r.prox[0].data === '2027-03-28', '12 meses');
r = calcular('2025-09-28', H); ok(ult(r) === '15 meses' && prox(r) === '18 meses' && !ks(r.ate).includes('hepa-15'), '15 meses');
r = calcular('2022-12-28', H); ok(ult(r) === '4 anos' && prox(r) === '5 anos' && !ks(r.ate).includes('varicela-48'), '4 anos');
r = calcular('2021-12-28', H); ok(ult(r) === '5 anos' && !r.prox.length && html(r).includes('Não há outras doses'), '5 anos: sem próximas');
ok(calcular('2020-12-29', H).ate && calcular('2020-12-28', H).erro.includes('aos 5 anos'), 'até a véspera dos 6 anos; depois, o aviso');
ok(calcular('2026-12-29', H).erro.includes('ainda não chegou'), 'data futura');
ok(['', null, '2026-02-30', '2026-13-01', 'abc'].every(d => calcular(d, H).erro === 'Confira a data de nascimento.'), 'data vazia ou inválida');
r = calcular('2026-06-15', H); ok(ks(r.ate).length + ks(r.prox).length === daPagina.length, 'cada linha aparece uma vez');

const js = fs.readFileSync(new URL('../ferramentas/vacinas-do-bebe/calculadora.js', import.meta.url), 'utf8');
const pag = fs.readFileSync(new URL('../ferramentas/vacinas-do-bebe/index.html', import.meta.url), 'utf8');
ok(!/fetch\(|localStorage|sessionStorage|sendBeacon|history\.|location/.test(js), 'a data não é enviada, guardada nem posta no endereço');
ok(!/<input[^>]*name=/.test(pag), 'o campo não tem nome: sem JavaScript, a data não vai para a URL');
ok(!/janela de sono|acordou/i.test(pag), 'sem sobra da página que serviu de modelo');
[...pag.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].forEach(m => JSON.parse(m[1]));

// A tela da calculadora: a próxima leva primeiro, só ela.
const tela = html(calcular('2026-08-28', H));
ok(tela.indexOf('Próximas') < tela.indexOf('Previstas até hoje') && tela.includes('<h3>5 meses') && !tela.includes('<h3>6 meses'), 'próxima leva primeiro, e só ela');
// As páginas do calendário completo.
const { pagina, caminho, TABELA_SUS } = await import('../scripts/calendario-vacinas.mjs');
const doSus = TABELA_SUS.flatMap(g => g.l);
ok(doSus.map(l => l.k).join() === todas.filter(l => l.pni).map(l => l.k).join() && !doSus.some(l => /SBP|SUS/.test(l.obs + l.d)), 'SUS: todas as linhas do Ministério, sem frase de comparação');
for (const q of ['sbp', 'sus']) {
  const arq = fs.readFileSync(caminho(q), 'utf8').replace(/\r\n/g, '\n'), outra = q === 'sbp' ? 'sus' : 'sbp';
  ok(arq === pagina(q), `${q}: a página está igual à tabela (senão, rodar scripts/calendario-vacinas.mjs)`);
  ok((arq.match(/<li><div class="gd-vac-n">/g) || []).length === (q === 'sus' ? doSus : daPagina).length, `${q}: todas as linhas`);
  ok(arq.includes(`href="/guias/calendario-de-vacinas-${outra}"`) && arq.includes('href="/ferramentas/vacinas-do-bebe"') && pag.includes(`href="/guias/calendario-de-vacinas-${q}"`), `${q}: ligada à outra e à calculadora`);
  [...arq.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].forEach(m => JSON.parse(m[1]));
}
