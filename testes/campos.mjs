// O que vai para o banco em cada registro (fields, em app.js). Rodar: node testes/campos.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8').match(/^function fields\(ev\) \{[\s\S]*?^\}/m)[0];
const fields = new Function('CARE', src + '; return fields;')({});
const base = { kind: 'feed', t: 0, src: 'bottle' };

assert.equal(fields({ ...base, milk: 'formula' }).milk, 'formula');
assert.equal(fields({ ...base, milk: null }).milk, null);
assert.equal('milk' in fields(base), false);
console.log('ok: tipo de leite da mamadeira vai para o banco');

const pump = { kind: 'pump', t: 0, side: 'both', ml: 150 };
assert.deepEqual([fields({ ...pump, left_ml: 90, right_ml: 60 }).left_ml, fields({ ...pump, left_ml: 90, right_ml: 60 }).right_ml], [90, 60]);
assert.equal('left_ml' in fields(pump), false);
console.log('ok: ml de cada peito só vai quando há o que mandar');
