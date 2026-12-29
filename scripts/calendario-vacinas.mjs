// Gera as duas páginas do calendário completo (item 246): /guias/calendario-de-vacinas-sbp e -sus.
// As linhas vêm de vacinas.js (a tabela do app); o cabeçalho e o rodapé, da calculadora. Não editar as páginas à mão.
// Rodar depois de mudar vacinas.js ou a calculadora: `node --no-warnings scripts/calendario-vacinas.mjs`
import fs from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { GRUPOS, FONTES, CONFERIDO } from '../vacinas.js';
import { TABELA, bloco, LEGENDA } from '../ferramentas/vacinas-do-bebe/calculadora.js';

const raiz = new URL('../', import.meta.url), SITE = 'https://soneca.app.br';
const dia = ymd => ymd.split('-').reverse().join('/');
// A lista do SUS: sem as frases do app que comparavam com a SBP.
const SO_SUS = {
  'penta-2': { obs: 'Difteria, tétano, coqueluche, Hib e hepatite B.' },
  'pneumo-2': { obs: '20‑valente.' }, 'pneumo-4': { obs: '10‑valente por enquanto.' }, 'pneumo-12': { obs: '20‑valente.' },
  'menc-3': { obs: '' }, 'gripe-6': { obs: '1ª vez: 2 doses, com 1 mês entre elas. Até 5 anos e 11 meses.' },
  'varicela-15': { d: '1ª dose', obs: '' }, 'hepa-15': { obs: '' }, 'dtp-48': { obs: '' }, 'vip-48': { obs: '' }, 'varicela-48': { obs: '' },
};
export const TABELA_SUS = GRUPOS.map(g => ({ m: g.m, t: g.t, l: g.l.filter(l => l.pni).map(l => ({ k: l.k, n: l.n, d: l.d, obs: l.obs, alguns: Boolean(l.fora), ...SO_SUS[l.k] })) }))
  .filter(g => g.l.length);

const PAGINAS = {
  sbp: { url: '/guias/calendario-de-vacinas-sbp', h1: 'Calendário de vacinas da SBP: do nascimento aos 5 anos', fonte: FONTES.sbp, tabela: TABELA, legenda: LEGENDA,
    desc: 'As vacinas do bebê e da criança por idade, do nascimento aos 5 anos, no calendário 2026/2027 da Sociedade Brasileira de Pediatria.',
    intro: 'As vacinas por idade no calendário 2026/2027 da Sociedade Brasileira de Pediatria (SBP).' },
  sus: { url: '/guias/calendario-de-vacinas-sus', h1: 'Calendário de vacinas do SUS: do nascimento aos 5 anos', fonte: FONTES.pni, tabela: TABELA_SUS, legenda: '',
    desc: 'As vacinas do bebê e da criança por idade, do nascimento aos 5 anos, no Calendário Nacional de Vacinação 2026, do Ministério da Saúde.',
    intro: 'As vacinas por idade no Calendário Nacional de Vacinação 2026, do Ministério da Saúde.' },
};
const NOMES = { sbp: 'SBP', sus: 'SUS' };

export function pagina(qual) {
  const p = PAGINAS[qual], url = SITE + p.url;
  let s = fs.readFileSync(new URL('ferramentas/vacinas-do-bebe/index.html', raiz), 'utf8').replace(/\r\n/g, '\n');
  const troca = (re, por) => { if (!re.test(s)) throw new Error('A calculadora mudou, não achei: ' + re); s = s.replace(re, () => por); };
  const ld = o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>\n`;
  s = s.replaceAll(SITE + '/ferramentas/vacinas-do-bebe', url);
  troca(/<title>.*?<\/title>/, `<title>${p.h1} | Soneca</title>`);
  s = s.replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g, (_, a) => a + p.desc)
    .replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*/g, (_, a) => a + p.h1)
    .replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">');
  troca(/<script type="application\/ld\+json">[\s\S]*<\/script>\n(?=<\/head>)/, ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Vacinas' }] })
    + ld({ '@context': 'https://schema.org', '@type': 'Article', headline: p.h1, inLanguage: 'pt-BR', datePublished: CONFERIDO, dateModified: CONFERIDO, mainEntityOfPage: url,
      author: { '@type': 'Person', '@id': SITE + '/#patrick', name: 'Dr. Patrick Harris de Mesquita', jobTitle: 'Médico', url: SITE + '/quem-faz' },
      publisher: { '@type': 'Organization', '@id': SITE + '/#org', name: 'Soneca', url: SITE + '/' },
      citation: [{ '@type': 'CreativeWork', name: p.fonte.titulo, author: p.fonte.nome, sameAs: p.fonte.url }] }));
  troca(/<!-- Calculadora de vacinas[\s\S]*?-->/, `<!-- Calendário completo (soneca.app.br${p.url}), item 246. GERADA por scripts/calendario-vacinas.mjs: não editar à mão. -->`);
  const abas = Object.keys(PAGINAS).map(k => k === qual ? `<b aria-current="page">${NOMES[k]}</b>` : `<a href="${PAGINAS[k].url}">${NOMES[k]}</a>`).join('');
  troca(/      <h1>[\s\S]*?(?=      <section class="gd-cta")/, `      <h1>${p.h1}</h1>
      <div class="gd-by">
        <img src="/inicio/patrick.jpg" alt="Dr. Patrick Harris de Mesquita, médico" width="40" height="40">
        <span><b>Dr. Patrick Harris de Mesquita</b>CRM-SP 192.379 · revisado em dez. 2026</span>
      </div>
      <p>${p.intro}</p>
      <nav class="gd-vac-qual" aria-label="Escolher o calendário">${abas}</nav>
      <p>Para ver as datas do seu bebê, use a <a href="/ferramentas/vacinas-do-bebe">calculadora de vacinas</a>.</p>

      <div class="gd-vac">${p.legenda}
${p.tabela.map(b => '        ' + bloco(b)).join('\n')}
      </div>

      <p>Prematuros e crianças com algumas condições de saúde têm calendários próprios, que não estão aqui.</p>

      <div class="gd-src">
        <p>Fonte:</p>
        <p>${p.fonte.nome}, <a href="${p.fonte.url}">${p.fonte.titulo}</a>, ${dia(p.fonte.data)}.</p>${qual === 'sbp' ? '\n        <p>Idade das doses de covid-19 e marca do SUS: Ministério da Saúde, <a href="' + FONTES.pni.url + '">' + FONTES.pni.titulo + '</a>, ' + dia(FONTES.pni.data) + '.</p>' : ''}
        <p>Conferido em ${dia(CONFERIDO)}.</p>
      </div>

`);
  const outra = qual === 'sbp' ? ['sus', 'Calendário de vacinas do SUS'] : ['sbp', 'Calendário de vacinas da SBP'];
  troca(/(?<=<p>Leia também<\/p>\s*<p class="legal">)/, `<a href="/ferramentas/vacinas-do-bebe">Calculadora de vacinas do bebê</a><a href="${PAGINAS[outra[0]].url}">${outra[1]}</a>`);
  troca(/<script type="module"[^\n]*\n/, '');
  return s;
}
export const caminho = qual => new URL('.' + PAGINAS[qual].url + '/index.html', raiz);

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) for (const q of Object.keys(PAGINAS)) {
  fs.mkdirSync(new URL('.', caminho(q)), { recursive: true });
  fs.writeFileSync(caminho(q), pagina(q));
  console.log(fileURLToPath(caminho(q)));
}
