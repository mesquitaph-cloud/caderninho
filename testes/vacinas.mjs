// Testes das vacinas por idade (item 28): a lista, as fontes e a idade. Sem navegador nem banco:
// `node --no-warnings testes/vacinas.mjs`. Não conferem a medicina: isso é a tabela de conferência.
import fs from 'node:fs';
import { GRUPOS, FONTES, CONFERIDO, mesesDe, grupoDe, chipsDe, vacinasHtml, vacinasPe } from '../vacinas.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const NOW = Date.parse('2026-12-28T12:00:00');
const baby = birth_date => ({ name: 'Helena', birth_date });
const linhas = GRUPOS.flatMap(g => g.l);
const html = vacinasHtml(baby('2026-08-20'), NOW);

ok(GRUPOS.every((g, i) => !i || g.m > GRUPOS[i - 1].m) && GRUPOS[0].m === 0 && GRUPOS.at(-1).m === 60, 'idades em ordem, do nascimento aos 5 anos');
ok((html.match(/class="vl"/g) || []).length === linhas.length, `todas as ${linhas.length} linhas do arquivo aparecem`);
const nomes = [...html.matchAll(/<li class="vl">.*?<b>(.*?)<\/b>/g)].map(x => x[1]);
ok(nomes.join('|') === linhas.map(l => l.n).join('|'), 'na mesma ordem do arquivo');
ok([...html.matchAll(/<h4>(.*?)<\/h4>/g)].map(x => x[1]).join() === GRUPOS.map(g => g.t).join(), 'um bloco por idade');
ok(linhas.every(l => (l.pni || l.sbp) && chipsDe(l).length), 'cada linha tem fonte e a marca dela');
ok(linhas.every(l => chipsDe(l).includes('SUS') === Boolean(l.pni)), '"SUS" só em linha que o Ministério traz');
ok(Object.values(FONTES).every(f => /^https:\/\/www\.(gov\.br|sbp\.com\.br)\//.test(f.url) && /^\d{4}-\d\d-\d\d$/.test(f.data)), 'fontes oficiais, com endereço e data');
ok(html.includes('28/10/2026') && html.includes('28/07/2026') && html.includes('Conferido em 28/12/2026') && vacinasPe().includes('Sociedade Brasileira de Pediatria') && CONFERIDO === '2026-12-28', 'datas na tela');
const textos = linhas.map(l => l.n + ' ' + l.d + ' ' + l.obs).join(' ') + html;
ok(!/atrasad|em dia|pendente|recomendamos|normal|já deveria|tomou\?|<input|<select|data-act/i.test(textos), 'sem cobrança, sem marcar e sem interruptor');
ok(!/capi/i.test(html), 'sem a capivara');

ok(mesesDe('2026-12-28', NOW) === 0 && mesesDe('2026-08-28', NOW) === 4 && mesesDe('2026-08-29', NOW) === 3, 'meses completos');
ok(mesesDe(null, NOW) === null && mesesDe('2027-01-05', NOW) === null, 'sem nascimento ou antes dele');

const marca = b => { const h = vacinasHtml(b, NOW), i = h.indexOf('class="vhoje"'); return i < 0 ? null : { antes: [...h.slice(0, i).matchAll(/<h4>(.*?)<\/h4>/g)].at(-1)[1], txt: h.slice(i).match(/<span>(.*?)<\/span>/)[1] }; };
ok(marca(baby('2026-12-25'))?.antes === 'Ao nascer' && marca(baby('2026-12-25')).txt === 'Helena hoje: 3 dias', 'recém-nascido: a marca fica depois de "Ao nascer"');
ok(marca(baby('2026-02-20'))?.antes === '9 meses' && marca(baby('2026-02-20')).txt === 'Helena hoje: 10 meses e 8 dias', 'meio da faixa (10 meses): depois de "9 meses"');
ok(marca(baby('2021-06-01'))?.antes === '5 anos', '5 anos: depois do último bloco');
ok(marca(baby('2019-03-01')) === null && grupoDe(72) === -1, 'acima da faixa (7 anos): lista inteira, sem marca');
ok(marca(baby(null)) === null && marca(undefined) === null, 'sem data de nascimento: lista inteira, sem marca');
ok((vacinasHtml(baby(null), NOW).match(/class="vl"/g) || []).length === linhas.length, 'sem data de nascimento: todas as linhas');
ok(vacinasHtml({ name: '<b>x', birth_date: '2026-12-01' }, NOW).includes('&lt;b&gt;x hoje'), 'nome do bebê escapado');

ok(fs.readFileSync(new URL('../scripts/www.mjs', import.meta.url), 'utf8').includes("'vacinas.js'"), 'o arquivo vai dentro do app (funciona sem internet)');
ok(!/fetch\(|sb\.|import\(/.test(fs.readFileSync(new URL('../vacinas.js', import.meta.url), 'utf8')), 'os dados não vêm da rede nem do banco');
