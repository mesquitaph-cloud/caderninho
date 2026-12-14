// Atalhos de ml da mamadeira por mês de vida (item 114). `node testes/mamadeira-ml.mjs`.
import { bottleMls } from '../util.js';
const hoje = new Date('2026-12-13T12:00').getTime();
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
for (const [nasc, primeiro, caso] of [[undefined, 30, 'sem data'], ['2026-12-20', 30, 'data prevista'], ['2026-12-13', 30, 'no dia'],
  ['2026-11-14', 30, 'último dia do 1º mês'], ['2026-11-13', 60, '2º mês'], ['2026-10-13', 90, '3º mês'], ['2026-08-14', 90, '4º mês'],
  ['2026-08-13', 120, '5º mês'], ['2026-06-13', 120, '7º mês'], ['2025-12-13', 120, '1 ano']]) {
  const v = bottleMls(nasc, hoje);
  ok(v.join() === [0, 1, 2, 3, 4, 5].map(i => primeiro + 30 * i).join(), caso + ': ' + v.join(' '));
}
