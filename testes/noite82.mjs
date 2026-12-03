// Cartão da rotina da noite (app.js). Rodar: node testes/noite82.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const pega = re => app.match(re)[0];

// As marcas não se perdem se as tarefas não carregaram.
const src = pega(/^const n82Loaded[\s\S]*?^async function n82Record[\s\S]*?^\}/m);
async function run(routinesFor) {
  let pend = ['Banho'];
  const saved = [], st = { baby: { id: 'b' }, entriesFor: 'b', routinesFor };
  const steps = () => [['care', 'calma'], ...(routinesFor ? [['bath', 'Banho']] : [])];
  const record = new Function('st', 'n82Pend', 'n82SetPend', 'n82Steps', 'n82Done', 'addEntry', 'toast', 'N82_NOTA', src + '; return n82Record;')(
    st, () => pend, l => { pend = l; }, steps, () => false, async e => (saved.push(e), e), () => {}, 'Rotina da noite');
  return { ok: await record(0), pend, saved: saved.length };
}
assert.deepEqual(await run(null), { ok: false, pend: ['Banho'], saved: 0 });
assert.deepEqual(await run('b'), { ok: true, pend: [], saved: 1 });
console.log('ok: marcas da rotina da noite esperam as tarefas carregarem');

// A tarefa avulsa não conta.
const done = pega(/^function n82Done[\s\S]*?^\}/m);
const conta = entry => new Function('st', 'startOfDay', 'nightNow', 'HOUR', 'N82_FOLGA', 'N82_CALM', 'N82_OLD', 'sortedEntries', 'n82Is', 'n82Marked', done + '; return n82Done;')(
  { baby: {} }, () => 0, () => ({ start: 19 }), 1, 2, 'calma', [], () => [entry], (e, k) => e.kind === k, () => false)('bath', 'Banho');
assert.equal(conta({ kind: 'bath', t: 18 }), true);
assert.equal(conta({ kind: 'bath', t: 18, loose: true }), false);
console.log('ok: tarefa avulsa não conta na rotina da noite');
