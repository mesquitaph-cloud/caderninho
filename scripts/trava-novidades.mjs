// Trava do item 194: a versão que vai ser compilada precisa de uma entrada aprovada em NOVIDADES
// (novidades.js). Roda no começo de `npm run ios` e `npm run android`, que o Codemagic usa. Não roda no
// site, nos testes nem em `npm run www`.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NOVIDADES, NOV_MAX, NOV_LEN } from '../novidades.js';

const ONDE = { ios: 'ios/App/App.xcodeproj/project.pbxproj', android: 'android/app/build.gradle' };
const NOME = { ios: 'iPhone', android: 'Android' };
const RE = { ios: /MARKETING_VERSION = "?([^;"]+)"?;/g, android: /versionName\s+"([^"]+)"/g };

export function versao(plataforma, texto) {
  const v = [...new Set([...texto.matchAll(RE[plataforma])].map(m => m[1].trim()))];
  if (v.length !== 1) throw new Error(v.length ? `o projeto do ${NOME[plataforma]} tem versões diferentes entre si (${v.join(', ')}).`
    : `não achei a versão do ${NOME[plataforma]} em ${ONDE[plataforma]}.`);
  return v[0];
}

const dataValida = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

// Devolve o problema (texto) ou null se a versão pode ser compilada.
export function problema(v, all = NOVIDADES) {
  const e = all[v];
  if (!e) return `a versão ${v} não tem entrada em NOVIDADES (novidades.js).\nEscreva o que há de novo, ou { none: 'motivo' } se de propósito não há nada a contar.`;
  if (e.none !== undefined) {
    if (e.items) return `a entrada da ${v} tem items e none ao mesmo tempo: deixe um só.`;
    if (!String(e.none).trim()) return `a entrada "nada a contar" da ${v} está sem o motivo.`;
  } else {
    if (!Array.isArray(e.items) || !e.items.length) return `a entrada da ${v} está sem tópicos.`;
    if (e.items.length > NOV_MAX) return `a entrada da ${v} tem ${e.items.length} tópicos; o máximo é ${NOV_MAX}.`;
    const longo = e.items.find(t => !String(t).trim() || t.length > NOV_LEN);
    if (longo !== undefined) return `na ${v}, este tópico está vazio ou passa de ${NOV_LEN} caracteres: "${longo}"`;
  }
  if (!dataValida(e.approved)) return `o texto da ${v} ainda não foi aprovado pelo Patrick.\nDepois do sim dele, escreva a data em approved (AAAA-MM-DD) na entrada da ${v}, em novidades.js.`;
  return null;
}

export function conferir(plataforma, raiz, all = NOVIDADES) {
  try {
    const v = versao(plataforma, readFileSync(path.join(raiz, ONDE[plataforma]), 'utf8'));
    const p = problema(v, all);
    return p ? { ok: false, msg: `COMPILAÇÃO PARADA (${NOME[plataforma]}): ${p}\nPeça ao Claude: "sugira as novidades da versão ${v}".` }
      : { ok: true, msg: `Novidades ok (${NOME[plataforma]} ${v}): ${all[v].none ? 'nada a contar, ' + all[v].none : all[v].items.length + ' tópico(s)'}, aprovado em ${all[v].approved}.` };
  } catch (err) { return { ok: false, msg: `COMPILAÇÃO PARADA (${NOME[plataforma]}): ${err.message}` }; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plataforma = process.argv[2];
  if (!ONDE[plataforma]) { console.error('Uso: node scripts/trava-novidades.mjs ios|android'); process.exit(2); }
  const r = conferir(plataforma, path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  console[r.ok ? 'log' : 'error'](r.msg);
  process.exitCode = r.ok ? 0 : 1;
}
