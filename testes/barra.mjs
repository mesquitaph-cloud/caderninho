// Testes da barra inicial editável (item 127): os quatro lugares e a troca por arrasto. Sem navegador nem
// banco: `node --no-warnings testes/barra.mjs`. Sai com erro (código 1) se algum caso falhar.
import { homeBar, swapBar } from '../util.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const PADRAO = ['feed', 'sleep', 'diaper', 'pump'];
const PEITO = [...PADRAO, 'ninar', 'med', 'symptom', 'care', 'other'];
const MAMADEIRA = PEITO.filter(k => k !== 'pump');

ok(eq(homeBar(null, PEITO, PADRAO), PADRAO), 'sem nada salvo: o padrão');
ok(eq(homeBar(['med', 'feed', 'other', 'ninar'], PEITO, PADRAO), ['med', 'feed', 'other', 'ninar']), 'o salvo vale, na ordem');
ok(eq(homeBar(['pump', 'med', 'feed', 'sleep'], MAMADEIRA, ['feed', 'sleep', 'diaper', 'ninar']), ['diaper', 'med', 'feed', 'sleep']), 'Ordenha salva num bebê de mamadeira dá a vez a um do padrão');
ok(eq(homeBar(['feed', 'feed', 'xis'], PEITO, PADRAO), ['feed', 'sleep', 'diaper', 'pump']), 'repetido, desconhecido ou faltando: completa sem repetir');
ok(eq(swapBar(PADRAO, 'ninar', 'pump'), ['feed', 'sleep', 'diaper', 'ninar']), 'da caixa para a barra: troca');
ok(eq(swapBar(PADRAO, 'pump', 'ninar'), ['feed', 'sleep', 'diaper', 'ninar']), 'da barra para a caixa: troca');
ok(eq(swapBar(PADRAO, 'feed', 'diaper'), ['diaper', 'sleep', 'feed', 'pump']), 'dentro da barra: reordena');
ok(swapBar(PADRAO, 'med', 'care') === null && swapBar(PADRAO, 'feed', 'feed') === null, 'caixa com caixa ou o mesmo botão: nada muda');
