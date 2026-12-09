// Aba "Meu bebê" (item 89, prévia): um álbum que a família preenche. Aqui só o que é desenho e texto; o app.js
// cuida dos dados e dos toques. Sem avaliar o bebê: nada de "atrasado", "falta" ou "normal".
import { esc, ageText, shortDate, CAPI } from './util.js';

// Fases da tabela por idade (nota do item 89, 09/12). As frases de cada fase ainda NÃO foram aprovadas
// (texto 5 da lista): são as da tabela, provisórias. "de" e "ate" são em dias de vida (limites provisórios).
export const PHASES = [
  { id: 'f1', label: 'Semanas 1 e 2', de: 0, ate: 14, frases: ['Quase tudo é dormir e mamar, em sonecas curtas.', '{Ele} enxerga melhor de pertinho, uns 20 a 30 cm, e adora contraste forte.'],
    sug: ['Primeiro banho', 'Primeira saída de casa', 'Abriu bem os olhos'] },
  { id: 'f2', label: 'Semanas 3 e 4', de: 14, ate: 28, frases: ['Está mais tempo acordado! Já olha seu rosto de pertinho e começa a fixar o olhar por alguns segundos.'],
    sug: ['Fixou o olhar', 'Olhou nos olhos', 'Conheceu os avós', 'Conheceu os primos'] },
  { id: 'f3', label: '1 a 2 meses', de: 28, ate: 91, frases: ['Chegou o sorriso de verdade, para você. {Ele} também começa a seguir com os olhos o que se mexe devagar.', 'Nessa hora é comum começarem as cólicas! Massagens e bolsa morna podem ajudar!'],
    sug: ['Primeiro sorriso', 'Seguiu o brinquedo com os olhos', 'Primeiros sons'] },
  { id: 'f4', label: '3 a 4 meses', de: 91, ate: 152, frases: ['O pescoço está mais firme e as mãozinhas viraram descoberta. {Ele} acompanha objetos com o olhar e vê as cores melhor.'],
    sug: ['Firmou o pescoço', 'Primeira gargalhada', 'Descobriu as mãos', 'Dormiu a noite toda'] },
  { id: 'f5', label: '5 a 6 meses', de: 152, ate: 213, frases: ['Hora de virar de barriga para cima e para baixo! {Ele} alcança e pega o que vê, e enxerga melhor de longe.'],
    sug: ['Rolou', 'Primeira papinha', 'Primeira piscina', 'Desrolou', 'Primeira viagem'] },
  { id: 'f6', label: '7 a 9 meses', de: 213, ate: 305, frases: ['Senta sem apoio e começa a explorar o chão. Passa os objetos de uma mão para a outra.'],
    sug: ['Sentou sem apoio', 'Engatinhou', 'Primeiro dente', 'Primeira festa', 'Primeira vez no mar'] },
  { id: 'f7', label: '10 a 12 meses', de: 305, ate: 426, frases: ['Fica em pé com apoio e já faz pinça com o dedão e o indicador. Os primeiros balbucios com sentido estão chegando.'],
    sug: ['Ficou em pé', 'Primeiros passos', 'Primeira palavra', 'Primeiro corte de cabelo', 'Primeiro aniversário'] },
  { id: 'f8', label: '15 a 18 meses', de: 426, ate: 9999, frases: ['Anda e explora tudo, quer fazer sozinho e imita o que vê. A casa virou parque.'],
    sug: ['Andou sozinho', 'Primeira creche', 'Primeiro desenho'] },
];
// {Ele} vira Ela, Ele ou o nome do bebê, pelo sexo cadastrado.
export const frasesOf = (p, b) => { const e = b.sex === 'F' ? 'Ela' : b.sex === 'M' ? 'Ele' : b.name; return p.frases.map(f => f.replace('{Ele}', e)); };
export const daysOld = (birth, now = Date.now()) => Math.max(0, Math.floor((now - Date.parse(birth + 'T00:00')) / 864e5));
export const phaseOf = days => PHASES.find(p => days >= p.de && days < p.ate) || PHASES[0];

// Cabeçalho: a inicial, o nome e a idade ("3 meses e 12 dias").
export function headerHtml(b) {
  const idade = ageText(b.birth_date);
  return `<div class="mbh"><div class="mbav" aria-hidden="true"><span>${esc(b.name.charAt(0).toUpperCase())}</span></div>
    <div class="mbn"><h2>${esc(b.name)}</h2>${idade ? `<div class="mba">${esc(idade)}</div>` : ''}</div></div>`;
}

// "[nome] hoje" com a faixa de idade ao lado: as frases da fase e até 3 sugestões, cada uma com "Registrar".
export function phaseCardHtml(p, sugs, b) {
  return `<section class="card mbph"><div class="mbphh"><h3>${esc(b.name)} hoje</h3><span class="mbtag">${esc(p.label)}</span></div>
    <p class="mbfr">${frasesOf(p, b).map(esc).join(' ')}</p>
    ${sugs.length ? `<div class="mbsg">${sugs.map(t => `<div class="mbs"><span>${esc(t)}</span><button class="small" data-act="mbQuick" data-val="${esc(t)}"><span class="sgi">Registrar</span></button></div>`).join('')}</div>` : ''}
    <button class="lnk mball" data-act="mbPhases">Ver todas as fases</button></section>`;
}

// Crescimento: as medidas numa tabela como a da Caderneta de Saúde da Criança (datas em cima, uma linha para cada
// medida, da mais antiga para a mais nova, a rolagem começa na mais nova) e "Anotar medida". O gráfico (guias Peso, Comprimento e
// Cabeça, com a faixa da OMS) já vem aberto em cima; tocar na tabela abre a lista para editar as medidas.
export function growthCardHtml(ms, chart = '') {
  const num = (v, d) => v == null ? '–' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: d });
  const dd = ymd => ymd.slice(8, 10) + '/' + ymd.slice(5, 7), yy = ymd => ymd.slice(2, 4);
  const rows = [['Peso (kg)', m => num(m.grams == null ? null : m.grams / 1000, 3)], ['Comprimento (cm)', m => num(m.cm, 1)], ['Cabeça (cm)', m => num(m.head_cm, 1)]];
  const table = `<div class="mbt" data-act="mbCurves" role="button" tabindex="0" aria-label="Ver as curvas"><table><thead><tr><th scope="col"></th>${ms.map(m => `<th scope="col">${dd(m.measured_on)}<small>${yy(m.measured_on)}</small></th>`).join('')}</tr></thead>
    <tbody>${rows.map(([n, f]) => `<tr><th scope="row">${n}</th>${ms.map(m => `<td>${f(m)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `<section class="card mbg"><h3>Crescimento</h3>${chart}${ms.length ? table : '<p class="mbnone">Nenhuma medida ainda.</p>'}
    <button class="ghost" data-act="newWeight">Anotar medida</button></section>`;
}

// Linha do tempo. Os cartões são posicionados depois de desenhados (layoutTimeline, no app.js), porque a
// altura de cada um depende da foto e do texto. Aqui só o miolo: o alto (capivara e "Hoje"), os cartões,
// os pontos das medidas, os marcadores de mês e o pé ("Nasceu").
export function timelineHtml(b, moments, measures, today) {
  const card = (m, i) => {
    const idade = ageText(b.birth_date, m.happened_on);
    return `<article class="tlc ${i % 2 ? 'r' : 'l'}" data-t="${Date.parse(m.happened_on + 'T12:00')}" data-id="${esc(m.id)}">
      <button class="tlb" data-act="mbEdit" data-val="${esc(m.id)}"><b>${esc(m.title)}</b><span>${esc(shortDate(m.happened_on))}</span>${idade ? `<small>${esc(idade)}</small>` : ''}</button></article>`;
  };
  const dots = measures.map(w => `<i class="tld" data-t="${Date.parse(w.measured_on + 'T12:00')}"></i>`).join('');
  return `<section class="mbtl" id="mbTl" data-birth="${Date.parse(b.birth_date + 'T12:00')}" data-today="${Date.parse(today + 'T12:00')}">
    <h3 class="mbtlh">Linha do tempo</h3>
    <div class="tlbox" id="tlBox"><span class="tlline" aria-hidden="true"></span>
      <div class="tltop" id="tlTop"><span class="tlcapi" aria-hidden="true">${CAPI}</span><b>Hoje</b></div>
      ${moments.map(card).join('')}${dots}
      <div class="tlbirth" id="tlBirth"><i></i><span>Nasceu · ${esc(b.birth_date.split('-').reverse().join('/'))}</span></div></div></section>`;
}

// "2 meses" nos marcadores da linha ("1 mês", "1 ano", "1 ano e 2 meses").
export function monthMark(n) {
  if (n < 12) return n === 1 ? '1 mês' : n + ' meses';
  const a = Math.floor(n / 12), m = n % 12;
  return (a === 1 ? '1 ano' : a + ' anos') + (m ? ' e ' + (m === 1 ? '1 mês' : m + ' meses') : '');
}

// Todas as fases (passadas e futuras): a de hoje marcada.
export function phasesSheetHtml(cur, saved, b) {
  return PHASES.map(p => `<section class="mbfs${p.id === cur.id ? ' now' : ''}"><div class="mbphh"><h4>${esc(p.label)}</h4>${p.id === cur.id ? '<span class="mbtag">Esta fase</span>' : ''}</div>
    <p>${frasesOf(p, b).map(esc).join(' ')}</p>
    <div class="mbsg">${p.sug.map(t => saved.has(t)
      ? `<div class="mbs"><span>${esc(t)}</span><span class="mbdone" aria-label="registrado">✓</span></div>`
      : `<div class="mbs"><span>${esc(t)}</span><button class="small" data-act="mbQuick" data-val="${esc(t)}"><span class="sgi">Registrar</span></button></div>`).join('')}</div></section>`).join('');
}

// Marcos do desenvolvimento: a faixa da OMS de cada marco motor (percentil 1 ao 99) e a linha de hoje; o marco que a
// família registrou aparece marcado, no dia registrado. Sem avaliar: só a faixa e o ponto.
export const marcosCardHtml = chart => `<section class="card mbmk"><h3>Marcos do desenvolvimento</h3>${chart}</section>`;
