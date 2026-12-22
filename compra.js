// Ponto único da compra (item 169): assinar, restaurar, gerenciar e os preços da loja passam só por aqui.
// Ainda sem o plugin da RevenueCat (próxima sessão): nada está disponível, e por isso o app não mostra plano,
// preço nem botão de assinar. Os testes trocam este arquivo por testes/compra-mentira.js (testes/servidor.mjs).
export const compra = {
  // Este aparelho consegue comprar?
  disponivel: () => false,
  // Os preços da loja, já formatados, ou null: { anual, anualMes, mensal, anualN, mensalN }.
  precos: async () => null,
  // plano: 'anual' | 'mensal'. A assinatura é da família. true = comprou (ou recuperou).
  assinar: async (plano, familia) => false,
  restaurar: async familia => false,
  // Abre a assinatura nos ajustes da loja.
  gerenciar: async () => {},
};
