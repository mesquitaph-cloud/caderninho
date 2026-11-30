// Testes do lembrete de registrar (item 120; regras e textos aprovados pelo Patrick em 29/11). Sem navegador
// nem banco: `node --no-warnings testes/lembrete.mjs`. Sai com erro (código 1) se algum caso falhar.
import { remPlan, remKind } from '../lembrete.js';
import { nightRule } from '../noite.js';
import { addDays, localDate, HOUR, DAY } from '../util.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
const base = new Date(2026, 10, 10, 21, 30).getTime(), d0 = new Date(2026, 10, 10).getTime();
const dia = x => Math.round((new Date(x.at).setHours(0, 0, 0, 0) - d0) / DAY);
const ana = { name: 'Ana', birth_date: localDate(addDays(d0, -90)), sex: 'F' };
const plan = o => remPlan({ base, now: base, baby: ana, rule: nightRule({}), ...o });
const resumo = l => l.map(x => `${x.i}:${dia(x)}:${x.kind}`).join(' ');

ok(remKind(0) === 'nunca' && remKind(1) === 'quase' && remKind(3) === 'quase' && remKind(4) === 'parou', 'situações: 0, 1 a 3, 4 ou mais');
ok(resumo(plan({ days: 0 })) === '0:1:nunca 1:3:nunca 2:7:nunca', 'nunca anotou: dias 1, 3 e 7, sem a última');
ok(resumo(plan({ days: 2 })) === '0:1:quase 1:3:quase 2:7:quase 3:10:fim', '1 a 3 dias: dias 1, 3, 7 e a última no 10');
ok(resumo(plan({ days: 9 })) === '0:1:parou 1:3:parou 2:7:parou 3:10:fim', '4 dias ou mais');
ok(plan({ days: 2 }).every(x => new Date(x.at).getHours() === 15), 'sempre às 15h (entre 14h e 17h)');

ok(plan({ days: 0 })[0].body === 'Está difícil fazer Ana dormir? O Soneca ajuda a calcular a janela de sono.', 'texto 1');
ok(plan({ days: 2 })[0].body === 'Você está quase lá! Faltam 5 dias de registros para o Soneca calcular a janela de sono de Ana.', 'texto 2, sem soneca que conte: faltam 5');
// Dois dias com uma janela que termina numa soneca de dia (acorda 8h, dorme 9h30): o contador do item 73 dá 3.
const sono = n => { const d = addDays(d0, -n); return [[d + 6 * HOUR, d + 8 * HOUR], [d + 9.5 * HOUR, d + 10.5 * HOUR]]; };
ok(plan({ days: 2, sleeps: [...sono(1), ...sono(0)] })[0].body.includes('Faltam 3 dias'), 'texto 2: X do contador do item 73');
ok(plan({ days: 5 })[0].body === 'Dificuldade para fazer Ana dormir? O Soneca mostra a janela de sono de cada hora do dia.', 'texto 3');
ok(plan({ days: 5 })[3].body === 'Percebemos que nossos lembretes não estão surtindo efeito. Sem registros, não conseguimos calcular a janela de sono de Ana. Vamos suspender os lembretes para não incomodar.', 'texto 4');

const em = (n, h) => addDays(d0, n) + h * HOUR;
ok(resumo(plan({ days: 2, now: em(4, 10), sent: true })) === '2:7:quase 3:10:fim', 'no meio da contagem: só o que falta');
ok(resumo(plan({ days: 2, now: em(8, 10), sent: true })) === '3:10:fim', 'depois do dia 7, com aviso enviado: falta a última');
ok(plan({ days: 2, now: em(8, 10) }).length === 0, 'nenhum aviso saiu: a última não vai sozinha');
ok(plan({ days: 2, now: em(11, 10), sent: true }).length === 0, 'depois da última, silêncio');
ok(resumo(remPlan({ base: em(12, 9), now: em(12, 9), days: 3, baby: ana, rule: nightRule({}) })) === '0:13:quase 1:15:quase 2:19:quase 3:22:fim', 'registro novo recomeça a contagem');

ok(plan({ days: 2, baby: { name: 'Leo', birth_date: null } }).length === 0, 'sem nascimento: nada');
ok(plan({ days: 2, baby: { name: 'Leo', birth_date: localDate(addDays(d0, -400)) } }).length === 0, '12 meses ou mais: nada');
