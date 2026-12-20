// Testes do pop-up de novidades (item 77): `node --no-warnings testes/novidades.mjs`. Sai com erro se algum caso falhar.
import { NOVIDADES, novFor, novHtml } from '../novidades.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };
const n = NOVIDADES['1.0.7'];
ok(novFor('1.0.7', null) === n, 'primeira abertura da 1.0.7: mostra');
ok(novFor('1.0.7', '1.0.6') === n, 'veio da 1.0.6: mostra');
ok(novFor('1.0.7', '1.0.4') === n, 'viu só o da 1.0.4: mostra');
ok(novFor('1.0.7', '1.0.7') === null, 'já viu a 1.0.7: não mostra');
ok(novFor('1.0.8', '1.0.7') === null, 'versão sem novidades escritas: não mostra');
ok(novFor('', null) === null, 'sem versão: não mostra');
const h = novHtml(n);
for (const t of ['Novidades desta versão', 'Linha do tempo: coloque fotos dos momentos marcantes.',
  'Retrospectiva do bebê, com vídeo para compartilhar.', 'Agora avisa se o padrão de sono do bebê muda ao longo do dia.',
  'Entendi']) ok(h.includes(t), 'texto aprovado: ' + t);
ok((h.match(/<li>/g) || []).length === 3, 'três tópicos');
ok((h.match(/<button/g) || []).length === 1 && !/<input/.test(h), 'um botão só, sem interruptor');
ok(/class="capi"/.test(h) && h.indexOf('class="capi"') < h.indexOf('<h3'), 'capivara no alto');
