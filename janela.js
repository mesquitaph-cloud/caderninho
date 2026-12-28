// Janela de sono (item 60; 1ª etapa, prévia aprovada em 13/11: https://claude.ai/artifact/RYPyjm5Z4ARWtnvXJrmffU;
// 2ª etapa, a janela do próprio bebê e o contador de dias do item 73, prévia 13 aprovada em 16/11:
// https://claude.ai/artifact/3q6Hzf8QKppDALfn8DBthA).
// Com o bebê acordado, o cartão do bebê mostra há quanto tempo e, até 12 meses, a faixa da referência da
// idade em duração (nunca hora no relógio). Sem estado: o app.js passa a hora do "Acordou", o nascimento
// e menina ou menino. Os textos foram aprovados palavra por palavra pelo Patrick em 13/11.
import { MIN, HOUR, pad, startOfDay, addDays, esc } from './util.js';
import { NIGHT_START, NIGHT_END, napsOf } from './noite.js';

// Tempo acordado entre um sono e outro, por idade, da Cleveland Clinic ("Wake Windows by Age",
// https://health.clevelandclinic.org/wake-windows-by-age, 25/04/2024, conferido em 13/11/2026), em
// minutos. Cada linha vale até o mês da frente (sem incluir). 4 a 5 meses não está na fonte: média das
// vizinhas (3 a 4 meses e 5 a 7 meses), decisão do Patrick em 13/11. De 12 meses em diante, sem faixa:
// só o contador (a fonte vai até 12 meses; o Patrick decidiu o mesmo até 18 meses e depois).
export const REF = [[1, 30, 60], [3, 60, 120], [4, 75, 150], [5, 100, 195], [7, 120, 240], [10, 150, 270], [12, 180, 360]];

// Meses completos no dia de "now" (como o ageText do util.js). Sem nascimento ou nascimento depois de hoje: null.
export function monthsOld(birth, now) {
  if (!birth) return null;
  const b = new Date(birth + 'T00:00'), n = new Date(now);
  if (n.getTime() < b.getTime()) return null;
  let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
  if (n.getDate() < b.getDate()) m--;
  return Math.max(0, m);
}
// A faixa da idade em ms, [de, até], ou null (sem nascimento, ou 12 meses ou mais).
export function wakeRef(birth, now) {
  const m = monthsOld(birth, now); if (m === null) return null;
  const r = REF.find(x => m < x[0]);
  return r ? [r[1] * MIN, r[2] * MIN] : null;
}

// "45 min", "1h", "1h20": como nos textos aprovados (sem o "1h00" do dur do util.js).
export function fmtDur(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : '');
}

// As palavras que mudam com menina ou menino; sem anotar, a forma com barra (Patrick, 13/11 e 16/11).
export function forms(sex) {
  return sex === 'F' ? { ac: 'acordada', cans: 'cansada', art: 'A ', da: 'da', dela: 'dela', propria: 'própria' }
       : sex === 'M' ? { ac: 'acordado', cans: 'cansado', art: 'O ', da: 'do', dela: 'dele', propria: 'próprio' }
       : { ac: 'acordado/a', cans: 'cansado/a', art: '', da: 'do/a', dela: 'dele/a', propria: 'próprio/a' };
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// O momento da janela: antes dela, dentro, nos 15 min do fim, ou depois.
const LAST = 15 * MIN;
export function winPhase(awake, ref) {
  return awake < ref[0] ? 'antes' : awake < ref[1] - LAST ? 'dentro' : awake <= ref[1] ? 'fim' : 'depois';
}

// A frase da faixa (9.1 a 9.4 e 9.6). Devolve HTML: a segunda parte vai em negrito leve.
// near (perto da noite, nearNight): 'direto' e 'soneca' trocam a faixa pela mesma frase; 'noite' (a noite já
// começou) mostra só o "Acordada há" (item 95, 25/11).
export const NAP_LATE_TEXT = 'Uma soneca agora pode atrapalhar o sono da noite.';
export function winText(awake, ref, sex, near) {
  const f = forms(sex), head = cap(f.ac) + ' há ' + fmtDur(awake);
  if (!ref || near === 'noite') return head;
  if (near) return head + '<span class="hwn">' + NAP_LATE_TEXT + '</span>';
  const ph = winPhase(awake, ref);
  const tail = ph === 'antes' ? 'Janela de sono em <b>' + fmtDur(ref[0] - awake) + '</b>'
    : ph === 'dentro' ? '<b>Pode estar com sono</b>'
    : ph === 'fim' ? '<b>Pode estar com bastante sono</b>'
    : '<b>Pode estar ficando ' + f.cans + '</b>';
  return head + ' · ' + tail;
}

// A régua pequena (9.5): a faixa (do bebê ou da idade), o ponto de agora e só os números nas marcas.
// O ponto para 8 px antes do fim: inteiro dentro da tela, sem alargar a página (item 226).
export function rulerHtml(awake, ref) {
  const max = ref[1] * 1.5, pc = x => (Math.min(x, max) / max * 100).toFixed(1);
  const a = pc(ref[0]), z = pc(ref[1]);
  return `<span class="ruler" aria-hidden="true"><i class="trk"></i><i class="rng" style="left:${a}%;width:${(z - a).toFixed(1)}%"></i>`
    + `<i class="now" style="left:min(${pc(awake)}%, calc(100% - 8px))"></i>`
    + `<span class="tk" style="left:${a}%">${fmtDur(ref[0])}</span><span class="tk" style="left:${z}%">${fmtDur(ref[1])}</span></span>`;
}

/* ---------- a janela do próprio bebê (2ª etapa, decidida em 16/11) ---------- */
// O dia do bebê vai do fim ao começo da noite que vale na data (babies.night, item 65; sem horário
// anotado, 18h às 6h). rule é o nightRule do noite.js; d, o início do dia (ms).
export function dayBounds(rule, d) {
  const c = rule(d) || { start: NIGHT_START, end: NIGHT_END }, p = rule(addDays(d, -1)) || { end: NIGHT_END };
  return { day0: d + p.end * HOUR, night: d + c.start * HOUR };
}
// As sonecas de dia do dia d, com o sono de antes (sleeps: sonos [início, fim] terminados, em ordem).
// Soneca: começa depois do fim da noite de antes e termina até o começo da noite (o sono que passa do
// começo conta inteiro como noite, como no noite.js).
function napsWithPrev(sleeps, rule, d) {
  const { day0, night } = dayBounds(rule, d), out = [];
  for (let i = 0; i < sleeps.length; i++) {
    const [x, y] = sleeps[i];
    if (x >= day0 && x < night && y <= night) out.push({ nap: sleeps[i], prev: i ? sleeps[i - 1] : null, day0 });
  }
  return out;
}
// Despertar curto (decisão do Patrick em 16/11, depois da simulação com dados reais): acordar por menos de
// 15 min e voltar a dormir é interrupção do sono, não janela. Só para a conta da janela: os sonos com um
// despertar curto entre eles viram um só, do primeiro "Dormiu" ao último "Acordou" (em cadeia). Os totais
// de sono, o Diário, as Tendências e o relatório seguem com os sonos como foram anotados.
export const WAKE_SHORT = 15 * MIN;
export function mergeShort(sleeps) {
  const out = [];
  for (const [x, y] of sleeps) {
    const p = out[out.length - 1];
    if (p && x - p[1] < WAKE_SHORT) p[1] = Math.max(p[1], y);
    else out.push([x, y]);
  }
  return out;
}
// O despertar no meio da soneca (item 111, aprovado em 09/12): duas sonecas de dia viram uma só quando
// (a) o tempo acordado é menor que 25% da janela do bebê, entre 10 e 20 min (10 min sem 5 dias anotados),
// (b) não houve mamada no intervalo, salvo se ele foi menor que 10 min, e (c) a soneca de antes durou menos
// de 75% da soneca típica (mediana dos últimos 14 dias). Devolve os mesmos sonos [início, fim]; cada um
// leva .asleep (o tempo dormindo, sem o acordado) e .wakes (cada despertar, em ms). A noite não muda.
export const GAP_MIN = 10 * MIN, GAP_MAX = 20 * MIN, GAP_SHARE = .25, SHORT_NAP = .75;
export function joinNaps(sleeps, feeds, rule, now) {
  const today = startOfDay(now), short = mergeShort(sleeps);
  const per = Array.from({ length: 14 }, (_, k) => dayWindows(short, rule, addDays(today, -k)));
  const count = n => per.slice(0, n).filter(x => x.length).length;
  const days = count(7) >= NEED_DAYS ? 7 : count(14) >= NEED_DAYS ? 14 : 0;
  const gapMax = days ? Math.min(GAP_MAX, Math.max(GAP_MIN, pct(per.slice(0, days).flat(), .5) * GAP_SHARE)) : GAP_MIN;
  const lens = Array.from({ length: 14 }, (_, k) => napsOf(sleeps, rule, addDays(today, -k))).flat().map(([x, y]) => y - x);
  const typical = lens.length ? pct(lens, .5) : 0;
  const isNap = s => napsOf([s], rule, startOfDay(s[0])).length > 0;
  const out = [];
  for (const s of sleeps) {
    const [x, y] = s, p = out.at(-1), gap = p ? x - p[1] : 0;
    if (p && gap > 0 && gap < gapMax && p.asleep < SHORT_NAP * typical && isNap(p) && isNap(s)
      && startOfDay(p[0]) === startOfDay(x) && (gap < GAP_MIN || !feeds.some(t => t >= p[1] && t <= x))) {
      p[1] = y; p.asleep += y - x; p.wakes.push(gap);
    } else out.push(Object.assign([x, y], { asleep: y - x, wakes: [] }));
  }
  return out;
}
// As janelas que contam no dia d, em ms: do "Acordou" de dia (o fim do sono de antes, depois do fim da
// noite) até o "Dormiu" de uma soneca de dia, de 15 min (WAKE_SHORT) a 6 h. A que termina no sono da noite
// fica fora. sleeps já com os despertares curtos juntados (mergeShort).
export const WIN_MIN = WAKE_SHORT, WIN_MAX = 6 * HOUR;
export function dayWindows(sleeps, rule, d) {
  const out = [];
  for (const { nap, prev, day0 } of napsWithPrev(sleeps, rule, d)) {
    if (!prev || prev[1] < day0) continue;
    const w = nap[0] - prev[1];
    if (w >= WIN_MIN && w <= WIN_MAX) out.push(w);
  }
  return out;
}
// Percentil com interpolação linear (P25 = 0,25), sobre uma lista de números.
export function pct(list, p) {
  const s = [...list].sort((a, b) => a - b), i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}
const r5 = m => Math.round(m / 5) * 5;
// A faixa do bebê a partir das janelas (ms): centro na mediana; largura do P25 ao P75, de 45 min a 1h30,
// centrada na mediana; nunca começa antes de 30 min (se cair antes, começa aos 30 com a mesma largura);
// começo e fim arredondados de 5 em 5 min. Devolve [de, até] em ms, com a mediana (sem arredondar, em ms)
// em .med, para a regra perto da noite.
export function ownWindow(ws) {
  const m = ws.map(x => x / MIN), med = pct(m, .5);
  const w = Math.min(Math.max(pct(m, .75) - pct(m, .25), 45), 90);
  let s = med - w / 2, e = med + w / 2;
  if (s < 30) { s = 30; e = 30 + w; }
  const r = [r5(s) * MIN, r5(e) * MIN];
  r.med = med * MIN;
  return r;
}
// A janela que o app usa para o bebê agora. Dados: os últimos 7 dias (hoje e os 6 de antes), se houver 5
// ou mais dias com soneca de dia que conta; senão, os últimos 14 com 5 ou mais; senão, a faixa da idade.
// Só até 12 meses (de 12 meses em diante e sem nascimento, só o contador, como na 1ª etapa).
// Devolve { ref, own, days, n, valid, nap, mid }: n = quantas janelas entraram na conta (o quadro Hoje do
// botão i, item 74); valid = dias que valem nos últimos 14 (contador do item 73);
// nap = soneca típica para a regra perto da noite (mediana das sonecas que começam a partir das 15h, se
// houver 5 ou mais, senão de todas, no máximo 1 h; null sem sonecas); mid = o centro da janela para o
// "direto até a noite" de 3 meses em diante (a mediana do bebê, ou o meio da faixa da idade; null abaixo
// de 3 meses). Os sonos entram com os despertares curtos juntados (mergeShort).
export const NEED_DAYS = 5, MID_MONTHS = 3;
export function babyWin(sleeps, rule, birth, now, ageAt = now, feeds = []) {
  const age = wakeRef(birth, ageAt);
  if (!age) return { ref: null, own: false, days: 0, n: 0, valid: 0, nap: null, mid: null };
  sleeps = mergeShort(joinNaps(sleeps, feeds, rule, now));
  const today = startOfDay(now), per = [];
  for (let k = 0; k < 14; k++) per.push(dayWindows(sleeps, rule, addDays(today, -k)));
  const count = n => per.slice(0, n).filter(x => x.length).length;
  const valid = count(14), days = count(7) >= NEED_DAYS ? 7 : valid >= NEED_DAYS ? 14 : 0;
  const ws = days ? per.slice(0, days).flat() : [];
  const naps = [];
  for (let k = 0; k < (days || 14); k++) for (const { nap } of napsWithPrev(sleeps, rule, addDays(today, -k))) naps.push(nap);
  const late = naps.filter(([x]) => new Date(x).getHours() >= 15);
  const use = late.length >= 5 ? late : naps;
  const nap = use.length ? Math.min(pct(use.map(([x, y]) => y - x), .5), HOUR) : null;
  const ref = days ? ownWindow(ws) : age;
  const mid = monthsOld(birth, ageAt) < MID_MONTHS ? null : days ? ref.med : (age[0] + age[1]) / 2;
  return { ref, own: !!days, days, n: ws.length, valid, nap, mid };
}
/* ---------- a janela vale a semana inteira (item 119, aprovado em 29/11) ---------- */
// Revista uma vez por semana, no dia da semana em que o bebê nasceu, só com os dias completos de antes. A
// primeira janela do próprio bebê (ou a volta a ela, se na revisão passada era a da idade) entra no dia
// seguinte ao 5º dia anotado, sem esperar a revisão, e fica pelo menos 7 dias: a conta daquele dia vale até a
// segunda revisão depois da anterior. Nada é guardado: sai dos registros, igual em todos os celulares da
// família. Corrigir um registro antigo refaz a conta. Perto da noite segue pela hora (nearNight).
// A conta feita na virada para o dia d: os sonos já terminados e a idade em d.
const winAt = (sleeps, rule, birth, d, feeds) => babyWin(sleeps.filter(s => s[1] <= d), rule, birth, addDays(d, -1), d, feeds);
// O dia da última revisão até hoje.
export function reviewDay(birth, now) {
  const today = startOfDay(now);
  return addDays(today, -((new Date(today).getDay() - new Date(birth + 'T00:00').getDay() + 7) % 7));
}
// Como o babyWin, mas parado na semana. valid (o contador do item 73) continua sendo o de agora.
export function weekWin(sleeps, rule, birth, now, feeds = []) {
  const live = babyWin(sleeps, rule, birth, now, now, feeds);
  if (!birth) return live;
  const today = startOfDay(now), last = reviewDay(birth, now), prev = addDays(last, -7);
  let w = null;
  if (!winAt(sleeps, rule, birth, prev, feeds).own) {
    for (let d = addDays(prev, 1); d <= today && !w; d = addDays(d, 1)) {
      const x = winAt(sleeps, rule, birth, d, feeds);
      if (x.own) w = x;
    }
  }
  return { ...(w || winAt(sleeps, rule, birth, last, feeds)), valid: live.valid };
}

/* ---------- a última janela do dia (itens 162 e 164; prévia v03 e textos aprovados em 17/12:
   https://claude.ai/artifact/HBS2L8nNLWrFv4zhna7P1v) ---------- */
// O padrão (item 162): nos 14 dias antes da revisão da semana, em 5 ou mais dias, a janela que termina na
// hora de dormir foi 30 min ou mais maior que a média das outras do dia (teste t bilateral, p < 0,05).
const PRE_DAYS = 14, PRE_MIN_DIFF = 30 * MIN;
const T_CRIT = { 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228, 11: 2.201, 12: 2.179, 13: 2.160 };
const avg = xs => xs.reduce((s, x) => s + x, 0) / xs.length;
function holds(diffs) {
  const n = diffs.length; if (n < NEED_DAYS) return false;
  const m = avg(diffs); if (m < PRE_MIN_DIFF) return false;
  const sd = Math.sqrt(diffs.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1));
  return !sd || m / (sd / Math.sqrt(n)) > T_CRIT[n - 1];
}
// A hora de dormir do dia d (o primeiro sono que entra na noite) e a janela que terminou nela.
function bedOf(sleeps, rule, d) {
  const { day0, night } = dayBounds(rule, d), next = dayBounds(rule, addDays(d, 1)).day0;
  const i = sleeps.findIndex(([x, y]) => x >= day0 && x < next && y > night);
  if (i < 0) return null;
  const prev = sleeps[i - 1], w = prev && prev[1] >= day0 ? sleeps[i][0] - prev[1] : 0;
  return { at: sleeps[i][0] - d, last: w >= WIN_MIN && w <= WIN_MAX ? w : null };
}
// A janela antes da noite que vale nesta semana ([de, até]), ou null: revista no mesmo dia da janela do dia.
export function preNight(sleeps, rule, birth, now, feeds = []) {
  if (!wakeRef(birth, now)) return null;
  const d = reviewDay(birth, now);
  const s = mergeShort(joinNaps(sleeps.filter(x => x[1] <= d), feeds, rule, d));
  const diffs = [], lasts = [];
  for (let k = 1; k <= PRE_DAYS; k++) {
    const day = addDays(d, -k), bed = bedOf(s, rule, day), ws = dayWindows(s, rule, day);
    if (bed?.last && ws.length) { diffs.push(bed.last - avg(ws)); lasts.push(bed.last); }
  }
  return holds(diffs) ? ownWindow(lasts) : null;
}
// A soneca da manhã mais longa (item 163; texto aprovado em 17/12): nos 14 dias antes da revisão da semana, em 5
// ou mais dias com soneca de manhã (começa antes das 12h) e de tarde, de até 4 h, a média da manhã passou a da
// tarde em 30 min ou mais (holds, por dia). Só conta esse sentido e só avisa: a janela não muda. Devolve
// [manhã, tarde] em ms, de 5 em 5 min, ou null. Conta o tempo dormindo, como nas Tendências (joinNaps).
const AM_NAP_MAX = 4 * HOUR;
export function morningNap(sleeps, rule, birth, now, feeds = []) {
  if (!wakeRef(birth, now)) return null;
  const d = reviewDay(birth, now), s = joinNaps(sleeps.filter(x => x[1] <= d), feeds, rule, d);
  const am = [], pm = [];
  for (let k = 1; k <= PRE_DAYS; k++) {
    const naps = napsOf(s, rule, addDays(d, -k)).filter(([x, y]) => y - x <= AM_NAP_MAX);
    const [morn, after] = [true, false].map(m => naps.filter(([x]) => (new Date(x).getHours() < 12) === m).map(n => n.asleep));
    if (morn.length && after.length) { am.push(avg(morn)); pm.push(avg(after)); }
  }
  return holds(am.map((x, i) => x - pm[i])) ? [am, pm].map(l => r5(avg(l) / MIN) * MIN) : null;
}
// Acordou da última soneca do dia (item 164, passo 1): não cabe outra antes da hora de dormir de costume
// (hora + janela do dia + soneca típica + janela do dia passa da mediana dos 14 dias).
export function lastNap(sleeps, rule, ref, wake, now, feeds = []) {
  const today = startOfDay(now);
  const s = mergeShort(joinNaps(sleeps, feeds, rule, now));
  if (!napsOf(s, rule, today).some(x => x[1] === wake)) return false;
  const beds = [], lens = [];
  for (let k = 1; k <= PRE_DAYS; k++) {
    const day = addDays(today, -k), bed = bedOf(s, rule, day);
    if (bed) beds.push(bed.at);
    lens.push(...napsOf(s, rule, day).map(([a, z]) => z - a));
  }
  if (!beds.length || !lens.length) return false;
  const one = ref.med ?? (ref[0] + ref[1]) / 2;
  return wake + one + pct(lens, .5) + one > today + pct(beds, .5);
}

// Perto da noite (A = hora do "Acordou", N = começo da noite daquele dia, nap = soneca típica, mid = o
// centro do babyWin, now = a hora de agora; sem ela, vale a do "Acordou"). Três entradas: 'direto' se dá para
// ir até a noite dentro da janela (N − A ≤ até; de 3 meses em diante, até o maior entre o fim da janela e
// 1,5 × o centro, decisão de 16/11); 'soneca' se faltam 2h ou menos para a noite, qualquer que seja a soneca
// habitual (item 132, 02/12), ou se uma soneca agora, nunca antes do começo da janela, acabaria a menos de `de`
// da noite (N − (max(now, A + de) + nap) < de; item 95, 25/11). Nos dois casos a frase aparece com o passar da
// hora. Em todos os casos a frase toma o lugar da faixa, sem aviso no celular, e só antes de a noite
// começar: de N em diante vira 'noite' (só o "Acordada há"). null no resto do dia.
const NAP_LAST = 2 * HOUR;
export function nearNight(A, ref, N, nap, mid = null, now = A) {
  if (!ref) return null;
  const near = N - A <= (mid == null ? ref[1] : Math.max(ref[1], 1.5 * mid)) ? 'direto'
    : N - now <= NAP_LAST || (nap != null && N - (Math.max(now, A + ref[0]) + nap) < ref[0]) ? 'soneca' : null;
  return near && now >= N ? 'noite' : near;
}
// Soneca em andamento perto do começo da noite (item 95, texto e gatilho aprovados em 25/11), no pé da faixa
// "Dormindo há": começou de dia, e falta menos que `de` para a noite, que ainda não chegou (0 < N − now < de).
// O sono que começou até 1h antes da noite pode já ser o da noite: sem a frase (item 133, 01/12). Só a frase
// muda; nas somas, ele segue soneca se terminar antes de a noite começar.
export const NAP_ASLEEP_TEXT = 'Uma soneca longa agora pode atrapalhar a noite.';
const NIGHT_LEAD = HOUR;
export function asleepNearNight(start, ref, rule, now) {
  if (!ref) return false;
  const { day0, night } = dayBounds(rule, startOfDay(start));
  return start >= day0 && start < night - NIGHT_LEAD && now < night && night - now < ref[0];
}
// O começo da noite que vale para quem acordou em `wake`, olhando a hora `now` (item 143, 07/12): quem acordou
// antes do fim da noite (de madrugada) está dentro da noite de ontem, que já começou: só o "Acordada há". Quando
// a noite acaba (6h pela regra do bebê), a faixa volta, contando desde o despertar, com a noite de hoje. Quem
// acordou depois disso fica com a noite do dia em que acordou.
export function nightOf(rule, wake, now = wake) {
  const b = dayBounds(rule, startOfDay(now));
  if (wake < b.day0) return now < b.day0 ? dayBounds(rule, addDays(startOfDay(now), -1)).night : b.night;
  return dayBounds(rule, startOfDay(wake)).night;
}

// O aviso no celular (16/11): um por soneca, 5 min antes do começo da janela, nunca antes de 30 min
// acordado (aí chega aos 30, com a frase do começo), só durante o dia do bebê, e nunca perto da noite.
// wake: a hora do "Acordou" (ms); w: o babyWin; rule: o nightRule. Devolve { at, title, body } ou null.
export const NOTICE_BEFORE = 5 * MIN, NOTICE_FLOOR = 30 * MIN;
export function winNotice(wake, w, baby, rule) {
  const ref = w?.ref; if (!ref) return null;
  const at0 = wake + ref[0] - NOTICE_BEFORE, floor = at0 < wake + NOTICE_FLOOR, at = floor ? wake + NOTICE_FLOOR : at0;
  // Item 95: a conta vale para a hora em que o aviso tocaria.
  if (!w.pre && nearNight(wake, ref, nightOf(rule, wake, at), w.nap, w.mid, at)) return null;
  const { day0, night } = dayBounds(rule, startOfDay(at));
  if (at < day0 || at >= night) return null;
  const f = forms(baby.sex);
  // turn: este aviso entra na vez de duas frases (winTurn); calm é a segunda. O do piso não entra.
  return floor ? { at, title: f.art + baby.name + ' pode estar com sono', body: 'Começou a janela de sono.' }
               : { at, title: f.art + baby.name + ' pode estar ficando com sono', body: 'Janela de sono em 5 min.', turn: true,
                   calm: 'Talvez seja bom levar ' + f.art.toLowerCase() + baby.name + ' para um ambiente com menos estímulos.' };
}
// O aviso alterna as duas frases, uma de cada vez (Patrick, 29/11). A segunda é longa para o título, que o
// celular corta numa linha: vai no texto, e "Janela de sono em 5 min." sobe para o título. v é o que o celular
// guarda por bebê, { wake, at, calm, off }: o último aviso marcado. A vez só passa quando ele chegou a tocar
// (off = saiu antes da hora, por um "Dormiu" ou outro "Acordou"). n: o winNotice de agora, ou falso.
export function winTurn(v, wake, n, now) {
  if (v && !v.off && v.at > now && (!n || v.wake !== wake)) v = { ...v, off: true };
  if (!n || !n.turn) return { notice: n || null, save: v };
  const calm = !v ? false : v.wake === wake || v.off ? v.calm : !v.calm;
  return { notice: calm ? { ...n, title: n.body, body: n.calm } : n, save: { wake, at: n.at, calm, off: false } };
}

/* ---------- textos da 2ª etapa (aprovados palavra por palavra em 16/11) ---------- */
// Contador do item 73, antes dos 5 dias: 5 bolinhas (os dias que valem nos últimos 14) e a frase.
export function counterHtml(valid, baby) {
  const f = forms(baby.sex), n = Math.max(1, NEED_DAYS - valid), on = Math.min(valid, NEED_DAYS);
  const dots = Array.from({ length: NEED_DAYS }, (_, i) => `<i${i < on ? ' class="on"' : ''}></i>`).join('');
  const txt = (n === 1 ? 'Falta 1 dia' : 'Faltam ' + n + ' dias') + ' de sonecas anotadas para a janela vir dos registros ' + f.da + ' ' + baby.name + '.';
  return `<span class="hwc"><span class="wdots" aria-hidden="true">${dots}</span><span>${txt}</span></span>`;
}
// Aviso de novidade (uma vez por pessoa) e mensagem da troca de faixa (uma vez, ao passar da idade).
export const novTitle = b => 'Novidade: a janela de sono ' + forms(b.sex).da + ' ' + b.name;
export function novText(b, own) {
  const f = forms(b.sex);
  return (own ? 'Agora o Soneca mostra a janela de sono a partir dos registros ' + f.da + ' ' + f.propria + ' ' + b.name + '.'
              : 'Agora o Soneca vai passar a mostrar a janela de sono a partir dos registros ' + f.da + ' ' + b.name + ' quando houver 5 dias de sono anotados.')
    + ' Para desligar, vá em Time\u00a0&\u00a0Tarefas > Rotina de sono.';
}
export const NOV_ASK = 'Avisar no celular quando a janela de sono estiver chegando?';

/* ---------- o aviso de janela nova (item 119, textos aprovados em 29/11) ---------- */
const range = r => fmtDur(r[0]) + ' a ' + fmtDur(r[1]);
// O celular guarda por bebê só a última janela mostrada: { r: [de, até], own, ever, n: antes da noite, am }. Devolve
// { show: 'primeira' | 'nova' | 'antes' | 'manha' | null, save, am }. Sem nada guardado, a janela só é guardada (não
// há "antes" para comparar). pre: a janela antes da noite (preNight), ou null. nap: o morningNap, ou null.
// A soneca da manhã (item 163) é contada uma vez só por bebê neste celular (save.am): não volta se o padrão sumir
// e reaparecer, nem quando os tempos mudam. am: true quando a frase entra neste popup; 'manha' é o popup só dela.
export function winChange(seen, w, pre = null, nap = null) {
  const own = !!w.own, save = { r: [w.ref[0], w.ref[1]], own, ever: own || !!seen?.ever, n: pre && [pre[0], pre[1]] };
  const am = !!nap && !seen?.am;
  if (nap || seen?.am) save.am = true;
  const moved = seen?.r && (seen.r[0] !== w.ref[0] || seen.r[1] !== w.ref[1]);
  const show = !seen ? null
    : pre && (!seen.n || seen.n[0] !== pre[0] || seen.n[1] !== pre[1] || seen.r?.[0] !== w.ref[0] || seen.r?.[1] !== w.ref[1]) ? 'antes'
    : own && !seen.ever ? 'primeira'
    : moved ? 'nova' : null;
  return { show: show || (am ? 'manha' : null), save, am };
}
// O meio do popup. before: a faixa mostrada antes ([de, até]), só na janela recalculada. nap: os tempos do
// morningNap quando a frase é novidade (item 163), ou null.
export function newWinHtml(kind, baby, ref, before, pre, nap = null) {
  const f = forms(baby.sex), nm = esc(baby.name), first = kind === 'primeira';
  const am = nap ? `De manhã, a soneca ${f.da} ${nm} costuma ser mais longa: ${fmtDur(nap[0])}, contra ${fmtDur(nap[1])} à tarde.` : '';
  const tail = (am && `<p class="jwam">${am}</p>`) + '<button class="save" data-jw="ok">Entendi</button>';
  if (kind === 'manha') return `<h3 id="jwT">${am}</h3><button class="save" data-jw="ok">Entendi</button>`;
  if (kind === 'antes') {   // texto 2, aprovado em 17/12
    const card = (label, r) => `<div class="jwnum two"><span>${label}</span><b>${range(r)}</b></div>`;
    const more = baby.sex ? `${f.art}${nm} fica mais tempo ${f.ac}` : `${nm} passa mais tempo sem dormir`;
    return `<div class="jwtop"><h3 id="jwT">${more} na última janela do dia</h3><button class="tri" data-jw="i" aria-label="${WHEN_TITLE}">i</button></div>`
      + card('Outras janelas', ref) + card('Última janela do dia', pre)
      + '<p class="jwwhy">Vem dos registros dos últimos 14 dias.</p>'
      + tail;
  }
  const title = first ? `Parabéns, com os registros de sono ${f.da} ${nm}, agora o Soneca conseguiu calcular a janela de sono ${f.dela}.`
    : `Nova janela de sono ${f.da} ${nm}`;
  return `<div class="jwtop"><h3 id="jwT">${title}</h3><button class="tri" data-jw="i" aria-label="${WHEN_TITLE}">i</button></div>`
    + (first ? '' : '<span class="jwlbl">Agora:</span>')
    + `<div class="jwnum${first ? '' : ' after'}"><b>${range(ref)}</b><span>${f.ac}</span></div>`
    + (!first && before ? `<p>Antes: ${range(before)}.</p>` : '')
    + tail;
}
export const WHEN_TITLE = 'Quando a janela muda?';
export function whenHtml(baby) {
  const f = forms(baby.sex), a = f.art.toLowerCase() + esc(baby.name);
  return `<p>A janela de sono é o tempo que ${a} costuma ficar ${f.ac} entre um sono e outro, durante o dia.</p>`
    + '<p>O Soneca revê a janela uma vez por semana, com as sonecas anotadas nos últimos 7 dias.</p>';
}

/* ---------- o botão i da faixa (item 74; texto curto, item 101, aprovado palavra por palavra em 30/11) ---------- */
// Prévia: https://claude.ai/artifact/HBS2L8nNLWrFv4zhna7P1v (seção "i curto"). bw: o weekWin; baby:
// { name, sex }; months: a idade em meses (monthsOld). Devolve o HTML do meio da folha; o título, o
// interruptor e o "Entendi" ficam com o app.js.
// last (item 209): o app já reconheceu a última janela do dia diferente das outras (preNight); só então a folha
// explica a mudança, antes e depois da última soneca. Sem o padrão a janela não muda, e a frase não entra.
export const INFO_TITLE = 'Janela de sono';
export function infoHtml(bw, baby, months, pre = null, last = !!pre) {
  const f = forms(baby.sex), nm = esc(baby.name), a = f.art.toLowerCase() + nm, da = f.da + ' ' + nm;
  const n = Math.max(1, NEED_DAYS - bw.valid), idade = months === 1 ? '1 mês' : months + ' meses';
  const ref = pre || bw.ref;
  const nota = pre ? 'Vem dos registros dos últimos 14 dias.'
    : bw.own ? `Vem das sonecas ${da} nos últimos 7 dias e muda conforme ${f.dela.slice(1)} cresce.`
    : `Referência para ${idade} (Cleveland Clinic). ` + (n === 1 ? 'Falta 1 dia' : 'Faltam ' + n + ' dias') + ` de sonecas anotadas para vir dos registros ${da}.`;
  return `<p>Quanto tempo ${a} costuma ficar ${f.ac} entre um sono e outro, durante o dia.`
    + (last ? ` A última janela do dia costuma ser mais longa que as outras.` : '') + '</p>'
    + `<div class="wtoday"><b>Hoje: ${fmtDur(ref[0])} a ${fmtDur(ref[1])} ${f.ac}</b><span class="wsm">${nota}</span></div>`
    + `<p>É uma estimativa. Os sinais de sono ${da} valem mais que o relógio.</p>`;
}

// Um "Acordou" de mais de 12 horas atrás não vira contador: faltou anotar um sono.
export const WAKE_MAX = 12 * HOUR;
