// Uma carga por vez (item 184): node --no-warnings testes/carga.mjs
import { oneLoad } from '../carga.js';

let fails = 0;
const ok = (c, name) => { if (!c) { fails++; console.log('FALHOU:', name); } };
const tick = () => new Promise(r => setTimeout(r, 0));

const load = oneLoad(), runs = [];
// Uma busca que só termina quando o teste manda.
const fn = latest => new Promise((done, fail) => runs.push({ done, fail, latest }));
const ask = (key = 'ana', from = 100) => {
  const x = { done: false, failed: false };
  x.p = load.run(key, from, fn).then(() => { x.done = true; }, () => { x.failed = true; });
  return x;
};
const settle = async i => { runs[i].done(); await tick(); };

// Quem pede enquanto roda espera a mesma.
let a = ask(), b = ask();
ok(runs.length === 1, 'duas pedidas juntas, uma busca');
await settle(0);
ok(a.done && b.done, 'as duas recebem o resultado');
ask(); ok(runs.length === 2, 'terminada, o próximo pedido busca de novo');
await settle(1);

// Push ou volta ao app com uma carga no meio: começa outra, e quem esperava a velha espera a nova.
runs.length = 0; a = ask(); load.stale(); b = ask(); const c = ask();
ok(runs.length === 2, 'depois de stale, uma busca nova e só uma');
ok(!runs[0].latest() && runs[1].latest(), 'a velha sabe que foi passada para trás');
await settle(0);
ok(!a.done, 'quem esperava a velha espera a nova');
await settle(1);
ok(a.done && b.done && c.done, 'todos terminam com a nova');

// A nova termina antes da velha: ninguém fica preso.
runs.length = 0; a = ask(); load.stale(); b = ask();
await settle(1); await settle(0);
ok(a.done && b.done, 'a velha terminando depois não prende ninguém');

// Outro bebê não aproveita a carga do anterior.
runs.length = 0; a = ask('ana'); b = ask('bia');
ok(runs.length === 2, 'outro bebê, outra busca');
await settle(0); await settle(1);
runs.length = 0; ask('ana'); ask('bia'); ask('ana');
ok(runs.length === 3, 'voltar para o primeiro busca de novo');
await settle(0); await settle(1); await settle(2);

// Mês antigo: a carga que começa mais cedo cobre a que começa depois, e não o contrário.
runs.length = 0; ask('ana', 100); ask('ana', 50);
ok(runs.length === 2, 'precisa de mais dias: busca nova');
ask('ana', 100);
ok(runs.length === 2, 'a de mais dias serve para quem pede menos');
await settle(0); await settle(1);

// Erro: quem esperava fica sabendo e o próximo pedido tenta de novo.
runs.length = 0; a = ask(); b = ask(); runs[0].fail(new Error('x')); await tick();
ok(a.failed && b.failed, 'o erro chega a quem esperava');
ask(); ok(runs.length === 2, 'depois do erro, busca de novo');
await settle(1);

runs.length = 0; ask(); load.drop(); ask();
ok(runs.length === 2 && !runs[0].latest(), 'drop esquece a que está rodando');
await settle(0); await settle(1);

// Uma busca que nunca responde não trava as próximas (item 233).
let hora = 0; const lento = oneLoad(() => hora);
runs.length = 0; lento.run('ana', 100, fn); hora = 29000; lento.run('ana', 100, fn);
ok(runs.length === 1, 'até 30 s, espera a mesma');
hora = 31000; let z = false; lento.run('ana', 100, fn).then(() => { z = true; });
ok(runs.length === 2 && !runs[0].latest(), 'depois de 30 s sem resposta, busca de novo');
await settle(1);
ok(z, 'a nova termina mesmo com a velha pendurada');

console.log(fails ? fails + ' falha(s)' : 'carga: tudo certo');
process.exit(fails ? 1 : 0);
