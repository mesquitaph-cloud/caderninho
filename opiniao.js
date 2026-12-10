// Popup do criador (item 105): ouvir as famílias. Este arquivo decide quando mostrar e desenha a janela;
// o envio fica em app.js. As respostas vão para a tabela feedback (supabase/005 e 041).
//   Quem vê: ao completar 7 dias diferentes com registro; quem já tem, na próxima abertura.
//   De novo: 30 dias do calendário depois. Duas vezes no total, com Enviar ou "Agora não".
//   O que fica guardado (neste celular, uma chave por pessoa: cad-opiniao105-<usuário>): quantas vezes e quando.
// Textos aprovados pelo Patrick em 09/12, palavra por palavra: não mudar sem nova aprovação.
import { startOfDay, addDays, CAPI } from './util.js';

export const OPINIAO_DIAS = 7;      // dias diferentes com registro
export const OPINIAO_VOLTA = 30;    // dias do calendário até a segunda vez
export const OPINIAO_MAX = 1000;    // o mesmo limite da tabela feedback
export const OPINIAO_TEXTO = {
  abre2: 'Oi, aqui é o Patrick, criador do Soneca. Tenho duas perguntas rápidas para você.',
  abre1: 'Oi, aqui é o Patrick, criador do Soneca. Tenho uma pergunta rápida para você.',
  janela: 'A janela de sono está acertando o horário da próxima soneca?',
  falta: 'Queria entender como deixar o Soneca ainda melhor para você. Se tiver um tempinho, agradeceria muito se puder me falar do que sente falta aqui.',
  enviar: 'Enviar',
  depois: 'Agora não',
  obrigado: 'Obrigado',   // no botão, depois de enviar (Patrick, 09/12)
};
export const OPINIAO_JANELA = [['quase_sempre', 'Quase sempre'], ['as_vezes', 'Às vezes'], ['raramente', 'Raramente']];
// Em negrito (Patrick, 09/12). Peso 500, o mais forte da identidade.
const DESTAQUES = ['criador do Soneca', 'janela de sono', 'do que sente falta'];
const destacar = t => DESTAQUES.reduce((s, d) => s.replace(d, `<b>${d}</b>`), t);
export const opiniaoKey = userId => 'cad-opiniao105-' + userId;

// Lê o que ficou guardado: { n: quantas vezes apareceu, em: quando apareceu por último (ms) }.
export function opiniaoLer(raw) {
  try { const o = JSON.parse(raw); return { n: Math.max(0, +o.n || 0), em: +o.em || 0 }; } catch { return { n: 0, em: 0 }; }
}
// Devolve true se a janela deve aparecer agora. tempos: ms de cada registro da família neste celular.
export function opiniaoMostrar({ tempos, guardado = { n: 0, em: 0 }, agora }) {
  if (guardado.n >= 2) return false;
  if (guardado.n === 1) return startOfDay(agora) >= addDays(startOfDay(guardado.em), OPINIAO_VOLTA);
  return new Set(tempos.map(t => startOfDay(t))).size >= OPINIAO_DIAS;
}
export const opiniaoVista = (guardado, agora) => ({ n: guardado.n + 1, em: agora });

// comJanela: quem já viu a janela de sono. Sem ela, só a pergunta do que sente falta.
export function opiniaoHtml(comJanela) {
  const T = OPINIAO_TEXTO;
  return `<div class="cbox op105" role="dialog" aria-modal="true" aria-labelledby="opT" tabindex="-1">`
    + `<div class="optop">${CAPI}<p id="opT">${destacar(comJanela ? T.abre2 : T.abre1)}</p></div>`
    + (comJanela ? `<div class="opq"><p id="opJ">${destacar(T.janela)}</p><div class="oppick" role="group" aria-labelledby="opJ">`
      + OPINIAO_JANELA.map(([v, n]) => `<button class="opt" data-op="${v}" aria-pressed="false">${n}</button>`).join('') + '</div></div>' : '')
    + `<div class="opq"><label for="opText">${destacar(T.falta)}</label><textarea class="field" id="opText" maxlength="${OPINIAO_MAX}"></textarea></div>`
    + `<div class="opbtns"><button class="save sgo" data-op="send" disabled><span class="sgi">${T.enviar}</span></button><button class="link" data-op="no">${T.depois}</button></div></div>`;
}
