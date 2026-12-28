// Vacinas (item 28): o calendário por idade e o que a família marcou (data e lote, os dois opcionais de anotar).
// "atrasada" (pedido do Patrick, 28/12): 15 dias depois da idade da dose, sem marca. Sem aviso, lembrete nem "em dia".
// QUANDO O CALENDÁRIO MUDAR: conferir as duas fontes, ajustar GRUPOS e trocar CONFERIDO e as datas em FONTES.
// Os textos da tela ainda NÃO foram aprovados pelo Patrick.
import { esc, ageText } from './util.js';

export const CONFERIDO = '2026-12-28';
export const FONTES = {
  pni: { nome: 'Ministério da Saúde', titulo: 'Calendário Nacional de Vacinação 2026, criança', curto: 'Calendário 2026', data: '2026-10-28',
    url: 'https://www.gov.br/saude/pt-br/vacinacao/arquivos/calendario-nacional-de-vacinacao-crianca/view' },
  sbp: { nome: 'Sociedade Brasileira de Pediatria', titulo: 'Calendário de Vacinação da SBP 2026/2027', curto: 'Calendário 2026/2027', data: '2026-07-28',
    url: 'https://www.sbp.com.br/acervo/calendario-de-vacinacao-da-sbp-atualizacao-2026-2027/' },
};

// Cada linha: n = nome, d = dose, obs = o que aparece embaixo; pni e sbp = o que cada fonte diz (não aparecem na
// tela: servem à conferência). Sem pni ou sem sbp, a fonte não tem a linha. susGrupos: no SUS só para alguns grupos;
// fora: não entra no "Próximas" (só para alguns casos).
const L = (n, d, pni, sbp, obs = '', extra = {}) => ({ n, d, pni, sbp, obs, ...extra });
const PENTA = 'Penta', VIP = 'Poliomielite (VIP)', ROTA = 'Rotavírus', PNEUMO = 'Pneumocócica', MENC = 'Meningocócica C',
  MENB = 'Meningocócica B', COVID = 'Covid-19', VARICELA = 'Varicela (catapora)', HEPA = 'Hepatite A',
  SCR = 'Tríplice viral (sarampo, caxumba, rubéola)', DTP = 'DTP (difteria, tétano, coqueluche)', AMARELA = 'Febre amarela';

// m = idade em meses completos.
export const GRUPOS = [
  { m: 0, t: 'Ao nascer', l: [
    L('BCG (tuberculose)', 'dose única', 'Dose única ao nascer', 'Dose única o mais cedo possível, com peso acima de 2 kg'),
    L('Hepatite B', '1ª dose', '1 dose ao nascer', '1ª dose, idealmente nas primeiras 12 horas'),
    L('Anticorpo contra o VSR (bronquiolite)', '', '', 'Para recém-nascidos de mães não vacinadas, preferencialmente na maternidade; há outras situações. Diz que no PNI o nirsevimabe é para prematuros e crianças com algumas condições',
      'SUS: prematuros e algumas condições. SBP: também se a mãe não se vacinou na gravidez, entre outros.', { susGrupos: true }),
  ] },
  { m: 2, t: '2 meses', l: [
    L(PENTA, '1ª dose', 'Penta (DTP+Hib+HB), 1ª dose', 'DTP/DTPa, Hib e hepatite B',
      'Difteria, tétano, coqueluche, Hib e hepatite B. SBP: pode ser DTPa.'),
    L(VIP, '1ª dose', 'VIP, 1ª dose', 'VIP, 1ª dose'),
    L(ROTA, '1ª dose', '1ª dose, de 1 mês e 15 dias a 11 meses e 29 dias', '1ª dose até 11 meses e 29 dias',
      '1ª dose até 11 meses e 29 dias; última até 23 meses e 29 dias.'),
    L(PNEUMO, '1ª dose', '20-valente, 1ª dose', '1ª dose; VPC20 ou VPC15 sempre que possível'),
  ] },
  { m: 3, t: '3 meses', l: [
    L(MENC, '1ª dose', 'Meningocócica C, 1ª dose', 'Conjugada C ou ACWY; de preferência ACWY', 'SBP prefere a ACWY.'),
    L(MENB, '1ª dose', '', '1ª dose (tabela da SBP: 3 meses)'),
  ] },
  { m: 4, t: '4 meses', l: [
    L(PENTA, '2ª dose', 'Penta, 2ª dose', 'DTP/DTPa e Hib, 2ª dose'),
    L(VIP, '2ª dose', 'VIP, 2ª dose', 'VIP, 2ª dose'),
    L(ROTA, '2ª dose', '2ª dose, de 3 meses e 15 dias a 23 meses e 29 dias', '2ª dose'),
    L(PNEUMO, '2ª dose', '10-valente, 2ª dose (transição)', '2ª dose; VPC20 ou VPC15 sempre que possível',
      'No SUS, 10‑valente por enquanto.'),
  ] },
  { m: 5, t: '5 meses', l: [
    L(MENC, '2ª dose', 'Meningocócica C, 2ª dose', 'Conjugada C ou ACWY, 2ª dose'),
    L(MENB, '2ª dose', '', '2ª dose (tabela da SBP: 5 meses)'),
  ] },
  { m: 6, t: '6 meses', l: [
    L(PENTA, '3ª dose', 'Penta, 3ª dose', 'DTP/DTPa, Hib e hepatite B, 3ª dose'),
    L(VIP, '3ª dose', 'VIP, 3ª dose', 'VIP, 3ª dose'),
    L(PNEUMO, '3ª dose', '', '3ª dose, no esquema de 3 doses mais reforço'),
    L(ROTA, '3ª dose', '', 'Só na vacina pentavalente (RV5), de 3 doses', 'Só na vacina de 3 doses, da rede privada.'),
    L('Influenza (gripe)', 'todo ano', 'Trivalente, de 6 meses a 5 anos, 11 meses e 29 dias; 2 doses na primeira vez, com 30 dias',
      'Anual a partir dos 6 meses; 2 doses na primeira vez (menores de 9 anos), com 1 mês',
      '1ª vez: 2 doses, com 1 mês entre elas. SUS: até 5 anos e 11 meses.'),
    L(COVID, '1ª dose', '1ª dose (6 meses); 3 doses até os 9 meses', 'Recomenda de 6 meses a menores de 5 anos, conforme as recomendações vigentes'),
    L(AMARELA, '', '1 dose, só em casos excepcionais, onde há circulação do vírus', 'Pode ser considerada entre 6 e 9 meses onde há circulação; não conta para a rotina',
      'Só em casos excepcionais, onde o vírus circula.'),
  ] },
  { m: 7, t: '7 meses', l: [
    L(COVID, '2ª dose', '2ª dose', 'Conforme as recomendações vigentes'),
  ] },
  { m: 9, t: '9 meses', l: [
    L(COVID, '3ª dose', '3ª dose', 'Conforme as recomendações vigentes'),
    L(AMARELA, '1ª dose', '1 dose', '1ª dose aos 9 meses'),
  ] },
  { m: 12, t: '12 meses', l: [
    L(PNEUMO, 'reforço', '20-valente, reforço', 'Reforço entre 12 e 15 meses'),
    L('Meningocócica ACWY', '', 'ACWY, 1 dose', 'Dose aos 12 meses (C ou ACWY, de preferência ACWY)'),
    L(MENB, 'reforço', '', 'Reforço no segundo ano de vida (tabela: 12 meses)'),
    L(SCR, '1ª dose', 'SCR, 1ª dose', 'SCR, 1ª dose'),
    L(VARICELA, '1ª dose', '', '1ª dose aos 12 meses (separada ou tetraviral)', 'SUS: aos 15 meses.'),
    L(HEPA, '1ª dose', '', '1ª de 2 doses, a partir dos 12 meses', 'SUS: dose única aos 15 meses.'),
  ] },
  { m: 15, t: '15 meses', l: [
    L(DTP, '1º reforço', 'DTP, 1º reforço', 'DTP ou DTPa (quando possível), 1º reforço'),
    L(VIP, '1º reforço', 'VIP, 1º reforço', 'VIP, 1º reforço'),
    L('Hib', 'reforço', '', '4ª dose quando se usou vacina com coqueluche acelular', 'Para quem tomou DTPa.'),
    L(SCR, '2ª dose', 'SCR, 2ª dose', 'SCR (de preferência tetraviral), 2ª dose'),
    L(VARICELA, '', '1ª dose', '2ª dose', 'SUS: 1ª dose. SBP: 2ª.'),
    L(HEPA, 'dose única', '1 dose', '', 'SBP: 2 doses, aos 12 e 18 meses.'),
  ] },
  { m: 18, t: '18 meses', l: [
    L(HEPA, '2ª dose', '', '2ª dose (tabela: 18 meses)'),
  ] },
  { m: 48, t: '4 anos', l: [
    L(DTP, '2º reforço', 'DTP, 2º reforço aos 4 anos', '2º reforço entre 4 e 6 anos', 'SBP: de 4 a 6 anos.'),
    L(VIP, '2º reforço', 'VIP, 2º reforço aos 4 anos', '2º reforço entre 4 e 6 anos', 'SBP: de 4 a 6 anos.'),
    L(VARICELA, '2ª dose', '2ª dose', '', 'SBP: aos 15 meses.'),
    L(AMARELA, 'reforço', '1 dose de reforço', '2ª dose aos 4 anos', 'SUS: para quem tomou a 1ª antes dos 5 anos.'),
    L('Dengue', '2 doses', '', 'A partir dos 4 anos (Qdenga), 2 doses com 3 meses de intervalo',
      '3 meses entre as doses. SUS: a partir dos 10 anos.'),
  ] },
  { m: 60, t: '5 anos', l: [
    L('Meningocócica ACWY', 'reforço', '', 'Reforço entre 5 e 6 anos para vacinados no primeiro ano', 'De 5 a 6 anos, se tomou antes de 1 ano.'),
    L('Pneumocócica 20‑valente', '', 'Só povos indígenas sem histórico de pneumocócica conjugada', '',
      'Só para indígenas que ainda não tomaram pneumocócica conjugada.'),
  ] },
];

// A chave de cada linha é o que fica gravado no banco: não mudar (testes/vacinas.mjs confere a lista).
const COD = { 'BCG (tuberculose)': 'bcg', 'Hepatite B': 'hepb', 'Anticorpo contra o VSR (bronquiolite)': 'vsr', [PENTA]: 'penta', [VIP]: 'vip',
  [ROTA]: 'rota', [PNEUMO]: 'pneumo', [MENC]: 'menc', [MENB]: 'menb', 'Influenza (gripe)': 'gripe', [COVID]: 'covid', [AMARELA]: 'fa',
  'Meningocócica ACWY': 'acwy', [SCR]: 'scr', [VARICELA]: 'varicela', [HEPA]: 'hepa', [DTP]: 'dtp', 'Hib': 'hib', 'Dengue': 'dengue',
  'Pneumocócica 20\u2011valente': 'pneumo20' };
for (const g of GRUPOS) for (const l of g.l) { l.k = COD[l.n] + '-' + g.m; l.m = g.m; }
// Só em alguns casos, para um grupo ou que não é vacina: não aparece em "Próximas".
for (const l of GRUPOS.flatMap(g => g.l)) if (['vsr-0', 'rota-6', 'fa-6', 'hib-15', 'acwy-60', 'pneumo20-60'].includes(l.k)) l.fora = true;

// Meses completos desde o nascimento; null sem data ou antes dela.
export function mesesDe(birth, now = Date.now()) {
  if (!birth) return null;
  const b = new Date(birth + 'T00:00'), n = new Date(now);
  if (n < b) return null;
  let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
  if (n.getDate() < b.getDate()) m--;
  return Math.max(0, m);
}
// Depois de qual grupo entra o "hoje": o último com idade até a da criança. A partir dos 6 anos, nenhum.
export const grupoDe = meses => meses === null || meses >= 72 ? -1 : GRUPOS.findLastIndex(g => g.m <= meses);

export const chipsDe = l => !l.pni ? (l.susGrupos ? ['SUS: alguns', 'SBP'] : ['SBP']) : l.sbp ? ['SUS', 'SBP'] : ['SUS'];
const dia = ymd => ymd.split('-').reverse().join('/');
const chip = c => `<i class="vc${c === 'SBP' ? ' so' : ''}">${c}</i>`;
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
// Atrasada: passaram mais de 15 dias da idade da dose e ela não está marcada. Não vale para o que é só de alguns
// casos (fora) nem para o rotavírus depois do prazo, que já não se toma.
export const FOLGA_DIAS = 15;
const PRAZO_MESES = { 'rota-2': 12, 'rota-4': 24 };
// Só dose do SUS fica atrasada (decisão do Patrick, 28/12). E a do SUS já tomada mais cedo, pelo calendário da SBP
// (marcada no bloco de lá), não conta como atrasada.
const COBRE = { 'varicela-15': ['varicela-12'], 'hepa-15': ['hepa-12'], 'varicela-48': ['varicela-12', 'varicela-15'] };
export function atrasada(l, birth, now = Date.now(), dadas) {
  const meses = mesesDe(birth, now);
  if (meses === null || !l.pni || l.fora || COBRE[l.k]?.every(k => dadas?.has(k)) || meses >= (PRAZO_MESES[l.k] ?? Infinity)) return false;
  const [a, m, d] = birth.split('-').map(Number);
  // Mês mais curto: fica no último dia dele (nascido em 31 faz 2 meses em 28 ou 29 de fevereiro, se for o caso).
  const ultimo = new Date(a, m - 1 + l.m + 1, 0).getDate();
  return new Date(now) >= new Date(a, m - 1 + l.m, Math.min(d, ultimo) + FOLGA_DIAS + 1);
}
const nomeDe = (l, tarde) => `<span><b>${esc(l.n)}</b>${l.d ? ' <em>' + esc(l.d) + '</em>' : ''}${tarde ? ' <i class="vc vatr">atrasada</i>' : ''}</span><span class="vcs">${chipsDe(l).map(chip).join('')}</span>`;
export const anotadaTxt = r => 'Dada em ' + dia(r.given_on) + (r.lot ? ' · lote ' + r.lot : '');
const linha = (l, r, tarde) => `<li class="vl${r ? ' dada' : ''}" data-vac="${l.k}"><button class="vok" aria-pressed="${Boolean(r)}" aria-label="${esc((r ? 'Editar: ' : 'Marcar como dada: ') + l.n + (l.d ? ', ' + l.d : ''))}">${r ? CHECK : ''}</button>
<div><div class="vn">${nomeDe(l, tarde)}</div>${r ? `<p class="vdt">${esc(anotadaTxt(r))}</p>` : ''}${l.obs ? `<p>${esc(l.obs)}</p>` : ''}</div></li>`;

// "Próximas": o primeiro bloco, da idade da criança para a frente, com alguma linha sem marcar. O que ficou para
// trás não entra no cartão (aparece como "atrasada" no calendário). null sem nascimento ou depois do último bloco.
export function proximas(birth, anotadas = [], now = Date.now()) {
  const m = mesesDe(birth, now);
  if (m === null) return null;
  const tem = new Set(anotadas.map(r => r.dose_key));
  for (const g of GRUPOS.filter(g => g.m >= m)) {
    const l = g.l.filter(x => !x.fora && !tem.has(x.k));
    if (l.length) return { g, l };
  }
  return null;
}
// O cartão de Meu bebê: o cartão todo abre o calendário.
export function vacinasCard(baby, anotadas, now = Date.now()) {
  const p = proximas(baby?.birth_date, anotadas, now);
  // Com alguma atrasada no bloco, o subtítulo é só a idade: não é "próxima" e atrasada ao mesmo tempo.
  const tarde = p?.l.map(l => atrasada(l, baby.birth_date, now, new Set((anotadas || []).map(r => r.dose_key))));
  const sub = p && (tarde.some(Boolean) ? p.g.t : `${p.l.length === 1 ? 'Próxima' : 'Próximas'} · ${p.g.t.toLowerCase()}`);
  return `<button class="card vcard" data-act="mbVac"><span class="vch"><b>Vacinas</b><span class="go">Calendário</span></span>${p
    ? `<span class="vprox">${sub}</span>${p.l.map((l, i) => `<span class="vn">${nomeDe(l, tarde[i])}</span>`).join('')}` : ''}</button>`;
}

// O pé fica fixo na tela e diz o que é a sigla, mesmo com a lista aberta na idade.
export const vacinasPe = () => `<p class="vtop">SBP: Sociedade Brasileira de Pediatria</p>`;
// baby = { name, birth_date } ou nada.
export function vacinasHtml(baby, now = Date.now(), anotadas = []) {
  const dadas = new Map(anotadas.map(r => [r.dose_key, r]));
  const i = grupoDe(mesesDe(baby?.birth_date, now));
  // ageText conta até hoje; "now" serve aos testes, que passam a data por "at".
  const hoje = i < 0 ? '' : ageText(baby.birth_date, new Date(now - new Date(now).getTimezoneOffset() * 6e4).toISOString().slice(0, 10));
  const grupos = GRUPOS.map((g, k) => `<section class="arm"${k === i ? ' data-aqui' : ''}><div class="card vg"><h4>${g.t}</h4><ul>${g.l.map(l => linha(l, dadas.get(l.k), !dadas.has(l.k) && atrasada(l, baby?.birth_date, now, dadas))).join('')}</ul></div></section>`
    + (k === i ? `<div class="vhoje"><span>${esc(baby.name)} hoje${hoje ? ': ' + esc(hoje) : ''}</span></div>` : '')).join('');
  const fonte = f => `<a class="li" href="${f.url}" target="_blank" rel="noopener"><span><b>${f.nome}</b><small>${f.curto} · ${dia(f.data)}</small></span><span class="go">Abrir</span></a>`;
  return `${grupos}
    <div class="arm"><div class="card vfim"><p>Prematuros e crianças com algumas condições de saúde têm calendários próprios.</p>${fonte(FONTES.pni)}${fonte(FONTES.sbp)}<p>Conferido em ${dia(CONFERIDO)}</p></div></div>`;
}
