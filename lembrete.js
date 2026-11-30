// Lembrete de registrar (item 120; textos e regras aprovados pelo Patrick em 29/11, no lugar dos avisos de
// 3 em 3 horas do item 30). Sem navegador nem banco: o app.js passa a hora do último registro da família,
// em quantos dias há registro, e marca no celular o que sair daqui. Testes em testes/lembrete.mjs.
import { startOfDay, addDays } from './util.js';
import { wakeRef, babyWin, NEED_DAYS } from './janela.js';

// Uma mensagem às 15h (dentro do intervalo de 14h às 17h) nos dias 1, 3 e 7 sem anotar; a última, 3 dias
// depois do dia 7.
export const REM_TIME = '15:00', REM_DAYS = [1, 3, 7], REM_LAST_AFTER = 3, FULL_DAYS = 4;

const atTime = (d0, hhmm) => { const d = new Date(d0), [H, M] = hhmm.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), H, M).getTime(); };

// Os textos, aprovados palavra por palavra.
export const REM_TEXT = {
  nunca: n => `Está difícil fazer ${n} dormir? O Soneca ajuda a calcular a janela de sono.`,
  quase: (n, x) => `Você está quase lá! Faltam ${x} dias de registros para o Soneca calcular a janela de sono de ${n}.`,
  parou: n => `Dificuldade para fazer ${n} dormir? O Soneca mostra a janela de sono de cada hora do dia.`,
  fim: n => `Percebemos que nossos lembretes não estão surtindo efeito. Sem registros, não conseguimos calcular a janela de sono de ${n}. Vamos suspender os lembretes para não incomodar.`,
};
// A situação da família, por em quantos dias há registro.
export const remKind = days => !days ? 'nunca' : days < FULL_DAYS ? 'quase' : 'parou';

// base: de quando conta o "sem anotar" (ms); days: dias com registro na família; sent: algum aviso desta
// mesma contagem já passou da hora; baby, rule, sleeps: o bebê aberto, para o X do contador do item 73.
// Devolve os avisos que ainda vão tocar: [{ i, at, kind, body }], i de 0 a 3. A última só vai para quem já
// anotou (as mensagens 2 e 3) e depois de pelo menos um aviso. Sem janela possível para o bebê na data
// (sem nascimento ou com 12 meses ou mais), nada: todos os textos prometem a janela de sono.
export function remPlan({ base, days, now, sent = false, baby, rule, sleeps = [] }) {
  const at = n => atTime(addDays(startOfDay(base), n), REM_TIME);
  const ahead = x => x.at > now + 5000;
  const kind = remKind(days);
  const list = REM_DAYS.map((n, i) => ({ i, at: at(n), kind })).filter(ahead);
  const last = { i: REM_DAYS.length, at: at(REM_DAYS.at(-1) + REM_LAST_AFTER), kind: 'fim' };
  if (days && (list.length || sent) && ahead(last)) list.push(last);
  return list.filter(x => wakeRef(baby.birth_date, x.at)).map(x => {
    // O X é o do contador na hora em que o aviso toca (os dias que valem nos 14 até lá).
    const left = x.kind === 'quase' ? Math.max(1, NEED_DAYS - babyWin(sleeps, rule, baby.birth_date, x.at).valid) : 0;
    return { ...x, body: REM_TEXT[x.kind](baby.name, left) };
  });
}
