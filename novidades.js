// Pop-up de novidades (itens 77 e 194): aparece uma vez por versão em cada celular, na primeira abertura
// depois de atualizar. Capivara no alto (a mesma do app, com o gorro em dezembro), sem interruptor, sem SQL.
//
// MODELO FIXO (item 194): o título e o botão são sempre os mesmos; cada versão escreve só os tópicos,
// no máximo NOV_MAX, com até NOV_LEN caracteres cada. Sem imagem e sem atalho.
//
// TODA VERSÃO PRECISA DE UMA ENTRADA em NOVIDADES, senão `npm run ios` / `npm run android` param
// (scripts/trava-novidades.mjs). A chave é a versão do app. Dois formatos:
//   '1.0.9': { items: ['…'], approved: '2027-01-10' },          // com novidades
//   '1.0.9': { none: 'motivo', approved: '2027-01-10' },        // de propósito, nada a contar
// approved é o dia em que o Patrick aprovou o texto (ou o "nada a contar"), palavra por palavra.
// Sem a data, a compilação para e o app não mostra o texto. Ninguém preenche por ele.
import { esc, CAPI } from './util.js';

export const NOV_KEY = 'cad-novidades';   // neste aparelho: a última versão cujas novidades já foram vistas
export const NOV_TITLE = 'Novidades desta versão';
export const NOV_BUTTON = 'Entendi';
export const NOV_MAX = 3;
export const NOV_LEN = 70;

export const NOVIDADES = {
  '1.0.7': {
    approved: '2026-12-19',
    items: [
      'Linha do tempo: coloque fotos dos momentos marcantes.',
      'Retrospectiva do bebê, com vídeo para compartilhar.',
      'Agora avisa se o padrão de sono do bebê muda ao longo do dia.',
    ],
  },
  // RASCUNHO, aguarda o Patrick: só ele preenche o approved.
  '1.0.8': {
    approved: null,
    items: [
      'Marque quando o bebê vai do colo para o\u00a0berço.',
      'Depois do Acordou, um botão para voltar a ninar.',
      'A aba Família agora se chama Time\u00a0&\u00a0Tarefas.',
    ],
  },
};

const num = v => String(v).split('.').map(n => parseInt(n, 10) || 0);
const cmp = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };

// O que mostrar (ou null). A versão instalada precisa ter entrada aprovada. Mostra só as novidades mais
// recentes ainda não vistas: quem pula versões não recebe uma lista acumulada. Se a instalada é uma
// "nada a contar" (um conserto rápido), quem pulou a anterior ainda vê as novidades dela.
// Instalação nova nunca vê (o app grava a marca, ver novSeen no app.js).
export function novFor(version, seen, all = NOVIDADES) {
  if (!version || seen === version || !all[version]?.approved) return null;
  const v = Object.keys(all).filter(k => cmp(k, version) <= 0 && all[k].approved && all[k].items).sort(cmp).pop();
  return v && (!seen || cmp(v, seen) > 0) ? all[v] : null;
}

export function novHtml(n) {
  return `<div class="cbox nov" role="dialog" aria-modal="true" aria-labelledby="novT" tabindex="-1">${CAPI}<h3 id="novT">${esc(NOV_TITLE)}</h3><ul>`
    + n.items.map(t => `<li><span aria-hidden="true">•</span><span>${esc(t)}</span></li>`).join('')
    + `</ul><button class="save" data-nov="ok">${esc(NOV_BUTTON)}</button></div>`;
}
