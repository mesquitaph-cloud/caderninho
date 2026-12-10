// Testes da rotina de tarefas: a avulsa não dá baixa. `node --no-warnings testes/tarefas.mjs`.
// Sai com erro (código 1) se algum caso falhar.
import { daySlots } from '../tarefas.js';
import { HOUR } from '../util.js';
import { taskDay } from '../tendencias.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
const d0 = new Date(2026, 11, 2).getTime(), em = h => d0 + h * HOUR;
const nasal = { id: 'r1', kind: 'nasal', schedule: 'fixed', times: ['19:00:00'], created_at: '2026-11-01T12:00:00Z' };
const avulsa = { kind: 'nasal', t: em(18), loose: true }, marcada = { kind: 'nasal', t: em(19), loose: null };
const feitos = (r, l) => daySlots(r, l, d0).map(x => x.e?.t ?? null);

ok(feitos(nasal, [avulsa])[0] === null, 'avulsa às 18h: o horário das 19h continua em aberto');
ok(feitos(nasal, [avulsa, marcada])[0] === em(19), 'a marcada no horário dá baixa, não a avulsa');
ok(feitos(nasal, [{ kind: 'nasal', t: em(18) }])[0] === em(18), 'registro de antes do 037 continua contando');
const vezes = { id: 'r2', kind: 'nasal', schedule: 'count', per_day: 3 };
ok(feitos(vezes, [avulsa, marcada]).join() === [em(19), null, null].join(), '3 vezes por dia: a avulsa não conta');
const outra = { ...nasal, kind: 'care', name: 'Vitamina' };
ok(feitos(outra, [{ kind: 'care', note: 'vitamina', t: em(18), loose: true }])[0] === null, 'outra tarefa: avulsa também não conta');

// Tendências, guia Tarefas (item 59): o quadrado de cada dia.
const criada = { ...vezes, created_at: new Date(d0).toISOString() };
ok(taskDay(criada, [marcada], d0 - 24 * HOUR) === null, 'antes de a tarefa existir: dia sem a tarefa');
ok(JSON.stringify(taskDay(criada, [marcada, avulsa], d0)) === '{"done":1,"of":3}', '1 de 3 no dia (a avulsa não conta)');
ok(taskDay({ ...criada, schedule: 'diaper' }, [marcada], d0).done === 1, 'na troca de fralda: feita se houve alguma');
