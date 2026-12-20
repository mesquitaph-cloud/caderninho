// Pop-up de novidades (item 77): aparece uma vez, na primeira abertura do app depois de atualizar.
// Prévia e texto da 1.0.7 aprovados pelo Patrick em 19/12. Para uma versão nova: trocar a entrada em NOVIDADES
// (a chave é a versão do app, "1.0.7") com título, tópicos e botão; versão sem entrada não mostra nada.
// Capivara no alto (a mesma do app, com o gorro em dezembro), sem interruptor nem botão de desligar, sem SQL.
import { esc, CAPI } from './util.js';

export const NOV_KEY = 'cad-novidades';   // neste aparelho: a última versão cujas novidades já foram vistas

export const NOVIDADES = {
  '1.0.7': {
    title: 'Novidades desta versão',
    items: [
      'Linha do tempo: coloque fotos dos momentos marcantes.',
      'Retrospectiva do bebê, com vídeo para compartilhar.',
      'Agora avisa se o padrão de sono do bebê muda ao longo do dia.',
    ],
    button: 'Entendi',
  },
};

// Mostrar? Só com novidades escritas para esta versão e sem a marca desta versão neste aparelho.
// Instalação nova nunca vê (o onboarding grava a marca, ver novSeen no app.js).
export const novFor = (version, seen) => (version && NOVIDADES[version] && seen !== version) ? NOVIDADES[version] : null;

export function novHtml(n) {
  return `<div class="cbox nov" role="dialog" aria-modal="true" aria-labelledby="novT">${CAPI}<h3 id="novT">${esc(n.title)}</h3><ul>`
    + n.items.map(t => `<li><span aria-hidden="true">•</span><span>${esc(t)}</span></li>`).join('')
    + `</ul><button class="save" data-nov="ok">${esc(n.button)}</button></div>`;
}
