// Testes do login por código no e-mail (29/11): `node testes/login.mjs`. Sai com erro (código 1) se algum
// caso falhar.
import { emailFix, waitLeft, markSent, mmss, justSent, badCode, CODE_WAIT } from '../login.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

// 1. Domínios errados e o que o app sugere.
const ERRADOS = {
  'gmail.com': 'gmail.con gail.com gmail.comn gmial.com gmai.com gmil.con gmaill.com gnail.com gmail.co gmail gmail.com.br hmail.com',
  'yahoo.com': 'yahoo.con yaho.com',
  'yahoo.com.br': 'yaho.com.br',
  'hotmail.com': 'homail.com hotmial.com hotmai.com',
  'hotmail.com.br': 'hotmail.com.b',
  'outlook.com': 'outloo.com outlok.com',
  'outlook.com.br': 'outloo.com.br',
  'icloud.com': 'iclod.com',
  'uol.com.br': 'uol.com.bt',
};
for (const [certo, errados] of Object.entries(ERRADOS))
  for (const d of errados.split(' ').filter(Boolean)) ok(emailFix('maria@' + d) === 'maria@' + certo, `${d} → ${certo}`);

// 2. Domínios de verdade: sem sugestão.
for (const d of ('gmail.com hotmail.com outlook.com yahoo.com.br icloud.com live.com uol.com.br bol.com.br terra.com.br mail.com '
  + 'ymail.com email.com msn.com me.com usp.br empresa.com.br hospital.com.br gml.com').split(' '))
  ok(emailFix('maria@' + d) === null, `${d}: sem sugestão`);
ok(emailFix('maria') === null && emailFix('@gmail.con') === null, 'e-mail incompleto: sem sugestão');

// 3. Espera de 2 minutos, por e-mail, guardada no celular.
const T = Date.parse('2026-11-29T12:00:00Z');
const raw = markSent(null, 'a@gmail.com', T);
ok(CODE_WAIT === 120000, 'espera de 2 minutos');
ok(waitLeft(raw, 'a@gmail.com', T) === 120000, 'recém-enviado: 2:00');
ok(waitLeft(raw, 'a@gmail.com', T + 15000) === 105000, 'depois de 15 s: 1:45');
ok(waitLeft(raw, 'a@gmail.com', T + 120000) === 0, 'depois de 2 min: liberado');
ok(waitLeft(raw, 'b@gmail.com', T) === 0, 'outro e-mail: liberado na hora');
const dois = markSent(raw, 'b@gmail.com', T + 1000);
ok(waitLeft(dois, 'a@gmail.com', T + 1000) === 119000, 'enviar para outro e-mail não apaga a espera do primeiro');
ok(Object.keys(JSON.parse(markSent(dois, 'c@gmail.com', T + 500000))).length === 1, 'e-mails vencidos saem do celular');
ok(waitLeft(raw, 'a@gmail.com', T - 3600000) === 0, 'relógio atrasado em 1 h não prende a pessoa');
ok(waitLeft(raw, 'a@gmail.com', T - 30000) === 120000, 'relógio um pouco atrasado: no máximo 2:00');
ok(waitLeft('estragado', 'a@gmail.com', T) === 0 && waitLeft(null, 'a@gmail.com', T) === 0, 'lista vazia ou estragada');
ok(mmss(120000) === '2:00' && mmss(105000) === '1:45' && mmss(400) === '0:01' && mmss(60000) === '1:00', 'formato da contagem');

// 4. Erros do Supabase.
ok(justSent({ message: 'For security purposes, you can only request this after 42 seconds.' }), '429 de pedir cedo demais');
ok(!justSent({ message: 'email rate limit exceeded', code: 'over_email_send_rate_limit' }), '429 do limite por hora não conta como enviado');
ok(badCode({ code: 'otp_expired', message: 'Token has expired or is invalid' }), 'otp_expired');
ok(!badCode({ message: 'Failed to fetch' }), 'sem conexão não é código errado');
