// A compra simulada dos testes, no lugar do compra.js (testes/servidor.mjs). &compra=1 liga; sem isso, fica como
// o app de hoje, sem compra. &compra=cancela: a pessoa fecha a janela da loja. &compra=atrasa: a loja
// confirma, mas o aviso ainda não chegou ao banco. &compra=trava: a loja nunca responde. &compra=demora: os
// preços só chegam depois de 6 s. &compra=falha: a loja não abre no primeiro toque e abre no segundo. &compra=nada:
// restaurar não acha assinatura. Os toques ficam em window.compras.
const q = new URLSearchParams(location.search).get('compra');
if (q) sessionStorage.setItem('teste-compra', q);
const C = sessionStorage.getItem('teste-compra');
window.compras = [];
let pago = null;
const comprar = (tipo, plano, familia) => {
  window.compras.push([tipo, plano].filter(Boolean).join(':'));
  if (C === 'cancela') return false;
  if (C === 'nada' && tipo === 'restaurar') return 'nada';
  if (C === 'trava' || (C === 'falha' && window.compras.length === 1)) return 'loja';
  if (C === 'atrasa') pago = familia; else window.testeAssinar?.(familia, plano || 'anual');
  return true;
};
const nunca = () => new Promise(() => {});
const depois = ms => new Promise(r => setTimeout(r, ms));
export const compra = {
  disponivel: () => !!C && C !== '0' && C !== 'trava',
  precos: async () => {
    if (C === 'trava') return nunca();
    if (C === 'demora') await depois(6000);
    if (new URLSearchParams(location.search).get('preco') === 'outro') return { anual: 'R$ 89,90', anualMes: 'R$ 7,49', mensal: 'R$ 12,90', anualN: 89.9, mensalN: 12.9 };
    return compra.disponivel() ? { anual: 'R$ 99,90', anualMes: 'R$ 8,33', mensal: 'R$ 14,90', anualN: 99.9, mensalN: 14.9 } : null;
  },
  ativa: async familia => C === 'trava' ? nunca() : familia === pago ? { ate: new Date(Date.now() + 365 * 864e5).toISOString(), renova: true, minha: true } : null,
  assinar: async (plano, familia) => comprar('assinar', plano, familia),
  restaurar: async familia => comprar('restaurar', null, familia),
  gerenciar: async () => { window.compras.push('gerenciar'); },
};
