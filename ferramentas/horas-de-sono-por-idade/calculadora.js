// Calculadora de horas de sono por idade. Valores: os dos guias /guias/horas-de-sono (Tabela 2) e
// /guias/janela-de-sono (Tabela 3) de Galland et al., Sleep Medicine Reviews, 2012, uma fonte só.
// Tudo no navegador: nada é enviado nem guardado.
const $ = id => document.getElementById(id);

// [rótulo, média, mínimo e máximo de 95% (horas, em minutos), faixa das sonecas]
const SONO = [
  ['até 2 meses', 876, 558, 1200, 0],
  ['3 meses', 816, 564, 1068, 0],
  ['6 meses', 774, 528, 1020, 1],
  ['9 meses', 756, 564, 948, 1],
  ['12 meses', 774, 606, 948, 2],
  ['1 a 2 anos', 756, 600, 912, 2],
];
// [faixa, média, mín., máx.]
const SONECAS = [['de 0 a 5 meses', 3.1, 1.2, 5.0], ['de 6 a 11 meses', 2.2, 0.9, 3.5], ['de 1 a 2 anos', 1.2, 0.4, 2.1]];

const hm = min => Math.floor(min / 60) + 'h' + String(min % 60).padStart(2, '0');
const dec = n => n.toFixed(1).replace('.', ',');

function calcular() {
  const r = SONO[+$('idade').value], s = SONECAS[r[4]], out = $('res');
  const quando = r[0] === 'até 2 meses' ? 'Até 2 meses' : r[0] === '1 a 2 anos' ? 'De 1 a 2 anos' : 'Aos ' + r[0];
  out.hidden = false;
  out.innerHTML = '<p class="gd-res-t">' + quando + ', a média é de <b>' + hm(r[1]) + '</b> de sono em 24 horas</p>'
    + '<p class="gd-res-s">Ficam entre ' + hm(r[2]) + ' e ' + hm(r[3]) + ' 95% dos bebês saudáveis, somando dia e noite.</p>'
    + '<p class="gd-res-t">Sonecas: média de <b>' + dec(s[1]) + '</b> por dia</p>'
    + '<p class="gd-res-s">Entre ' + dec(s[2]) + ' e ' + dec(s[3]) + ' para 95% dos bebês, na faixa ' + s[0] + '.</p>';
}

$('calc').addEventListener('submit', e => { e.preventDefault(); calcular(); });
$('idade').addEventListener('change', calcular);
calcular();
