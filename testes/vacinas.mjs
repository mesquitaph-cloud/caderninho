// Testes das vacinas por idade (item 28): a lista, as fontes e a idade. Sem navegador nem banco:
// `node --no-warnings testes/vacinas.mjs`. Não conferem a medicina: isso é a tabela de conferência.
import fs from 'node:fs';
import { GRUPOS, FONTES, CONFERIDO, mesesDe, grupoDe, chipsDe, vacinasHtml, vacinasPe, vacinasCard, proximas, atrasada } from '../vacinas.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const NOW = Date.parse('2026-12-28T12:00:00');
const baby = birth_date => ({ name: 'Helena', birth_date });
const linhas = GRUPOS.flatMap(g => g.l);
const html = vacinasHtml(baby('2026-08-20'), NOW);

ok(GRUPOS.every((g, i) => !i || g.m > GRUPOS[i - 1].m) && GRUPOS[0].m === 0 && GRUPOS.at(-1).m === 60, 'idades em ordem, do nascimento aos 5 anos');
ok((html.match(/class="vl"/g) || []).length === linhas.length, `todas as ${linhas.length} linhas do arquivo aparecem`);
const nomes = [...html.matchAll(/<li class="vl[^>]*>.*?<b>(.*?)<\/b>/gs)].map(x => x[1]);
ok(nomes.join('|') === linhas.map(l => l.n).join('|'), 'na mesma ordem do arquivo');
ok([...html.matchAll(/<h4>(.*?)<\/h4>/g)].map(x => x[1]).join() === GRUPOS.map(g => g.t).join(), 'um bloco por idade');
ok(linhas.every(l => (l.pni || l.sbp) && chipsDe(l).length), 'cada linha tem fonte e a marca dela');
ok(linhas.every(l => chipsDe(l).includes('SUS') === Boolean(l.pni)), '"SUS" só em linha que o Ministério traz');
ok(Object.values(FONTES).every(f => /^https:\/\/www\.(gov\.br|sbp\.com\.br)\//.test(f.url) && /^\d{4}-\d\d-\d\d$/.test(f.data)), 'fontes oficiais, com endereço e data');
ok(html.includes('28/10/2026') && html.includes('28/07/2026') && html.includes('Conferido em 28/12/2026') && vacinasPe().includes('Sociedade Brasileira de Pediatria') && CONFERIDO === '2026-12-28', 'datas na tela');
const textos = linhas.map(l => l.n + ' ' + l.d + ' ' + l.obs).join(' ') + html;
ok(!/em dia|pendente|recomendamos|normal|já deveria|tomou\?|<input|<select|data-act/i.test(textos), 'sem cobrança, sem marcar e sem interruptor');
ok(!/capi/i.test(html), 'sem a capivara');
ok((html.match(/class="vl"/g) || []).length === (html.match(/class="vok"/g) || []).length, 'cada linha tem o seu círculo');
const chaves = linhas.map(l => l.k);
ok(new Set(chaves).size === chaves.length && chaves.join() === ('bcg-0,hepb-0,penta-2,vip-2,rota-2,pneumo-2,menc-3,menb-3,penta-4,vip-4,rota-4,pneumo-4,menc-5,menb-5,'
  + 'penta-6,vip-6,pneumo-6,rota-6,gripe-6,covid-6,fa-6,covid-7,covid-9,fa-9,pneumo-12,acwy-12,menb-12,scr-12,varicela-12,hepa-12,'
  + 'dtp-15,vip-15,hib-15,scr-15,varicela-15,hepa-15,hepa-18,dtp-48,vip-48,varicela-48,fa-48,dengue-48,acwy-60'), 'chaves gravadas no banco, sem repetir e sem mudar');

const dose = (dose_key, lot = null) => ({ dose_key, given_on: '2026-12-01', lot });
const marcada = vacinasHtml(baby('2026-08-20'), NOW, [dose('penta-4', 'AB<12'), dose('vip-4')]);
ok((marcada.match(/aria-pressed="true"/g) || []).length === 2 && marcada.includes('Dada em 01/12/2026 · lote AB&lt;12') && marcada.includes('Dada em 01/12/2026</p>'), 'o que foi marcado mostra a data e o lote');
const prox = (b, d = []) => proximas(b, d, NOW)?.g.t;
ok(prox('2026-12-25') === 'Ao nascer' && prox('2026-08-20') === '4 meses' && prox('2026-02-20') === '12 meses', 'próximas: da idade para a frente');
ok(prox('2026-08-20', ['penta-4', 'vip-4', 'rota-4', 'pneumo-4'].map(k => dose(k))) === '5 meses', 'com o bloco todo marcado, vai para o seguinte');
ok(proximas('2026-08-20', [dose('penta-4')], NOW).l.map(l => l.k).join() === 'vip-4,rota-4,pneumo-4', 'mostra só o que falta marcar no bloco');
ok(prox(null) === undefined && prox('2019-03-01') === undefined, 'sem nascimento ou acima da faixa: sem próximas');
const cartao = vacinasCard(baby('2026-06-20'), [], NOW);
ok(cartao.includes('<b>Vacinas</b>') && cartao.includes('Próximas · 6 meses') && !/Febre amarela|por idade/i.test(cartao), 'o cartão de Meu bebê: só "Vacinas", as próximas, sem o que é excepcional');
ok(vacinasCard(baby(null), [], NOW).includes('Calendário') && !vacinasCard(baby(null), [], NOW).includes('Próximas'), 'sem nascimento: só a entrada');
ok(linhas.every(l => !chipsDe(l).includes('Só na SBP')), 'o selo da SBP é sempre "SBP"');
ok(vacinasCard(baby('2026-05-20'), [], NOW).includes('Próxima · 7 meses'), 'uma dose só: "Próxima"');
ok(!vacinasCard(baby('2026-06-20'), [], NOW).includes('Rotavírus') && !vacinasCard(baby('2025-09-20'), [], NOW).includes('Hib'), 'o que só vale em alguns casos não vira "próxima"');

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

// "atrasada": 15 dias depois da idade da dose, sem marca.
const L = k => linhas.find(l => l.k === k);
ok(!atrasada(L('penta-2'), '2026-10-13', NOW) && atrasada(L('penta-2'), '2026-10-12', NOW), 'no 15º dia depois dos 2 meses ainda não; no 16º, sim');
ok(!atrasada(L('bcg-0'), '2026-12-13', NOW) && atrasada(L('bcg-0'), '2026-12-12', NOW), 'ao nascer: a partir do 16º dia');
ok(!atrasada(L('penta-4'), '2026-09-30', NOW) && !atrasada(L('penta-2'), null, NOW), 'antes da idade ou sem nascimento: nunca');
ok(['rota-6', 'fa-6', 'hib-15', 'acwy-60'].every(k => !atrasada(L(k), '2018-01-01', NOW)), 'o que só vale em alguns casos nunca fica "atrasada"');
ok(atrasada(L('rota-2'), '2026-03-01', NOW) && !atrasada(L('rota-2'), '2025-12-01', NOW) && !atrasada(L('rota-4'), '2024-12-01', NOW), 'rotavírus: depois do prazo a marca sai');
ok(!atrasada(L('penta-2'), '2026-12-31', Date.parse('2027-03-15T12:00')) && atrasada(L('penta-2'), '2026-12-31', Date.parse('2027-03-16T12:00')), 'nascido no dia 31: 2 meses no fim de fevereiro');
const quantas = (b, d = []) => (vacinasHtml(b, NOW, d).match(/>atrasada</g) || []).length;
ok(quantas(baby('2026-12-25')) === 0 && quantas(baby(null)) === 0 && quantas(baby('2026-08-20')) > 0, 'recém-nascido e sem nascimento: nenhuma');
ok(quantas(baby('2026-08-20'), [dose('bcg-0'), dose('hepb-0')]) === quantas(baby('2026-08-20')) - 2, 'marcar tira o "atrasada"');
ok(linhas.filter(l => !l.pni).every(l => !atrasada(l, '2016-01-01', NOW)), 'dose só da SBP nunca fica "atrasada"');
ok(atrasada(L('varicela-15'), '2025-08-01', NOW) && !atrasada(L('varicela-15'), '2025-08-01', NOW, new Set(['varicela-12'])), 'catapora tomada aos 12 meses cobre a do SUS de 15');
ok(atrasada(L('hepa-15'), '2025-08-01', NOW) && !atrasada(L('hepa-15'), '2025-08-01', NOW, new Set(['hepa-12'])), 'hepatite A: idem');
ok(atrasada(L('varicela-48'), '2020-01-01', NOW, new Set(['varicela-12'])) && !atrasada(L('varicela-48'), '2020-01-01', NOW, new Set(['varicela-12', 'varicela-15'])), 'catapora aos 4 anos: coberta só com as duas anteriores');
ok(vacinasCard(baby('2026-08-08'), [], NOW).includes('class="vprox">4 meses<') && vacinasCard(baby('2026-08-20'), [], NOW).includes('Próximas · 4 meses'), 'cartão com atrasada: só a idade');

// Dose já anotada antes (Patrick, 28/12): frase embaixo e fora de "Próximas".
const trecho = (k, ks) => vacinasHtml(baby('2025-09-01'), NOW, ks.map(x => dose(x))).match(new RegExp(`data-vac="${k}".*?</li>`, 's'))[0];
ok(['varicela-15', 'hepa-15'].every((k, i) => trecho(k, [['varicela-12', 'hepa-12'][i]]).includes('Anotada aos 12 meses<')), 'anotada aos 12: a frase aparece na linha de 15');
ok(trecho('varicela-48', ['varicela-12', 'varicela-15']).includes('Anotada aos 12 e 15 meses<') && !trecho('varicela-48', ['varicela-12']).includes('Anotada') && !trecho('varicela-48', ['varicela-15']).includes('Anotada'), 'catapora de 4 anos: só com as duas');
ok(!trecho('varicela-15', ['varicela-12', 'varicela-15']).includes('Anotada aos'), 'marcada a própria dose, vale a data dela');
const k15 = proximas('2025-09-01', ['varicela-12', 'hepa-12'].map(k => dose(k)), NOW).l.map(l => l.k);
ok(k15.includes('scr-15') && !k15.includes('varicela-15') && !k15.includes('hepa-15'), 'anotada antes: fora de "Próximas"');
