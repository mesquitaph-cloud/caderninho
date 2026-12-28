// Uma carga por vez (item 184: chamar menos o banco). Quem pede a mesma carga enquanto ela roda espera a
// mesma, em vez de buscar tudo de novo. Sem navegador nem banco; testes em testes/carga.mjs.
//
// key: de quem é a carga (o bebê). from: desde quando ela traz os registros (menor cobre maior).
// stale(): o que está rodando pode não ter o dado novo (voltou para o app, chegou um push, o banco avisou
// que algo mudou); o próximo pedido começa outra. drop(): esquece a que está rodando.
// Uma busca que não responde em MAX_WAIT deixa de ser aproveitada: não trava as próximas (item 233).
const MAX_WAIT = 30000;
export function oneLoad(now = Date.now) {
  let cur = null;
  return {
    stale() { if (cur) cur.old = true; },
    drop() { cur = null; },
    // fn(latest) faz a busca; latest() diz se ainda é a carga mais nova. Quem esperava uma carga que foi
    // passada para trás espera também a que entrou no lugar.
    run(key, from, fn) {
      if (cur && !cur.old && cur.key === key && cur.from <= from && now() - cur.at < MAX_WAIT) return cur.p;
      const me = cur = { key, from, old: false, at: now() };
      me.p = Promise.resolve(fn(() => cur === me)).then(
        () => { if (cur === me) cur = null; else return cur?.p; },
        e => { if (cur === me) cur = null; throw e; });
      return me.p;
    },
  };
}
