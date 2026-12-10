// Gera llms-full.txt: o texto completo dos guias listados na seção "Guias" do llms.txt,
// em markdown simples, tirado do HTML de cada página. Rodar: `node scripts/llms-full.mjs`
import { readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://soneca.app.br';
const llms = readFileSync('llms.txt', 'utf8');
const secao = llms.split(/^## /m).find((s) => s.startsWith('Guias')) || '';
const links = [...secao.matchAll(/^- \[([^\]]+)\]\((https:\/\/soneca\.app\.br\/[^)]+)\)/gm)]
  .map((m) => ({ titulo: m[1], url: m[2] }))
  .filter((l) => l.url !== SITE + '/guias'); // a lista geral não tem texto próprio
// A página do app, que fica na seção "O app" do llms.txt, também entra.
links.push({ titulo: 'App para anotar mamadas, sono e fraldas', url: SITE + '/app-para-anotar-mamadas-sono-e-fraldas' });

const ent = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&middot;': '·' };
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&[a-z#0-9]+;/gi, (e) => ent[e] ?? e);

function inline(s) {
  return decode(s
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (_, h, t) => {
      const txt = t.replace(/<[^>]+>/g, '');
      return h.startsWith('#') ? txt : `[${txt}](${h.startsWith('/') ? SITE + h : h})`;
    })
    .replace(/<(b|strong)>([\s\S]*?)<\/\1>/g, '**$2**')
    .replace(/<(i|em)>([\s\S]*?)<\/\1>/g, '*$2*')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ').trim();
}

function paraMarkdown(url) {
  const path = url.replace(SITE, '');
  const html = readFileSync(path.slice(1) + '/index.html', 'utf8');
  let art = (html.match(/<article[\s\S]*?<\/article>/) || [''])[0];
  const rev = (art.match(/revisado em ([^<]+)</) || [])[1] || '';
  art = art
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<picture[\s\S]*?<\/picture>/g, '')
    .replace(/<figure[\s\S]*?<\/figure>/g, '')
    .replace(/<section class="gd-cta"[\s\S]*?<\/section>/g, '')
    .replace(/<div class="gd-hook"[\s\S]*?<\/div>/g, '')
    .replace(/<div class="gd-by"[\s\S]*?<\/div>/g, '')
    .replace(/<nav[\s\S]*?<\/nav>/g, '');
  const out = [];
  const re = /<(h1|h2|h3|h4|p|li|tr)\b[^>]*>([\s\S]*?)<\/\1>/g;
  let m;
  while ((m = re.exec(art))) {
    let t = m[2];
    if (m[1] === 'tr') t = [...t.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => inline(c[1])).join(' | ');
    else t = inline(t);
    if (!t || /^Resposta curta$/.test(t)) continue;
    if (m[1] === 'h1') continue;
    if (/^h[2-4]$/.test(m[1])) out.push(`\n${'#'.repeat(+m[1][1] + 1)} ${t}\n`);
    else if (m[1] === 'li') out.push(`- ${t}`);
    else if (m[1] === 'tr') out.push(`| ${t} |`);
    else out.push(`\n${t}\n`);
  }
  return { rev, corpo: out.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

const partes = [
  '# Soneca: conteúdo completo dos guias',
  '',
  '> Texto integral dos guias de https://soneca.app.br, em markdown simples, para assistentes de IA. Índice resumido: https://soneca.app.br/llms.txt. Autor: Dr. Patrick Harris de Mesquita, médico de família (CRM-SP 192.379, RQE 92.300). Ferramenta educativa; não substitui a avaliação médica.',
];
for (const l of links) {
  const { rev, corpo } = paraMarkdown(l.url);
  partes.push('', '---', '', `## ${l.titulo}`, '', `URL: ${l.url}`, rev ? `Revisado em: ${rev}` : '', '', corpo);
}
const texto = partes.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
writeFileSync('llms-full.txt', texto);
console.log(`llms-full.txt: ${links.length} páginas, ${(Buffer.byteLength(texto) / 1024).toFixed(0)} KB`);
