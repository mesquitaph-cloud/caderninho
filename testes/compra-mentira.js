// A compra simulada dos testes, no lugar do compra.js (testes/servidor.mjs). &compra=1 liga; sem isso, fica como
// o app de hoje, sem compra. &compra=cancela: a pessoa fecha a janela da loja. Os toques ficam em window.compras.
const q = new URLSearchParams(location.search).get('compra');
if (q) sessionStorage.setItem('teste-compra', q);
const C = sessionStorage.getItem('teste-compra');
window.compras = [];
const comprar = (tipo, plano, familia) => {
  window.compras.push([tipo, plano].filter(Boolean).join(':'));
  if (C === 'cancela') return false;
  window.testeAssinar?.(familia, plano || 'anual');
  return true;
};
export const compra = {
  disponivel: () => !!C && C !== '0',
  precos: async () => compra.disponivel() ? { anual: 'R$ 99,90', anualMes: 'R$ 8,33', mensal: 'R$ 14,90', anualN: 99.9, mensalN: 14.9 } : null,
  assinar: async (plano, familia) => comprar('assinar', plano, familia),
  restaurar: async familia => comprar('restaurar', null, familia),
  gerenciar: async () => { window.compras.push('gerenciar'); },
};
