// Assinatura (item 169): a situação da família e o desenho das telas. A compra em si fica em compra.js.
// Textos aprovados pelo Patrick em 22/12/2026, com a v06 da prévia (vault: "Tela de assinatura - proposta" e
// "Textos aprovados do Soneca"): não mudar sem nova aprovação.
// "Vale até {data}." (cancelada com tempo pago) aprovado em 23/12.
// No app, planos e preços aparecem sempre: sem resposta da loja valem os de reserva (PRECOS_RESERVA), e os da loja
// os substituem quando chegam. Sem preços (precos = null: o site), não aparece plano, preço nem botão de assinar.
import { ICON, MESES_L, esc } from './util.js';

// Os preços de reserva do app, só aqui. O resto (por mês, selo) sai dos mesmos números.
const ANUAL = 99.9, MENSAL = 14.9;
const reais = n => 'R$ ' + n.toFixed(2).replace('.', ',');
export const PRECOS_RESERVA = { anual: reais(ANUAL), anualMes: reais(Math.round(ANUAL / 12 * 100) / 100), mensal: reais(MENSAL), anualN: ANUAL, mensalN: MENSAL };
// Quando assinar ou restaurar não consegue falar com a loja (aprovado em 23/12).
export const LOJA_FALHOU = 'Não foi possível abrir a loja agora. Tente de novo.';
// Restaurar quando a conta da loja não tem assinatura (aprovado em 24/12).
export const NADA_RESTAURAR = 'Nenhuma assinatura para restaurar.';

// O selo: quanto o anual sai mais barato que 12 meses, arredondado para baixo.
const selo = p => { const n = Math.floor((1 - p.anualN / (p.mensalN * 12)) * 100); return n > 0 ? `<span class="assl">Economize ${n}%</span>` : ''; };

// "4 de fevereiro"; de outro ano, "10 de janeiro de 2028".
export function dataLonga(t, agora = Date.now()) {
  const d = new Date(t);
  return d.getDate() + ' de ' + MESES_L[d.getMonth()].toLowerCase() + (d.getFullYear() !== new Date(agora).getFullYear() ? ' de ' + d.getFullYear() : '');
}
// A situação da família, a partir de acesso_da_familia (supabase/048): 'assinante' | 'pioneira' | 'gratis'
// (dentro dos 30 dias) | 'basico' (depois, sem assinar). null = sem data de corte (ou sem resposta): nada de
// assinatura aparece no app.
export const situacao = acesso => ({ assinante: 'assinante', pioneira: 'pioneira', periodo_gratis: 'gratis', sem_assinatura: 'basico' })[acesso?.motivo] || null;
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
  ['trends', '--c-feed', 'Tendências e retrospectiva'],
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
// O cartão de um plano, igual no Perfil e no onboarding: um embaixo do outro. at: os atributos do toque de cada tela.
const opcao = (v, on, nome, preco, per, extra, at, marca = '') => `<button type="button" class="asp aslin${on ? ' on' : ''}" ${at(v, on)}>`
  + `<span><span class="aspn">${nome}</span>${extra ? `<small>${extra}</small>` : ''}</span><span class="aslp"><b>${esc(preco)}</b><span class="aspp">${per}</span></span>${marca}</button>`;
const planos = (p, pl, at) => opcao('anual', pl === 'anual', 'Anual', p.anual, 'por ano', p.anualMes ? `Equivale a ${esc(p.anualMes).replace(/\s/g, '\u00a0')} por mês` : '', at, selo(p))
  + opcao('mensal', pl === 'mensal', 'Mensal', p.mensal, 'por mês', '', at);
const LEGAIS = '<a href="/termos" target="_blank" rel="noopener">Termos de Uso</a><a href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a>';
const RODAPE = '<p class="asrd">PHM GP Serviços Médicos Ltda · CNPJ 30.550.881/0001-85 · Rua Albion, 229, conjunto 71, Lapa, CEP 05077-130, São Paulo (SP) · patrick@soneca.app.br</p>';

// "10/02"; de outro ano, "10/02/2028".
export function dataCurta(t, agora = Date.now()) {
  const d = new Date(t), dois = n => String(n).padStart(2, '0');
  return dois(d.getDate()) + '/' + dois(d.getMonth() + 1) + (d.getFullYear() !== new Date(agora).getFullYear() ? '/' + d.getFullYear() : '');
}

// sit e ate: a situação e a data; quemAssinou: fui eu que assinei; ativa: a assinatura vai renovar;
// cancelada: a renovação foi desligada
// (renova passa a ser o fim do que foi pago); gerir: este aparelho abre os ajustes da loja.
export function folhaHtml({ sit, ate, renova, quemAssinou, ativa, cancelada, gerir, precos, plano: pl = 'anual' }) {
  if (sit === 'assinante' || sit === 'pioneira') {
    const [a, b] = sit === 'pioneira' ? ['Sua família tem tudo grátis, sem prazo para acabar.', '']
      : ['A assinatura da família está ativa.', !quemAssinou ? 'Você já tem tudo.' : ativa && renova ? `Renova em ${dataLonga(renova)}.`
        : cancelada && Date.parse(renova) > Date.now() ? `Vale até ${dataCurta(renova)}.` : ''];
    return cabeca('Assinatura')
      + `<div class="sbody"><div class="asok">${MARCA}<p><b>${a}</b>${b ? `<span>${b}</span>` : ''}</p></div></div>`
      + (sit === 'assinante' && quemAssinou && gerir ? '<div class="sfoot"><button class="save" data-act="asGerir">Gerenciar assinatura</button></div>' : '');
  }
  return cabeca(TITULO)
    + '<div class="sbody">' + oQueTem()
    + (precos ? `<div class="asop" role="radiogroup" aria-label="Plano">${planos(precos, pl, (v, on) => `role="radio" aria-checked="${on}" data-act="asPlano" data-val="${v}"`)}</div>` : '')
    + `<div class="aslk">${precos ? '<button data-act="asRestaurar">Restaurar compra</button>' : ''}${LEGAIS}</div>`
    + RODAPE + '</div>'
    + (precos ? '<div class="sfoot asft">'
      + (sit === 'gratis' ? `<p class="asnt">Você já tem tudo grátis até ${dataLonga(ate)}. Se assinar agora, a cobrança começa hoje.</p>` : '')
      + '<button class="save" data-act="asAssinar">Assinar</button>'
      + '<p class="asrn">Renova sozinha até você cancelar.</p></div>' : '');
}

/* ---------- onboarding: a última tela, depois da conta e de "Criar família" ---------- */
// Três opções, uma embaixo da outra: Anual, Mensal e o plano gratuito; tocar num plano abre a compra da loja.
// Sem compra neste aparelho, fica só o plano gratuito e a frase aprovada em 21/12, inteira.
export const ofertaHtml = ({ plano: pl = 'anual', precos } = {}) => `<div class="asof"><h1>${TITULO}</h1><div class="arm"><div class="nicho">${oQueTem()}</div></div></div>`
  + '<div class="asop arm">' + (precos ? planos(precos, pl, (v, on) => `aria-pressed="${on}" data-oferta="${v}"`) : '')
  + '<button class="asp asgr" type="button" data-oferta="gratis">Começar no plano gratuito</button></div>'
  + '<p class="asrd asof2">Nos primeiros 30 dias, você tem acesso à janela de sono do seu bebê e a tudo que o app oferece.'
  + (precos ? '</p><p class="asrd asof2">Se assinar agora, a cobrança começa hoje. Renova sozinha até você cancelar.</p>'
    : ' Depois, fica no plano básico, que é grátis, ou assina para manter tudo.</p>')
  + `<div class="aslk asof2">${precos ? '<button type="button" data-oferta="restaurar">Restaurar compra</button>' : ''}${LEGAIS}</div>`;

/* ---------- cartão das famílias de antes do corte (texto aprovado em 21/12) ---------- */
// Janela no meio da tela, só pioneira e só depois que a data de corte chegou. Fechada, não volta.
export const cartaoKey = userId => 'cad-cartao169-' + userId;
export const cartaoPede = acesso => acesso?.motivo === 'pioneira' && acesso.corte_chegou === true;
export const CARTAO_HTML = '<div class="cbox c169" role="dialog" aria-modal="true" aria-labelledby="c169T" tabindex="-1"><button class="x" data-c169="x" aria-label="Fechar">×</button>'
  + '<h3 id="c169T">O Soneca vai passar a ser pago, mas para você continua grátis.</h3>'
  + '<p>Famílias criadas a partir de 3 de janeiro terão o modelo de assinatura. A sua já estava aqui antes, então continua com acesso gratuito e sem prazo para acabar.</p></div>';
