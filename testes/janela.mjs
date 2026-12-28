// Testes da janela de sono do próprio bebê (item 60, 2ª etapa, e contador do item 73; regra aprovada pelo
// Patrick em 16/11, prévia 13: https://claude.ai/artifact/3q6Hzf8QKppDALfn8DBthA). Sem navegador nem banco:
// `node --no-warnings testes/janela.mjs`. Sai com erro (código 1) se algum caso falhar.
import { ownWindow, winTurn, babyWin, dayWindows, mergeShort, joinNaps, nearNight, nightOf, winNotice, winText, counterHtml, novTitle, novText, weekWin, reviewDay, winChange, newWinHtml, whenHtml, fmtDur, infoHtml, INFO_TITLE, asleepNearNight, NAP_LATE_TEXT, NAP_ASLEEP_TEXT, preNight, lastNap, morningNap } from '../janela.js';
import { nightRule } from '../noite.js';
import { addDays, localDate, HOUR, MIN } from '../util.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
const faixa = r => fmtDur(r[0]) + '–' + fmtDur(r[1]);
const M = x => x.map(m => m * MIN);

// 1. Os 5 bebês da prévia 13 (janelas em minutos, já sem as que terminam no sono da noite).
const PREVIA = [
  ['Ana', '30 min–1h20', [12,13,14,15,16,16,16,16,19,20,26,27,27,28,32,34,42,43,43,43,45,48,52,55,56,59,60,64,66,74,83,84,94,94,107,109,138,141,142,147]],
  ['Bia', '1h–1h45', [10,10,14,15,29,40,45,48,54,60,60,63,65,68,70,70,76,76,79,80,82,86,87,87,88,89,90,90,91,95,95,96,97,99,108,121,122,124,186]],
  ['Caio', '1h10–1h55', [11,13,14,15,15,29,70,78,79,81,82,85,87,89,89,89,90,91,91,91,92,96,96,96,97,97,100,101,103,106,107,127,132,219]],
  ['Davi', '1h35–2h20', [38,65,75,83,102,103,110,110,111,119,120,129,140,143,150,157,159,247,309]],
  ['Lia', '1h40–2h50', [10,11,50,69,85,89,101,109,110,117,120,122,134,156,158,160,160,167,170,171,180,195,211,240,300]],
];
for (const [n, want, w] of PREVIA) { const got = faixa(ownWindow(M(w))); ok(got === want, `prévia: ${n} ${got} (esperado ${want})`); }

// 2. Casos da regra.
ok(faixa(ownWindow(M([20, 25, 30, 35, 40]))) === '30 min–1h15', 'piso de 30 min: empurrada, mesma largura (45 min)');
ok(faixa(ownWindow(M([80, 88, 90, 92, 100]))) === '1h10–1h55', 'largura mínima: 45 min centrada na mediana (1h30)');
ok(faixa(ownWindow(M([60, 100, 150, 200, 240]))) === '1h45–3h15', 'largura máxima: 1h30 centrada na mediana (2h30)');
ok(faixa(ownWindow(M([60, 90, 120, 150, 180]))) === '1h30–2h30', 'largura do P25 ao P75 (1h) quando está entre 45 min e 1h30');

// 3. Dias: 7, 14 ou a idade. Bebê de 2 meses (faixa da idade 1h a 2h), noite padrão 18h às 6h.
const NOW = new Date(2026, 10, 16, 12, 0).getTime(), T = addDays(NOW, 0);
const birth = localDate(addDays(T, -65)), rule0 = nightRule({});
// Um dia: acorda às 7h, soneca 8h30–10h30 (janela 1h30), soneca 11h30–12h30 (janela 1h). Mediana 1h15, largura 45 min.
const dia = (d, w = 90) => [[addDays(d, -1) + 19 * HOUR, d + 7 * HOUR], [d + 7 * HOUR + w * MIN, d + 9 * HOUR + w * MIN], [d + 10 * HOUR + w * MIN, d + 11 * HOUR + w * MIN]];
const days = ks => ks.flatMap(k => dia(addDays(T, -k))).sort((a, b) => a[0] - b[0]);
const w7 = babyWin(days([1, 2, 3, 4, 5]), rule0, birth, NOW);
ok(w7.own && w7.days === 7 && faixa(w7.ref) === '55 min–1h40', `5 dias nos últimos 7: janela própria (${faixa(w7.ref)})`);
const w14 = babyWin(days([1, 2, 8, 9, 10]), rule0, birth, NOW);
ok(w14.own && w14.days === 14 && w14.valid === 5, 'só 2 dias nos 7, 5 nos 14: usa os 14 dias');
const wAge = babyWin(days([1, 2, 9]), rule0, birth, NOW);
ok(!wAge.own && faixa(wAge.ref) === '1h–2h' && wAge.valid === 3, 'menos de 5 dias nos 14: faixa da idade, contador com 3');
ok(!babyWin(days([1, 2, 3, 4, 5]), rule0, localDate(addDays(T, -400)), NOW).ref, '12 meses ou mais: sem faixa');

// 4. Só contam as janelas que terminam numa soneca de dia (a do sono da noite fica fora).
const rule20 = nightRule({ night: [{ from: localDate(addDays(T, -30)), start: 20, end: 6 }] });
const d = addDays(T, -1);
const s4 = [[d + 13 * HOUR, d + 14 * HOUR], [d + 15 * HOUR, d + 16 * HOUR], [d + 19 * HOUR, d + 19 * HOUR + 40 * MIN], [d + 20 * HOUR + 15 * MIN, addDays(d, 1) + 6 * HOUR]];
ok(dayWindows(s4, rule20, d).join() === String(HOUR) + ',' + String(3 * HOUR), 'noite às 20h: a soneca das 19h conta; a janela que termina no sono das 20h15 fica fora');
ok(dayWindows(s4, rule0, d).join() === String(HOUR), 'noite às 18h (padrão): o sono das 19h é da noite e fica fora');

// 5. Perto da noite. Janela 1h a 1h45, soneca típica 40 min, noite às 18h.
const ref = [60 * MIN, 105 * MIN], N = T + 18 * HOUR, nap = 40 * MIN;
ok(nearNight(N - 100 * MIN, ref, N, nap) === 'direto', 'N − A ≤ fim da janela: direto até a noite');
ok(nearNight(N - 150 * MIN, ref, N, nap) === 'soneca', 'N − (A + início + S) < início: a frase da soneca');
ok(nearNight(N - 160 * MIN, ref, N, nap) === null, 'N − (A + início + S) = início: normal');
ok(winText(30 * MIN, ref, 'F', 'direto') === winText(30 * MIN, ref, 'F', 'soneca') && winText(30 * MIN, ref, 'F', 'direto').startsWith('Acordada há 30 min<span'), 'direto: a mesma frase da soneca (item 95)');
ok(winText(30 * MIN, null, 'F', null) === 'Acordada há 30 min', 'sem faixa: só o "Acordada há"');
ok(winText(30 * MIN, ref, 'M', 'soneca').includes('Uma soneca agora pode atrapalhar o sono da noite.'), 'soneca: a frase no lugar da faixa');

// 6. Aviso no celular.
const ana = { name: 'Ana', sex: 'F' }, wk = T + 9 * HOUR;
const n1 = winNotice(wk, { ref, nap }, ana, rule0);
ok(n1.at === wk + 55 * MIN && n1.title === 'A Ana pode estar ficando com sono' && n1.body === 'Janela de sono em 5 min.', 'aviso 5 min antes do começo');
const n2 = winNotice(wk, { ref: [30 * MIN, 80 * MIN], nap }, ana, rule0);
ok(n2.at === wk + 30 * MIN && n2.title === 'A Ana pode estar com sono' && n2.body === 'Começou a janela de sono.', 'piso de 30 min: aviso aos 30 com a frase do começo');
ok(!winNotice(N - 100 * MIN, { ref, nap }, ana, rule0) && !winNotice(N - 150 * MIN, { ref, nap }, ana, rule0), 'perto da noite: sem aviso');
ok(!winNotice(T + 4 * HOUR, { ref, nap }, ana, rule0), 'aviso antes do fim da noite (6h): não sai');
ok(!!winNotice(T + 5 * HOUR + 30 * MIN, { ref, nap }, ana, rule0), 'acordou às 5h30, aviso às 6h25: sai (dia do bebê)');
ok(!winNotice(T + 4 * HOUR + 30 * MIN, { ref, nap }, { name: 'Ana', sex: 'F' }, nightRule({ night: [{ from: localDate(T), start: 18, end: 7 }] })), 'noite até as 7h: aviso às 5h25 não sai');

// 7. Textos (palavra por palavra) e concordância.
const caio = { name: 'Caio', sex: 'M' }, alex = { name: 'Alex' };
ok(counterHtml(3, ana).includes('Faltam 2 dias de sonecas anotadas para a janela vir dos registros da Ana.') && (counterHtml(3, ana).match(/class="on"/g) || []).length === 3, 'contador: 3 bolinhas, faltam 2');
ok(counterHtml(4, caio).includes('Falta 1 dia de sonecas anotadas para a janela vir dos registros do Caio.'), 'contador no singular, masculino');
ok(counterHtml(0, alex).includes('Faltam 5 dias de sonecas anotadas para a janela vir dos registros do/a Alex.'), 'contador sem sexo anotado: forma com barra');
ok(novTitle(ana) === 'Novidade: a janela de sono da Ana', 'novidade: título');
ok(novText(ana, true) === 'Agora o Soneca mostra a janela de sono a partir dos registros da própria Ana. Para desligar, vá em Time\u00a0&\u00a0Tarefas > Rotina de sono.', 'novidade com os 5 dias');
ok(novText(caio, true) === 'Agora o Soneca mostra a janela de sono a partir dos registros do próprio Caio. Para desligar, vá em Time\u00a0&\u00a0Tarefas > Rotina de sono.', 'novidade, masculino');
ok(novText(ana, false) === 'Agora o Soneca vai passar a mostrar a janela de sono a partir dos registros da Ana quando houver 5 dias de sono anotados. Para desligar, vá em Time\u00a0&\u00a0Tarefas > Rotina de sono.', 'novidade antes dos 5 dias');
const limpo = h => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
ok(limpo(newWinHtml('primeira', ana, [30 * MIN, 80 * MIN])) === '|Parabéns, com os registros de sono da Ana, agora o Soneca conseguiu calcular a janela de sono dela.|i|30 min a 1h20|acordada|Entendi|', 'popup da primeira janela do bebê');
ok(limpo(newWinHtml('nova', caio, ref, [55 * MIN, 100 * MIN])) === '|Nova janela de sono do Caio|i|Agora:|1h a 1h45|acordado|Antes: 55 min a 1h40.|Entendi|', 'popup da janela recalculada, masculino');
ok(limpo(whenHtml(caio)) === '|A janela de sono é o tempo que o Caio costuma ficar acordado entre um sono e outro, durante o dia.|O Soneca revê a janela uma vez por semana, com as sonecas anotadas nos últimos 7 dias.|', 'i do popup');

// 8. Despertar curto (16/11): menos de 15 min acordado entre dois sonos é interrupção do sono, não janela.
const h = (x, m = 0) => d + x * HOUR + m * MIN, noite = [addDays(d, -1) + 19 * HOUR, d + 7 * HOUR];
const s10 = [noite, [h(8, 30), h(9, 30)], [h(9, 40), h(10, 30)]];
ok(mergeShort(s10).length === 2 && mergeShort(s10)[1].join() === [h(8, 30), h(10, 30)].join(), 'despertar de 10 min: a soneca vira uma só, das 8h30 às 10h30');
ok(dayWindows(mergeShort(s10), rule0, d).join() === String(90 * MIN), 'despertar de 10 min: não gera janela (só a de 1h30 antes da soneca)');
const s15 = [noite, [h(8, 30), h(9, 30)], [h(9, 45), h(10, 30)]];
ok(mergeShort(s15).length === 3 && dayWindows(mergeShort(s15), rule0, d).join() === [90 * MIN, 15 * MIN].join(), 'despertar de exatamente 15 min: não junta, é janela');
const sCad = [noite, [h(8, 30), h(9)], [h(9, 5), h(9, 30)], [h(9, 40), h(10, 30)]];
ok(mergeShort(sCad).length === 2 && mergeShort(sCad)[1].join() === [h(8, 30), h(10, 30)].join(), 'dois despertares curtos seguidos: juntam em cadeia');
ok(s10.length === 3 && s10[1][1] === h(9, 30), 'mergeShort não muda a lista de sonos recebida');
// Soneca típica: soneca das 9h às 9h45 e outra das 13h às 13h45 com um despertar de 10 min no meio.
const diaCurto = k => { const x = addDays(T, -k); return [[addDays(x, -1) + 19 * HOUR, x + 7 * HOUR], [x + 9 * HOUR, x + 9 * HOUR + 45 * MIN], [x + 13 * HOUR, x + 13 * HOUR + 15 * MIN], [x + 13 * HOUR + 25 * MIN, x + 13 * HOUR + 45 * MIN]]; };
const wCurto = babyWin([1, 2, 3, 4, 5].flatMap(diaCurto).sort((a, b) => a[0] - b[0]), rule0, birth, NOW);
ok(wCurto.nap === 45 * MIN, `soneca típica depois da junção: 45 min (${fmtDur(wCurto.nap)}; sem juntar seria 20 min)`);

// 9. "Direto até a noite" com 1,5 × o centro, de 3 meses em diante (16/11). Janela 1h a 1h45, noite às 18h.
ok(nearNight(N - 150 * MIN, ref, N, nap, null) === 'soneca', '2 meses (sem centro): regra antiga, N − A = 2h30 não é direto');
ok(w7.mid === null && wAge.mid === null, '2 meses: babyWin não manda centro (regra antiga)');
ok(nearNight(N - 150 * MIN, ref, N, nap, 100 * MIN) === 'direto', '3 meses ou mais, centro 1h40: N − A = 1,5 × centro (2h30) é direto');
ok(nearNight(N - 151 * MIN, ref, N, nap, 100 * MIN) !== 'direto', '3 meses ou mais, centro 1h40: N − A = 2h31 não é direto');
ok(nearNight(N - 105 * MIN, ref, N, nap, 60 * MIN) === 'direto' && nearNight(N - 106 * MIN, ref, N, nap, 60 * MIN) !== 'direto', '1,5 × centro abaixo do fim da janela: vale o fim da janela');
const birth3 = localDate(addDays(T, -100));
const w3age = babyWin(days([1, 2, 9]), rule0, birth3, NOW);
ok(!w3age.own && faixa(w3age.ref) === '1h15–2h30' && w3age.mid === 112.5 * MIN, '3 meses com a faixa da idade: centro = meio da faixa (1h52,5)');
ok(nearNight(N - 168 * MIN, w3age.ref, N, null, w3age.mid) === 'direto' && nearNight(N - 169 * MIN, w3age.ref, N, null, w3age.mid) === null, 'faixa da idade: direto até 1,5 × 1h52,5 = 2h48,75');
const w3own = babyWin(days([1, 2, 3, 4, 5]), rule0, birth3, NOW);
ok(w3own.own && w3own.mid === 75 * MIN && faixa(w3own.ref) === '55 min–1h40', '3 meses com janela própria: centro = mediana do bebê (1h15), faixa da tela igual');
ok(!winNotice(N - 150 * MIN, { ref, nap, mid: 100 * MIN }, ana, rule0), '3 meses ou mais, direto pelo 1,5 ×: sem aviso no celular');

// 9. Botão i da faixa (item 74, texto B aprovado em 16/11): os números do quadro Hoje vêm do babyWin.
ok(w7.n === 10, `quadro Hoje: 10 janelas nos 5 dias (${w7.n})`);
const iOwn = infoHtml(w7, { name: 'Bia', sex: 'F' }, 2), iAge = infoHtml(wAge, { name: 'Leo', sex: null }, 1);
ok(INFO_TITLE === 'Janela de sono', 'título da folha');
const texto = h => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
ok(texto(iOwn) === '|Quanto tempo a Bia costuma ficar acordada entre um sono e outro, durante o dia.|Hoje: 55 min a 1h40 acordada|Vem das sonecas da Bia nos últimos 7 dias e muda conforme ela cresce.|É uma estimativa. Os sinais de sono da Bia valem mais que o relógio.|', 'janela própria: a folha inteira');
ok(texto(iAge) === '|Quanto tempo Leo costuma ficar acordado/a entre um sono e outro, durante o dia.|Hoje: 1h a 2h acordado/a|Referência para 1 mês (Cleveland Clinic). Faltam 2 dias de sonecas anotadas para vir dos registros do/a Leo.|É uma estimativa. Os sinais de sono do/a Leo valem mais que o relógio.|', 'pela idade, sem sexo anotado: forma com barra');
ok(infoHtml({ ...wAge, valid: 4 }, { name: 'Leo', sex: 'M' }, 2).includes('Referência para 2 meses (Cleveland Clinic). Falta 1 dia de sonecas anotadas para vir dos registros do Leo.'), 'pela idade: Falta 1 dia, no singular');
ok(infoHtml(w7, { name: 'Leo', sex: 'M' }, 2).includes('conforme ele cresce.') && infoHtml(w7, { name: 'Leo', sex: null }, 2).includes('conforme ele/a cresce.'), 'janela própria: ele e ele/a');
// 10. Item 95 (25/11): o "perto da noite" usa a hora de agora. Noite às 19h, acordou 15h40, janela 1h15 a 2h45, soneca 40 min.
const r95 = [75 * MIN, 165 * MIN], N19 = T + 19 * HOUR, A95 = T + 15 * HOUR + 40 * MIN, em = (hh, mm) => T + hh * HOUR + mm * MIN;
const nn = now => nearNight(A95, r95, N19, 40 * MIN, 120 * MIN, now);
ok(nn(em(16, 30)) === null && nn(em(16, 59)) === null && nn(em(17, 0)) === 'soneca' && nn(em(18, 0)) === 'soneca', 'item 132: a frase entra às 17h, faltando 2h');
const n1h = now => nearNight(em(14, 0), r95, N19, HOUR, 120 * MIN, now);
ok(n1h(em(16, 45)) === null && n1h(em(16, 46)) === 'soneca', 'item 95: com soneca de 1h, a conta antiga entra antes das 2h (16h46)');
ok(nn(em(18, 59)) === 'soneca' && nn(em(19, 0)) === 'noite' && nn(em(23, 0)) === 'noite', 'virada da noite: a frase vale até 18h59; das 19h em diante, não');
ok(nearNight(em(13, 0), r95, N19, 40 * MIN, 120 * MIN, em(14, 0)) === null, 'item 95: quem acordou cedo vê a janela normal');
const acordou = (A, now) => nearNight(A, r95, N19, 40 * MIN, 120 * MIN, now);
ok(acordou(em(16, 0), em(18, 59)) === 'direto' && acordou(em(16, 0), em(19, 0)) === 'noite', 'virada da noite: o direto também acaba quando a noite começa');
ok(acordou(em(18, 59), em(18, 59)) === 'direto' && acordou(em(19, 0), em(19, 0)) === 'noite' && acordou(em(22, 5), em(22, 10)) === 'noite' && nearNight(em(22, 5), r95, N19, null) === 'noite', 'virada da noite: acordou já de noite, sem frase');
ok(acordou(em(18, 50), em(24, 30)) === 'noite', 'virada da noite: depois da meia-noite, o "Acordou" de antes da noite segue sem frase');
ok(acordou(em(2, 0), em(2, 10)) === null, 'de madrugada: a janela normal, como antes');
for (const [near, tem] of [['direto', true], ['soneca', true], ['noite', false]]) ok(winText(5 * MIN, r95, 'F', near).includes(NAP_LATE_TEXT) === tem, `frase da faixa no caso ${near}: ${tem ? 'aparece' : 'não aparece'}`);
ok(winText(5 * MIN, r95, 'F', 'noite') === 'Acordada há 5 min', 'noite: só o "Acordada há"');
ok(!winNotice(em(22, 5), { ref: r95, nap: 40 * MIN, mid: 120 * MIN }, { name: 'Ana', sex: 'F' }, nightRule({ night: [{ from: localDate(addDays(T, -30)), start: 19, end: 7 }] })), 'acordou de noite: sem aviso no celular');
// O aviso toca sempre até o começo da janela (a janela começa aos 30 min ou depois): na conta antiga, da soneca
// habitual, contar na hora do aviso não muda nada. As 2h do item 132 contam pela hora do aviso.
let igual = true;
for (let de = 30; de <= 240; de += 5) for (let a = 6 * 60; a < 19 * 60; a += 5) {
  const A = T + a * MIN, r = [de * MIN, (de + 45) * MIN], at = Math.max(A + r[0] - 5 * MIN, A + 30 * MIN);
  if (N19 - at > 2 * HOUR && !!nearNight(A, r, N19, 40 * MIN, null, at) !== !!nearNight(A, r, N19, 40 * MIN, null)) igual = false;
}
ok(igual, 'item 95: contar na hora do aviso não muda quem fica sem aviso');
const dorme = (ini, now) => asleepNearNight(ini, r95, nightRule({ night: [{ from: localDate(addDays(T, -30)), start: 19, end: 7 }] }), now);
ok(!dorme(em(17, 15), em(17, 45)) && dorme(em(17, 15), em(17, 46)) && dorme(em(17, 55), em(18, 59)), 'item 95, dormindo: a frase entra quando falta menos que o começo da janela');
ok(NAP_ASLEEP_TEXT === 'Uma soneca longa agora pode atrapalhar a noite.' && NAP_LATE_TEXT === 'Uma soneca agora pode atrapalhar o sono da noite.', 'textos aprovados do item 95');
ok(!dorme(em(17, 55), em(19, 0)) && !dorme(em(19, 5), em(19, 10)) && !dorme(em(22, 0), em(22, 30)) && !dorme(em(18, 50), em(24, 30)), 'item 95, dormindo: some no começo da noite e não volta');

// Item 133: no sono que começa até 1h antes da noite, sem a frase. O caso de 30/11: dormiu 19h36, noite às 20h.
{
  const r20 = nightRule({ night: [{ from: localDate(addDays(T, -30)), start: 20, end: 6 }] });
  ok(!asleepNearNight(em(19, 36), r95, r20, em(19, 37)), 'item 133: dormiu 19h36, noite às 20h, sem a frase');
  ok(!dorme(em(18, 0), em(18, 30)) && dorme(em(17, 59), em(18, 30)), 'item 133: noite às 19h, de 18h em diante sem a frase');
}

// Item 132 (02/12): faltando 2h ou menos para a noite, a frase, qualquer que seja a soneca habitual.
{
  // O caso de 30/11: noite às 20h, agora 18h06, acordada desde 16h52.
  const N20 = T + 20 * HOUR, r = [60 * MIN, 120 * MIN], A = em(16, 52), agora = em(18, 6);
  for (const nap of [null, 20 * MIN, 30 * MIN]) ok(nearNight(A, r, N20, nap, 90 * MIN, agora) === 'soneca', `item 132: 18h06, noite às 20h, soneca ${nap ? fmtDur(nap) : 'sem dado'}: a frase`);
  ok(winText(agora - A, r, 'F', nearNight(A, r, N20, 30 * MIN, 90 * MIN, agora)).includes(NAP_LATE_TEXT), 'item 132: a frase no lugar da faixa');
  const m = (hh, mm) => nearNight(em(14, 0), r, N20, null, null, em(hh, mm));
  ok(m(17, 59) === null && m(18, 0) === 'soneca' && m(19, 59) === 'soneca' && m(20, 0) === 'noite', 'item 132: entra faltando 2h e sai no começo da noite');
  // O aviso conta pela hora em que tocaria (5 min antes do começo da janela).
  const r20 = nightRule({ night: [{ from: localDate(addDays(T, -30)), start: 20, end: 6 }] }), w = { ref: r, nap: null, mid: null };
  const ana = { name: 'Ana', sex: 'F' };
  ok(!!winNotice(em(17, 4), w, ana, r20) && !winNotice(em(17, 5), w, ana, r20), 'item 132: aviso que tocaria faltando 2h não sai');
}

// Item 143 (07/12): despertar de madrugada, só o "Acordada há"; às 6h a faixa volta, contando desde o despertar.
{
  const r = [85 * MIN, 150 * MIN], w = { ref: r, nap: null, mid: null }, ana = { name: 'Ana', sex: 'F' };
  const D = addDays(T, 1), hm = (hh, mm) => D + hh * HOUR + mm * MIN;
  const nt = (A, now) => nearNight(A, r, nightOf(rule0, A, now), null, null, now);
  ok(nt(hm(1, 52), hm(1, 55)) === 'noite' && nt(hm(1, 52), hm(5, 59)) === 'noite', 'item 143: acordou 01h52, até as 6h só o "Acordada há"');
  ok(nt(hm(1, 52), hm(6, 0)) === null, 'item 143: às 6h a faixa volta, contando desde 01h52');
  ok(nt(hm(5, 40), hm(5, 50)) === 'noite' && nt(hm(5, 40), hm(6, 0)) === null, 'item 143: acordou 5h40, só o tempo até as 6h, depois a faixa');
  ok(nt(hm(23, 0), hm(23, 10)) === 'noite' && nt(hm(23, 0), addDays(D, 1) + HOUR) === 'noite', 'item 143: acordou 23h, segue como noite depois da meia-noite');
  ok(nt(hm(10, 0), hm(10, 30)) === null, 'item 143: de dia, como sempre');
  ok(!winNotice(hm(1, 52), w, ana, rule0), 'item 143: acordou de madrugada, aviso antes das 6h não sai');
  ok(!!winNotice(hm(5, 40), w, ana, rule0), 'item 143: acordou 5h40, aviso às 6h10 sai (a janela voltou)');
}

// Item 119: a janela vale a semana. NOW é segunda, 16/11/2026; o bebê de 2 meses nasceu 65 dias antes.
{
  const R = reviewDay(birth, NOW), range = (a, z, w) => { const out = []; for (let d = a; d <= z; d = addDays(d, 1)) out.push(...dia(d, w)); return out; };
  ok(new Date(R).getDay() === new Date(birth + 'T00:00').getDay() && R <= T && T - R < 7 * 24 * HOUR, 'revisão no dia da semana do nascimento');
  const ate = (lista, t) => lista.filter(s => s[1] <= t);
  const base = range(addDays(R, -20), addDays(R, -1), 90);
  const todos = [...base, ...range(R, addDays(R, 6), 150)].sort((a, b) => a[0] - b[0]);
  const emR = weekWin(base, rule0, birth, R + 12 * HOUR);
  const semana = [0, 1, 2, 3, 4, 5, 6].map(k => weekWin(ate(todos, addDays(R, k) + 20 * HOUR), rule0, birth, addDays(R, k) + 20 * HOUR));
  ok(emR.own && semana.every(w => faixa(w.ref) === faixa(emR.ref)), `a semana inteira com a mesma faixa (${faixa(emR.ref)}), mesmo com janelas novas de 2h30`);
  const virou = weekWin(todos, rule0, birth, addDays(R, 7) + 8 * HOUR);
  ok(faixa(virou.ref) !== faixa(emR.ref), `na revisão seguinte a faixa muda (${faixa(virou.ref)})`);
  // A primeira janela do bebê: o 5º dia anotado cai 2 dias antes da revisão R.
  const ini = addDays(R, -6), quinto = addDays(ini, 4), cinco = range(ini, quinto, 90);
  const noQuinto = weekWin(cinco, rule0, birth, quinto + 20 * HOUR);
  ok(!noQuinto.own && noQuinto.valid === 5, 'no 5º dia ainda a da idade');
  const seguinte = weekWin(cinco, rule0, birth, addDays(quinto, 1) + 8 * HOUR);
  ok(seguinte.own, 'no dia seguinte ao 5º, a janela do bebê');
  const novos = [...cinco, ...range(addDays(ini, 5), addDays(R, 6), 150)].sort((a, b) => a[0] - b[0]);
  const ficou = [0, 3, 6].map(k => weekWin(ate(novos, addDays(R, k) + 20 * HOUR), rule0, birth, addDays(R, k) + 20 * HOUR));
  ok(ficou.every(w => w.own && faixa(w.ref) === faixa(seguinte.ref)), 'a primeira fica na revisão logo depois (pelo menos 7 dias)');
  ok(faixa(weekWin(novos, rule0, birth, addDays(R, 7) + 8 * HOUR).ref) !== faixa(seguinte.ref), 'e muda na revisão seguinte');
  ok(!weekWin([], rule0, null, NOW).ref && !weekWin([], rule0, localDate(T), NOW).own, 'sem nascimento e recém-nascido');

  const idade = { ref: [60 * MIN, 120 * MIN], own: false }, minha = { ref: [75 * MIN, 165 * MIN], own: true }, outra = { ref: [80 * MIN, 170 * MIN], own: true };
  const a = winChange(null, idade), b = winChange(a.save, minha), c = winChange(b.save, minha), d = winChange(c.save, outra);
  ok(a.show === null && b.show === 'primeira' && c.show === null && d.show === 'nova', 'popup: só guarda, parabéns, nada, janela nova');
  const e = winChange(d.save, idade), f = winChange(e.save, minha);
  ok(e.show === 'nova' && f.show === 'nova', 'voltar à idade e ao bebê não repete o parabéns');
  ok(winChange({ r: null, own: false, ever: false }, minha).show === 'primeira' && winChange(null, minha).show === null, 'quem vinha da versão anterior e quem já abre com a janela do bebê');
}

// O aviso no celular alterna as duas frases (29/11).
{
  const H = HOUR, mk = at => ({ at, title: 'A Helena pode estar ficando com sono', body: 'Janela de sono em 5 min.', turn: true, calm: 'Talvez seja bom levar a Helena para um ambiente com menos estímulos.' });
  const um = winTurn(null, 1 * H, mk(2 * H), 1 * H);
  ok(um.notice.title === 'A Helena pode estar ficando com sono' && !um.save.calm, 'vez: o primeiro é o de sempre');
  ok(!winTurn(um.save, 1 * H, mk(2 * H), 1.5 * H).save.calm, 'vez: o mesmo Acordou não passa a vez');
  const dois = winTurn(um.save, 4 * H, mk(5 * H), 4 * H);
  ok(dois.notice.title === 'Janela de sono em 5 min.' && dois.notice.body === 'Talvez seja bom levar a Helena para um ambiente com menos estímulos.', 'vez: depois de tocar, o do ambiente');
  ok(!winTurn(dois.save, 7 * H, mk(8 * H), 7 * H).save.calm, 'vez: e volta ao primeiro');
  const cancelado = winTurn(um.save, 1 * H, false, 1.5 * H);
  ok(cancelado.save.off && !winTurn(cancelado.save, 4 * H, mk(5 * H), 4 * H).save.calm, 'vez: cancelado antes de tocar não conta');
  ok(!winTurn(um.save, 1.5 * H, mk(3 * H), 1.5 * H).save.calm, 'vez: trocado por outro Acordou antes de tocar não conta');
  const piso = { at: 5 * H, title: 'x', body: 'Começou a janela de sono.' };
  ok(winTurn(um.save, 4 * H, piso, 4 * H).notice === piso, 'vez: o aviso do piso não muda');
}

// Despertar no meio da soneca (item 111). Seis dias com janelas de 2h (25% = 30 min: o limite fica em 20 min)
// e sonecas de 1h30 (curta: menos de 1h07).
{
  const at = (k, h, m = 0) => addDays(T, -k) + h * HOUR + m * MIN;
  const base = [6, 5, 4, 3, 2].flatMap(k => [[at(k, 8), at(k, 9, 30)], [at(k, 11, 30), at(k, 13)], [at(k, 15), at(k, 16, 30)]]);
  const run = (a, feeds = []) => joinNaps([...base, ...a], feeds, rule0, NOW).filter(s => s[0] >= addDays(T, -1));
  const par = (gap, len = 30) => [[at(1, 13), at(1, 13, len)], [at(1, 13, len + gap), at(1, 14, 30)]];
  const um = run(par(8));
  ok(um.length === 1 && um[0].asleep === 82 * MIN && um[0].wakes.join() === String(8 * MIN) && um[0][1] === at(1, 14, 30), 'despertar de 8 min: uma soneca de 1h22 com 1 despertar');
  ok(run(par(19)).length === 1 && run(par(20)).length === 2, 'junta abaixo de 20 min, não junta com 20');
  ok(run(par(12), [at(1, 13, 35)]).length === 2, 'mamada num intervalo de 12 min: duas sonecas');
  ok(run(par(8), [at(1, 13, 35)]).length === 1, 'mamada num intervalo de menos de 10 min: junta');
  ok(run(par(8, 70)).length === 2, 'a soneca de antes não foi curta: duas sonecas');
  ok(run([[at(1, 22), at(1, 22, 30)], [at(1, 22, 38), at(2 - 2, 5)]]).length === 2, 'sono da noite não junta');
  const novo = [[at(1, 13), at(1, 13, 30)], [at(1, 13, 42), at(1, 14, 30)]];
  ok(joinNaps(novo, [], rule0, NOW).length === 2, 'sem 5 dias anotados o limite é 10 min');
}

// A última janela do dia (itens 162 e 164). Noite das 19h às 7h; acorda 6h30, quatro sonecas com 1h30 entre elas,
// a última até 16h15, e dorme às 18h45: a última janela é de 2h30.
{
  const rule = nightRule({ night: [{ from: localDate(addDays(T, -60)), start: 19, end: 7 }] });
  const nasc = localDate(addDays(T, -125)), at = (k, h, m = 0) => addDays(T, -k) + h * HOUR + m * MIN;
  const um = (k, bedH, bedM) => [[at(k, 8), at(k, 9)], [at(k, 10, 30), at(k, 11, 30)], [at(k, 13), at(k, 14)], [at(k, 15, 30), at(k, 16, 15)], [at(k, bedH, bedM), at(k - 1, 6, 30)]];
  const hist = (n, h, m) => Array.from({ length: n }, (_, i) => um(n + 7 - i, h, m)).flat();
  const now = at(0, 17), com = hist(21, 18, 45), sem = hist(21, 17, 45);
  const pre = preNight(com, rule, nasc, now);
  ok(pre && faixa(pre) === '2h10–2h55', `última janela: padrão reconhecido (${pre && faixa(pre)})`);
  ok(!preNight(sem, rule, nasc, now), 'última janela igual às outras: sem padrão');
  ok(!preNight(com, rule, localDate(addDays(T, -400)), now), 'última janela: 12 meses ou mais, nada');
  const hoje = [...com, ...um(0, 18, 45).slice(0, 4)], ref = M([70, 115]);
  ok(lastNap(hoje, rule, ref, at(0, 16, 15), now), 'acordou 16h15: é a última soneca');
  ok(!lastNap(hoje, rule, ref, at(0, 11, 30), at(0, 12)), 'acordou 11h30: ainda cabe soneca');
  const w = { ref: M([70, 115]), own: true }, a = winChange(null, w, pre), b = winChange(a.save, w, pre);
  ok(a.show === null && b.show === null && winChange({ r: a.save.r, own: true, ever: true }, w, pre).show === 'antes', 'popup: avisa quando o padrão aparece, uma vez');
  ok(winChange(a.save, w, M([150, 195])).show === 'antes' && winChange(a.save, w, null).show === null, 'popup: avisa quando a última muda; sumiu o padrão, segue a regra de sempre');
  const helena = newWinHtml('antes', { name: 'Helena', sex: 'F' }, w.ref, null, pre);
  ok(helena.includes('A Helena fica mais tempo acordada na última janela do dia') && helena.includes('Outras janelas') && helena.includes('2h10 a 2h55'), 'popup: texto 2');
  ok(newWinHtml('antes', { name: 'Alex', sex: null }, w.ref, null, pre).includes('Alex passa mais tempo sem dormir na última janela do dia'), 'popup: sem sexo anotado');
  // Item 209: a frase do i só aparece para quem tem a última janela diferente, antes e depois da última soneca.
  const frase = 'A última janela do dia costuma ser mais longa que as outras.';
  const own = weekWin(com, rule, nasc, now), lena = { name: 'Helena', sex: 'F' };
  ok(own.own && infoHtml(own, lena, 4, null, !!pre).includes('durante o dia. ' + frase + '</p>'), 'i: com última janela própria, antes da última soneca');
  const depois = infoHtml(own, lena, 4, pre);
  ok(depois.includes(frase) && depois.includes('Vem dos registros dos últimos 14 dias.'), 'i: com última janela própria, depois da última soneca');
  const igual = weekWin(sem, rule, nasc, now);
  ok(igual.own && !infoHtml(igual, lena, 4, null, !!preNight(sem, rule, nasc, now)).includes('mais longa que as outras'), 'i: sem última janela própria, sem a frase');
  const poucos = com.filter(x => x[0] >= at(3, 0)), novo = weekWin(poucos, rule, nasc, now);
  ok(!novo.own && !preNight(poucos, rule, nasc, now) && !infoHtml(novo, lena, 4).includes('mais longa que as outras'), 'i: poucos dias anotados, sem a frase');
  const bb = { name: 'Helena', sex: 'F' }, wake = at(0, 16, 15);
  const n = winNotice(wake, { ref: pre, nap: HOUR, mid: pre.med, pre: true }, bb, rule);
  ok(n && n.at === wake + pre[0] - 5 * MIN, 'aviso: 5 min antes da última janela, mesmo perto da noite');
}

// A soneca da manhã mais longa (item 163). Uma soneca às 9h e outra às 14h, com um tempinho diferente por dia.
{
  const rule = nightRule({ night: [{ from: localDate(addDays(T, -60)), start: 19, end: 7 }] });
  const nasc = localDate(addDays(T, -125)), at = (k, h, m = 0) => addDays(T, -k) + h * HOUR + m * MIN;
  const dias = (n, manha, tarde) => Array.from({ length: n }, (_, i) => n - i).flatMap(k =>
    [[at(k, 9), at(k, 9, manha + (k % 3) * 5)], [at(k, 14), at(k, 14, tarde + (k % 2) * 5)]]);
  const conta = s => morningNap(s, rule, nasc, T + 8 * HOUR);
  const R = reviewDay(nasc, T + 8 * HOUR), folga = Math.round((T - R) / (24 * HOUR));
  const nap = conta(dias(21, 115, 45));
  ok(nap && nap.map(fmtDur).join() === '2h,50 min', `manhã: padrão presente (${nap && nap.map(fmtDur).join(' x ')})`);
  ok(!conta(dias(21, 60, 60)), 'manhã: igual à tarde, sem padrão');
  ok(!conta(dias(21, 45, 115)), 'manhã: tarde mais longa, sem aviso');
  ok(!conta(dias(21, 75, 55)), 'manhã: diferença menor que 30 min');
  ok(!conta(dias(folga + 4, 115, 45)), 'manhã: 4 dias antes da revisão não bastam');
  ok(conta(dias(folga + 5, 115, 45)), 'manhã: com 5 dias já vale');
  ok(!conta(dias(21, 250, 45)), 'manhã: soneca de mais de 4 h não entra');
  ok(!morningNap(dias(21, 115, 45), rule, localDate(addDays(T, -400)), T + 8 * HOUR), 'manhã: 12 meses ou mais, nada');
  const irregular = Array.from({ length: 14 }, (_, i) => 14 - i).flatMap(k => [[at(k, 9), at(k, 9, k % 2 ? 200 : 20)], [at(k, 14), at(k, 14, 70)]]);
  ok(!conta(irregular), 'manhã: diferença que varia demais de um dia para o outro não passa no teste');

  const w = { ref: M([70, 115]), own: true }, nova = { ref: M([80, 130]), own: true };
  const antigo = { r: M([70, 115]), own: true, ever: true, n: null };   // dados salvos pela versão anterior
  ok(winChange(antigo, w).show === null && !winChange(antigo, w).save.am, 'manhã: dados antigos sem padrão, nada muda');
  const a = winChange(antigo, w, null, nap);
  ok(a.show === 'manha' && a.am && a.save.am, 'manhã: dados antigos com o padrão, abre uma vez só para ele');
  const b = winChange(a.save, w, null, nap);
  ok(b.show === null && !b.am && b.save.am, 'manhã: padrão que continua não reabre');
  ok(winChange(a.save, w, null, M([150, 40])).show === null, 'manhã: tempos diferentes não reabrem');
  const sumiu = winChange(b.save, w, null, null);
  ok(sumiu.save.am && winChange(sumiu.save, w, null, nap).show === null, 'manhã: sumiu e voltou, não repete');
  const c = winChange(antigo, nova, null, nap);
  ok(c.show === 'nova' && c.am, 'manhã: com janela nova, a frase entra no mesmo popup');
  const d = winChange(b.save, nova, null, nap);
  ok(d.show === 'nova' && !d.am, 'manhã: janela nova depois, sem repetir a frase');
  ok(winChange(null, w, null, nap).show === 'manha' && winChange(null, w).show === null, 'manhã: celular sem nada guardado');
  ok(winChange({ r: null, own: false, ever: false }, w, null, nap).show === 'primeira', 'manhã: primeira janela e padrão juntos');

  const bb = { name: 'Helena', sex: 'F' }, frase = 'De manhã, a soneca da Helena costuma ser mais longa: 2h, contra 50 min à tarde.';
  const limpa = h => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
  ok(limpa(newWinHtml('manha', bb, w.ref, null, null, nap)) === `|${frase}|Entendi|`, 'manhã: popup só da soneca, texto aprovado');
  ok(newWinHtml('nova', bb, nova.ref, w.ref, null, nap).includes(frase), 'manhã: frase na janela nova');
  ok(newWinHtml('antes', bb, w.ref, null, M([130, 175]), nap).includes(frase), 'manhã: frase na última janela');
  ok(!newWinHtml('nova', bb, nova.ref, w.ref, null).includes('De manhã'), 'manhã: sem padrão, sem frase');
  ok(newWinHtml('manha', { name: 'Caio', sex: 'M' }, w.ref, null, null, nap).includes('a soneca do Caio'), 'manhã: masculino');
  ok(newWinHtml('manha', { name: 'Alex', sex: null }, w.ref, null, null, nap).includes('a soneca do/a Alex'), 'manhã: sem sexo anotado');
}
