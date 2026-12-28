// Testes do pop-up de novidades e da trava da compilação (itens 77 e 194): `node --no-warnings testes/novidades.mjs`.
// Sai com erro se algum caso falhar.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NOVIDADES, NOV_MAX, NOV_LEN, novFor, novHtml } from '../novidades.js';
import { conferir, problema, versao } from '../scripts/trava-novidades.mjs';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

// Versões de mentira, para os testes não dependerem do que o Patrick já aprovou.
const A = {
  '2.0.0': { approved: '2027-01-01', items: ['um'] },
  '2.1.0': { approved: '2027-02-01', items: ['dois'] },
  '2.1.1': { approved: '2027-02-05', none: 'só conserto' },
  '2.2.0': { approved: null, items: ['rascunho'] },
  '2.10.0': { approved: '2027-03-01', items: ['dez'] },
};

// O pop-up no celular
ok(novFor('2.1.0', '2.0.0', A) === A['2.1.0'], 'versão com entrada aprovada: mostra');
ok(novFor('2.3.0', '2.1.0', A) === null, 'versão sem entrada: não mostra');
ok(novFor('2.2.0', '2.1.0', A) === null, 'entrada não aprovada: não mostra');
ok(novFor('2.1.1', '2.1.0', A) === null, '"nada a contar" para quem já viu a anterior: não mostra');
ok(novFor('2.1.0', '2.1.0', A) === null, 'instalação nova (a marca já é a versão instalada): não mostra');
ok(novFor('2.1.0', '2.1.0', A) === null && novFor('2.1.0', '2.0.0', A) !== null, 'popup já visto: não volta');
ok(novFor('2.1.0', '1.9.0', A) === A['2.1.0'], 'quem pulou versões: só as novidades da instalada');
ok(novFor('2.1.1', '2.0.0', A) === A['2.1.0'], 'pulou direto para um conserto: vê as novidades que perdeu');
ok(novFor('2.10.0', '2.1.0', A) === A['2.10.0'], '2.10.0 é depois de 2.1.0');
ok(novFor('2.0.0', '2.1.0', A) === null, 'voltou para uma versão antiga: não mostra');
ok(novFor('2.1.0', null, A) === A['2.1.0'], 'app antigo, sem marca: mostra');
ok(novFor('', null, A) === null, 'sem versão: não mostra');

// A trava
ok(problema('2.1.0', A) === null, 'trava: entrada aprovada passa');
ok(/não tem entrada/.test(problema('2.3.0', A)), 'trava: sem entrada para');
ok(/não foi aprovado/.test(problema('2.2.0', A)), 'trava: não aprovada para');
ok(problema('2.1.1', A) === null, 'trava: "nada a contar" aprovado passa');
ok(/não foi aprovado/.test(problema('1.0.0', { '1.0.0': { none: 'conserto' } })), 'trava: "nada a contar" sem aprovação para');
ok(/sem o motivo/.test(problema('1.0.0', { '1.0.0': { none: ' ', approved: '2027-01-01' } })), 'trava: "nada a contar" sem motivo para');
ok(/não foi aprovado/.test(problema('1.0.0', { '1.0.0': { items: ['a'], approved: 'sim' } })), 'trava: approved sem data para');
ok(/não foi aprovado/.test(problema('1.0.0', { '1.0.0': { items: ['a'], approved: '2027-02-30' } })), 'trava: data que não existe para');
ok(/máximo/.test(problema('1.0.0', { '1.0.0': { items: ['a', 'b', 'c', 'd'], approved: '2027-01-01' } })), 'trava: mais de ' + NOV_MAX + ' tópicos para');
ok(/passa de/.test(problema('1.0.0', { '1.0.0': { items: ['a'.repeat(NOV_LEN + 1)], approved: '2027-01-01' } })), 'trava: tópico longo para');
ok(/sem tópicos/.test(problema('1.0.0', { '1.0.0': { approved: '2027-01-01' } })), 'trava: entrada vazia para');

// iPhone e Android em versões diferentes, lendo arquivos como os do projeto
const raiz = mkdtempSync(path.join(os.tmpdir(), 'trava-'));
const poe = (f, t) => { mkdirSync(path.join(raiz, path.dirname(f)), { recursive: true }); writeFileSync(path.join(raiz, f), t); };
poe('ios/App/App.xcodeproj/project.pbxproj', 'MARKETING_VERSION = 2.1.0;\nMARKETING_VERSION = 2.1.0;\n');
poe('android/app/build.gradle', '        versionName "2.3.0"\n');
ok(conferir('ios', raiz, A).ok, 'iPhone 2.1.0 (com entrada) passa');
ok(!conferir('android', raiz, A).ok, 'Android 2.3.0 (sem entrada) para, na mesma hora');
poe('ios/App/App.xcodeproj/project.pbxproj', 'MARKETING_VERSION = 2.1.0;\nMARKETING_VERSION = 2.0.0;\n');
ok(/diferentes entre si/.test(conferir('ios', raiz, A).msg), 'iPhone com app e widget em versões diferentes para');
poe('android/app/build.gradle', 'sem versão');
ok(/não achei a versão/.test(conferir('android', raiz, A).msg), 'sem versão no projeto para');
ok(/sugira as novidades da versão 2\.3\.0/.test(conferir('android', (poe('android/app/build.gradle', 'versionName "2.3.0"'), raiz), A).msg), 'a trava diz o que pedir ao Claude');
rmSync(raiz, { recursive: true, force: true });
ok(versao('android', 'versionName "1.0.8"') === '1.0.8', 'lê a versão do build.gradle');

// O modelo fixo e o texto aprovado
for (const [v, e] of Object.entries(NOVIDADES)) if (e.items) ok(e.items.length <= NOV_MAX && e.items.every(t => t.length <= NOV_LEN), v + ': cabe no modelo');
const n = NOVIDADES['1.0.7'];
ok(n.approved === '2026-12-19' && novFor('1.0.7', '1.0.6') === n, '1.0.7: aprovada em 19/12');
const h = novHtml(n);
for (const t of ['Novidades desta versão', 'Linha do tempo: coloque fotos dos momentos marcantes.',
  'Retrospectiva do bebê, com vídeo para compartilhar.', 'Agora avisa se o padrão de sono do bebê muda ao longo do dia.',
  'Entendi']) ok(h.includes(t), 'texto aprovado: ' + t);
ok((h.match(/<li>/g) || []).length === 3, 'três tópicos');
ok((h.match(/<button/g) || []).length === 1 && !/<input/.test(h), 'um botão só, sem interruptor');
ok(/class="capi"/.test(h) && h.indexOf('class="capi"') < h.indexOf('<h3'), 'capivara no alto');
