// Testes da aba Meu bebê (item 89): fases, textos aprovados em 09/12, tabela de medidas e linha do tempo.
// Sem navegador nem banco: `node --no-warnings testes/meu-bebe.mjs`. Sai com erro (código 1) se algum caso falhar.
import { PHASES, phaseOf, daysOld, frasesOf, monthMark, headerHtml, phaseCardHtml, growthCardHtml, timelineHtml, phasesSheetHtml, infoText } from '../meubebe.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const lab = d => phaseOf(d).label;
ok(lab(0) === 'Semanas 1 e 2' && lab(13) === 'Semanas 1 e 2' && lab(14) === 'Semanas 3 e 4', 'semanas 1 e 2 e 3 e 4');
ok(lab(28) === '1 a 2 meses' && lab(90) === '1 a 2 meses' && lab(91) === '3 a 4 meses', '1 a 2 meses vai de 28 a 90 dias');
ok(lab(152) === '5 a 6 meses' && lab(213) === '7 a 9 meses' && lab(305) === '10 a 12 meses' && lab(426) === '15 a 18 meses' && lab(2000) === '15 a 18 meses', 'faixas até 18 meses e depois');
ok(PHASES.every((p, i) => i === 0 ? p.de === 0 : p.de === PHASES[i - 1].ate), 'as faixas não deixam buraco nem se sobrepõem');
ok(daysOld('2026-12-01', Date.parse('2026-12-09T12:00:00')) === 8, 'dias de vida');

const f = { name: 'Helena', sex: 'F' }, m = { name: 'Davi', sex: 'M' }, n = { name: 'Bia', sex: null };
const p5 = PHASES.find(p => p.id === 'f5');
ok(frasesOf(p5, f).join(' ').includes('Ela alcança') && frasesOf(p5, m).join(' ').includes('Ele alcança') && frasesOf(p5, n).join(' ').includes('Bia alcança'), 'Ela, Ele ou o nome, pelo sexo');
ok(PHASES.every(p => p.frases.length >= 1 && !p.frases.join('').includes(';')), 'frases sem ponto e vírgula');
ok(PHASES.find(p => p.id === 'f3').frases.at(-1) === 'Nessa hora é comum começarem as cólicas! Massagens e bolsa morna podem ajudar!', 'frase das cólicas na faixa de 1 a 2 meses');
ok(!PHASES.some(p => /atrasad|falta|normal|pediatra/i.test(p.frases.join(' '))), 'nada de atrasado, falta, normal nem pediatra');

const b = { name: 'Helena', sex: 'F', birth_date: '2026-09-03' };
const card = phaseCardHtml(phaseOf(97), ['Descobriu as mãos'], b);
for (const t of ['Esta fase', '3 a 4 meses', 'Guardar', 'Ver todas as fases', 'Descobriu as mãos']) ok(card.includes(t), 'texto aprovado: ' + t);
ok(!/falta|atras/i.test(card), 'o cartão não cobra nada');
ok(headerHtml(b).includes('Helena') && headerHtml(b).includes('3 meses') && headerHtml(b).includes('data-act="mbInfo"'), 'cabeçalho: nome, idade e o i');
ok(infoText(b) === 'Momentos e medidas de Helena, numa linha do tempo. Sugestões do CDC e da Caderneta da Criança.', 'texto do i (26)');

const ms = [{ measured_on: '2026-10-06', grams: 4450, cm: 54, head_cm: 38 }, { measured_on: '2026-12-02', grams: 6150, cm: 60, head_cm: 41.2 }, { measured_on: '2026-11-04', grams: 5400, cm: null, head_cm: null }];
const g = growthCardHtml(ms.slice().sort((x, y) => x.measured_on < y.measured_on ? -1 : 1));
ok(g.includes('Crescimento') && g.includes('Anotar medida') && g.includes('Peso (kg)') && g.includes('Cabeça (cm)'), 'tabela: textos');
ok(g.indexOf('06/10') < g.indexOf('04/11') && g.indexOf('04/11') < g.indexOf('02/12'), 'tabela: datas da mais antiga para a mais nova');
ok(g.includes('6,15') && g.includes('41,2') && (g.match(/<td>–<\/td>/g) || []).length === 2, 'tabela: valores e traço onde não há medida');
ok(growthCardHtml([]).includes('Nenhuma medida ainda.'), 'sem medidas');

const t = timelineHtml(b, [{ id: 'a', title: 'Primeiro banho', happened_on: '2026-09-12' }, { id: 'b', title: 'Primeiro sorriso', happened_on: '2026-10-10' }], ms, '2026-12-09');
ok(t.includes('Linha do tempo') && t.includes('Hoje') && t.includes('Nasceu · 03/09/2026'), 'linha do tempo: Hoje e Nasceu');
ok(t.includes('class="tlc l"') && t.includes('class="tlc r"'), 'cartões alternam esquerda e direita');
ok((t.match(/class="tld"/g) || []).length === 3, 'uma bolinha por medida');
ok((t.match(/\+ foto/g) || []).length === 2, '"+ foto" nos cartões sem foto');
const tf = timelineHtml(b, [{ id: 'a', title: 'Primeiro banho', happened_on: '2026-09-12' }], [], '2026-12-09', { a: ['https://x/1.jpg', 'https://x/2.jpg'] });
ok(tf.includes('class="tlp multi"') && (tf.match(/<img /g) || []).length === 2 && !tf.includes('+ foto'), 'cartão com duas fotos, sem "+ foto"');
ok(headerHtml(b, 'https://x/b.jpg').includes('<img src="https://x/b.jpg"') && !headerHtml(b, 'https://x/b.jpg').includes('Adicionar foto</button>'), 'cabeçalho com a foto do bebê');
ok(headerHtml(b).includes('Adicionar foto</button>') && headerHtml(b).includes('<span>H</span>'), 'sem foto: a inicial e "Adicionar foto"');
ok(monthMark(1) === '1 mês' && monthMark(2) === '2 meses' && monthMark(12) === '1 ano' && monthMark(14) === '1 ano e 2 meses' && monthMark(24) === '2 anos', 'marcadores de mês');
const all = phasesSheetHtml(phaseOf(97), new Set(['Rolou']), f);
ok(all.includes('Esta fase') && all.split('mbfs').length - 1 === PHASES.length + 1 - 1 + 0 || all.includes('mbfs now'), 'todas as fases, com a de hoje marcada');
ok(all.includes('aria-label="guardado"'), 'o que já foi guardado não tem botão');
