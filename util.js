// Utilidades sem estado: ícones, datas, textos e rótulos dos registros.

const P = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
export const ICON = {
  feed: `<svg viewBox="0 0 24 24" ${P}><path d="M9 3h6M10.5 3v3M13.5 3v3"/><path d="M9.5 6h5a1.5 1.5 0 0 1 1.5 1.5V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7.5A1.5 1.5 0 0 1 9.5 6z"/><path d="M8 12h3M8 15.5h3"/></svg>`,
  sleep: `<svg viewBox="0 0 24 24" ${P}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`,
  // Mulher amamentando, só no traço (no lugar do peito; aprovado pelo Patrick em 13/11): a cabeça
  // inclinada para o bebê, o ombro e o braço que segura o bebê no colo.
  nursing: `<svg viewBox="0 0 24 24" ${P}><circle cx="8.5" cy="5" r="2.6"/><path d="M4 21v-6a6 6 0 0 1 6-6h.5"/><path d="M10.5 9c1.6.2 2.8 1.2 3.4 2.6"/><circle cx="15.6" cy="13.2" r="2.1"/><path d="M17.6 13.9c1.3.4 2.5.1 3.4-.8"/><path d="M6.5 16c2.8 2.3 8.4 2.7 12.5-.6"/></svg>`,
  // Comida (item 61): a tigela com a colher.
  food: `<svg viewBox="0 0 24 24" ${P}><path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M15 4l-3 8"/></svg>`,
  // Fralda descartável vista de frente, com as fitas dos lados
  diaper: `<svg viewBox="0 0 24 24" ${P}><path d="M4.5 6h15v3.6c-2.8.4-4.3 2.9-4.9 8.4H9.4c-.6-5.5-2.1-8-4.9-8.4z"/><path d="M4.5 9.6h15"/><path d="M2.5 7.4l2 .4M21.5 7.4l-2 .4"/></svg>`,
  vomit: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01"/><path d="M8.5 15.5c1-1 2-1 3.5 0s2.5 1 3.5 0"/></svg>`,
  pump: `<svg viewBox="0 0 24 24" ${P}><path d="M5.5 3h13l-4 5.5h-5z"/><path d="M10 8.5v1.8a2 2 0 0 0-1.5 1.9V19a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2v-6.8a2 2 0 0 0-1.5-1.9V8.5"/><path d="M10.5 15h3M10.5 17.8h3"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  other: `<svg viewBox="0 0 24 24" ${P}><path d="M12 5v14M5 12h14"/></svg>`,
  med: `<svg viewBox="0 0 24 24" ${P}><rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><path d="M9.3 9.3l5.4 5.4"/></svg>`,
  symptom: `<svg viewBox="0 0 24 24" ${P}><path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" ${P}><path d="M4 18h16"/><path d="M5 18 4 8l4.5 4L12 6l3.5 6L20 8l-1 10"/></svg>`,
  massage: `<svg viewBox="0 0 24 24" ${P}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`,
  bath: `<svg viewBox="0 0 24 24" ${P}><path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M6 12V6a2 2 0 0 1 3.5-1.3"/><path d="M8 21l1-2M16 21l-1-2"/></svg>`,
  nasal: `<svg viewBox="0 0 24 24" ${P}><path d="M14.5 3.5l6 6"/><path d="M17.5 6.5l-8.8 8.8a3 3 0 0 1-4.2-4.2l8.8-8.8"/><path d="M6 20.5c-1.2 0-2-.8-2-1.8 0-1.2 2-3.2 2-3.2s2 2 2 3.2c0 1-.8 1.8-2 1.8z"/></svg>`,
  // Cuidados: a mão aberta (o botão e o outro cuidado). Tummy time: o bebê de bruços erguendo a cabeça.
  care: `<svg viewBox="0 0 24 24" ${P}><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V13"/><path d="M8 11.5 6.6 10a1.6 1.6 0 0 0-2.4 2.1l3.3 4.6A6 6 0 0 0 12.4 19H13a4 4 0 0 0 4-4v-2"/></svg>`,
  tummy: `<svg viewBox="0 0 24 24" ${P}><circle cx="17" cy="8.5" r="2.6"/><path d="M14.6 10.4c-2.6.6-5.6 2.2-8.6 3.4"/><path d="M15.4 11.2 16 14.6"/><path d="M6 13.8c-1 .4-1.9.8-2.6 1.4"/><path d="M2.5 18.5h19"/></svg>`,
  sunbath: `<svg viewBox="0 0 24 24" ${P}><path d="M7 15a5 5 0 0 1 10 0"/><path d="M12 4v3M4.9 7.9l2.1 2.1M19.1 7.9 17 10M2.5 15h3M18.5 15h3"/><path d="M3 19h18"/></svg>`,
  // Pomada: a bisnaga, com a tampa embaixo (prévia de 08/11).
  ointment: `<svg viewBox="0 0 24 24" ${P}><path d="M7 3.5h10"/><path d="M7.6 3.5 10 16.5h4l2.4-13"/><path d="M9.5 7.5h5"/><rect x="10" y="16.5" width="4" height="4.5" rx="1.2"/></svg>`,
  // Arroto: três bolhas subindo.
  burp: `<svg viewBox="0 0 24 24" ${P}><circle cx="8.5" cy="16" r="4"/><circle cx="15.5" cy="8.5" r="2.6"/><circle cx="19.5" cy="3.8" r="1.3"/></svg>`,
  // Últimos 3 dias: a listinha, três linhas com pontos, como a linha do tempo.
  hist: `<svg viewBox="0 0 24 24" ${P}><path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10"/><path d="M5 6.5h.01M5 12h.01M5 17.5h.01" stroke-width="2.8"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" ${P}><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`,
  siren: `<svg viewBox="0 0 24 24" ${P}><path d="M7 18v-5a5 5 0 0 1 10 0v5"/><path d="M4.5 21h15M5.5 18h13"/><path d="M12 3v2M5.5 6l1.4 1.4M18.5 6l-1.4 1.4"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  // Relatório para pediatra: a prancheta.
  clip: `<svg viewBox="0 0 24 24" ${P}><path d="M8.5 3h7v3h-7z"/><path d="M15.5 4.5H18a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h2.5"/><path d="M8 12h8M8 16h5"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" ${P}><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3 3 0 0 1 0 5M21 20a6 6 0 0 0-4-5.6"/></svg>`,
  // Barra de baixo: Tendências (as barras), Diário (o caderno; antes Hoje, com o calendário), Família (o
  // menu de pessoas) e Perfil (a pessoa com a engrenagem).
  album: `<svg viewBox="0 0 24 24" ${P}><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9.5" r="1.6"/><path d="M4.5 17l4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5"/></svg>`,
  trends: `<svg viewBox="0 0 24 24" ${P}><path d="M5 19V11M10 19V6M15 19V13M20 19V9"/></svg>`,
  diary: `<svg viewBox="0 0 24 24" ${P}><path d="M6 3.5h10.5a2 2 0 0 1 2 2v15H8a2 2 0 0 1-2-2z"/><path d="M6 18.5a2 2 0 0 1 2-2h10.5M10 8h5M10 11h4"/></svg>`,
  today: `<svg viewBox="0 0 24 24" ${P}><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13.2v3.6"/></svg>`,
  profile: `<svg viewBox="0 0 24 24" ${P}><circle cx="10" cy="7.5" r="3.5"/><path d="M3 20a7 7 0 0 1 9.6-6.5"/><circle cx="17.5" cy="17.5" r="2.4"/><path d="M19.9 17.5h1.5M18.7 19.6l.75 1.3M16.3 19.6l-.75 1.3M15.1 17.5h-1.5M16.3 15.4l-.75-1.3M18.7 15.4l.75-1.3"/></svg>`,
};
ICON.wake = ICON.sleep;
// Ninar (item 121): o berço de balanço.
ICON.ninar = `<svg viewBox="0 0 24 24" ${P}><path d="M4 11h16a8 7 0 0 1-16 0z"/><path d="M4 11a8 7 0 0 1 8-7v7"/><path d="M3 19c5 3 13 3 18 0"/></svg>`;

export const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
export const MESES_L = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
export const DIAS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

export const pad = n => String(n).padStart(2, '0');
// "2026-10-01": o dia de um momento, no fuso do celular.
export const localDate = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
// "1,5": número com no máximo uma casa, como se lê em português.
export const n1 = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function startOfDay(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
// Pelo calendário, e não somando 24h: o dia pode ter 23h ou 25h quando muda o horário.
export function addDays(d0, n) { const d = new Date(d0); d.setDate(d.getDate() + n); return startOfDay(d.getTime()); }
export function hm(t) { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
export function dur(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  if (m < 60) return m + ' min';
  if (m < 24 * 60) return Math.floor(m / 60) + 'h' + pad(m % 60);
  const d = Math.floor(m / (24 * 60)); return d === 1 ? '1 dia' : d + ' dias';
}
export function ago(t) { const ms = Date.now() - t; return ms < MIN ? 'agora' : 'há ' + dur(ms); }
export function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

export function dayTitle(d0) {
  const now = Date.now(), dt = new Date(d0);
  const nome = d0 === startOfDay(now) ? 'Hoje' : d0 === startOfDay(now - DAY) ? 'Ontem' : DIAS[dt.getDay()];
  return nome + ', ' + dt.getDate() + ' ' + MESES[dt.getMonth()];
}

// As datas curtas da barra da tela inicial, para caber ao lado de Dia | Semana | Mês e do "Hoje"
// numa linha só (Patrick, 08/11; prévia https://claude.ai/artifact/FKQYZ3g4C2pngnPWMV9Nug).
// O leitor de tela continua lendo a data inteira (dayTitle, rangeTitle, mês por extenso).
// "Hoje, 8 nov" ou "Sáb, 7 nov".
export function navDayTitle(d0) {
  const dt = new Date(d0);
  return (d0 === startOfDay(Date.now()) ? 'Hoje' : DIAS[dt.getDay()]) + ', ' + dt.getDate() + ' ' + MESES[dt.getMonth()];
}
// "2 a 8 nov" ou, quando vira o mês, "26/10 a 1/11".
export function navRangeTitle(a, z) {
  const A = new Date(a), Z = new Date(z);
  return A.getMonth() === Z.getMonth() ? A.getDate() + ' a ' + Z.getDate() + ' ' + MESES[Z.getMonth()]
    : A.getDate() + '/' + (A.getMonth() + 1) + ' a ' + Z.getDate() + '/' + (Z.getMonth() + 1);
}
// "Out 2026".
export function navMonthTitle(m) {
  const d = new Date(m), s = MESES[d.getMonth()];
  return s[0].toUpperCase() + s.slice(1) + ' ' + d.getFullYear();
}

// "27 set 2026": o dia de um peso ou de um marco (aaaa-mm-dd).
export function fullDate(ymd) { const d = new Date(ymd + 'T00:00'); return d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear(); }
export const shortDate = ymd => { const d = new Date(ymd + 'T00:00'); return d.getDate() + ' ' + MESES[d.getMonth()]; };
// "sáb 20": o dia nos gráficos do painel.
export function shortDay(d0) { const d = new Date(d0); return DIAS[d.getDay()].toLowerCase() + ' ' + d.getDate(); }
// "19 a 25 set" ou "29 set a 5 out": os 7 dias do painel.
export function rangeTitle(a, z) {
  const A = new Date(a), Z = new Date(z);
  return A.getMonth() === Z.getMonth() ? A.getDate() + ' a ' + Z.getDate() + ' ' + MESES[Z.getMonth()]
    : A.getDate() + ' ' + MESES[A.getMonth()] + ' a ' + Z.getDate() + ' ' + MESES[Z.getMonth()];
}

// Idade hoje ou, com "at" (aaaa-mm-dd), naquele dia: "2 meses e 7 dias".
export function ageText(birth, at) {
  if (!birth) return '';
  const b = new Date(birth + 'T00:00'), n = at ? new Date(at + 'T00:00') : new Date();
  // Nascimento depois do dia pedido (a data prevista do parto, por exemplo): ainda não tem idade.
  if (startOfDay(n) < b.getTime()) return '';
  let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
  if (n.getDate() < b.getDate()) m--;
  if (m <= 0) { const t = Math.floor((startOfDay(n) - b.getTime()) / DAY); return t === 1 ? '1 dia' : t + ' dias'; }
  const ref = new Date(b); ref.setMonth(b.getMonth() + m);
  const d = Math.floor((startOfDay(n) - startOfDay(ref)) / DAY);
  return (m === 1 ? '1 mês' : m + ' meses') + (d ? ' e ' + (d === 1 ? '1 dia' : d + ' dias') : '');
}

// Atalhos de ml da mamadeira (item 114): seis múltiplos de 30, o preparo da fórmula, a partir de um
// primeiro que sobe com o mês de vida: 30 no 1º, 60 no 2º, 90 no 3º e 4º, 120 do 5º em diante. Sem a data
// de nascimento, 30 a 180.
export function bottleMls(birth, now = Date.now()) {
  let m = 0;
  if (birth) {
    const b = new Date(birth + 'T00:00'), n = new Date(now);
    m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth() - (n.getDate() < b.getDate() ? 1 : 0);
  }
  const first = m >= 4 ? 120 : m >= 2 ? 90 : m === 1 ? 60 : 30;
  return [0, 30, 60, 90, 120, 150].map(v => first + v);
}

// Sono = intervalo entre um "dormiu" e o "acordou" seguinte. Um "Dormiu" sem "Acordou" há mais de
// 14 horas (decidido em 27/10) foi esquecido: um "Dormiu" novo depois disso começa outro sono, em vez
// de o próximo "Acordou" fechar um sono de um dia inteiro.
export const LONG_SLEEP = 14 * HOUR;
// O "Dormiu" em aberto quando chega o registro e (sono: o início, ou null).
const nextOpen = (start, e) => e.kind === 'sleep' ? (start === null || e.t - start > LONG_SLEEP ? e.t : start) : e.kind === 'wake' ? null : start;
export function sleepIntervals(evs) {
  const out = []; let start = null;
  for (const e of evs) {
    if (e.kind === 'wake' && start !== null) out.push([start, e.t]);
    start = nextOpen(start, e);
  }
  return { out, open: start };
}
// Item 34: o tempo no colo nunca aparece maior que o sono. O sono fechado de que o "Dormiu" ou o "Acordou" e
// faz parte: início e minutos (null enquanto não há o "Acordou").
export function sleepSpan(evs, e) {
  const w = e.kind === 'wake' ? e : evs.find(x => x.kind === 'wake' && x.t > e.t);
  if (!w) return null;
  const s = sleepBefore(evs, w);
  return s === null || s > e.t ? null : { start: s, min: Math.round((w.t - s) / MIN) };
}
export function lapMin(evs, e) {
  if (!e.lap_min) return 0;
  const span = evs && sleepSpan(evs, e);
  return span ? Math.min(e.lap_min, span.min) : e.lap_min;
}
// Soma por sono: o que foi anotado no "Dormiu" e no "Acordou" do mesmo sono conta uma vez e até a duração dele.
export function lapTotals(evs, list) {
  const by = new Map();
  for (const e of list) {
    if (!e.lap_min) continue;
    const span = sleepSpan(evs, e), k = span ? span.start : e, was = by.get(k) || 0;
    by.set(k, span ? Math.min(span.min, was + e.lap_min) : was + e.lap_min);
  }
  const vals = [...by.values()].filter(v => v > 0);
  return { min: vals.reduce((s, v) => s + v, 0), sleeps: vals.length };
}
// O início do sono que cada "Acordou" fecha, calculado uma vez por lista (a lista é refeita a cada
// redesenho, então o cache vai junto com ela).
const wakeStarts = new WeakMap();
function sleepBefore(evs, wake) {
  let m = wakeStarts.get(evs);
  if (!m) {
    m = new Map(); let s = null;
    for (const e of evs) { if (e.kind === 'wake') m.set(e, s); s = nextOpen(s, e); }
    wakeStarts.set(evs, m);
  }
  if (m.has(wake)) return m.get(wake);
  let s = null;   // registro que não está na lista (uma cópia, por exemplo)
  for (const e of evs) { if (e.t >= wake.t) break; s = nextOpen(s, e); }
  return s;
}
// Ninar (item 121): um registro "ninar" sem duração é a ninada em andamento. Fica fora do sono
// (sleepIntervals só olha "sleep" e "wake"). Um "Dormiu" anotado depois (outro celular, a tela do Sono)
// encerra a ninada na hora dele. Sem nada disso, depois de 3 horas ela é tratada como esquecida: fica na
// linha do tempo sem duração e sai da faixa e dos gráficos.
export const LONG_LULL = 3 * HOUR;
// { start, end, open } de uma ninada, ou null (esquecida). evs: os registros em ordem.
export function lullOf(e, evs, now) {
  if (e.duration_min != null) return { start: e.t, end: e.t + e.duration_min * MIN, open: false };
  const slept = evs.find(x => x.kind === 'sleep' && x.t >= e.t && x.t - e.t <= LONG_LULL);
  if (slept) return { start: e.t, end: slept.t, open: false };
  return now - e.t <= LONG_LULL ? { start: e.t, end: Math.max(e.t, now), open: true } : null;
}
export const lullsOf = (evs, now) => evs.filter(e => e.kind === 'ninar').map(e => lullOf(e, evs, now)).filter(Boolean);
// A ninada em andamento (a mais nova), ou null.
export function openLull(evs, now) {
  for (let i = evs.length - 1; i >= 0; i--) if (evs[i].kind === 'ninar' && lullOf(evs[i], evs, now)?.open) return evs[i];
  return null;
}
// A duração que vai para o banco quando a ninada termina em "end": de 1 a 600 minutos.
export const lullMinutes = (start, end) => Math.min(600, Math.max(1, Math.round((end - start) / MIN)));
// Mudar o começo de uma ninada encerrada não mexe no fim, a hora em que dormiu (item 131): devolve os
// minutos do novo começo até lá, ou '' se sair de 1 a 600 (aí o Salvar avisa).
export const lullShift = (end, start) => { const m = Math.round((end - start) / MIN); return m >= 1 && m <= 600 ? String(m) : ''; };
// Sintomas: o que a família marca no botão Sintomas. Vômito também está lá, mas grava o registro
// de vômito de sempre. "Outro": o que aconteceu vai na observação.
export const SYMPTOM = { febre: 'Febre', colica: 'Cólica', choro: 'Choro inconsolável', diarreia: 'Diarreia', muco: 'Muco nas fezes',
                         tosse: 'Tosse', assadura: 'Assadura', urticaria: 'Urticária', vacina: 'Reação à vacina',
                         dentes: 'Incômodo dos dentes', outro: 'Outro' };
// Tamanho do cocô, opcional, na fralda com cocô. O alerta marrom (vazou da fralda) é à parte.
// O 'gigante' do banco aparece como Cocolossal (29/11): é o nome inteiro, sem "cocô" na frente.
export const POO_SIZE = { pequeno: 'pequeno', medio: 'médio', grande: 'grande', gigante: 'cocolossal' };
// Tarefas (antes Cuidados, 08/11): o que a família escolhe ao anotar uma tarefa avulsa, na ordem da tela.
// Tummy time e banho de sol podem ter os minutos; a pomada leva quais foram passadas; "Outra tarefa"
// leva o que foi feito na observação.
export const CARE = { massage: 'Massagem', bath: 'Banho', nasal: 'Lavagem nasal', tummy: 'Tummy time', sunbath: 'Banho de sol', burp: 'Arroto', ointment: 'Pomada', care: 'Outra tarefa' };
// Arroto: pôs para arrotar, arrotou ou os dois no mesmo registro (coluna burp).
export const BURP = { put: 'Pôs para arrotar', done: 'Arrotou', both: 'Pôs para arrotar e arrotou' };
export const CARE_MIN = ['tummy', 'sunbath'];
export const temp = c => Number(c).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' °C';
// Qual peito: na mamada no peito e na ordenha.
const SIDE = { left: 'peito esquerdo', right: 'peito direito', both: 'os dois peitos' };
export const SIDE_SHORT = { left: 'esquerdo', right: 'direito', both: 'os dois' };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// "Pegou no sono sozinha" (02/11), marcado no Dormiu: menina ou menino pelo cadastro; sem ele, "por
// conta própria".
export const aloneText = sex => 'pegou no sono ' + (sex === 'F' ? 'sozinha' : sex === 'M' ? 'sozinho' : 'por conta própria');

// sex: o do bebê, para o "pegou no sono sozinha".
export function label(e, evs, sex) {
  if (e.kind === 'feed') {
    if (e.src === 'bottle') return 'Mamadeira' + (e.ml ? ' · ' + e.ml + ' ml' : '');
    if (e.src !== 'breast') return 'Mamada';
    const min = (e.left_min || 0) + (e.right_min || 0);
    return (e.side ? cap(SIDE[e.side]) : 'Peito') + (min ? ' · ' + dur(min * MIN) : '');
  }
  if (e.kind === 'ninar') {
    const l = lullOf(e, evs, Date.now());
    return !l ? 'Ninar' : l.open ? 'Ninando' : 'Ninar · ' + dur(l.end - e.t);
  }
  if (e.kind === 'pump') return 'Ordenha · ' + e.ml + ' ml';
  const lapM = lapMin(evs, e), lap = lapM ? dur(lapM * MIN) + ' no colo' : '';
  if (e.kind === 'sleep') return 'Dormiu' + (e.self_settled ? ' · ' + aloneText(sex) : lap ? ' · ' + lap : '');
  if (e.kind === 'wake') { const s = sleepBefore(evs, e); return s !== null ? 'Acordou · dormiu ' + dur(e.t - s) + (lap ? ', ' + lap : '') : 'Acordou' + (lap ? ' · ' + lap : ''); }
  if (e.kind === 'diaper') {
    const poo = e.poo_size === 'gigante' ? POO_SIZE.gigante : 'cocô' + (e.poo_size ? ' ' + POO_SIZE[e.poo_size] : '');
    return e.pee && e.poo ? 'Xixi + ' + poo : e.poo ? cap(poo) : 'Xixi';
  }
  if (e.kind === 'vomit') return 'Vômito';
  if (e.kind === 'med') return e.med_name + (e.med_amount ? ' · ' + e.med_amount : '');
  if (e.kind === 'symptom') return e.symptom === 'outro' ? e.note || 'Sintoma'
    : (SYMPTOM[e.symptom] || 'Sintoma') + (e.temp_c != null ? ' · ' + temp(e.temp_c) : '') + (e.duration_min ? ' · durou ' + dur(e.duration_min * MIN) : '');
  if (e.kind === 'care') return e.note || CARE.care;
  if (e.kind === 'burp') return BURP[e.burp] || CARE.burp;
  if (e.kind === 'ointment') return 'Pomada' + (e.ointments?.length ? ' · ' + e.ointments.join(', ') : '');
  if (CARE[e.kind]) return CARE[e.kind] + (e.duration_min ? ' · ' + dur(e.duration_min * MIN) : '');
  return e.note || 'Outros';
}
// O tipo de cada remédio programado, também dos parados (o app preenche ao carregar).
export const MED_SCHED = new Map();
// Dose sem horário programado: a de remédio digitado ou de remédio com horário é avulsa; a de remédio
// "Quando precisar" continua "quando precisou" (o banco não guarda por onde foi anotada).
const looseDose = e => !e.medicine_id || (MED_SCHED.has(e.medicine_id) && MED_SCHED.get(e.medicine_id) !== 'prn');
// Ml de cada peito na Ordenha (044): [esquerdo, direito], ou nulo. Só vale com os dois peitos e a soma
// conferindo: um app antigo muda o total sem mexer nas duas partes.
export const splitMl = e => e?.kind === 'pump' && e.side === 'both' && e.left_ml && e.right_ml && e.left_ml + e.right_ml === e.ml ? [e.left_ml, e.right_ml] : null;
// Linha de baixo do registro: minutos de cada peito, de qual peito saiu a ordenha ou qual dose do remédio.
export function detail(e) {
  if (e.kind === 'feed' && e.side === 'both' && (e.left_min || e.right_min))
    return 'esquerdo' + (e.left_min ? ' ' + e.left_min + ' min' : '') + ', direito' + (e.right_min ? ' ' + e.right_min + ' min' : '');
  if (splitMl(e)) return 'esquerdo ' + e.left_ml + ' ml, direito ' + e.right_ml + ' ml';
  if (e.kind === 'pump' && e.side) return SIDE[e.side];
  if (e.kind === 'med') return e.dose_at ? 'dose das ' + hm(Date.parse(e.dose_at)) + (e.skipped ? ' pulada' : '') : looseDose(e) ? 'dose avulsa' : 'quando precisou';
  return '';
}

export function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
export function lsSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} }

// A capivara do Soneca, um traço só (a cor e a espessura vêm do CSS, em .capi). Vai na entrada, no cartão
// do sono e no alto do relatório para o pediatra.
export const CAPI_PLAIN = '<svg class="capi" viewBox="0 0 120 70" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M73 54H12C7 54 5.5 51 5.5 45.5C5.5 30 16 19 35 18.4C45 18.1 53 18.2 58 18.6C62 18.9 64 20 66.5 20C70 20 73.5 15.5 81 15.5H100C108.5 15.5 113 21 113 31V42C113 46.5 111 49 106.5 49H83C78.5 49 77.5 54 73 54Z"/><path vector-effect="non-scaling-stroke" d="M80 15.8C80 9.5 86.5 8.5 87.5 14.6"/><path vector-effect="non-scaling-stroke" d="M85.5 26.5Q90 30.5 94.5 27"/><path vector-effect="non-scaling-stroke" d="M107.6 24.6L108.3 28"/><path vector-effect="non-scaling-stroke" d="M57 54C58 48.5 65.5 47.5 68.5 53"/></svg>';
// Gorro de Papai Noel em dezembro (item 107). O desenho vai sempre junto da capivara e só aparece com a
// classe "natal" no <html> (app.js): assim liga e some sozinho, mesmo com o app aberto na virada do mês.
// No gorro a orelha some, como no capacete. O relatório para o pediatra usa CAPI_PLAIN.
const GORRO = '<g class="gorro">'
  + '<path class="gc" vector-effect="non-scaling-stroke" d="M104.5 13C103.5 4 98 -2 90.5 -2C83.5 -2 78 2 75 8.5L79 9.5C81 6.5 84.5 5.5 87 6.5C89 8 90 10 90 13Z"/>'
  + '<path class="gb" vector-effect="non-scaling-stroke" d="M89 12H105C106.7 12 108 13.2 108 14.8S106.7 17.6 105 17.6H89C87.3 17.6 86 16.4 86 14.8S87.3 12 89 12Z"/>'
  + '<path class="gb" vector-effect="non-scaling-stroke" d="M72.9 11a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0Z"/></g>';
export const CAPI = CAPI_PLAIN.replace('<path vector-effect="non-scaling-stroke" d="M80 15.8', '<path class="ear" vector-effect="non-scaling-stroke" d="M80 15.8')
  .replace('</svg>', GORRO + '</svg>');
// De 1º a 31 de dezembro, pela data do celular.
export const isNatal = t => new Date(t).getMonth() === 11;
export const atTime = (d0, hhmm) => { const d = new Date(d0), [H, M] = hhmm.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), H, M).getTime(); };

/* Botões da barra inicial (item 127): quatro lugares escolhidos pela pessoa. */
// O que foi salvo vale lugar a lugar; o que não existe para o bebê aberto (Ordenha na mamadeira, Comida antes
// de "Já come") ou veio repetido dá a vez ao primeiro do padrão que ainda não está na barra.
export function homeBar(saved, available, fallback) {
  const bar = fallback.map((_, i) => { const k = saved?.[i] ?? null; return available.includes(k) && saved.indexOf(k) === i ? k : null; });
  return bar.map((k, i) => {
    if (k) return k;
    const next = [fallback[i], ...fallback, ...available].find(x => !bar.includes(x));
    return bar[i] = next;
  });
}
// Arrastar um botão sobre outro: os dois trocam de lugar (dentro da barra ou entre a barra e a caixa).
// Devolve a barra nova, ou null se nada muda (caixa com caixa, ou o botão sobre ele mesmo).
export function swapBar(bar, a, b) {
  const i = bar.indexOf(a), j = bar.indexOf(b);
  if (a === b || (i < 0 && j < 0)) return null;
  const out = [...bar];
  if (i >= 0) out[i] = b;
  if (j >= 0) out[j] = a;
  return out;
}
