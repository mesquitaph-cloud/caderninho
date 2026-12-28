// Eventos de uso próprios (item 173, supabase/046): onde as famílias param, sem fornecedor de fora.
// Fila no aparelho, envio em lote e nova tentativa; nada aqui trava a tela nem mostra erro.
//
// Nunca vai nome, e-mail, texto digitado nem dado do bebê. Os eventos (nome · detalhes):
//   abriu             { logado }  primeira abertura deste aparelho com o app que grava eventos
//   sessao            { logado }  abriu o app, no máximo uma vez por dia (dia do celular) por aparelho: é o que
//                                 mostra quem volta em 24 h (item 174)
//   tela              { passo }   cada passo da entrada, uma vez: boas_vindas, ja_tenho_conta, tenho_convite, pular, bebe, mama,
//                                 quem, gancho, agora, sono, janela, login, quase
//   entrar_toque      { metodo }  tocou em entrar: google, apple ou email
//   codigo_enviado    {}          o código por e-mail saiu
//   entrar_falhou     { metodo }  código recusado ou erro no Google/Apple
//   entrar_cancelou   { metodo }  fechou a janela do Google/Apple sem entrar (item 174: separa quem desistiu de quem errou)
//   login             { metodo }  entrou
//   convite_aberto    {}          chegou por um convite
//   convite_aceito    {}          entrou na família pelo convite
//   familia_criada    { outra }   "Criar família" (outra: mais uma família, pelo Perfil)
//   primeiro_registro { origem }  'perguntas' (o sono respondido na entrada) ou 'app' (anotado pela pessoa)
import { lsGet, lsSet, localDate } from './util.js';

const FILA = 'cad-eventos', APARELHO = 'cad-eventos-id', FEITOS = 'cad-eventos-feitos', DIAS = 'cad-eventos-dias';
export const MAX_FILA = 200, LOTE = 50;

// O passo da entrada (onboarding.js) que vai no evento. As telas que só aparecem conforme a resposta sobre
// o bebê (mamadeira, outros alimentos) não vão, e acordada ou dormindo viram o mesmo passo: antes de
// "Criar família", nenhuma resposta sai do aparelho, nem pelo nome da tela.
const PASSO = { mamadeira: null, comida: null, acordada: 'sono', dormindo: 'sono', dormindo2: 'janela' };
export const passoDe = k => k in PASSO ? PASSO[k] : k;

export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// enviar(aparelho, lote) → true se o banco recebeu; contexto() → { plataforma, versao }.
export function criarEventos({ enviar, contexto, ler = lsGet, gravar = lsSet, espera = 2000 }) {
  const lista = k => { try { const v = JSON.parse(ler(k)); return Array.isArray(v) ? v : []; } catch { return []; } };
  let timer = 0, enviando = null;
  const agendar = () => { clearTimeout(timer); timer = setTimeout(descarregar, espera); };

  function registrar(nome, detalhes = {}) {
    try {
      const ev = { id: uuid(), nome, detalhes, em: new Date().toISOString() };
      gravar(FILA, JSON.stringify([...lista(FILA), ev].slice(-MAX_FILA)));
      agendar();
    } catch {}
  }
  // No máximo uma vez por dia do celular (o dia é de quem usa, não do servidor).
  function umaVezPorDia(nome, detalhes, hoje = localDate(Date.now())) {
    try {
      let dias; try { dias = JSON.parse(ler(DIAS)); } catch {}
      if (!dias || typeof dias !== 'object') dias = {};
      if (dias[nome] === hoje) return;
      gravar(DIAS, JSON.stringify({ ...dias, [nome]: hoje }));
      registrar(nome, detalhes);
    } catch {}
  }
  // Só na primeira vez neste aparelho (chave: o que não deve se repetir).
  function umaVez(chave, nome, detalhes) {
    try {
      const feitos = lista(FEITOS);
      if (feitos.includes(chave)) return;
      gravar(FEITOS, JSON.stringify([...feitos, chave]));
      registrar(nome, detalhes);
    } catch {}
  }
  async function mandar() {
    try {
      for (let lote; (lote = lista(FILA).slice(0, LOTE)).length;) {
        let id = ler(APARELHO);
        if (!id) { id = uuid(); gravar(APARELHO, id); }
        const extra = await contexto();
        if (!await enviar(id, lote.map(e => ({ ...e, ...extra })))) return;   // sem rede: fica na fila
        // Tira só o que foi: o que entrou na fila durante o envio continua.
        const foi = new Set(lote.map(e => e.id)), resto = lista(FILA).filter(e => !foi.has(e.id));
        gravar(FILA, resto.length ? JSON.stringify(resto) : null);
        if (lista(FILA).some(e => foi.has(e.id))) return;   // o aparelho não deixa gravar: não repete sem fim
      }
    } catch {}
  }
  // Um envio de cada vez.
  function descarregar() {
    clearTimeout(timer);
    return enviando ||= mandar().finally(() => { enviando = null; });
  }
  // Conta apagada: a fila e o número do aparelho somem. O que já foi registrado uma vez não se repete.
  function esquecer() { clearTimeout(timer); gravar(FILA, null); gravar(APARELHO, null); gravar(DIAS, null); }

  return { registrar, umaVez, umaVezPorDia, descarregar, esquecer };
}
