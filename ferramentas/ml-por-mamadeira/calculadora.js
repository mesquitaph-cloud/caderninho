// Calculadora de mamadeira. Valores por quilo: os do guia /guias/ml-por-idade (NHMRC 2012;
// Ministério da Saúde 2019), uma fonte só. Tudo no navegador: nada é enviado nem guardado.
const $ = id => document.getElementById(id);

// [idade em meses menor que, ml por quilo por dia]
const REF = [[3, 150], [6, 120], [Infinity, 100]];
const nf = n => Math.round(n).toLocaleString('pt-BR');
const r5 = n => Math.round(n / 5) * 5;

function idadeTexto(m) { return m === 0 ? 'com menos de 1 mês' : 'de ' + m + (m === 1 ? ' mês' : ' meses') + (m === 12 ? ' ou mais' : ''); }

function calcular() {
  const m = +$('idade').value, kg = parseFloat($('peso').value), n = +$('n').value, out = $('res');
  if (!(kg >= 1.5 && kg <= 20)) { out.hidden = true; return; }
  out.hidden = false;
  const k = REF.find(x => m < x[0])[1];
  const dia = kg * k;
  let h = '<p class="gd-res-t">Cerca de <b>' + nf(Math.round(dia / 10) * 10) + ' ml</b> no dia, ou <b>' + nf(r5(dia / n)) + ' ml</b> por mamadeira</p>'
    + '<p class="gd-res-s">Em ' + n + (n === 1 ? ' mamadeira' : ' mamadeiras') + '. Conta: ' + k + ' ml por quilo, por dia, para um bebê ' + idadeTexto(m) + '.</p>';
  if (m === 0) h += '<p class="gd-res-s">A conta vale a partir do 5º dia de vida. Antes disso, siga o pediatra.</p>';
  if (m >= 6) h += '<p class="gd-res-s">Com a comida entrando, o ml deixa de ser um bom guia sozinho.</p>';
  out.innerHTML = h;
}

$('calc').addEventListener('submit', e => { e.preventDefault(); calcular(); });
['idade', 'n'].forEach(id => $(id).addEventListener('change', calcular));
$('peso').addEventListener('input', calcular);
calcular();
