// Soneca no computador, com o Supabase de mentira (loja/ferramentas/fake-sb.js) e cenários de teste.
// Nada sai daqui: o banco de verdade não é chamado. Rodar com `node testes/servidor.mjs` e abrir
// http://localhost:5174/?cenario=NOME (o cenário fica guardado na aba até trocar). &data=2026-12-24 liga o gorro.
//   normal        rotina de 40 dias da Helena, como nas fotos da loja
//   &semana=1     com qualquer cenário: a Semana do bebê (item 156)
//   &opiniao=1    com qualquer cenário: o popup do criador (item 105); sem-nascimento mostra a versão sem a janela
//   sono-aberto   um "Dormiu" de 6 dias atrás sem "Acordou" (o caso do Bruno, 17/10)
//   sem-familia   conta nova sem família, com um convite válido para a Família Andrade (o caso da Ca)
//   noites        noites variadas (longas, com 3 despertares e comuns) para o cartão da aba Mês
//   noites-foto   as mesmas noites, com despertares a mais em três delas (foto do guia "Regressão do sono", com &foto=1)
//   nascimento    rotina desde o nascimento (97 dias), para a aba Mês voltar até julho
//   sem-nascimento   o mesmo, sem a data de nascimento anotada
//   quem-fez      registros que outra pessoa fez e sonos em que a Helena pegou no sono sozinha
//   app-convite   a mesma conta, no "app do iPhone" aberto pelo link de convite (Universal Link)
//   mamadeira-dia hoje só mamadeiras de fórmula, 810 ml (foto do guia "Quantos ml", relógio às 23:30, com &foto=1)
//   mamadeira-98  popup do item 98: a Marina com mamadeiras anotadas, sem "como mama" nem o padrão (relógio às 14:32 de 29/11)
//   carrossel     a Helena acordada e 3 dúvidas para a consulta, para as fotos do carrossel (relógio às 13h)
//   conta-nova    conta recém-criada, sem nome nem família: o onboarding inteiro (app-conta-nova: no "app do Android")
//   janela        a Helena com 2 meses, acordada há 45 min: a janela de sono (?acordada=MIN, ?bebe=menino|sem|4m|7m|13m|semdata|dormindo);
//                 app-janela: o mesmo no "app do Android", com o aviso da janela em window.avisos
//   app-versao    o app do Android com a 1.0.3 e a 1.0.5 na loja: cartão de versão nova (?instalada=1.0.5, ?ios=1, ?semtabela=1)
//   onb-novo / onb-app / onb-sem-familia   onboarding v02, o login no fim (veja o bloco "onb-" em cenarios.js)
//   janela-noite  item 95: noite às 19h, acordada desde 15h40 (?acordou=1300, ?dormiu=1755); relógio fixado pelo script
//   app-sono      o app do iPhone com o sono na tela de bloqueio de mentira (window.sono, window.tocarAcordou)
//   retro-150     a Helena faz 3 meses hoje: momentos com "fotos" desenhadas, alerta marrom, maior sono; a retrospectiva (item 150) abre parada, com window.__retro.seek(t); &meses=1|6|12, &longo=1, &vazio=1
//   noite         a noite da Helena das 20h às 6h há 10 dias e "Acompanhar o sono" desligado (item 65)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const PORT = +process.env.PORT || 5174;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const fake = () => fs.readFileSync(path.join(REPO, 'loja/ferramentas/fake-sb.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(HERE, 'cenarios.js'), 'utf8');

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // Só para os testes do vídeo: com SALVAR_EM=pasta, a página pode gravar um arquivo lá (PUT /__salvar/nome).
  if (req.method === 'PUT' && process.env.SALVAR_EM && /^\/__salvar\/[\w.-]+$/.test(p)) {
    const parts = []; req.on('data', d => parts.push(d)); req.on('end', () => { fs.writeFileSync(path.join(process.env.SALVAR_EM, p.slice(10)), Buffer.concat(parts)); res.end('ok'); }); return;
  }
  if (p === '/') p = '/index.html';
  if (p === '/compra.js') p = '/testes/compra-mentira.js';   // a compra simulada (&compra=1)
  if (/^\/vendor\/supabase-js-/.test(p)) { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(fake()); }
  const f = path.join(REPO, p);
  if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('Soneca de teste em http://localhost:' + PORT + '/?cenario=normal'));
