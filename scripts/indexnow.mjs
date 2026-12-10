// IndexNow: avisa o Bing (e quem mais usa o protocolo) das páginas novas ou alteradas do site.
// Quem roda é .github/workflows/indexnow.yml, depois de cada publicação em produção.
//   node scripts/indexnow.mjs [commit-da-publicação-anterior] [--enviar]
// Sem --enviar, só mostra o que seria mandado. Sem commit anterior (ou se nele a chave ainda
// não existia), manda todas as páginas do sitemap.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

const SITE = 'https://soneca.app.br';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const arquivoChave = readdirSync('.').find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!arquivoChave) throw new Error('Arquivo da chave do IndexNow não achado na raiz.');
const key = arquivoChave.slice(0, -4);

// url -> lastmod
const paginas = (xml) => new Map(
  [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => [m[1], m[2] || '']),
);
// Arquivo que gera a página: a raiz é reescrita para inicio/ (vercel.json).
const arquivo = (url) => {
  const p = url.slice(SITE.length).replace(/^\/|\/$/g, '');
  return (p || 'inicio') + '/index.html';
};

const args = process.argv.slice(2);
const enviar = args.includes('--enviar');
const anterior = args.find((a) => !a.startsWith('--'));
const agora = paginas(readFileSync('sitemap.xml', 'utf8'));

let urlList = [...agora.keys()];
let primeira = true;
if (anterior) {
  try {
    git('cat-file', '-e', `${anterior}:${arquivoChave}`);
    primeira = false;
  } catch { /* chave nova ou commit fora do clone: manda tudo */ }
}
if (!primeira) {
  const antes = paginas(git('show', `${anterior}:sitemap.xml`));
  const mudados = new Set(git('diff', '--name-only', anterior, 'HEAD').split('\n'));
  urlList = urlList.filter((u) => antes.get(u) !== agora.get(u) || mudados.has(arquivo(u)));
}

const corpo = { host: new URL(SITE).host, key, keyLocation: `${SITE}/${arquivoChave}`, urlList };
console.log(primeira ? 'Primeiro aviso: todas as páginas do sitemap.' : `Comparado com ${anterior}.`);
console.log(JSON.stringify(corpo, null, 2));

if (!urlList.length) console.log('Nenhuma página nova ou alterada: nada a avisar.');
else if (!enviar) console.log('Ensaio: nada foi enviado (use --enviar).');
else {
  const chave = await fetch(corpo.keyLocation);
  if (!chave.ok || (await chave.text()).trim() !== key) throw new Error(`A chave não está no ar em ${corpo.keyLocation}.`);
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(corpo),
  });
  console.log(`IndexNow respondeu ${r.status}. ${await r.text()}`);
  if (r.status !== 200 && r.status !== 202) process.exit(1);
}
