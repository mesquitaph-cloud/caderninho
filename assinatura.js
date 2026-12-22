// PRÉVIA (item 169, passo 18): tela de assinatura. Só a aparência e os textos, sem compra: "Assinar",
// "Restaurar compra" e "Gerenciar assinatura" não fazem nada aqui. Textos aprovados pelo Patrick em 22/12/2026
// (vault: "Tela de assinatura - proposta" e "Textos aprovados do Soneca"); os PROVISÓRIOS estão marcados.
import { ICON, MESES_L, esc } from './util.js';

// Preço de EXEMPLO. No app, os três valores vêm da loja, já formatados, pela RevenueCat.
const PRECO = { anual: 'R$ 99,90', anualMes: 'R$ 8,33', mensal: 'R$ 14,90', anualN: 99.9, mensalN: 14.9 };
// Quanto o anual sai mais barato que 12 meses do mensal: a conta sai dos preços da loja, arredondada para baixo.
// Texto do selo: PROVISÓRIO, a aprovar.
const SELO = `<span class="assl">Economize ${Math.floor((1 - PRECO.anualN / (PRECO.mensalN * 12)) * 100)}%</span>`;

// "4 de fevereiro"; de outro ano, "10 de janeiro de 2028".
export function dataLonga(t, agora = Date.now()) {
  const d = new Date(t);
  return d.getDate() + ' de ' + MESES_L[d.getMonth()].toLowerCase() + (d.getFullYear() !== new Date(agora).getFullYear() ? ' de ' + d.getFullYear() : '');
}
// A situação da família, a partir de acesso_da_familia e da linha de `assinaturas` (supabase/047):
// 'assinante' | 'pioneira' | 'gratis' (dentro dos 30 dias) | 'basico' (depois, sem assinar).
export function situacao(acesso, ass, agora = Date.now()) {
  if (ass && Date.parse(ass.valida_ate) > agora) return 'assinante';
  if (!acesso || (acesso.acesso_completo && !acesso.termina_em)) return 'pioneira';
  return acesso.acesso_completo ? 'gratis' : 'basico';
}
// A linha do Perfil.
export const linhaPerfil = (sit, ate) => ({
  gratis: 'Tudo aberto até ' + (ate ? dataLonga(ate) : ''),
  basico: 'Plano básico',
  assinante: 'Ativa para a família toda',
  pioneira: 'Grátis, sem prazo para acabar',
})[sit];

/* ---------- a folha ---------- */
const LISTA = [
  ['sleep', '--c-sleep', 'Janela de sono e avisos'],
  ['trends', '--c-feed', 'Tendências e Meu bebê'],
  ['med', '--c-med', 'Remédios, com lembretes'],
  ['care', '--c-care', 'Sintomas, tarefas e cuidados'],
  ['clip', '--muted', 'Relatório para o pediatra'],
];
// A parte de cima, igual no Perfil e no onboarding: título, frase e lista.
const TITULO = 'O Soneca completo para a família toda';
const oQueTem = () => '<p class="astx">Uma pessoa assina e todos da família usam, inclusive quem entrar depois.</p>'
  + `<ul class="asls">${LISTA.map(([k, c, t]) => `<li><span style="color:var(${c})">${ICON[k]}</span>${t}</li>`).join('')}</ul>`;
const MARCA = '<span class="asmk" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5"/></svg></span>';
const cabeca = t => `<div class="grab"></div><div class="shead"><h3>${esc(t)}</h3><button class="x" data-act="close" aria-label="Fechar">×</button></div>`;
const plano = (v, on, nome, preco, per, extra, selo = '') => `<button type="button" class="asp${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-act="asPlano" data-val="${v}">`
  + `<span class="aspn">${nome}</span><b>${preco}</b><span class="aspp">${per}</span>${extra ? `<small>${extra}</small>` : ''}${selo}</button>`;

// sit e ate: a situação e a data; quemAssinou: fui eu que assinei; android: a loja do texto.
export function folhaHtml({ sit, ate, renova, quemAssinou, plano: pl = 'anual', android }) {
  if (sit === 'assinante' || sit === 'pioneira') {
    const [a, b] = sit === 'pioneira' ? ['Sua família tem tudo grátis, sem prazo para acabar.', '']
      : ['A assinatura da família está ativa.', quemAssinou ? `Renova em ${dataLonga(renova)}.` : 'Você já tem tudo.'];
    return cabeca('Assinatura')
      + `<div class="sbody"><div class="asok">${MARCA}<p><b>${a}</b>${b ? `<span>${b}</span>` : ''}</p></div></div>`
      + (sit === 'assinante' && quemAssinou ? '<div class="sfoot"><button class="save" data-act="asGerir">Gerenciar assinatura</button></div>' : '');
  }
  return cabeca(TITULO)
    + '<div class="sbody">' + oQueTem()
    + '<div class="g2" role="radiogroup" aria-label="Plano">'
    + plano('anual', pl === 'anual', 'Anual', PRECO.anual, 'por ano', `Equivale a<br>${PRECO.anualMes} por mês`, SELO)
    + plano('mensal', pl === 'mensal', 'Mensal', PRECO.mensal, 'por mês', '') + '</div>'
    + '<div class="aslk"><button data-act="asRestaurar">Restaurar compra</button><a href="/termos" target="_blank" rel="noopener">Termos de Uso</a><a href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a></div>'
    + '<p class="asrd">PHM GP Serviços Médicos Ltda · CNPJ 30.550.881/0001-85 · Rua Albion, 229, conjunto 71, Lapa, CEP 05077-130, São Paulo (SP) · patrick@soneca.app.br</p></div>'
    + '<div class="sfoot asft">'
    + (sit === 'gratis' ? `<p class="asnt">Você já tem tudo grátis até ${dataLonga(ate)}. Se assinar agora, a cobrança começa hoje.</p>` : '')
    + '<button class="save" data-act="asAssinar">Assinar</button>'
    + `<p class="asrn">Renova sozinha até você cancelar, nos ajustes ${android ? 'do Google Play' : 'da App Store'}.</p></div>`;
}

/* ---------- onboarding: a última tela, depois da conta e de "Criar família" ---------- */
// Três opções, uma embaixo da outra: Anual, Mensal e o plano gratuito (botão pedido pelo Patrick em 22/12).
// O destaque é do Anual; tocar num plano, no app, abre a compra da loja. A frase dos 30 dias é a aprovada em 21/12.
const opcao = (v, on, nome, preco, per, extra, selo = '') => `<button type="button" class="asp aslin${on ? ' on' : ''}" aria-pressed="${on}" data-oferta="${v}">`
  + `<span><span class="aspn">${nome}</span>${extra ? `<small>${extra}</small>` : ''}</span><span class="aslp"><b>${preco}</b><span class="aspp">${per}</span></span>${selo}</button>`;
export const ofertaHtml = ({ plano: pl = 'anual', android } = {}) => `<div class="asof"><h1>${TITULO}</h1>${oQueTem()}</div>`
  + '<div class="asop">' + opcao('anual', pl === 'anual', 'Anual', PRECO.anual, 'por ano', `Equivale a ${PRECO.anualMes.replace(' ', '\u00a0')} por mês`, SELO)
  + opcao('mensal', pl === 'mensal', 'Mensal', PRECO.mensal, 'por mês', '')
  + '<button class="asp asgr" type="button" data-oferta="gratis">Começar no plano gratuito</button></div>'
  + '<p class="asrd asof2">Nos primeiros 30 dias, você tem acesso à janela de sono do seu bebê e a tudo que o app oferece. Depois, fica no plano básico, que é grátis, ou assina para manter tudo.</p>'
  + `<p class="asrd asof2">Se assinar agora, a cobrança começa hoje. Renova sozinha até você cancelar, nos ajustes ${android ? 'do Google Play' : 'da App Store'}.</p>`
  + '<div class="aslk asof2"><button type="button" data-oferta="restaurar">Restaurar compra</button><a href="/termos" target="_blank" rel="noopener">Termos de Uso</a><a href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a></div>';
