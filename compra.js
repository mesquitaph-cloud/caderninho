// Ponto único da compra (item 169): assinar, restaurar, gerenciar e os preços da loja passam só por aqui, pelo
// plugin oficial da RevenueCat (@revenuecat/purchases-capacitor). Os testes de tela trocam este arquivo por
// testes/compra-mentira.js (testes/servidor.mjs); este aqui é testado em testes/compra.mjs.
//
// Quem é quem na RevenueCat: o "App User ID" é o número da família (a assinatura é da família, uma só). Vai junto
// só o número da conta de quem comprou ("quem"), para o banco saber a quem mostrar "Gerenciar assinatura".
// Nunca nome, e-mail nem dado do bebê.
import { RC_APPLE_KEY, RC_GOOGLE_KEY } from './config.js';

const ACESSO = 'full_access';   // o "entitlement" da RevenueCat
const OFERTA = 'default';
const CANCELOU = '1', JA_TEM = '6';   // PURCHASES_ERROR_CODE do plugin
const LOJAS = {
  ios: 'https://apps.apple.com/account/subscriptions',
  android: 'https://play.google.com/store/account/subscriptions?package=br.app.soneca',
};

export function criarCompra({ cap = () => globalThis.window?.Capacitor, chaves = { ios: RC_APPLE_KEY, android: RC_GOOGLE_KEY },
  abrir = url => window.open(url, '_blank') } = {}) {
  let plugin = null, pronta = false, fila = Promise.resolve();
  const minhas = new Set();   // famílias em que a compra foi feita ou recuperada neste aparelho, nesta abertura

  const plataforma = () => cap()?.isNativePlatform?.() ? cap().getPlatform() : null;
  const chave = () => chaves[plataforma()] || '';

  // Liga o plugin na família certa. Em fila: duas chamadas juntas não configuram duas vezes nem trocam de
  // família no meio uma da outra. null = este aparelho não compra (site, ou sem chave).
  // O plugin sai dentro de { P }, nunca sozinho: o objeto do Capacitor responde a qualquer nome, até "then", então
  // o JavaScript o confunde com uma promessa e o await nunca termina (item 169).
  function entrar(familia) {
    const vez = fila.then(async () => {
      if (!familia || !chave()) return null;
      plugin ||= cap().registerPlugin('Purchases');
      // O plugin continua ligado quando a página recarrega (sair da conta): pergunta antes de configurar.
      if (!(await plugin.isConfigured()).isConfigured) await plugin.configure({ apiKey: chave(), appUserID: familia });
      else if ((await plugin.getAppUserID()).appUserID !== familia) await plugin.logIn({ appUserID: familia });
      return { P: plugin };
    });
    fila = vez.catch(() => {});
    return vez;
  }

  // Os dois pacotes da oferta, achados pelo produto da loja (br.app.soneca.anual; soneca_anual:anual).
  async function pacotes(P) {
    const o = await P.getOfferings(), lista = (o?.all?.[OFERTA] || o?.current)?.availablePackages || [];
    const de = plano => lista.find(p => new RegExp('[._:]' + plano + '(:|$)').test(p.product?.identifier || ''));
    const anual = de('anual'), mensal = de('mensal');
    return anual && mensal ? { anual, mensal } : null;
  }

  const acesso = info => info?.entitlements?.active?.[ACESSO] || null;
  const info = async P => (await P.getCustomerInfo()).customerInfo;
  const marcar = async (P, pessoa) => { if (pessoa) await P.setAttributes({ quem: pessoa }).catch(() => {}); };

  async function restaurar(familia, pessoa) {
    try {
      const P = (await entrar(familia))?.P;
      if (!P || !acesso((await P.restorePurchases()).customerInfo)) return false;
      await marcar(P, pessoa);
      minhas.add(familia);
      return true;
    } catch (e) { console.warn('compra: restaurar', e?.code); return false; }
  }

  return {
    // Este aparelho consegue comprar? Só depois de a loja ter entregado os preços.
    disponivel: () => pronta,
    // Os preços da loja, já formatados, ou null: { anual, anualMes, mensal, anualN, mensalN }.
    async precos(familia) {
      try {
        const P = (await entrar(familia))?.P, o = P && await pacotes(P);
        pronta = !!o;
        if (!o) return null;
        const a = o.anual.product, m = o.mensal.product;
        return { anual: a.priceString, anualMes: a.pricePerMonthString || null, mensal: m.priceString, anualN: a.price, mensalN: m.price };
      } catch (e) { console.warn('compra: preços', e?.code); pronta = false; return null; }
    },
    // plano: 'anual' | 'mensal'. true = a família está assinando (comprou agora ou já tinha).
    // Cancelou, ficou pendente (boleto, aprovação dos pais), sem rede ou erro: false, e a tela fica como está
    // (a janela da loja já avisa a pessoa).
    async assinar(plano, familia, pessoa) {
      try {
        const P = (await entrar(familia))?.P, o = P && await pacotes(P);
        if (!o?.[plano]) return false;
        // Outra pessoa da família pode ter assinado agora há pouco: ninguém paga em dobro.
        await P.invalidateCustomerInfoCache();
        if (acesso(await info(P))) return true;
        await marcar(P, pessoa);   // antes da compra, para o primeiro aviso ao banco já levar
        await P.purchasePackage({ aPackage: o[plano] });
        minhas.add(familia);
        return true;
      } catch (e) {
        // A conta da loja já tem esta assinatura: recupera em vez de cobrar.
        if (e?.code === JA_TEM) return restaurar(familia, pessoa);
        if (e?.code !== CANCELOU) console.warn('compra: assinar', e?.code);
        return false;
      }
    },
    restaurar,
    // O que a RevenueCat sabe desta família agora. Serve para a tela não esperar o aviso chegar ao banco;
    // não grava nada: o banco só muda pelo aviso da RevenueCat (supabase/functions/revenuecat).
    async ativa(familia) {
      try {
        const P = (await entrar(familia))?.P, a = P && acesso(await info(P));
        return a ? { ate: a.expirationDate, renova: !!a.willRenew, minha: minhas.has(familia) } : null;
      } catch { return null; }
    },
    // Abre a assinatura nos ajustes da loja.
    async gerenciar() {
      let url = null;
      try { if (pronta) url = (await info(plugin)).managementURL; } catch {}
      const destino = url || LOJAS[plataforma()];
      if (destino) abrir(destino);
    },
  };
}

export const compra = criarCompra();
