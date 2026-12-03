// A conta da rotina de tarefas, sem tela nem banco (testes/tarefas.mjs).
import { addDays, atTime } from './util.js';

export const taskTimes = r => (r.times || []).map(x => x.slice(0, 5)).sort();
export const sameTask = (r, e) => e.kind === r.kind && (r.kind !== 'care' || (e.note || '').trim().toLowerCase() === r.name.trim().toLowerCase());
// Os horários (ou as vezes) de um dia, cada um com o registro que o marcou, na ordem em que foram feitos.
// A avulsa (loose) não marca nada. Horário de antes de a tarefa ser programada não conta, como no remédio.
// entries: os registros em ordem de horário.
export function daySlots(r, entries, d0) {
  const d1 = addDays(d0, 1), made = Date.parse(r.created_at) || 0;
  const done = entries.filter(e => e.t >= d0 && e.t < d1 && !e.loose && sameTask(r, e));
  const slots = r.schedule === 'fixed' ? taskTimes(r).map(hh => ({ hh, due: atTime(d0, hh) })).filter(x => x.due >= made || d0 > made)
    : r.schedule === 'count' ? Array.from({ length: r.per_day }, (_, i) => ({ n: i + 1, due: null })) : [];
  slots.forEach((x, i) => { x.e = done[i] || null; x.id = r.id + '@' + (x.due ?? 'n' + x.n); });
  return slots;
}
