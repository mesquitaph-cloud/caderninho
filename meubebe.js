// Aba "Meu bebê" (item 89, prévia): um álbum que a família preenche. Aqui só o que é desenho e texto; o app.js
// cuida dos dados e dos toques. Sem avaliar o bebê: nada de "atrasado", "falta" ou "normal".
import { esc, ageText, shortDate, CAPI } from './util.js';
import { MOTOR } from './growth.js';

// Fases da tabela por idade (nota do item 89, 09/12). As frases de cada fase ainda NÃO foram aprovadas
// (texto 5 da lista): são as da tabela, provisórias. "de" e "ate" são em dias de vida (limites provisórios).
export const PHASES = [
  { id: 'f1', label: 'Semanas 1 e 2', de: 0, ate: 14, frases: ['Quase tudo é dormir e mamar, em sonecas curtas.', '{Ele} enxerga melhor de pertinho, uns 20 a 30 cm, e adora contraste forte.'],
    sug: ['Primeiro banho', 'Primeira saída de casa', 'Abriu bem os olhos'] },
  { id: 'f2', label: 'Semanas 3 e 4', de: 14, ate: 28, frases: ['Está mais tempo acordado! Já olha seu rosto de pertinho e começa a fixar o olhar por alguns segundos.'],
    sug: ['Fixou o olhar', 'Olhou nos olhos', 'Conheceu os avós', 'Conheceu os primos'] },
  { id: 'f3', label: '1 a 2 meses', de: 28, ate: 91, frases: ['Chegou o sorriso de verdade, para você. {Ele} também começa a seguir com os olhos o que se mexe devagar.', 'Nessa hora é comum começarem as cólicas! Massagens e bolsa morna podem ajudar!'],
    marcos: ['Primeiro sorriso', 'Seguiu o brinquedo com os olhos', 'Primeiros sons'],
    sug: ['Primeiro sorriso', 'Seguiu o brinquedo com os olhos', 'Primeiros sons'] },
  { id: 'f4', label: '3 a 4 meses', de: 91, ate: 152, frases: ['O pescoço está mais firme e as mãozinhas viraram descoberta. {Ele} acompanha objetos com o olhar e vê as cores melhor.'],
    marcos: ['Firmou o pescoço', 'Primeira gargalhada', 'Descobriu as mãos'],
    sug: ['Firmou o pescoço', 'Primeira gargalhada', 'Descobriu as mãos', 'Dormiu a noite toda'] },
  { id: 'f5', label: '5 a 6 meses', de: 152, ate: 213, frases: ['Hora de virar de barriga para cima e para baixo! {Ele} alcança e pega o que vê, e enxerga melhor de longe.'],
    marcos: ['Rolou'],
    sug: ['Rolou', 'Primeira papinha', 'Primeira piscina', 'Desrolou', 'Primeira viagem'] },
  { id: 'f6', label: '7 a 9 meses', de: 213, ate: 305, frases: ['Senta sem apoio e começa a explorar o chão. Passa os objetos de uma mão para a outra.'],
    marcos: ['Sentou sem apoio', 'Engatinhou'],
    sug: ['Sentou sem apoio', 'Engatinhou', 'Primeiro dente', 'Primeira festa', 'Primeira vez no mar'] },
  { id: 'f7', label: '10 a 12 meses', de: 305, ate: 426, frases: ['Fica em pé com apoio e já faz pinça com o dedão e o indicador. Os primeiros balbucios com sentido estão chegando.'],
    marcos: ['Ficou em pé com apoio', 'Andou com apoio', 'Ficou em pé sozinho'],
    sug: ['Ficou em pé', 'Primeiros passos', 'Primeira palavra', 'Primeiro corte de cabelo', 'Primeiro aniversário'] },
  { id: 'f8', label: '15 a 18 meses', de: 426, ate: 9999, frases: ['Anda e explora tudo, quer fazer sozinho e imita o que vê. A casa virou parque.'],
    marcos: ['Andou sozinho'],
    sug: ['Andou sozinho', 'Primeira creche', 'Primeiro desenho'] },
];
// {Ele} vira Ela, Ele ou o nome do bebê, pelo sexo cadastrado.
export const frasesOf = (p, b) => { const e = b.sex === 'F' ? 'Ela' : b.sex === 'M' ? 'Ele' : b.name; return p.frases.map(f => f.replace('{Ele}', e)); };
export const daysOld = (birth, now = Date.now()) => Math.max(0, Math.floor((now - Date.parse(birth + 'T00:00')) / 864e5));
export const phaseOf = days => PHASES.find(p => days >= p.de && days < p.ate) || PHASES[0];

const ICO = {
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.4-2h6.2l1.4 2h2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
  album: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9.5" r="1.6"/><path d="M4.5 17l4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5"/></svg>',
};
export { ICO as MB_ICON };
// Cabeçalho: a inicial, o nome e a idade ("3 meses e 12 dias").
export function headerHtml(b, photo) {
  const idade = ageText(b.birth_date);
  return `<div class="mbh"><button class="mbav${photo ? ' ph' : ''}" data-act="mbBabyPhoto" aria-label="${photo ? 'Trocar a foto' : 'Adicionar foto'}">${photo ? `<img src="${esc(photo)}" alt="">` : `<span>${esc(b.name.charAt(0).toUpperCase())}</span>`}<i>${ICO.cam}</i></button>
    <div class="mbn"><h2>${esc(b.name)}</h2>${idade ? `<div class="mba">${esc(idade)}</div>` : ''}<button class="lnk mbaf" data-act="${photo ? 'mbBabyAdjust">Ajustar' : 'mbBabyPhoto">Adicionar foto'}</button></div></div>`;
}

// Cada fase mostra só os seus marcos (item 154), na ordem da lista "marcos". Os motores levam a faixa da OMS (MOTOR);
// nos outros, a fase vem do checklist do CDC (a idade em que 75% ou mais já fazem; cdc.gov/act-early/milestones,
// lido em 09/12/2026; Zubler et al., Pediatrics 2022). A idade nunca é mostrada.
export function marcosRows(b, milestones, p, now = Date.now()) {
  const m = daysOld(b.birth_date, now) / 30.4375, done = new Set(milestones.map(x => x.title));
  return (p.marcos || []).map(t => { const o = MOTOR.find(([n]) => n === t); return { t, lo: o?.[1], hi: o?.[2], done: done.has(t), m }; });
}
// A faixa de um marco num eixo de 0 a 18 meses, com o traço de hoje.
const MX = v => +(Math.min(18, v) / 18 * 200).toFixed(1);
const faixa = r => `<svg class="mbbar" viewBox="0 0 200 14" preserveAspectRatio="none" role="img" aria-label="Faixa da OMS"><rect class="mb" x="${MX(r.lo)}" y="3" width="${(MX(r.hi) - MX(r.lo)).toFixed(1)}" height="8" rx="4"/><line class="today" x1="${MX(r.m)}" x2="${MX(r.m)}" y1="0" y2="14"/></svg>`;
const linha = r => `<div class="mbrow">${r.done ? '<span class="mbdone" aria-label="registrado">✓</span>'
  : `<button class="small" data-act="mbQuick" data-val="${esc(r.t)}"><span class="sgi">Registrar</span></button>`}<div><span>${esc(r.t)}</span>${r.lo ? faixa(r) : ''}</div></div>`;

// Um cartão por fase, lado a lado (item 154). O da fase de hoje é "[nome] hoje" com a faixa de idade ao lado;
// os outros têm a faixa de idade como título. Cada um traz as frases e só os marcos da sua fase, um por linha.
function phaseCardHtml(p, rows, b, now) {
  const eixo = rows.some(r => r.lo) ? `<div class="mbeixo">${[0, 6, 12, 18].map(v => `<span>${v ? v + 'm' : '0'}</span>`).join('')}</div>` : '';
  return `<section class="card mbph" data-ph="${p.id}">${now ? `<div class="mbphh"><h3>${esc(b.name)} hoje</h3><span class="mbtag">${esc(p.label)}</span></div>` : `<div class="mbphh"><h3>${esc(p.label)}</h3></div>`}
    <p class="mbfr">${frasesOf(p, b).map(esc).join(' ')}</p>
    ${rows.length ? `<h4 class="mbmkh">Marcos do desenvolvimento</h4><div class="mbsg">${rows.map(linha).join('')}${eixo}</div>` : ''}</section>`;
}
export const phasesHtml = (cur, milestones, b, now = Date.now()) =>
  `<div class="mbcar" id="mbCar">${PHASES.map(p => phaseCardHtml(p, marcosRows(b, milestones, p, now), b, p.id === cur.id)).join('')}</div>`;

// Crescimento: as medidas numa tabela como a da Caderneta de Saúde da Criança (datas em cima, uma linha para cada
// medida, da mais antiga para a mais nova, a rolagem começa na mais nova) e "Anotar medida". O gráfico (guias Peso, Comprimento e
// Cabeça, com a faixa da OMS) já vem aberto em cima; tocar na tabela abre a lista para editar as medidas.
export function growthCardHtml(chart = '') {
  return `<section class="card mbg"><h3>Crescimento</h3>${chart}<button class="ghost" data-act="newWeight">Anotar medida</button></section>`;
}

// Linha do tempo. Os cartões são posicionados depois de desenhados (layoutTimeline, no app.js), porque a
// altura de cada um depende da foto e do texto. Aqui só o miolo: o alto (capivara e "Hoje"), os cartões,
// os pontos das medidas, os marcadores de mês e o pé ("Nasceu").
export function timelineHtml(b, moments, measures, today, photos = {}, birth = '') {
  const born = `Nasceu · ${esc(b.birth_date.split('-').reverse().join('/'))}`;
  const card = (m, i) => {
    const idade = ageText(b.birth_date, m.happened_on), ph = photos[m.id] || [];
    return `<article class="tlc ${i % 2 ? 'r' : 'l'}" data-t="${Date.parse(m.happened_on + 'T12:00')}" data-id="${esc(m.id)}">
      ${ph.length ? `<div class="tlp${ph.length > 1 ? ' multi' : ''}">${ph.map(u => `<img src="${esc(u)}" alt="Foto: ${esc(m.title)}" loading="lazy" data-act="mbView">`).join('')}</div>` : ''}
      <button class="tlb" data-act="mbEdit" data-val="${esc(m.id)}"><b>${esc(m.title)}</b><span>${esc(shortDate(m.happened_on))}</span>${idade ? `<small>${esc(idade)}</small>` : ''}</button>${ph.length ? '' : `<button class="tlf" data-act="mbPhoto" data-val="${esc(m.id)}">+ foto</button>`}</article>`;
  };
  const dots = measures.map(w => `<i class="tld" data-t="${Date.parse(w.measured_on + 'T12:00')}"></i>`).join('');
  return `<section class="mbtl" id="mbTl" data-birth="${Date.parse(b.birth_date + 'T12:00')}" data-today="${Date.parse(today + 'T12:00')}">
    <h3 class="mbtlh">Linha do tempo</h3>
    <div class="tlbox" id="tlBox"><span class="tlline" aria-hidden="true"></span>
      <div class="tltop" id="tlTop"><span class="tlcapi" aria-hidden="true">${CAPI}</span><b>Hoje</b></div>
      ${moments.map(card).join('')}${dots}
      <div class="tlbirth${birth ? ' has' : ''}" id="tlBirth"><i></i>${birth
        ? `<div class="tlbc"><img src="${esc(birth)}" alt="Foto: nascimento" data-act="mbView"><button data-act="mbBirth">${born}</button></div>`
        : `<span>${born}</span><button class="tlf" data-act="mbBirthPhoto">+ foto</button>`}</div></div></section>`;
}

// "2 meses" nos marcadores da linha ("1 mês", "1 ano", "1 ano e 2 meses").
export function monthMark(n) {
  if (n < 12) return n === 1 ? '1 mês' : n + ' meses';
  const a = Math.floor(n / 12), m = n % 12;
  return (a === 1 ? '1 ano' : a + ' anos') + (m ? ' e ' + (m === 1 ? '1 mês' : m + ' meses') : '');
}
