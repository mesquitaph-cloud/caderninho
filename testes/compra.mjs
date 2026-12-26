// compra.js (item 169) com o plugin da RevenueCat de mentira: sem chave, na web, sem produtos, cancelar,
// pendente, sem rede, já assinado, restaurar, gerenciar e troca de família.   node testes/compra.mjs
import { criarCompra, compra as padrao } from '../compra.js';
import { RC_APPLE_KEY, RC_GOOGLE_KEY } from '../config.js';

let falhas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { falhas++; console.log('FALHOU:', m); } };
console.warn = () => {};
const erro = code => Object.assign(new Error('x'), { code });
const produto = (identifier, price, priceString) => ({ identifier: '$rc_' + identifier, presentedOfferingContext: { offeringIdentifier: 'default' },
  product: { identifier, price, priceString, pricePerMonthString: identifier.includes('anual') ? 'R$ 8,33' : priceString } });
const APPLE = [produto('br.app.soneca.mensal', 14.9, 'R$ 14,90'), produto('br.app.soneca.anual', 99.9, 'R$ 99,90')];
const GOOGLE = [produto('soneca_anual:anual', 99.9, 'R$ 99,90'), produto('soneca_mensal:mensal', 14.9, 'R$ 14,90')];
const ATIVO = { entitlements: { active: { full_access: { expirationDate: '2028-01-01T00:00:00Z', willRenew: true } } }, managementURL: 'https://loja/gerir' };
const NADA = { entitlements: { active: {} }, managementURL: null };

// O plugin: M guarda o que foi chamado e o que responder.
function monta({ plat = 'ios', chaves = { ios: 'appl_teste', android: 'goog_teste' }, pacotes = APPLE, prazo, ...M } = {}) {
  M.chamou = []; M.id = null; M.info ??= NADA; M.abertos = [];
  const anota = (...a) => M.chamou.push(a.join(':'));
  const P = {
    isConfigured: async () => { if (M.prende) await M.prende; return { isConfigured: !!M.id }; },
    configure: async o => { anota('configure', o.apiKey, o.appUserID); M.id = o.appUserID; },
    getAppUserID: async () => ({ appUserID: M.id }),
    logIn: async o => { anota('logIn', o.appUserID); M.id = o.appUserID; },
    getOfferings: async () => { await M.espera; if (M.semRede) throw erro('10'); return { all: { default: { availablePackages: pacotes } }, current: null }; },
    invalidateCustomerInfoCache: async () => {},
    getCustomerInfo: async () => ({ customerInfo: M.info }),
    setAttributes: async a => anota('quem', a.quem),
    purchasePackage: async ({ aPackage }) => { anota('comprar', aPackage.product.identifier); await new Promise(r => setTimeout(r, M.demoraNaCompra || 0)); if (M.falha) throw erro(M.falha); M.info = ATIVO; return { customerInfo: ATIVO }; },
    restorePurchases: async () => { anota('restaurar'); if (M.erroRestaurar) throw erro(M.erroRestaurar); M.info = M.temCompra ? ATIVO : M.info; return { customerInfo: M.info }; },
  };
  // Como o plugin de verdade do Capacitor: um Proxy que responde a qualquer nome. O "then" dele nunca chama
  // ninguém, então quem resolver uma promessa com o plugin fica esperando para sempre (item 169).
  const proxy = new Proxy(P, { get: (t, nome) => nome in t ? t[nome] : () => {} });
  const Capacitor = plat ? { isNativePlatform: () => true, getPlatform: () => plat, registerPlugin: n => { anota('plugin', n); return proxy; } } : undefined;
  return { M, c: criarCompra({ cap: () => Capacitor, chaves, prazo, abrir: u => M.abertos.push(u) }) };
}

// O plugin não pode sair sozinho de função async. Com prazo, para o erro aparecer em vez de o teste parar.
{
  const prazo = p => Promise.race([p, new Promise(r => setTimeout(r, 1000, 'travou'))]);
  for (const [nome, chama] of [['precos', c => c.precos('f1')], ['ativa', c => c.ativa('f1')],
    ['assinar', c => c.assinar('anual', 'f1', 'u')], ['restaurar', c => c.restaurar('f1', 'u')]]) {
    if (await prazo(chama(monta().c)) !== 'travou') { ok(true); continue; }
    console.log('FALHOU: plugin que responde a "then":', nome, 'não termina'); process.exit(1);
  }
}

// O config.js de verdade: só chaves públicas, cada loja com a sua. Na web, mesmo com chave, nada liga.
ok(/^appl_\w+$/.test(RC_APPLE_KEY) && /^goog_\w+$/.test(RC_GOOGLE_KEY), 'config.js: chaves públicas da Apple e do Google');
ok(padrao.disponivel() === false && await padrao.precos('fam') === null && await padrao.assinar('anual', 'fam') === false
  && await padrao.restaurar('fam') === false && await padrao.ativa('fam') === null, 'fora do app: nada disponível');

for (const [nome, op] of [['na web', { plat: null }], ['sem chave', { chaves: { ios: '', android: '' } }]]) {
  const { M, c } = monta(op);
  ok(await c.precos('f1') === null && !c.disponivel() && M.chamou.length === 0, nome + ': não liga o plugin');
}
{
  const { c } = monta({ pacotes: [] });
  ok(await c.precos('f1') === null && !c.disponivel(), 'sem produtos na loja: indisponível');
  const s = monta({ semRede: true });
  ok(await s.c.precos('f1') === null && !s.c.disponivel() && await s.c.assinar('anual', 'f1', 'u') === 'loja', 'sem rede: indisponível, e assinar avisa');
  ok(await monta({ pacotes: [] }).c.assinar('anual', 'f1', 'u') === 'loja', 'sem oferta: assinar avisa');
}
for (const [plat, pacotes, anual] of [['ios', APPLE, 'br.app.soneca.anual'], ['android', GOOGLE, 'soneca_anual:anual']]) {
  const { M, c } = monta({ plat, pacotes });
  const p = await c.precos('f1');
  ok(c.disponivel() && p.anual === 'R$ 99,90' && p.mensal === 'R$ 14,90' && p.anualMes === 'R$ 8,33' && p.anualN === 99.9 && p.mensalN === 14.9, plat + ': preços da loja');
  ok(M.chamou.includes(`configure:${plat === 'ios' ? 'appl' : 'goog'}_teste:f1`), plat + ': configura com o número da família');
  ok(await c.assinar('anual', 'f1', 'u1') === true && M.chamou.includes('comprar:' + anual), plat + ': assina o anual');
  ok(M.chamou.indexOf('quem:u1') < M.chamou.indexOf('comprar:' + anual), plat + ': a conta de quem compra vai antes da compra');
  const a = await c.ativa('f1');
  ok(a.renova && a.minha && a.ate, plat + ': ativa depois de comprar');
  await c.gerenciar();
  ok(M.abertos[0] === 'https://loja/gerir', plat + ': gerenciar abre o endereço da loja');
}
for (const [code, nome, volta] of [['1', 'cancelou', false], ['20', 'pendente', false], ['10', 'sem rede na compra', 'loja'], ['2', 'erro da loja', 'loja']]) {
  const { M, c } = monta({ falha: code });
  ok(await c.assinar('mensal', 'f1', 'u') === volta && !M.chamou.includes('restaurar'), nome + ': ' + volta);
}
// Loja que não responde antes da compra: avisa no prazo, e a resposta atrasada não abre compra nenhuma.
{
  let solta;
  const { M, c } = monta({ prazo: 50, espera: new Promise(r => { solta = r; }) });
  ok(await c.assinar('anual', 'f1', 'u') === 'loja', 'loja sem resposta: avisa');
  solta(); await new Promise(r => setTimeout(r, 30));
  ok(!M.chamou.some(x => x.startsWith('comprar')), 'e não compra depois do aviso');
}
// Uma chamada do plugin que nunca responde não prende a fila: o segundo toque compra. A resposta atrasada da
// primeira não configura de novo nem troca a família.
{
  let solta;
  const { M, c } = monta({ prazo: 50, prende: new Promise(r => { solta = r; }) });
  ok(await c.assinar('anual', 'f1', 'u') === 'loja' && await c.restaurar('f1', 'u') === 'loja', 'plugin preso: assinar e restaurar avisam');
  M.prende = null;
  await new Promise(r => setTimeout(r, 60));
  ok(await c.assinar('anual', 'f2', 'u') === true, 'plugin preso: o segundo toque compra');
  solta(); await new Promise(r => setTimeout(r, 30));
  ok(M.id === 'f2' && M.chamou.filter(x => /^(configure|logIn)/.test(x)).length === 1, 'resposta atrasada: não configura de novo nem troca de família');
  ok(M.chamou.filter(x => x.startsWith('comprar')).length === 1, 'e não compra duas vezes');
}
// A compra em si não tem prazo.
{
  const { c } = monta({ prazo: 50, demoraNaCompra: 150 });
  ok(await c.assinar('anual', 'f1', 'u') === true, 'compra demorada: sem limite');
}
{
  const { M, c } = monta({ falha: '6', temCompra: true });
  ok(await c.assinar('anual', 'f1', 'u') === true && M.chamou.includes('restaurar'), 'a conta da loja já tem: recupera em vez de cobrar');
}
{
  const { M, c } = monta({ info: ATIVO });
  ok(await c.assinar('anual', 'f1', 'u2') === true && !M.chamou.some(x => x.startsWith('comprar') || x.startsWith('quem')), 'segunda pessoa da família: não paga de novo');
  ok((await c.ativa('f1')).minha === false, 'e não aparece como quem assinou');
}
{
  const { M, c } = monta();
  ok(await c.restaurar('f1', 'u') === 'nada' && !M.chamou.some(x => x.startsWith('quem')), 'restaurar sem compra: nada a recuperar');
  M.temCompra = true;
  ok(await c.restaurar('f1', 'u') === true && M.chamou.includes('quem:u'), 'restaurar em outro aparelho');
}
// Os outros dois jeitos de não recuperar não são "nada": quem desiste e a loja que falha.
{
  const desiste = monta({ erroRestaurar: '1' });
  ok(await desiste.c.restaurar('f1', 'u') === false, 'restaurar: desistiu, sem aviso');
  const falha = monta({ erroRestaurar: '10' });
  ok(await falha.c.restaurar('f1', 'u') === 'loja', 'restaurar: erro da loja avisa que não abriu');
  ok(await monta({ plat: null }).c.restaurar('f1', 'u') === false, 'restaurar: sem plugin, sem aviso');
  ok(await monta({ falha: '6' }).c.assinar('anual', 'f1', 'u') === 'loja', 'a loja diz que já tem e não há o que recuperar: avisa como antes');
}
{
  const { M, c } = monta();
  await Promise.all([c.precos('f1'), c.ativa('f1')]);
  ok(M.chamou.filter(x => x.startsWith('configure')).length === 1, 'duas chamadas juntas: configura uma vez só');
  await c.precos('f2');
  ok(M.chamou.includes('logIn:f2'), 'trocou de família: logIn na nova');
  const s = monta({ plat: 'android' });
  await s.c.gerenciar();
  ok(s.M.abertos[0] === 'https://play.google.com/store/account/subscriptions?package=br.app.soneca', 'gerenciar sem dados: a página de assinaturas da loja');
}

console.log(falhas ? `${falhas} de ${total} falharam` : `todos os ${total} casos passaram`);
process.exit(falhas ? 1 : 0);
