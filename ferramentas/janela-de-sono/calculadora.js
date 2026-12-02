// Calculadora de janela de sono. A tabela por idade é a do app (janela.js), uma fonte só.
// Tudo no navegador: nada é enviado nem guardado.
import { REF, fmtDur } from '/janela.js';

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const clock = min => { const t = ((min % 1440) + 1440) % 1440, h = Math.floor(t / 60), m = t % 60; return h + 'h' + (m ? pad(m) : ''); };

function idadeTexto(m) { return m === 0 ? 'com menos de 1 mês' : 'de ' + m + (m === 1 ? ' mês' : ' meses'); }

function calcular() {
  const m = +$('idade').value, t = $('acordou').value, out = $('res');
  if (!t) { out.hidden = true; return; }
  out.hidden = false;
  const r = REF.find(x => m < x[0]);
  if (!r) {
    out.innerHTML = '<p class="gd-res-t">Sem faixa de referência a partir de 12 meses.</p><p class="gd-res-s">Observe os sinais de sono do seu bebê.</p>';
    return;
  }
  const [h, mi] = t.split(':').map(Number), base = h * 60 + mi;
  out.innerHTML = '<p class="gd-res-t">Próxima soneca entre <b>' + clock(base + r[1]) + '</b> e <b>' + clock(base + r[2]) + '</b></p>'
    + '<p class="gd-res-s">Para um bebê ' + idadeTexto(m) + ', a referência é de ' + fmtDur(r[1] * 60000) + ' a ' + fmtDur(r[2] * 60000) + ' acordado.</p>';
}

$('calc').addEventListener('submit', e => { e.preventDefault(); calcular(); });
$('idade').addEventListener('change', calcular);
$('acordou').addEventListener('input', calcular);
calcular();
