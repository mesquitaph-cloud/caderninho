// Calculadora de vacinas (item 246). A tabela é a do app (vacinas.js), uma fonte só: aqui só se tira o que é
// apenas do SUS e se trocam as frases que comparavam os dois calendários (a lista desta página é a da SBP).
// Tudo no navegador: a data não é enviada, guardada nem posta no endereço.
import { GRUPOS } from '../../vacinas.js';

// Só o que muda em relação ao app: d = dose, obs = o que aparece embaixo.
const COVID = { obs: 'Idade da dose: Ministério da Saúde.' }, REFORCO = { obs: 'De 4 a 6 anos.' };
export const TEXTOS = {
  'penta-2': { obs: 'Difteria, tétano, coqueluche, Hib e hepatite B. Também pode ser DTPa.' },
  'menc-3': { obs: 'A SBP prefere a ACWY.' },
  'covid-6': COVID, 'covid-7': COVID, 'covid-9': COVID,
  'varicela-15': { d: '2ª dose', obs: 'No SUS, é a 1ª dose.' },
  'dtp-48': REFORCO, 'vip-48': REFORCO,
};
export const TABELA = GRUPOS.map(g => ({ m: g.m, t: g.t, l: g.l.filter(l => l.sbp).map(l => ({ k: l.k, n: l.n, d: l.d, obs: l.obs, sus: Boolean(l.pni), alguns: Boolean(l.fora), ...TEXTOS[l.k] })) }))
  .filter(g => g.l.length);

const pad = n => String(n).padStart(2, '0');
export const hojeIso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// O dia em que a criança completa m meses. Mês mais curto: o último dia dele (nascido em 31 faz 3 meses em 30/04).
export function dataDe(nasc, m) {
  const [a, mes, d] = nasc.split('-').map(Number), i = a * 12 + mes - 1 + m, ano = Math.floor(i / 12), mm = i % 12;
  return `${String(ano).padStart(4, '0')}-${pad(mm + 1)}-${pad(Math.min(d, new Date(Date.UTC(ano, mm + 1, 0)).getUTCDate()))}`;
}
// { erro } ou { ate, prox }: os blocos já previstos até hoje e todos os seguintes, cada um com a data.
export function calcular(nasc, hoje = hojeIso()) {
  const p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(nasc || ''), t = p && new Date(nasc + 'T00:00:00Z');
  if (!p || isNaN(t) || t.toISOString().slice(0, 10) !== nasc) return { erro: 'Confira a data de nascimento.' };
  if (nasc > hoje) return { erro: 'Essa data ainda não chegou. Confira a data de nascimento.' };
  if (dataDe(nasc, 72) <= hoje) return { erro: 'Esta calculadora vai do nascimento aos 5 anos.' };
  const blocos = TABELA.map(g => ({ ...g, data: dataDe(nasc, g.m) }));
  return { ate: blocos.filter(b => b.data <= hoje), prox: blocos.filter(b => b.data > hoje) };
}

export const linha = l => `<li><div class="gd-vac-n"><span><b>${l.n}</b>${l.d ? ' <em>' + l.d + '</em>' : ''}</span>${l.sus ? '<i class="gd-vac-sus">SUS</i>' : ''}</div>`
  + `${l.alguns ? '<p class="gd-vac-al">Só em alguns casos</p>' : ''}${l.obs ? `<p>${l.obs}</p>` : ''}</li>`;
// Sem data (páginas do calendário completo), só a idade.
export const bloco = b => `<section class="gd-vac-b"><h3>${b.t}${b.data ? ` <span>${b.data.split('-').reverse().join('/')}</span>` : ''}</h3><ul>${b.l.map(linha).join('')}</ul></section>`;
export const LEGENDA = '<p class="gd-vac-leg"><i class="gd-vac-sus">SUS</i> o SUS recomenda dar nesta idade</p>';
// Primeiro a próxima leva, só ela; depois o que já estava previsto (Patrick, 28/12). O resto está no calendário completo.
export function html(r) {
  if (r.erro) return `<p class="gd-vac-msg">${r.erro}</p>`;
  return `${LEGENDA}
    <h2>Próximas</h2>${r.prox.length ? bloco(r.prox[0]) : '<p class="gd-vac-msg">Não há outras doses nesta calculadora, que vai até os 5 anos.</p>'}
    <a class="gd-get gd-site" href="/guias/calendario-de-vacinas-sbp">Ver o calendário completo</a>
    <h2>Previstas até hoje</h2><p class="gd-res-s">Pela idade, sem saber quais já foram dadas.</p>${r.ate.map(bloco).join('')}`;
}

if (typeof document !== 'undefined') {
  const campo = document.getElementById('nasc'), res = document.getElementById('res');
  document.getElementById('calc').addEventListener('submit', e => { e.preventDefault(); res.innerHTML = html(calcular(campo.value)); });
  // Mudou a data: o resultado antigo sai, para não ficar o de outra data na tela.
  campo.addEventListener('input', () => { res.innerHTML = ''; });
}
