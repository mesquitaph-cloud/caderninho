// Login por código no e-mail (29/11): sugestão de domínio digitado errado, espera de 2 minutos entre
// códigos e a leitura dos erros do Supabase. Sem tela nem banco; testes em testes/login.mjs.

/* ---------- domínio digitado errado ---------- */
// Provedores com nome longo: vale também uma letra faltando, sobrando, trocada ou invertida.
const BIG = ['gmail.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'yahoo.com', 'yahoo.com.br', 'hotmail.com.br', 'outlook.com.br'];
// Nomes curtos: só o final errado ou faltando ("uol" e "bol" ficam a uma letra de domínios que existem).
const SHORT = ['live.com', 'uol.com.br', 'bol.com.br', 'terra.com.br'];
// Domínios de verdade parecidos com os de cima: nunca recebem sugestão.
const REAL = new Set([...BIG, ...SHORT, 'mail.com', 'email.com', 'ymail.com', 'gmx.com', 'me.com', 'msn.com', 'aol.com']);

// Uma letra faltando, sobrando, trocada, ou duas vizinhas invertidas.
function oneSlip(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

function fixDomain(domain) {
  if (REAL.has(domain)) return null;
  if (domain === 'gmail.com.br') return 'gmail.com';
  const end = domain.replace(/\.(con|comn|comm|cmo|ocm|cm|co|om|vom|xom|cim|clm)(?=$|\.br$)/, '.com')
    .replace(/\.com\.(b|bt|nr|rb|brr)$/, '.com.br');
  if (REAL.has(end)) return end;
  return [...BIG, ...SHORT].find(k => k.split('.')[0] === end) || BIG.find(k => oneSlip(end, k)) || null;
}

// O e-mail corrigido, ou null se não há o que sugerir.
export function emailFix(email) {
  const at = email.lastIndexOf('@');
  if (at < 1) return null;
  const fix = fixDomain(email.slice(at + 1));
  return fix && email.slice(0, at + 1) + fix;
}

/* ---------- espera entre códigos ---------- */
// Um novo código para o mesmo e-mail só 2 minutos depois do último (o Supabase aceita depois de 1). A hora
// do envio fica no celular, para valer também ao voltar ou reabrir o app; vencida, sai da lista.
export const CODE_WAIT = 120000;
export const CODE_KEY = 'cad-codigo';

function readSent(raw, now) {
  let all = {};
  try { all = JSON.parse(raw) || {}; } catch { /* lista estragada: começa de novo */ }
  // Hora no futuro (relógio do celular mudou) não prende a pessoa além dos 2 minutos.
  return Object.fromEntries(Object.entries(all).filter(([, t]) => now - t < CODE_WAIT && t - now < CODE_WAIT));
}
export function waitLeft(raw, email, now) {
  const t = readSent(raw, now)[email];
  return t === undefined ? 0 : Math.min(CODE_WAIT, t + CODE_WAIT - now);
}
export const markSent = (raw, email, now) => JSON.stringify({ ...readSent(raw, now), [email]: now });
export function mmss(ms) {
  const s = Math.ceil(ms / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

/* ---------- erros do Supabase ---------- */
// Recusa por pedir de novo cedo demais: um código saiu há pouco para este e-mail. O outro 429 (limite de
// envios por hora do projeto) não quer dizer que saiu código, e fica como erro de envio.
export const justSent = e => /after \d+ seconds?/i.test(e?.message || '');
// Código errado ou vencido (o Supabase responde igual aos dois). O resto é falha de conexão ou do servidor.
export const badCode = e => e?.code === 'otp_expired' || /expired|invalid/i.test(e?.message || '');
