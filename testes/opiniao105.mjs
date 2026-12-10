// Testes do popup do criador (item 105): `node --no-warnings testes/opiniao105.mjs`.
// Só a regra de quando mostrar e os textos (opiniao.js). Sai com erro (código 1) se algum caso falhar.
import { opiniaoMostrar, opiniaoVista, opiniaoLer, opiniaoHtml, OPINIAO_TEXTO as T } from '../opiniao.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
const D = 86400000, T0 = new Date(2026, 11, 1, 12).getTime();   // meio-dia, hora local
const dias = n => Array.from({ length: n }, (_, i) => T0 + i * D);

ok(!opiniaoMostrar({ tempos: dias(6), agora: T0 + 6 * D }), '6 dias com registro: não mostra');
ok(opiniaoMostrar({ tempos: dias(7), agora: T0 + 6 * D }), '7 dias com registro: mostra');
ok(!opiniaoMostrar({ tempos: Array.from({ length: 20 }, (_, i) => T0 + i * 60000), agora: T0 }), 'muitos registros no mesmo dia: não mostra');
const v1 = opiniaoVista({ n: 0, em: 0 }, T0 + 10 * D);
ok(!opiniaoMostrar({ tempos: dias(40), guardado: v1, agora: T0 + 39 * D }), '29 dias depois: não volta');
ok(opiniaoMostrar({ tempos: dias(40), guardado: v1, agora: T0 + 40 * D }), '30 dias depois: volta');
ok(!opiniaoMostrar({ tempos: dias(90), guardado: opiniaoVista(v1, T0 + 40 * D), agora: T0 + 400 * D }), 'depois da segunda vez: nunca mais');
ok(opiniaoLer(null).n === 0 && opiniaoLer('lixo').n === 0 && opiniaoLer('{"n":1,"em":5}').em === 5, 'leitura do que foi guardado');
const bruto = opiniaoHtml(true), brutoSem = opiniaoHtml(false);
for (const d of ['criador do Soneca', 'janela de sono', 'do que sente falta']) ok(bruto.includes(`<b>${d}</b>`), 'em negrito: ' + d);
const com = bruto.replace(/<\/?b>/g, ''), sem = brutoSem.replace(/<\/?b>/g, '');
for (const x of [T.abre2, T.janela, 'Quase sempre', 'Às vezes', 'Raramente', T.falta, '>Enviar<', '>Agora não<']) ok(com.includes(x), 'com a janela: ' + x);
ok(com.indexOf('class="capi') > 0 && com.indexOf('class="capi') < com.indexOf(T.abre2) && T.obrigado === 'Obrigado', 'capivara acima da saudação; Obrigado no botão');
ok(sem.includes(T.abre1) && sem.includes('Tenho uma pergunta rápida para você.') && !sem.includes(T.janela) && !sem.includes('Raramente'), 'sem a janela: só uma pergunta');
