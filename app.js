import { createClient } from './vendor/supabase-js-2.117.1.js';
import { SUPABASE_URL, SUPABASE_KEY, GOOGLE_LOGIN, APPLE_LOGIN, GOOGLE_WEB_CLIENT_ID, GOOGLE_IOS_CLIENT_ID, DEMO_EMAIL_SHA256 } from './config.js';
import { placeParts, placeSum, homeBar, swapBar, n1, temp as tempText, ICON, MIN, HOUR, DAY, pad, startOfDay, addDays, hm, dur, ago, esc, dayTitle, shortDay, rangeTitle, navDayTitle, navRangeTitle, navMonthTitle, ageText, fullDate, shortDate,
         sleepIntervals, label, detail, splitMl, MED_SCHED, SIDE_SHORT, MESES_L, lsGet, lsSet, SYMPTOM, CARE, CARE_MIN, POO_SIZE, aloneText,
         LONG_SLEEP, localDate, reduceMotion, CAPI, isNatal, openLull, lullMinutes, lullShift, atTime, bottleMls } from './util.js';
import { weekHtml, dayLine, dayLegend, ZOOM_H } from './week.js';
import { clockHtml } from './clock.js';
import { MILESTONES, motorRange, motorChart, refHtml, kg, parseKg, parseCm, cmText, ageOn, sortWeights, sortMilestones, weightChart, growthChart, growthWindow, MAX_MONTHS } from './growth.js';
import { periodStats, reportText, monthHtml, shareHtml, division, divisionHtml } from './report.js';
import { nightsHtml } from './noites.js';
import { trendsHtml, trendWindow, CAPI_HAT } from './tendencias.js';
import { NOV_KEY, novFor, novHtml as novCardHtml } from './novidades.js';
import { MB_ICON, PHASES, daysOld, phaseOf, headerHtml, phasesHtml, growthCardHtml, timelineHtml, monthMark } from './meubebe.js';
import { vacinasHtml, vacinasPe, vacinasCard, GRUPOS as VAC_GRUPOS } from './vacinas.js';
import { openRetro, retroData, retroAge, retroTitle, allEntries, VIDEO_TEXTO } from './retro.js';
import { canMakeVideo, makeRetroVideo, videoBlob } from './retro-video.js';
import { openCrop, closeCrop, cropOpen, loadPhoto } from './crop.js';
import { avisoMarco, avisoEscolher, avisoHtml, avisoKey } from './aviso83.js';
import { OPINIAO_MAX, OPINIAO_TEXTO, opiniaoKey, opiniaoLer, opiniaoMostrar, opiniaoVista, opiniaoHtml } from './opiniao.js';
import { convite35Key, convite35Ler, convite35Mostrar, convite35Fechar, convite35Encerrado, convite35Html } from './convite35.js';
import { monthsOld, wakeRef, winText, rulerHtml, winNotice, forms, WAKE_MAX, weekWin, nearNight, nightOf, counterHtml, asleepNearNight, NAP_ASLEEP_TEXT,
         novTitle, novText, NOV_ASK, winTurn, winChange, newWinHtml, WHEN_TITLE, whenHtml, INFO_TITLE, infoHtml, preNight, lastNap, morningNap } from './janela.js';
import { remAsk, remSeen, remPlan } from './lembrete.js';
import { taskTimes, sameTask, daySlots } from './tarefas.js';
import { OLD_RULE, STARTS, ENDS, ONB_STARTS, NEW_NIGHT_START, NIGHT_END, nightRule, nightNow, nightSave, nightText, deName, nightTitle } from './noite.js';
import { sleepLock, phoneKeys, phoneFetch } from './sono-bloqueio.js';
import { oneLoad } from './carga.js';
import { onSwipe } from './deslize.js';
import { trabalhando } from './toque.js';
import { LOGIN_FLAG, NAP_LENGTHS, blank, onbSave, onbLoad, onbClear, hasAnswers, entryRoute, onbSteps, resumeStep, nextStep, prevStep, skipSleep,
         clk, sleepStart, wakeStart, windowInfo, minutosText, napWarnText } from './onboarding.js';
import { situacao, linhaPerfil, folhaHtml, ofertaHtml, cartaoKey, cartaoPede, CARTAO_HTML, PRECOS_RESERVA, LOJA_FALHOU, NADA_RESTAURAR } from './assinatura.js';
import { compra } from './compra.js';
import { emailFix, CODE_KEY, waitLeft, markSent, mmss, justSent, badCode } from './login.js';
import { criarEventos, passoDe, uuid } from './eventos.js';
import { seenKey as semanaKey, weekData, weekPopHtml, weekFile, canShareImage } from './semana.js';
import { reportStats, reportHtml, reportPlain, periodShort, pdfName } from './pediatra.js';

// No app, cada gravação diz qual celular a fez: o push do sono (item 126) não volta para ele.
const PHONE = window.Capacitor?.isNativePlatform?.() ? phoneKeys(localStorage) : null;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, PHONE ? { global: { fetch: phoneFetch(PHONE) } } : undefined);
const $ = id => document.getElementById(id);
// Eventos de uso (item 173): a lista está em eventos.js. Sem o supabase/046, ficam na fila do aparelho.
const eventos = criarEventos({
  enviar: async (aparelho, lote) => !(await sb.rpc('registrar_eventos', { p_aparelho: aparelho, p_lote: lote })).error,
  contexto: async () => ({ plataforma: NATIVE ? ANDROID ? 'android' : 'ios' : 'web', versao: NATIVE && appPlugin ? (await novVersion()) || null : null }),
});
const { registrar, umaVez, umaVezPorDia } = eventos;
addEventListener('online', eventos.descarregar);
document.addEventListener('visibilitychange', eventos.descarregar);
setTimeout(eventos.descarregar, 3000);   // o que ficou da última vez
const SCREENS = ['scrLoading','scrWelcome','scrLogin','scrName','scrPaste','scrTerms','scrBabyOk','scrInvite','scrOnb','scrMain'];
const KEEP_DAYS = 60;
// Política de Privacidade e Termos de Uso (/privacidade e /termos). Ao mudar o texto, sobe a versão:
// todos veem a tela de aceite de novo na próxima abertura.
const TERMS_VERSION = '1.9', TERMS_SINCE = '29/12/2026';
const PRIVACY_EMAIL = 'patrick@soneca.app.br';

const st = {
  user: null, profile: null,
  consents: [],                // aceites da pessoa (Política e Termos, dados do bebê, convite), do 015
  families: [], family: null,
  babies: [], baby: null,
  members: [], names: {}, kin: {},
  entries: new Map(),          // id -> registro (com t = ms)
  meds: [],                    // remédios programados do bebê aberto (sem os parados)
  routines: [],                // tarefas programadas do bebê aberto (sem as tiradas da rotina), do 023
  routinesOk: true,            // falso se não deu para carregar (antes do 023)
  measures: [], weights: [], lengths: [], milestones: [], photos: [], vaccines: [], // medidas (com peso, comprimento ou os dois) e marcos do bebê aberto, do mais antigo ao mais recente
  growthOk: true,              // falso se não deu para carregar (por exemplo, antes do 007)
  questions: [],               // dúvidas para a consulta do bebê aberto (as perguntadas também)
  questionsOk: true,           // falso se não deu para carregar (por exemplo, antes do 010)
  settings: { hidden: [] },    // botões que a família desligou (vale para todos da família)
  tab: 'home',                 // aba aberta na barra de baixo: 'trends' (Tendências), 'home' (Diário), 'family' ou 'profile'
  trend: { tab: 'sono', mode: 'd', off: 0, sel: null, info: null }, // Tendências: guia, dia a dia ou semana a semana, janelas para trás, barra tocada e botão i aberto
  view: 'day',                 // 'day' (linha do tempo), 'week' (painel da semana) ou 'month' (resumo do mês)
  viewDay: startOfDay(Date.now()),
  weekEnd: startOfDay(Date.now()),   // último dos 7 dias do painel
  month: 0,                    // primeiro dia do mês do resumo (0 = o mês atual)
  shareText: '',               // o resumo da semana ou do mês aberto, pronto para compartilhar
  show: { sleep: true, feed: true, diaper: true, pump: true },   // filtro de "Como foram os dias"
  zoom: { week: null }, // trecho aproximado do painel da semana (hora de início) ou null
  metric: 'sleep',             // o que aparece em "Dia a dia"
  channel: null,
};

/* ---------- utilidades de tela ---------- */
function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; }
function err(id, msg) { $(id).textContent = msg || ''; $(id).hidden = !msg; }
function toast(msg, undo) {
  const el = $('toast'); el.textContent = msg;
  if (undo) { const b = document.createElement('button'); b.textContent = 'Desfazer'; b.onclick = () => { el.hidden = true; undo(); }; el.appendChild(b); }
  el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, undo ? 5000 : 1800);
}
// Trava o botão enquanto a ação roda; se demorar, ele mostra que está trabalhando (toque.js).
function busy(btn, on) { btn.disabled = on; trabalhando(btn, on); }
const ERR = {
  invite_used: 'Este convite já foi usado. Peça um novo a quem te convidou.',
  invite_expired: 'Este convite venceu. Peça um novo a quem te convidou.',
  invite_not_found: 'Este convite não existe. Confira o link com quem te convidou.',
};
function errMsg(e) { const m = e?.message || ''; for (const k in ERR) if (m.includes(k)) return ERR[k]; return 'Não foi possível concluir. Confira a conexão e tente de novo.'; }
// Indicação: link do app, sem convite. Quem abre cria a própria família.
const REFER_TEXT = 'Conhece o Soneca? É um app para anotar a rotina do bebê (mamadas, sono, fraldas) numa linha do tempo que toda a família vê junto. Baixe pelo link, entre com seu e-mail e crie a sua família.';

/* ---------- início ---------- */
// Toda entrada no app passa por aqui: sem conexão, mostra o aviso em vez de ficar carregando.
function startApp() {
  return boot().catch(() => { show('scrLogin'); err('errEmail', 'Não foi possível abrir o Soneca. Confira a conexão e recarregue.'); });
}
async function boot() {
  const tok = new URLSearchParams(location.search).get('convite');
  if (tok) { lsSet('cad-invite', tok); history.replaceState(null, '', '/'); }
  await launchInvite();
  // Acabou de apagar a conta: volta para a entrada com o aviso.
  const gone = new URLSearchParams(location.search).get('conta') === 'apagada';
  if (gone) history.replaceState(null, '', '/');

  // Voltou do Google sem entrar (cancelou ou deu erro): o endereço traz "#error=...".
  const googleFailed = /[#&]error/.test(location.hash);
  if (googleFailed) umaVez('falhou:google', 'entrar_falhou', { metodo: 'google' });
  const { data: { session } } = await sb.auth.getSession();
  // Onboarding v02 (18/11): o login vem no fim das perguntas, e as respostas ficam só neste aparelho.
  // A decisão de para onde ir está em onboarding.js (entryRoute), com testes.
  const saved = onbLoad(), inv = lsGet('cad-invite');
  umaVez('abriu', 'abriu', { logado: !!session });
  umaVezPorDia('sessao', { logado: !!session });
  if (inv) umaVez('convite', 'convite_aberto');
  if (!session) {
    st.user = null;
    novSeen();   // sem conta neste aparelho (também "Já tenho conta" e convite): não é novidade (item 194)
    if (googleFailed) history.replaceState(null, '', location.pathname + location.search);
    const r = entryRoute({ session: false, invite: !!inv, saved });
    if (r === 'resume') {
      onbRestore(saved);
      if (googleFailed && O.k === 'login') err('errSso', 'Não foi possível entrar com o Google. Tente de novo ou use o código por e-mail.');
    } else if (r === 'welcome' && !googleFailed && !gone) { umaVez('tela:boas_vindas', 'tela', { passo: 'boas_vindas' }); show('scrWelcome'); }
    else {
      showLogin(false);
      if (googleFailed) err('errSso', 'Não foi possível entrar com o Google. Tente de novo ou use o código por e-mail.');
      if (gone) toast('Conta apagada');
    }
    return;
  }
  st.user = session.user;
  logOpen();

  // A frase do login ("Ao continuar, você aceita a Política e os Termos") vale como aceite: gravado agora,
  // com a versão vigente (VERSOES-TERMOS.md). A marca só some quando o aceite está gravado.
  await loadConsents();
  if (lsGet(LOGIN_FLAG)) {
    umaVez('login', 'login', { metodo: lsGet(LOGIN_VIA) });
    if (hasConsent('terms') || await addConsent('terms')) lsSet(LOGIN_FLAG, null);
  }
  // select('*'): o "Você é" e o aviso da janela de sono (024) vêm junto quando existem.
  const { data: prof } = await sb.from('profiles').select('*').eq('id', st.user.id).maybeSingle();
  if (prof) { st.profile = prof; st.names[prof.id] = prof.display_name; st.kin[prof.id] = [prof.caregiver || null, prof.family_side || null]; }
  await loadFamilies();

  const r = entryRoute({ session: true, profile: !!prof, terms: hasConsent('terms'), invite: !!inv, families: st.families.length, saved });
  if (r === 'terms') return showTerms();
  if (r === 'name') {
    // Quem entrou pelo Google ou pela Apple já vem com o nome; dá para trocar antes de continuar.
    const meta = st.user.user_metadata || {};
    if (!$('nameIn').value) $('nameIn').value = String(meta.full_name || meta.name || '').trim().slice(0, 40);
    kinDraw($('kinSlot')); show('scrName'); $('nameIn').focus(); return;
  }
  if (r === 'invite') return showInvite(inv);
  if (r === 'home') {
    onbClear();   // quem já tem família não precisa das respostas guardadas
    const savedFam = lsGet('cad-family');
    return openFamily((st.families.find(f => f.id === savedFam) || st.families[0]).id);
  }
  // Com conta e sem família: as perguntas, sem a tela de login, e depois "Quase pronto".
  // Conta sem perfil: criada agora (Google, Apple ou código por "Já tenho conta") e nunca terminou o onboarding;
  // para o Soneca é gente nova e vê "Quem fez o Soneca". Com perfil, é conta antiga que ficou sem família (item 86).
  if (hasAnswers(saved)) onbRestore(saved); else onbStart('start', prof ? 'conta' : 'novo');
}

async function loadFamilies() {
  const { data, error } = await sb.from('families').select('id,name,creator_id').order('created_at');
  if (error) throw error;
  st.families = data;
}

/* ---------- login ---------- */
let loginEmail = '';
// A tela de login. No fim do onboarding (flow), com a seta de voltar, os passos e o título com o nome do
// bebê; fora dele ("Já tenho conta", "Pular", convite, conta apagada), o logo de sempre. back: para onde a seta
// volta fora do onboarding; sem ele, não há seta.
function showLogin(flow, back) {
  const inFlow = !!(flow && O);
  $('loginFlow').hidden = !inFlow; $('loginBrand').hidden = inFlow;
  $('loginTop').hidden = !(inFlow || back);
  $('loginBack').onclick = inFlow ? () => onbGo(-1) : back;
  if (inFlow) {
    $('loginH').textContent = 'Guarde a rotina ' + deName({ name: O.name, sex: O.sex });
    $('loginDots').innerHTML = dotsHtml(onbSteps(O, { session: false, months: monthsOld(O.birth, Date.now()) }), 'login');
  } else $('loginDots').innerHTML = '';
  $('fEmail').hidden = false; $('fCode').hidden = true; $('fPass').hidden = true;
  suggestFix(null); stopWait();
  err('errEmail'); err('errSso');
  show('scrLogin');
}
// Tocou num botão de entrar: a frase "Ao continuar, você aceita..." vale como aceite, gravado depois do
// login (a marca sobrevive ao redirecionamento do Google). Nada vai ao banco antes de existir conta.
const LOGIN_VIA = 'cad-login-via';   // o último jeito tocado, só para o evento "login"
function loginMark(metodo) {
  lsSet(LOGIN_FLAG, '1'); lsSet(LOGIN_VIA, metodo);
  umaVez('toque:' + metodo, 'entrar_toque', { metodo });
}
// Domínio digitado errado (29/11): antes de enviar, a tela sugere o certo. "Sim" envia para o corrigido;
// "Enviar como digitei" envia o que está no campo. Mexer no campo tira a sugestão.
let fixEmail = null;
function suggestFix(email) {
  fixEmail = email;
  $('fixQ').hidden = $('fixKeep').hidden = !email;
  $('fixTo').textContent = email || '';
  $('sendBtn').textContent = email ? 'Sim, enviar o código' : 'Receber código';
}
$('emailIn').addEventListener('input', () => suggestFix(null));
$('fEmail').addEventListener('submit', async e => {
  e.preventDefault(); err('errEmail'); loginMark('email');
  if (fixEmail) $('emailIn').value = fixEmail;
  const email = $('emailIn').value.trim().toLowerCase();
  const fix = !fixEmail && emailFix(email);
  if (fix) return suggestFix(fix);
  suggestFix(null);
  enterEmail(email, $('sendBtn'));
});
$('fixKeep').onclick = () => {
  if (!$('fEmail').reportValidity()) return;
  err('errEmail'); loginMark('email'); suggestFix(null);
  enterEmail($('emailIn').value.trim().toLowerCase(), $('fixKeep'));
};
async function enterEmail(email, btn) {
  busy(btn, true);
  loginEmail = email;
  if (await isDemoEmail(loginEmail)) {
    busy(btn, false);
    $('passTo').textContent = 'Conta de demonstração (' + loginEmail + '). Digite a senha.';
    $('passIn').value = ''; $('fEmail').hidden = true; $('fPass').hidden = false; $('passIn').focus();
    return;
  }
  // Menos de 2 minutos desde o último código deste e-mail: vai para a tela do código sem pedir outro.
  if (codeWait()) { busy(btn, false); return showCode(true); }
  const sent = await sendCode();
  busy(btn, false);
  if (!sent) return err('errEmail', SEND_ERR);
  showCode(sent === 'before');
}

/* ---------- o código ---------- */
const SEND_ERR = 'Não foi possível enviar o código. Confira o e-mail e tente de novo em alguns minutos.';
const codeWait = () => waitLeft(lsGet(CODE_KEY), loginEmail, Date.now());
// 'now': saiu um código agora. 'before': o Supabase recusou porque saiu um há pouco. null: não enviou.
async function sendCode() {
  const email = loginEmail;
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error && !justSent(error)) return null;
  lsSet(CODE_KEY, markSent(lsGet(CODE_KEY), email, Date.now()));
  umaVez('codigo', 'codigo_enviado');
  return error ? 'before' : 'now';
}
function sentText(again) {
  $('sentTo').textContent = again ? 'Use o código mais recente enviado para ' + loginEmail + '.'
    : 'Código enviado para ' + loginEmail + '. Confira também o spam.';
}
function showCode(again) {
  sentText(again); err('errCode');
  $('codeIn').value = ''; $('fEmail').hidden = true; $('fCode').hidden = false; $('codeIn').focus();
  startWait();
}
// "Reenviar código": durante a espera, cinza com a contagem, e o toque abre o aviso. A conta é pela hora do
// envio, então continua certa se a pessoa sair para ler o e-mail.
let waitTimer = null;
function stopWait() { clearInterval(waitTimer); waitTimer = null; }
function drawWait() {
  const left = codeWait();
  $('resendBtn').textContent = left ? 'Reenviar código em ' + mmss(left) : 'Reenviar código';
  $('resendBtn').classList.toggle('wait', !!left);
  const t = $('waitLeft');
  if (t) { if (left) t.textContent = mmss(left); else closeAsk(); }
  if (!left) stopWait();
}
function startWait() { stopWait(); waitTimer = setInterval(drawWait, 500); drawWait(); }
// Aviso com um botão só, na caixa que o app já usa. Fecha no "Entendi", no Esc ou num toque fora.
function loginNotice(title, html) {
  askYes = null; document.activeElement?.blur();
  $('ask').innerHTML = `<div class="cbox aviso" role="alertdialog" aria-modal="true" aria-labelledby="askT" aria-describedby="askP"><h3 id="askT">${title}</h3><p id="askP">${html}</p><button class="save" data-ask="no">Entendi</button></div>`;
  $('ask').hidden = false; $('ask').querySelector('[data-ask="no"]').focus();
}
$('resendBtn').onclick = async () => {
  err('errCode');
  const left = codeWait();
  if (left) return loginNotice('Aguarde o código', `O e-mail pode demorar alguns minutos para chegar. Você pode pedir outro em <span id="waitLeft">${mmss(left)}</span>.`);
  busy($('resendBtn'), true);
  const sent = await sendCode();
  busy($('resendBtn'), false);
  if (!sent) return err('errCode', SEND_ERR);
  sentText(true); $('codeIn').value = ''; startWait();
};
$('fCode').addEventListener('submit', async e => {
  e.preventDefault(); err('errCode');
  const token = $('codeIn').value.replace(/\D/g, '');
  if (token.length < 6) return err('errCode', 'Digite o código completo que chegou no e-mail.');
  const btn = e.submitter; busy(btn, true);
  const { error } = await sb.auth.verifyOtp({ email: loginEmail, token, type: 'email' });
  busy(btn, false);
  if (error) {
    if (badCode(error)) umaVez('falhou:email', 'entrar_falhou', { metodo: 'email' });
    if (badCode(error)) return loginNotice('Código não aceito', 'Use o último código enviado. O e-mail pode demorar alguns minutos para chegar.');
    return err('errCode', 'Não foi possível entrar. Confira a conexão e tente de novo.');
  }
  stopWait(); lsSet(CODE_KEY, null);
  $('fCode').hidden = true; $('fEmail').hidden = false;
  show('scrLoading'); startApp();
});
$('backEmail').onclick = () => { stopWait(); $('fCode').hidden = true; $('fEmail').hidden = false; };
// Conta de demonstração da revisão da Apple: o revisor não recebe o código, então entra com senha.
async function isDemoEmail(email) {
  if (!DEMO_EMAIL_SHA256 || !crypto.subtle) return false;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') === DEMO_EMAIL_SHA256;
}
$('fPass').addEventListener('submit', async e => {
  e.preventDefault(); err('errPass');
  const btn = e.submitter; busy(btn, true);
  const { error } = await sb.auth.signInWithPassword({ email: loginEmail, password: $('passIn').value });
  busy(btn, false);
  if (error) return err('errPass', /invalid/i.test(error.message || '') ? 'Senha errada. Confira e tente de novo.'
                                                                      : 'Não foi possível entrar. Confira a conexão e tente de novo.');
  $('fPass').hidden = true; $('fEmail').hidden = false;
  show('scrLoading'); startApp();
});
$('backPass').onclick = () => { $('fPass').hidden = true; $('fEmail').hidden = false; };
// Entrar com Google e Apple. No app (iPhone e Android), pela janela do próprio celular (plugin
// SocialLogin): o token volta para o app e o Supabase confere. A Apple, só no app do iPhone. No site, só
// o Google: sai para o Google e volta para cá já com a sessão (o convite, se houver, ficou guardado no
// celular). A mesma pessoa, com o mesmo e-mail, cai na mesma conta do código; quem escolhe "Ocultar meu
// e-mail" na Apple vira uma conta nova.
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
const ANDROID = NATIVE && window.Capacitor.getPlatform() === 'android';
const barsPlugin = ANDROID ? window.Capacitor.registerPlugin('Barras') : null;
const IOS_APP = NATIVE && !ANDROID;
if (NATIVE) document.documentElement.dataset.app = ANDROID ? 'android' : 'ios';
// Link que vai para outra pessoa (convite, indicação): no app, location.origin é o endereço interno
// (capacitor://localhost no iPhone, https://localhost no Android), que não abre em outro celular.
const LINK_BASE = NATIVE ? 'https://soneca.app.br' : location.origin;
const social = NATIVE ? window.Capacitor.registerPlugin('SocialLogin') : null;
// No app, a Política e os Termos abrem no navegador do celular, por cima do app: o endereço relativo
// (/privacidade, /termos) caía nos arquivos do próprio app, que abria de novo (defeito de 30/10).
if (NATIVE) {
  const browser = window.Capacitor.registerPlugin('Browser');
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="/privacidade"],a[href="/termos"]'); if (!a) return;
    e.preventDefault(); browser.open({ url: LINK_BASE + a.getAttribute('href') });
  }, true);
}
// Link do Soneca tocado com o app instalado (Universal Links no iPhone, App Links no Android): o
// celular abre o app em vez do navegador, e o convite do link chega aqui. Sem isso, o convite ficava
// guardado no navegador e o app abria em "Criar família" (Ca, 17/10).
const appPlugin = NATIVE ? window.Capacitor.registerPlugin('App') : null;
const inviteIn = url => { try { return new URL(url).searchParams.get('convite'); } catch { return null; } };
let launchChecked = false;
async function launchInvite() {
  if (!appPlugin || launchChecked) return;
  launchChecked = true;
  const r = await appPlugin.getLaunchUrl().catch(() => null);
  const tok = r?.url && inviteIn(r.url);
  if (tok) lsSet('cad-invite', tok);
}
appPlugin?.addListener('appUrlOpen', ({ url }) => {
  const tok = inviteIn(url); if (!tok) return;
  lsSet('cad-invite', tok);
  // Sem sessão, o convite espera a entrada; com sessão, abre a tela do convite já.
  if (st.user) { show('scrLoading'); startApp(); }
});
let socialReady = null;
$('sso').hidden = !GOOGLE_LOGIN && !(IOS_APP && APPLE_LOGIN);
$('googleBtn').hidden = !GOOGLE_LOGIN;
$('appleBtn').hidden = !(IOS_APP && APPLE_LOGIN);
const SSO_NAME = { google: 'o Google', apple: 'a Apple' };

// Número de uso único contra token reaproveitado: o provedor recebe o SHA-256, o Supabase o original.
async function nonces() {
  const raw = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return { raw, hashed: [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') };
}

async function nativeLogin(provider, btn) {
  err('errSso'); busy(btn, true); loginMark(provider);
  try {
    // No Android, o Google pede o ID do cliente Web (o cliente Android só existe no Google Cloud, ligado
    // à assinatura do app); no iPhone, o do cliente iOS.
    socialReady ||= social.initialize(ANDROID
      ? { google: { webClientId: GOOGLE_WEB_CLIENT_ID, mode: 'online' } }
      : { google: { iOSClientId: GOOGLE_IOS_CLIENT_ID, iOSServerClientId: GOOGLE_WEB_CLIENT_ID, mode: 'online' },
          apple: { clientId: 'br.app.soneca' } });
    await socialReady;
    const { raw, hashed } = await nonces();
    // No Android, o plugin já pede e-mail e perfil e recusa qualquer lista de permissões ("scopes").
    const scopes = provider === 'apple' ? ['email', 'name'] : ['email', 'profile'];
    const options = ANDROID ? { nonce: hashed } : { scopes, nonce: hashed };
    const { result } = await social.login({ provider, options });
    if (!result?.idToken) throw new Error('sem token');
    const { error } = await sb.auth.signInWithIdToken({ provider, token: result.idToken, nonce: raw });
    if (error) throw error;
    // A Apple manda o nome só na primeira vez: guarda para já vir preenchido em "Como você quer aparecer".
    const p = result.profile || {};
    const full = [p.givenName, p.familyName].filter(Boolean).join(' ').trim();
    if (provider === 'apple' && full) await sb.auth.updateUser({ data: { full_name: full } });
    // Guarda a chave de acesso da Apple, para cancelar o acesso se a pessoa apagar a conta (exigência
    // da Apple). Se falhar, a entrada segue: só o cancelamento fica para trás.
    const code = result.authorizationCode || result.accessToken?.token;
    if (provider === 'apple' && code) await sb.functions.invoke('apple-login', { body: { action: 'save', code } }).catch(() => {});
    busy(btn, false);
    show('scrLoading'); startApp();
  } catch (e) {
    busy(btn, false); socialReady = null;
    if (/cancel/i.test(e?.message || '')) { umaVez('cancelou:' + provider, 'entrar_cancelou', { metodo: provider }); return; } // fechou a janela: fica na entrada, sem aviso
    umaVez('falhou:' + provider, 'entrar_falhou', { metodo: provider });
    err('errSso', 'Não foi possível entrar com ' + SSO_NAME[provider] + '. Tente de novo ou use o código por e-mail.');
  }
}

$('appleBtn').onclick = () => nativeLogin('apple', $('appleBtn'));
$('googleBtn').onclick = async () => {
  if (NATIVE) return nativeLogin('google', $('googleBtn'));
  err('errSso'); busy($('googleBtn'), true); loginMark('google');
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } });
  if (error) { busy($('googleBtn'), false); err('errSso', 'Não foi possível abrir o Google. Confira a conexão e tente de novo.'); }
};

/* ---------- nome de exibição (só para quem entra por convite sem ter perfil) ---------- */
// Quem cria uma família responde nome e "Você é" em "Quase pronto". Aqui, o convite: o aceite da Política e
// dos Termos já foi o da frase do login.
$('fName').addEventListener('submit', async e => {
  e.preventDefault(); err('errName');
  const name = $('nameIn').value.trim();
  if (!name) return err('errName', 'Escreva como você quer aparecer.');
  const btn = e.submitter; busy(btn, true);
  const { error } = await sb.from('profiles').insert({ id: st.user.id, display_name: name });
  if (error) { busy(btn, false); return err('errName', errMsg(error)); }
  // "Você é" vai à parte: sem o 027, o nome salva do mesmo jeito.
  if (role) await sb.from('profiles').update({ caregiver: role, family_side: KIN_SIDED.has(role) ? roleSide : null }).eq('id', st.user.id);
  busy(btn, false);
  show('scrLoading'); startApp();
});
/* "Você é" (itens 47 e 75; textos e desenho aprovados em 17/11). O parentesco (profiles.caregiver) e o
   lado da família (profiles.family_side) são dois campos; tudo opcional. O lado só vale para quem está em
   KIN_SIDED, e o banco (027) recusa a combinação errada: por isso toda gravação manda os dois juntos. */
const KINS = [['mae', 'Mãe'], ['pai', 'Pai'], ['avoa', 'Avó'], ['avo', 'Avô'], ['tia', 'Tia'], ['tio', 'Tio'],
  ['prima', 'Prima'], ['primo', 'Primo'], ['baba', 'Babá'], ['outro', 'Outro cuidador']];
const KIN_SIDED = new Set(['avoa', 'avo', 'tia', 'tio', 'prima', 'primo']);
const SIDES = [['mae', 'Lado da mãe'], ['pai', 'Lado do pai']];
const kinName = c => (KINS.find(k => k[0] === c) || [])[1] || '';
// "Avó, lado da mãe"; vazio se a pessoa não respondeu.
function kinText(c, side) {
  if (!kinName(c)) return '';
  const sd = KIN_SIDED.has(c) && SIDES.find(x => x[0] === side);
  return kinName(c) + (sd ? ', ' + sd[1].toLowerCase() : '');
}
const kinBtns = (list, cur, act) => list.map(([v, t]) => `<button type="button" class="opt${cur === v ? ' on' : ''}" data-${act}="${v}" aria-pressed="${cur === v}">${t}</button>`).join('');
// Onboarding: Pai · Mãe · Avó · Outros à vista; "Outros" abre o resto; o lado só para parentes. O mesmo
// bloco serve ao "Quase pronto" e à tela do convite (kinSlot); o estado é um só (role, roleSide, roleMore).
let role = null, roleSide = null, roleMore = false;
const ONB_MAIN = ['pai', 'mae', 'avoa'];
function kinHtml() {
  const inMore = role && !ONB_MAIN.includes(role), open = roleMore || inMore;
  return '<div class="kinblk"><div class="lbl">Você é</div>'
    + '<div class="pick4" role="group" aria-label="Você é">'
    + kinBtns(KINS.filter(k => ONB_MAIN.includes(k[0])).sort((a, b) => ONB_MAIN.indexOf(a[0]) - ONB_MAIN.indexOf(b[0])), role, 'role')
    + `<button type="button" class="opt${inMore ? ' on' : ''}" data-more="1" aria-pressed="${open}" aria-expanded="${open}">Outros</button></div>`
    + (open ? `<div class="kins" role="group" aria-label="Outros">${kinBtns(KINS.filter(k => !ONB_MAIN.includes(k[0])), role, 'role')}</div>` : '')
    + (KIN_SIDED.has(role) ? `<div><div class="lbl">De que lado da família?</div><div class="pick2" role="group" aria-label="Lado da família">${kinBtns(SIDES, roleSide, 'side')}</div></div>` : '')
    + '<p class="dim">Pode pular. Muda depois.</p></div>';
}
const kinDraw = el => { el.innerHTML = kinHtml(); };
// Um toque no bloco "Você é". Devolve falso se o toque não era dele.
function kinTap(b) {
  if (b.dataset.more) roleMore = !(roleMore || (role && !ONB_MAIN.includes(role)));
  else if (b.dataset.role) { role = role === b.dataset.role ? null : b.dataset.role; if (!KIN_SIDED.has(role)) roleSide = null; }
  else if (b.dataset.side) roleSide = roleSide === b.dataset.side ? null : b.dataset.side;
  else return false;
  return true;
}
$('scrName').addEventListener('click', e => {
  const b = e.target.closest('[data-role],[data-side],[data-more]');
  if (b && kinTap(b)) kinDraw($('kinSlot'));
});
// Boas-vindas: "Começar" abre as perguntas do bebê; "Já tenho conta" vai ao login. "Tenho um convite" e
// "Pular" são do item 234.
const toWelcome = () => show('scrWelcome');
$('wStart').onclick = () => onbStart('start', 'novo');
$('wLogin').onclick = () => { umaVez('tela:ja_tenho_conta', 'tela', { passo: 'ja_tenho_conta' }); showLogin(false, toWelcome); };
// "Tenho um convite": nas Boas-vindas e no "Quase pronto" de quem pulou.
function openPaste() { err('errPaste'); $('pasteIn').value = ''; show('scrPaste'); $('pasteIn').focus(); }
$('wInvite').onclick = () => { umaVez('tela:tenho_convite', 'tela', { passo: 'tenho_convite' }); openPaste(); };
$('backPaste').onclick = () => {
  if (!st.user) return toWelcome();
  if (O?.skip) return show('scrOnb');
  show('scrLoading'); startApp();
};
// "Pular": sem perguntas, direto ao login. A marca fica guardada para, depois de entrar (o Google sai da
// página), quem não tem família cair em "Quase pronto". Voltar desfaz.
$('wSkip').onclick = () => {
  novSeen();
  umaVez('tela:pular', 'tela', { passo: 'pular' });
  onbFrom = 'start'; O = { ...blank('novo'), k: 'login', skip: true }; role = roleSide = null; roleMore = false;
  onbDraw();
};
const skipLogin = () => showLogin(false, () => { onbClear(); O = null; toWelcome(); });

/* ---------- aceites (015) ---------- */
// A prova de cada aceite fica no banco (conta, tipo, versão, data e hora); ninguém edita nem apaga.
async function loadConsents() {
  const { data } = await sb.from('consents').select('kind,version,family_id,created_at').order('created_at');
  st.consents = data || [];
}
function hasConsent(kind, fid) {
  return st.consents.some(c => c.kind === kind && (kind === 'terms' ? c.version === TERMS_VERSION : c.family_id === fid));
}
async function addConsent(kind, extra = {}) {
  const { data, error } = await sb.from('consents').insert({ kind, version: TERMS_VERSION, ...extra })
    .select('kind,version,family_id,created_at').single();
  if (error) return false;
  st.consents.push(data); return true;
}
// Quem já usava (ou numa versão nova): a mesma tela, dizendo o que mudou.
function showTerms() {
  const before = st.consents.some(c => c.kind === 'terms');
  $('termsText').textContent = before
    ? `A Política de Privacidade e os Termos de Uso mudaram (versão ${TERMS_VERSION}, em vigor desde ${TERMS_SINCE}). Leia e confirme para continuar.`
    : 'O Soneca agora tem uma Política de Privacidade e Termos de Uso. Eles explicam o que guardamos, quem vê e como você apaga tudo. Leia e confirme para continuar.';
  document.querySelectorAll('#scrTerms .tv').forEach(el => el.textContent = 'versão ' + TERMS_VERSION);
  $('okTerms').checked = false; $('okStats').checked = createdFams().some(f => statsOn(f.id));
  $('statsBox').hidden = !createdFams().length;
  err('errTerms'); show('scrTerms');
}
$('acceptTerms').onclick = async () => {
  if (!$('okTerms').checked) return err('errTerms', 'Para continuar, marque que leu os dois.');
  busy($('acceptTerms'), true);
  const ok = await addConsent('terms');
  const okStats = !ok || await setStats($('okStats').checked);
  busy($('acceptTerms'), false);
  if (!ok) return err('errTerms', 'Não foi possível registrar o aceite. Confira a conexão e tente de novo.');
  if (!okStats) return err('errTerms', 'Não foi possível registrar a autorização. Confira a conexão e tente de novo.');
  show('scrLoading'); startApp();
};
function showBabyOk(fid) {
  const fam = st.families.find(f => f.id === fid);
  $('babyOkTitle').textContent = fam.name;
  $('okBaby2').checked = false; err('errBabyOk'); show('scrBabyOk');
  $('acceptBaby').onclick = async () => {
    if (!$('okBaby2').checked) return err('errBabyOk', 'Para continuar, marque a autorização dos dados do bebê.');
    busy($('acceptBaby'), true);
    const ok = await addConsent('baby', { family_id: fid });
    busy($('acceptBaby'), false);
    if (!ok) return err('errBabyOk', 'Não foi possível registrar a autorização. Confira a conexão e tente de novo.');
    openFamily(fid);
  };
}

/* ---------- divulgação anônima (042) ---------- */
// Autorização opcional de quem criou a família. Vale o último registro: 'stats' (autorizou) ou 'stats_off' (retirou).
const statsOn = fid => st.consents.filter(c => c.family_id === fid && (c.kind === 'stats' || c.kind === 'stats_off')).pop()?.kind === 'stats';
const createdFams = () => st.families.filter(f => f.creator_id === st.user.id);
// A mesma caixinha em "Quase pronto" e no Perfil (o texto aprovado também está no #statsBox do index.html).
const statsCard = (id, on) => `<div class="consent"><label class="chk"><input type="checkbox" id="${id}"${on ? ' checked' : ''}>${CHK_BOX}<span><b>Autorizo a divulgação anônima dos dados</b><br>O Soneca pode divulgar estatísticas sobre sono, fraldas e mamadeira que incluam o que já anotei e o que vier a anotar. Meu bebê e minha família não são identificados. Opcional.</span></label></div>`;
// Grava só o que mudou, em cada família que a pessoa criou.
async function setStats(on) {
  let ok = true;
  for (const f of createdFams()) if (statsOn(f.id) !== on) ok = await addConsent(on ? 'stats' : 'stats_off', { family_id: f.id }) && ok;
  return ok;
}
$('paneProfile').addEventListener('change', async e => {
  if (e.target.id !== 'pStats') return;
  e.target.disabled = true;
  const ok = await setStats(e.target.checked);
  render();
  if (!ok) toast('Não foi possível registrar. Confira a conexão e tente de novo.');
});

/* ---------- convite ---------- */
// "Família Andrade" já traz a palavra: sem isso saía "na família Família Andrade".
const famName = n => /^fam[íi]lia\s/i.test(n) ? n : 'família ' + n;
async function showInvite(tok) {
  show('scrInvite'); err('errInvite'); $('acceptInvite').hidden = false; $('inviteOk').hidden = false; $('okInvite').checked = false;
  $('inviteTitle').textContent = 'Convite'; $('inviteCard').hidden = true;
  const [{ data, error }, kid] = await Promise.all([sb.rpc('invite_info', { tok }), sb.rpc('invite_baby', { tok })]);
  const row = data && data[0];
  if (error || !row || !row.is_valid) {
    err('errInvite', row && !row.is_valid ? 'Este convite não vale mais. Peça um novo a quem te convidou.' : ERR.invite_not_found);
    $('acceptInvite').hidden = true; $('inviteOk').hidden = true; return;
  }
  // Prévia 3 (13/11): "Entrar na Família Mesquita", o bebê e "Convite de Ana". Sem o 024, sem o bebê.
  $('inviteTitle').textContent = 'Entrar na ' + famName(row.family_name);
  const bb = !kid?.error && kid?.data?.[0];
  $('inviteCapi').innerHTML = CAPI;
  $('inviteBaby').textContent = bb ? [bb.baby_name, ageText(bb.birth_date)].filter(Boolean).join(' · ') : '';
  $('inviteBaby').hidden = !bb;
  $('inviteFrom').textContent = 'Convite de ' + row.creator_name;
  $('inviteCard').hidden = false;
  $('acceptInvite').onclick = async () => {
    if (!$('okInvite').checked) return err('errInvite', 'Para entrar, marque o compromisso acima.');
    err('errInvite'); busy($('acceptInvite'), true);
    const { data: fid, error } = await sb.rpc('accept_invite', { tok });
    if (!error) await addConsent('invite', { family_id: fid });
    busy($('acceptInvite'), false);
    if (error) return err('errInvite', errMsg(error));
    registrar('convite_aceito');
    lsSet('cad-invite', null); await loadFamilies(); openFamily(fid);
  };
}
$('skipInvite').onclick = () => { lsSet('cad-invite', null); show('scrLoading'); startApp(); };

// Convite colado: para quem abriu o link no navegador ou estava com uma versão antiga do app (Ca, 17/10).
// Aceita o link inteiro, com ou sem https://, ou só o código.
$('fPaste').addEventListener('submit', e => {
  e.preventDefault(); err('errPaste');
  const s = $('pasteIn').value.trim();
  const tok = (s.match(/[?&]convite=([\w-]+)/) || [])[1] || (/^[\w-]{20,}$/.test(s) ? s : null);
  if (!tok) return err('errPaste', 'Não achei um convite nesse link. Confira com quem te convidou.');
  $('pasteIn').value = ''; lsSet('cad-invite', tok);
  // Sem conta, o convite fica guardado e a pessoa entra primeiro, como no link; voltar o descarta.
  if (!st.user) return showLogin(false, () => { lsSet('cad-invite', null); openPaste(); });
  showInvite(tok);
});

/* ---------- criar família: uma pergunta por tela ---------- */
// Onboarding v02 (aprovado em 18/11; nota "Onboarding v02 - resumo para programar" do vault; textos
// aprovados palavra por palavra). Sobre o bebê → como mama → mamadeira (só mamadeira) → outros alimentos (6
// meses ou mais) → "Quem fez o Soneca" (só para quem começou por "Começar") → gancho do sono → acordada ou
// dormindo → (janela de sono, ou "está dormindo") → LOGIN → "Quase pronto" (nome, Você é, família, aceite).
// O login vem no fim: até "Criar família", NADA vai ao Supabase e não se cria conta anônima. As respostas
// ficam só neste aparelho (onboarding.js: onbSave), por etapa, e sobrevivem a fechar o app e ao login do
// Google/Apple (que sai da página): ao voltar, o boot lê tudo de novo e retoma em "Quase pronto".
let O = null, onbFrom = 'start';
const onbMonths = () => monthsOld(O.birth, Date.now());
const onbStepsNow = () => onbSteps(O, { session: !!st.user, months: onbMonths() });
const onbPut = () => { O.role = role; O.side = roleSide; if (onbFrom !== 'profile') onbSave(O); };
// from: 'start' (primeira família) ou 'profile' (mais uma família, pela aba Perfil: não guarda respostas).
function onbStart(from, via) {
  novSeen();   // instalação nova: não é novidade (item 77)
  onbFrom = from; O = blank(via || (st.user ? 'conta' : 'novo'));
  role = roleSide = null; roleMore = false;
  onbDraw(); window.scrollTo(0, 0);
}
// Voltou ao app (ou ao site) com respostas guardadas.
function onbRestore(saved) {
  O = saved; onbFrom = 'start'; role = O.role; roleSide = O.side; roleMore = false;
  O.k = resumeStep(O, onbStepsNow());
  onbDraw(); window.scrollTo(0, 0);
}
// "Como a Marina mama hoje?"; sem menina ou menino anotado, só o nome.
const onbArt = (a, o) => O.sex === 'F' ? a : O.sex === 'M' ? o : '';
const onbNome = () => esc(O.name.trim());
const onbDe = () => esc(deName({ name: O.name, sex: O.sex }));
const onbPron = () => O.sex === 'F' ? 'ela' : O.sex === 'M' ? 'ele' : 'o bebê';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const CHK_BOX = '<span class="box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5"/></svg></span>';
const pressed = (on, attrs, txt) => `<button type="button" class="opt${on ? ' on' : ''}" ${attrs} aria-pressed="${on}">${txt}</button>`;
const dotsHtml = (steps, k) => { const i = steps.indexOf(k); return `<div class="onbsteps" role="progressbar" aria-label="Passo ${i + 1} de ${steps.length}" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="${i + 1}">${steps.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>`; };
const BACK_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>';
const nightChips = () => `<div><div class="lbl" id="oNightLbl">A partir de que horas você quer que ${onbArt('a ', 'o ')}${onbNome()} durma à noite?</div><div class="nchips" role="group" aria-labelledby="oNightLbl">${ONB_STARTS.map(x => pressed(O.night === x, `data-night="${x}"`, x + 'h')).join('')}</div></div>`;
// Quarto de criança (item 214, aprovado em 28/12): armários de madeira com um nicho por pergunta, e a capivara
// sentada na prateleira.
const armario = (...x) => `<div class="arm">${x.join('')}</div>`;
const nichoQ = x => `<div class="nicho">${x}</div>`;
const prateleira = capi => `<div class="prat">${capi}</div>`;
function onbDraw() {
  const steps = onbStepsNow();
  if (!steps.includes(O.k)) O.k = steps[0];
  const k = O.k, i = steps.indexOf(k);
  onbPut();
  const passo = onbFrom !== 'profile' && passoDe(k);
  if (passo) umaVez('tela:' + passo, 'tela', { passo });
  if (k === 'login') return O.skip ? skipLogin() : showLogin(true);
  const f = forms(O.sex), now = Date.now();
  // Voltar: não há na primeira tela de quem já tem conta (não tem para onde).
  const canBack = !O.skip && (i > 0 || onbFrom === 'profile' || !st.user);
  let h = `<div class="onbtop">${canBack ? `<button type="button" class="back" data-onb="back" aria-label="Voltar">${BACK_SVG}</button>` : '<span class="back"></span>'}${O.skip ? '<button type="button" class="link oinv" data-onb="paste">Tenho um convite</button>' : dotsHtml(steps, k)}</div>`;
  const big = (key, opts) => `<div class="big arm">${opts.map(([v, txt, ic]) => `<button type="button" data-pick="${key}" data-v="${v}" aria-pressed="${O[key] === v}">${ic || ''}<span>${txt}</span></button>`).join('')}</div>`;
  const capi = `<div class="onbcapi prat">${CAPI}</div>`;
  if (k === 'bebe') h += `<h1>Sobre o bebê</h1><form id="fOnb">`
    + armario(nichoQ(`<div><div class="lbl">Nome</div><input class="field" id="oName" maxlength="40" placeholder="Marina" required value="${esc(O.name)}" aria-label="Nome do bebê"></div>`),
      nichoQ(`<div><div class="lbl">Nascimento</div><input class="field" id="oBirth" type="date" value="${esc(O.birth)}" aria-label="Nascimento"></div>`),
      nichoQ(`<div class="pick2" role="group" aria-label="Menina ou menino">${pressed(O.sex === 'F', 'data-sex="F"', 'Menina')}${pressed(O.sex === 'M', 'data-sex="M"', 'Menino')}</div>`))
    + '<p class="dim cn">A idade é o que calcula a janela de sono.</p>'
    + '<button class="save" type="submit">Continuar</button>'
    // Quem já tem conta e ainda não tem família pode entrar por convite (colar o link): era o "Como você vai começar?".
    + (st.user && onbFrom === 'start' ? '<button type="button" class="link" data-onb="paste">Entrar numa família</button>' : '') + '</form>';
  if (k === 'mama') h += `<h1>Como ${onbArt('a ', 'o ')}${onbNome()} mama hoje?</h1>`
    + big('feed', [['breast', 'No peito', ICON.nursing], ['bottle', 'Na mamadeira', ICON.feed], ['both', 'Nos dois', '<span class="two">' + ICON.nursing + ICON.feed + '</span>']]) + capi;
  if (k === 'mamadeira') h += '<h1>O que vai na mamadeira?</h1>' + big('milk', [['breast_milk', 'Leite materno'], ['formula', 'Fórmula'], ['both', 'Leite + Fórmula']]) + capi;
  if (k === 'comida') h += `<h1>${onbArt('A ', 'O ')}${onbNome()} já come outros alimentos?</h1>` + big('food', [['1', 'Já come'], ['0', 'Ainda não']]) + capi;
  if (k === 'quem') {
    // Tela 4 (v02): "Quem fez o Soneca". Dele/dela concorda com menina ou menino; sem resposta, "do bebê".
    const dele = O.sex === 'F' ? 'dela' : O.sex === 'M' ? 'dele' : 'do bebê';
    h += '<h1>Soneca: seu companheiro para a rotina do bebê</h1>'
      + '<p class="sub">Registre tarefas com outros cuidadores, veja a janela de sono e receba avisos de tarefas e remédios.</p>'
      + '<div class="whoblk"><p class="whol">Feito por um médico que também é pai</p>'
      + armario('<div class="card whoc"><img src="/icons/dr-patrick.jpg" alt="Dr. Patrick Harris" width="64" height="64"><div><b>Dr. Patrick Harris</b><span>Médico de família</span><span>CRM-SP 192.379 · RQE 92.300</span></div></div>') + '</div>'
      + '<div class="whoblk"><p class="whol">Como a janela de sono é calculada</p><div class="whohow arm">'
      + '<div class="card"><b>1 · A idade</b><span>Mostra a janela típica para a idade, de referências internacionais.</span></div>'
      + `<div class="card"><b>2 · O próprio bebê</b><span>Ajusta com os registros ${dele}, por metodologia própria.</span></div></div></div>`
      + '<button class="save" type="button" data-onb="next">Continuar</button>';
  }
  if (k === 'gancho') h += `<div class="midin">${prateleira(CAPI)}<h1>Quer ajuda para acertar a hora das sonecas e da noite ${onbDe()}?</h1>`
    + `<p>O Soneca mostra quando ${onbPron()} pode estar com sono e avisa antes. Em um minuto você vê a primeira janela.</p></div>`
    + '<button class="save" type="button" data-onb="next">Sim, quero ajuda</button><button type="button" class="link" data-onb="next">Agora não</button>';
  if (k === 'agora') h += `<h1>${onbArt('A ', 'O ')}${onbNome()} está ${f.ac} ou dormindo agora?</h1>`
    + `<div class="pick2 arm">${pressed(O.sleep === 'wake', 'data-sleep="wake"', cap(f.ac))}${pressed(O.sleep === 'sleep', 'data-sleep="sleep"', 'Dormindo')}</div>`
    + '<p class="dim cn">É a partir daqui que o Soneca mostra a próxima janela de sono.</p>' + capi
    + '<button type="button" class="link" data-onb="skip">Pular</button>';
  if (k === 'acordada') {
    if (!O.at) O.at = hm(now);   // o campo já abre com a hora de agora (item 70)
    h += `<h1>Vamos achar a janela de sono ${onbDe()}</h1><form id="fOnb">`
      + armario(nichoQ(`<div><div class="lbl">Quando ${onbPron()} acordou da última soneca?</div><input class="field" id="oAt" type="time" value="${esc(O.at)}" aria-label="Hora em que acordou"></div>`),
        nichoQ(`<div><div class="lbl" id="oNapLbl">Quanto tempo durou a última soneca?</div><div class="pick2" role="group" aria-labelledby="oNapLbl">${NAP_LENGTHS.map(([v, t]) => pressed(O.nap === v, `data-nap="${v}"`, t)).join('')}</div></div>`),
        nichoQ(nightChips()))
      + `<button class="save" type="submit">Ver a janela ${onbDe()}</button><button type="button" class="link" data-onb="skip">Pular</button></form>`;
  }
  if (k === 'dormindo') h += `<h1>Desde que horas ${onbArt('a ', 'o ')}${onbNome()} está dormindo?</h1><form id="fOnb">`
    + armario(nichoQ(`<div><div class="lbl">Dormiu às</div><input class="field" id="oSat" type="time" value="${esc(O.sat)}" aria-label="Dormiu às"></div>`
        + '<p class="dim">Sem resposta, o Soneca usa 30 minutos atrás.</p>'), nichoQ(nightChips()))
    + '<button class="save" type="submit">Continuar</button><button type="button" class="link" data-onb="skip">Pular</button></form>';
  if (k === 'janela') {
    const ref = wakeRef(O.birth || null, now), w = windowInfo(wakeStart(O.at, now), ref, now);
    // Antes da janela: a frase nova da prévia. Dentro dela ou depois (e sem faixa da idade), as frases que o app já tinha.
    const txt = w.kind === 'antes' ? `A próxima janela de sono começa em <b>${minutosText(w.start - now)}</b> e termina às <b>${clk(w.end)}</b>.`
      : winText(w.awake, w.ref, O.sex, null);
    const canAlert = !!medNotif && !!ref;
    h += `<h1>A janela de sono ${onbDe()}</h1>`
      + `<div class="hw onbwin"><span class="hwt">${txt}</span><span class="shelf">${CAPI_AWAKE}${ref ? rulerHtml(w.awake, ref) : ''}</span></div>`
      + armario(ref ? `<p class="onbwarn">${esc(napWarnText(O.night))}</p>` : '',
        canAlert ? nichoQ(`<div><div class="lbl strong" id="oAlertLbl">Quer ajuda para lembrar da janela de sono?</div><div class="pick2" role="group" aria-labelledby="oAlertLbl">${pressed(O.alert === true, 'data-alert="1"', 'Sim')}${pressed(O.alert === false, 'data-alert="0"', 'Agora não')}</div><p class="hint onbhint">Com "Sim", o celular avisa 15 minutos antes de cada janela.</p></div>`) : '')
      + '<button class="save" type="button" data-onb="next">Continuar</button>';
  }
  if (k === 'dormindo2') {
    const t = sleepStart(O.sat, now);
    h += `<div class="midin onbz">${prateleira(CAPI_Z)}<h1>${onbArt('A ', 'O ')}${onbNome()} está dormindo</h1>`
      + `<p>Quando ${onbPron()} acordar, abra o Soneca e toque em <b>Acordou</b>. Aí o Soneca mostra a próxima janela de sono.</p>`
      + armario(`<div class="card onbslp"><b>Dormindo há ${dur(now - t)}</b><span>Anotado: dormiu às ${clk(t)}</span></div>`) + '</div>'
      + '<button class="save" type="button" data-onb="next">Continuar</button>';
  }
  if (k === 'quase') {
    // O nome vem do perfil (quem já tem conta), do Google/Apple ou do que a pessoa digitou antes de sair.
    if (!O.pname) { const m = st.user?.user_metadata || {}; O.pname = (st.profile?.display_name || String(m.full_name || m.name || '')).trim().slice(0, 40); }
    if (!role && st.profile?.caregiver) { role = st.profile.caregiver; roleSide = st.profile.family_side || null; }
    h += '<h1>Quase pronto</h1><form id="fOnb">'
      + armario(nichoQ(`<div><div class="lbl">Seu nome</div><input class="field" id="oPname" maxlength="40" placeholder="Patrick" required value="${esc(O.pname)}" aria-label="Seu nome"></div>`),
        nichoQ('<div id="oKin">' + kinHtml() + '</div>'),
        nichoQ(`<div><div class="lbl">Nome da família</div><input class="field" id="oFam" maxlength="60" placeholder="Família Mesquita" required value="${esc(O.fam)}" aria-label="Nome da família"></div>`))
      + armario('<div class="consent"><b>Dados do bebê e de saúde</b><p class="txt">O Soneca guarda o que você anotar sobre o bebê: rotina, incluindo amamentação e ordenha, e, se quiser, sintomas, temperatura, remédios e peso. Esses dados são de uma criança e de saúde, e só os membros da sua família os veem. Não vendemos, não usamos para publicidade e você apaga tudo quando quiser.</p>'
      + `<label class="chk"><input type="checkbox" id="oOk">${CHK_BOX}<span>Sou pai, mãe ou responsável legal por este bebê e autorizo o Soneca a guardar esses dados, inclusive de amamentação, para o uso da minha família.</span></label></div>`,
        statsCard('oStats'))
      + '<p class="err" id="errOnb" hidden></p><button class="save" type="submit">Criar família</button></form>';
  }
  $('scrOnb').innerHTML = h;
  $('scrOnb').dataset.step = k;
  show('scrOnb');
}
// Pôr a tela certa: as respostas são guardadas a cada passo (onbDraw → onbPut).
function onbGo(d) {
  const steps = onbStepsNow(), i = steps.indexOf(O.k);
  if (d < 0 && i <= 0) {
    if (onbFrom === 'profile') { O = null; return show('scrMain'); }
    return show('scrWelcome');
  }
  O.k = d < 0 ? prevStep(steps, O.k) : nextStep(steps, O.k);
  onbDraw(); window.scrollTo(0, 0);
}
const nowHm = () => hm(Date.now());
$('scrOnb').addEventListener('input', e => {
  const t = e.target, map = { oName: 'name', oBirth: 'birth', oFam: 'fam', oAt: 'at', oSat: 'sat', oPname: 'pname' };
  if (map[t.id]) { O[map[t.id]] = t.value; onbPut(); }
});
$('scrOnb').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || !O) return;
  if (kinTap(b)) { onbPut(); $('oKin').innerHTML = kinHtml(); return; }
  if (b.dataset.onb === 'back') return onbGo(-1);
  if (b.dataset.onb === 'next') return onbGo(1);
  if (b.dataset.onb === 'paste') return openPaste();
  if (b.dataset.onb === 'skip') { O.k = skipSleep(O, onbStepsNow()); return onbDraw(); }
  if (b.dataset.sex) { O.sex = O.sex === b.dataset.sex ? null : b.dataset.sex; return onbDraw(); }
  // Como mama, mamadeira e outros alimentos: um toque escolhe e passa para a próxima.
  if (b.dataset.pick) {
    O[b.dataset.pick] = b.dataset.v;
    if (b.dataset.pick === 'feed' && O.feed === 'breast') O.milk = null;
    return onbGo(1);
  }
  // Acordada ou dormindo: um toque escolhe e abre a pergunta do ramo.
  if (b.dataset.sleep) { O.sleep = b.dataset.sleep; return onbGo(1); }
  if (b.dataset.nap) { O.nap = O.nap === b.dataset.nap ? null : b.dataset.nap; return onbDraw(); }
  if (b.dataset.night) { O.night = +b.dataset.night; return onbDraw(); }
  // "Sim" pede a permissão do celular na hora (decisão de 13/11). Negada, fica "Agora não". A escolha fica
  // no aparelho (cad-janela); a preferência da pessoa só vai ao banco depois do login (onbCreate).
  if (b.dataset.alert) {
    O.alert = b.dataset.alert === '1'; onbDraw();
    if (O.alert && !(await notifPerm()).ok) { O.alert = false; onbDraw(); toast(NOTIF_DENIED); }
    lsSet('cad-janela', O.alert ? '1' : '0');
  }
});
$('scrOnb').addEventListener('submit', async e => {
  e.preventDefault(); if (!O) return;
  const k = O.k;
  if (k === 'bebe') { if (!O.name.trim()) return; return onbGo(1); }
  // Horário apagado: "Acordou às" vale o de agora; "Dormiu às", 30 minutos atrás (fica anotado na tela seguinte).
  if (k === 'acordada') { if (!/^\d\d:\d\d$/.test(O.at)) O.at = nowHm(); return onbGo(1); }
  if (k === 'dormindo') { O.sat = hm(sleepStart(O.sat, Date.now())); return onbGo(1); }
  if (!O.pname.trim()) return err('errOnb', 'Escreva como você quer aparecer.');
  if (!O.fam.trim()) return err('errOnb', 'Escreva o nome da família.');
  if (!$('oOk').checked) return err('errOnb', 'Para criar a família, marque a autorização dos dados do bebê.');
  const btn = e.submitter; busy(btn, true);
  const ok = await onbCreate();
  busy(btn, false);
  if (ok !== true) err('errOnb', ok);
});
// "Criar família": só aqui se grava (e só depois do login). Primeiro o aceite da Política e dos Termos (se o
// login ainda não gravou) e o perfil da pessoa (nome e "Você é"); depois a família e o bebê pela função do
// banco; menina ou menino, o jeito de alimentar, o primeiro registro de sono e o aviso vão à parte (sem o
// 024, só não salvam as respostas).
async function onbCreate() {
  const now = Date.now(), wantStats = $('oStats').checked;
  if (!hasConsent('terms') && !await addConsent('terms')) return 'Não foi possível registrar o aceite. Confira a conexão e tente de novo.';
  const name = O.pname.trim(), cg = role, sd = KIN_SIDED.has(role) ? roleSide : null;
  if (!st.profile) {
    const { error } = await sb.from('profiles').insert({ id: st.user.id, display_name: name });
    if (error) return errMsg(error);
    st.profile = { id: st.user.id, display_name: name };
  } else if (st.profile.display_name !== name) {
    const { error } = await sb.from('profiles').update({ display_name: name }).eq('id', st.user.id);
    if (error) return errMsg(error);
    st.profile.display_name = name;
  }
  // "Você é" vai à parte: sem o 027, o nome salva do mesmo jeito.
  if (cg !== (st.profile.caregiver || null) || sd !== (st.profile.family_side || null)) {
    await sb.from('profiles').update({ caregiver: cg, family_side: sd }).eq('id', st.user.id);
    st.profile.caregiver = cg; st.profile.family_side = sd;
  }
  st.names[st.user.id] = name; st.kin[st.user.id] = [cg, sd];
  const { data: fid, error } = await sb.rpc('create_family', {
    family_name: O.fam.trim(), baby_name: O.name.trim(), baby_birth: O.birth || null,
  });
  if (error) return errMsg(error);
  registrar('familia_criada', { outra: onbFrom === 'profile' });
  const { data: bb } = await sb.from('babies').select('id').eq('family_id', fid).order('created_at');
  const bid = bb?.[0]?.id;
  if (bid && O.sex) await sb.from('babies').update({ sex: O.sex }).eq('id', bid);
  if (bid && O.feed) await sb.from('babies').update({ feeding: O.feed, bottle_milk: O.feed === 'breast' ? null : O.milk,
    eats_food: O.food === null ? null : O.food === '1' }).eq('id', bid);
  await addConsent('baby', { family_id: fid });
  // Opcional: se não gravar, a família é criada do mesmo jeito.
  if (wantStats && !await addConsent('stats', { family_id: fid })) toast('Não foi possível registrar a autorização.');
  // A resposta do sono vira o primeiro registro: "acordou às" (Acordada) ou "dormiu às" (Dormindo; sem horário,
  // 30 minutos atrás). Pular não registra nada.
  if (bid && O.sleep) {
    const t = O.sleep === 'wake' ? wakeStart(O.at, now) : sleepStart(O.sat, now);
    const { error } = await sb.from('entries').insert({ family_id: fid, baby_id: bid, ...fields({ kind: O.sleep, t }) });
    if (!error) umaVez('registro:perguntas', 'primeiro_registro', { origem: 'perguntas' });
  }
  // A duração da última soneca fica só neste aparelho (ainda não entra na conta da janela).
  if (bid && O.sleep === 'wake' && O.nap) lsSet('cad-ultsoneca-' + bid, O.nap);
  // O começo da noite do bebê (sem resposta de sono, 19h às 6h: o banco cria com 18h) e o aviso da janela da pessoa (024).
  if (bid) await sb.from('babies').update({ night: nightSave(null, O.sleep ? O.night : NEW_NIGHT_START, NIGHT_END, now) }).eq('id', bid);
  if (O.sleep === 'wake' && O.alert !== null) await setWinAlert(O.alert, true);
  onbClear(); O = null;
  // A família já existe: se a leitura falhar, boot() a encontra ou mostra o aviso.
  // Depois do corte (item 169): entre "Criar família" e o Diário, a oferta. A família já existe, os 30 dias
  // começaram; quem entra por convite não passa por aqui.
  try { await loadFamilies(); await asOferta(fid); } catch { show('scrLoading'); startApp(); }
  return true;
}

/* ---------- assinatura (item 169) ---------- */
// Sem data de corte no banco, asSit() é null e nada disto aparece. A compra passa só por compra.js. Nada é
// fechado aqui: a trava é de outra etapa.
let acesso = null, assin = null, precos = null, acessoDe = null, ofertaFam = null, asPlano = 'anual', asBusy = false;
// asLoja: a última resposta da loja sobre a família; asVez: só a busca mais nova guarda o que a loja responder.
let asLoja = null, asVez = 0;
const AS_ESPERA = 4000;   // quanto quem chamou espera a loja; o que chegar depois entra sozinho na tela
// esperaLoja false: volta assim que o banco responde; a loja continua por trás.
async function loadAcesso(fid, esperaLoja = true) {
  if (acessoDe !== fid) { acessoDe = fid; acesso = assin = asLoja = null; }
  try {
    const { data, error } = await sb.rpc('acesso_da_familia', { p_family: fid });
    if (error || acessoDe !== fid) return;   // sem rede, fica a última resposta desta família
    const a = (Array.isArray(data) ? data[0] : data) || null;
    const sit = situacao(a);
    const l = sit === 'assinante' ? await sb.from('assinaturas').select('*').eq('family_id', fid).maybeSingle() : null;
    if (acessoDe !== fid) return;
    const vez = ++asVez;
    // O banco respondeu: a linha Assinatura já aparece, sem depender da loja.
    const guarda = () => {
      // A loja já confirmou a assinatura e o aviso ao banco ainda não chegou: a tela mostra assinada.
      const loja = sit === 'gratis' || sit === 'basico' ? asLoja : null;
      acesso = loja ? { ...a, motivo: 'assinante', acesso_completo: true, termina_em: loja.ate } : a;
      assin = loja ? { valida_ate: loja.ate, situacao: loja.renova ? 'ativa' : 'cancelada', quem_assinou: loja.minha ? st.user.id : null } : l?.data || null;
      asDesenha(fid);
    };
    guarda();
    // Assinante também pergunta os preços: é o que diz se este aparelho abre a loja em "Gerenciar".
    const daLoja = Promise.all([sit && sit !== 'pioneira' ? compra.precos(fid).catch(() => null) : null,
      sit === 'gratis' || sit === 'basico' ? compra.ativa(fid) : null]).then(([p, loja]) => {
      if (vez !== asVez || acessoDe !== fid) return;
      precos = p || precos; asLoja = loja; guarda();
    }).catch(() => {});
    if (esperaLoja) await Promise.race([daLoja, new Promise(r => setTimeout(r, AS_ESPERA))]);
  } catch {}
}
// Redesenha o que já está na tela quando o banco ou a loja respondem.
function asDesenha(fid) {
  if (st.family?.id === fid) {
    render();
    if (S?.mode === 'assina' && asSit()) asRedesenha();
  }
  // Na oferta do onboarding, os preços da loja entram no lugar dos de reserva.
  if (ofertaFam === fid && !$('scrOnb').hidden && $('scrOnb').dataset.step === 'oferta') desenhaOferta();
}
// No app os planos aparecem sempre; no site, nunca.
const asPrecos = () => precos || (NATIVE ? PRECOS_RESERVA : null);
let asOfPlano = 'anual', asOfHtml = '';
function desenhaOferta() {
  const h = ofertaHtml({ plano: asOfPlano, precos: asPrecos() }), onb = $('scrOnb');
  if (h !== asOfHtml || !onb.querySelector('.asof')) onb.innerHTML = asOfHtml = h;
}
const asSit = () => situacao(acesso);
function asSheet() { asPlano = 'anual'; S = { mode: 'assina', sfix: true }; drawAssina(); }
// Redesenha a folha sem voltar ao começo.
function asRedesenha() {
  const b = $('sheetIn').querySelector('.sbody')?.scrollTop || 0; drawAssina(); $('sheetIn').querySelector('.sbody').scrollTop = b;
}
function drawAssina() {
  openPanel(folhaHtml({ sit: asSit(), ate: acesso?.termina_em, renova: assin?.valida_ate, ativa: assin?.situacao === 'ativa', cancelada: assin?.situacao === 'cancelada',
    quemAssinou: !!assin && assin.quem_assinou === st.user.id, gerir: compra.disponivel(), precos: asPrecos(), plano: asPlano }));
}
// Assinar e restaurar. Antes, confere no banco se a família já assina, para ninguém pagar em dobro; na loja, quem
// confere é compra.assinar(), logo antes de abrir a janela.
async function asComprar(fid, plano) {
  if (asBusy) return false;
  asBusy = true;
  try {
    await loadAcesso(fid, false);
    if (asSit() === 'assinante') return true;
    const ok = plano ? await compra.assinar(plano, fid, st.user.id) : await compra.restaurar(fid, st.user.id);
    if (ok === 'loja') toast(LOJA_FALHOU);
    if (ok === 'nada') toast(NADA_RESTAURAR);
    if (ok !== true) return false;
    await loadAcesso(fid);
    return true;
  } catch { return false; } finally { asBusy = false; }
}
async function assinaAction(a, v, btn) {
  if (a === 'asPlano') { asPlano = v; asRedesenha(); return; }
  if (a === 'asGerir') return compra.gerenciar();
  if (a !== 'asAssinar' && a !== 'asRestaurar') return;
  if (asBusy) return;
  busy(btn, true);
  await asComprar(st.family.id, a === 'asAssinar' ? asPlano : null);
  busy(btn, false);
  if (S?.mode === 'assina' && asSit()) { asRedesenha(); render(); }
}
async function asOferta(fid) {
  ofertaFam = fid; await loadAcesso(fid);
  if (asSit() !== 'gratis') return openFamily(fid);
  asOfPlano = 'anual'; desenhaOferta(); $('scrOnb').dataset.step = 'oferta';
  show('scrOnb'); window.scrollTo(0, 0);
}
$('scrOnb').addEventListener('click', async e => {
  const b = e.target.closest('[data-oferta]'); if (!b || asBusy) return;
  const v = b.dataset.oferta;
  if (v === 'gratis') return openFamily(ofertaFam);
  // O plano tocado ganha a borda e a compra da loja abre; se a pessoa desistir, fica nesta tela.
  if (v !== 'restaurar') { asOfPlano = v; desenhaOferta(); $('scrOnb').querySelector(`[data-oferta="${v}"]`).focus({ preventScroll: true }); }
  const tocado = $('scrOnb').querySelector(`[data-oferta="${v}"]`);
  busy(tocado, true);
  const ok = await asComprar(ofertaFam, v === 'restaurar' ? null : v);
  busy(tocado, false);
  if (ok) openFamily(ofertaFam);
});
// O cartão das famílias de antes do corte: no Diário, sem outra janela aberta, até a pessoa fechar.
let cartaoPronto = false, cartaoTimer = 0;
function cartaoPopup() {
  if (novSegura() || !st.user || !cartaoPede(acesso) || acessoDe !== st.family?.id || lsGet(cartaoKey(st.user.id)) || !bmLivre() || !$('pop').hidden) return;
  // Espera a versão nova, as novidades e a troca de idade abrirem antes.
  if (!cartaoPronto) { cartaoTimer ||= setTimeout(() => { cartaoPronto = true; render(); }, NATIVE ? 3800 : 1200); return; }
  $('ask').innerHTML = CARTAO_HTML; $('ask').hidden = false; $('ask').querySelector('.cbox').focus();
}
$('ask').addEventListener('click', e => { if (e.target.closest('[data-c169]')) closeAsk(); });

/* ---------- abrir família ---------- */
function clearBabyData() {
  entryLoad.drop(); extras.drop(); extrasOf = null; extrasAt = 0;
  st.entries = new Map(); st.entriesFor = null; st.meds = []; st.routines = []; st.routinesFor = null; st.measures = st.weights = st.lengths = []; st.milestones = []; st.vaccines = []; st.questions = [];
}
async function openFamily(fid) {
  const fam = st.families.find(f => f.id === fid);
  // Quem criou a família autoriza os dados do bebê antes de abrir (famílias de antes do 015).
  if (fam.creator_id === st.user.id && !hasConsent('baby', fid)) return showBabyOk(fid);
  show('scrLoading');
  st.family = fam;
  lsSet('cad-family', fid);
  const [{ data: babies }, { data: mem }, { data: fset }] = await Promise.all([
    sb.from('babies').select('*').eq('family_id', fid).order('created_at'),
    sb.from('family_members').select('user_id,joined_at').eq('family_id', fid).order('joined_at'),
    // "Acompanhar o sono" (025): sem linha da família, ou sem o 025, fica ligado.
    sb.from('family_settings').select('*').eq('family_id', fid).maybeSingle(),
  ]);
  st.babies = babies || []; st.members = mem || []; st.track = fset?.sleep_track !== false; st.nightCard = fset?.night_card !== false;
  await loadNames(st.members.map(m => m.user_id));
  // Sem esperar: a assinatura não atrasa a abertura do Diário.
  loadAcesso(fid).then(() => { if (st.family?.id === fid) render(); });
  const savedBaby = lsGet('cad-baby-' + fid);
  const prevBaby = st.baby?.id;
  st.baby = st.babies.find(b => b.id === savedBaby) || st.babies[0] || null;
  // Outro bebê: nada do anterior fica na tela se alguma consulta falhar.
  if (st.baby?.id !== prevBaby) clearBabyData();
  subscribe(fid);
  await Promise.all([loadEntries(), loadMeds(), loadExtras()]);
  st.tab = 'home'; FP.invite = null;
  show('scrMain'); render(); ftSync(); openAlertDose(); openRemTap(); avisoLoad();
}

async function loadNames(ids) {
  const missing = [...new Set(ids)].filter(id => id && !(id in st.names));
  if (!missing.length) return;
  let { data, error } = await sb.from('profiles').select('id,display_name,caregiver,family_side').in('id', missing);
  // Sem o 027 (colunas ausentes) o nome vem do mesmo jeito.
  if (error) ({ data } = await sb.from('profiles').select('id,display_name').in('id', missing));
  for (const p of data || []) { st.names[p.id] = p.display_name; st.kin[p.id] = [p.caregiver || null, p.family_side || null]; }
}

// Recarregar não esvazia a tela: os registros antigos ficam até os novos chegarem inteiros. O que
// chega ao vivo durante o download fica na fila e é refeito sobre os novos.
let entryQ = null;
// Desde quando os registros do bebê aberto estão no celular.
let entriesFrom = Infinity;
// Os últimos 60 dias e, para o resumo do mês anterior sair inteiro, desde o dia 1º dele.
const baseSince = () => Math.min(startOfDay(Date.now() - KEEP_DAYS * DAY), prevMonth());
// Um mês mais antigo do resumo precisa dos registros desde a véspera do dia 1º (o sono da virada).
const monthSince = m => Math.min(baseSince(), addDays(m, -1));
// Uma carga por vez (item 184): quem pede enquanto ela roda espera a mesma. staleEntries() antes de pedir
// quando o dado novo pode não estar nela (voltou para o app, chegou um push, outro celular mudou algo).
const entryLoad = oneLoad();
const staleEntries = () => entryLoad.stale();
function loadEntries() {
  const b = st.baby;
  if (!b) { st.entries = new Map(); entriesFrom = Infinity; return Promise.resolve(); }
  // Recarregar com um mês antigo aberto no resumo já traz desde ele.
  const t0 = st.view === 'month' && st.month ? monthSince(clampMonth(st.month)) : baseSince();
  return entryLoad.run(b.id, t0, () => fetchEntries(b, t0));
}
async function fetchEntries(b, t0) {
  const since = new Date(t0).toISOString();
  const fresh = new Map(), q = entryQ = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('entries').select('*').eq('baby_id', b.id)
      .gte('at', since).order('at').range(from, from + 999);
    if (error) { if (entryQ === q) entryQ = null; return toast('Não foi possível carregar os registros.'); }
    for (const r of data) fresh.set(r.id, withT(r));
    if (data.length < 1000) break;
  }
  await loadNames([...fresh.values()].flatMap(e => [e.author_id, e.done_by]));
  if (entryQ !== q) return;   // outro recarregamento começou depois deste
  entryQ = null;
  if (st.baby?.id !== b.id) return;
  for (const p of q) applyEntry(fresh, p);
  st.entries = fresh; entriesFrom = t0; st.entriesFor = b.id; st.entriesAt = Date.now();
  remLater();
}
// Mês antigo do resumo (Patrick, 02/11: voltar até o nascimento): busca só o que falta, da véspera do
// mês até onde o celular já tem, e junta aos outros. Fica até o próximo recarregamento. O que chega ao
// vivo durante o download vai para a fila, como no loadEntries.
let olderQ = null, olderFail = 0;
const olderMissing = m => entriesFrom < Infinity && monthSince(m) < entriesFrom;
const olderFailed = () => Date.now() - olderFail < 15000;   // depois de 15 s, tenta de novo
async function loadOlder(m) {
  const b = st.baby, map = st.entries, until = entriesFrom, t0 = monthSince(m);
  if (!b || !olderMissing(m) || olderQ || entryQ || olderFailed()) return;
  const got = new Map(), q = olderQ = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('entries').select('*').eq('baby_id', b.id)
      .gte('at', new Date(t0).toISOString()).lt('at', new Date(until).toISOString()).order('at').range(from, from + 999);
    if (error) { olderQ = null; olderFail = Date.now(); return olderDone(); }
    for (const r of data) got.set(r.id, withT(r));
    if (data.length < 1000) break;
  }
  await loadNames([...got.values()].flatMap(e => [e.author_id, e.done_by]));
  olderQ = null;
  // Recarregou ou trocou de bebê no meio: o que veio fica de fora, e a tela pede de novo se precisar.
  if (st.entries === map && st.baby?.id === b.id && entriesFrom === until) {
    for (const p of q) applyEntry(got, p);
    for (const [id, e] of got) if (!map.has(id)) map.set(id, e);
    entriesFrom = t0;
  }
  olderDone();
}
function olderDone() { refresh(); if (S?.mode === 'cal') drawCal(); }
function applyEntry(map, p) {
  if (p.eventType === 'DELETE') map.delete(p.old.id);
  else if (st.baby && p.new.baby_id === st.baby.id) map.set(p.new.id, withT(p.new));
}
const withT = r => ({ ...r, t: Date.parse(r.at) });

async function loadMeds() {
  const b = st.baby;
  if (!b) { st.meds = []; st.routines = []; return; }
  const [{ data, error }] = await Promise.all([
    sb.from('medicines').select('*').eq('baby_id', b.id).order('created_at'), loadRoutines()]);
  if (error) return toast('Não foi possível carregar os remédios.');
  data.forEach(m => MED_SCHED.set(m.id, m.schedule));
  if (st.baby?.id === b.id) st.meds = data.filter(m => !m.stopped_at);
}
// Tarefas programadas (023). Sem aviso de erro: antes do 023 a tabela não existe, e o resto funciona.
async function loadRoutines() {
  const b = st.baby;
  if (!b) { st.routines = []; return; }
  const { data, error } = await sb.from('routines').select('*').eq('baby_id', b.id).is('stopped_at', null).order('created_at');
  if (st.baby?.id !== b.id) return;
  st.routinesOk = !error; st.routines = data || []; st.routinesFor = error ? null : b.id;
}
/* ---------- fotos (item 89 e 38) ---------- */
// Ficam no bucket privado "momentos" (SQL 038), numa pasta por família. O app mostra por link temporário (6 horas),
// guardado só na memória. Antes de enviar, a foto é reduzida no celular: no máximo 1.280 px e ~300 KB, e como o
// desenho é refeito do zero, o JPEG sai sem os dados de local da câmera.
const BUCKET = 'momentos', PHOTO_MAX = 3;
const PHOTO_URL = new Map(), PHOTO_SIGNED = new Map();
// O link vale 6 horas: pede outro perto do fim. Enquanto vale, o mesmo link evita baixar a foto de novo.
const PHOTO_FRESH = 5 * HOUR;
const photoStore = () => sb.storage.from(BUCKET);
async function signPaths(paths) {
  const need = [...new Set(paths)].filter(p => p && !(PHOTO_URL.has(p) && Date.now() - PHOTO_SIGNED.get(p) < PHOTO_FRESH)); if (!need.length) return;
  const { data } = await photoStore().createSignedUrls(need, 6 * 3600).catch(() => ({}));
  for (const x of data || []) if (x.signedUrl) { PHOTO_URL.set(x.path, x.signedUrl); PHOTO_SIGNED.set(x.path, Date.now()); }
}
const photosOld = () => [...st.photos.map(p => p.path), st.baby?.photo_path].some(p => p && Date.now() - PHOTO_SIGNED.get(p) > PHOTO_FRESH);
// Sem o SQL 038 rodado a tabela não existe: o app segue sem fotos.
async function fetchPhotos(milestones) {
  const ids = milestones.map(m => m.id);
  if (!ids.length) return { ok: true, photos: [] };
  const { data, error } = await sb.from('milestone_photos').select('*').in('milestone_id', ids);
  return { ok: !error, photos: error ? [] : data || [] };
}
const photosOf = id => st.photos.filter(p => p.milestone_id === id).sort((a, b) => a.position - b.position);
// A foto do nascimento (item 157) fica num momento escondido, de key "nascimento", para não mudar o banco. Fora do
// ponto do nascimento ele não conta: listas, Tendências e relatório usam moments().
const BIRTH = 'nascimento';
const moments = () => st.milestones.filter(m => m.key !== BIRTH);
// Dois celulares ao mesmo tempo podem criar dois: vale o que tem foto.
const birthMoment = () => { const all = st.milestones.filter(m => m.key === BIRTH); return all.find(m => photosOf(m.id).length) || all[0]; };
const babyPhotoUrl = b => (b?.photo_path && PHOTO_URL.get(b.photo_path)) || '';
const avatarHtml = b => { const u = babyPhotoUrl(b); return u ? `<div class="av ph"><img src="${esc(u)}" alt=""></div>` : `<div class="av">${esc((b ? b.name : '?').charAt(0).toUpperCase())}</div>`; };
// Abre a câmera ou a galeria do celular; devolve o arquivo ou null.
const pickPhoto = () => new Promise(res => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true;
  i.onchange = () => { res(i.files[0] || null); i.remove(); }; i.oncancel = () => { res(null); i.remove(); };
  document.body.appendChild(i); i.click();
});
// Ajustar (item 153): a cortada leva o enquadramento no nome (<id>_x_y_w.jpg) e a inteira reduzida fica ao lado
// (<id>-o.jpg), para reajustar depois sem perder o que ficou de fora. Sem mudança no banco.
const photoName = rect => `${uuid()}_${rect.join('_')}.jpg`;
const origPath = p => p.replace(/(_\d+){3}\.jpg$|\.jpg$/, '-o.jpg');
async function sendPhoto(dir, foto) {
  const path = `${dir}/${photoName(foto.rect)}`;
  const up = await photoStore().upload(path, foto.blob, { contentType: 'image/jpeg' });
  if (up.error) return null;
  await photoStore().upload(origPath(path), foto.orig, { contentType: 'image/jpeg' }); // se falhar, o Ajustar usa a cortada
  return path;
}
const dropPhotos = paths => photoStore().remove(paths.flatMap(p => [p, origPath(p)]));
// Abre a tela de ajuste com um arquivo recém-escolhido ou uma foto já salva.
async function adjust(file, shape, rect, save) {
  let src;
  try { src = await loadPhoto(file); } catch { return toast('Não foi possível abrir essa foto.'); }
  openCrop(src, { shape, rect, save, confirm: btn => confirmSave(btn, CHECK) });
}
async function takePhoto(shape, save) { const f = await pickPhoto(); if (f) await adjust(f, shape, null, save); }
async function readjust(path, shape, save) {
  let r = await photoStore().download(origPath(path)).catch(() => ({})), rect = path.match(/_(\d+)_(\d+)_(\d+)\.jpg$/)?.slice(1).map(Number);
  if (!r?.data) { r = await photoStore().download(path).catch(() => ({})); rect = null; }
  if (!r?.data) return toast('Não foi possível abrir essa foto.');
  await adjust(r.data, shape, rect, save);
}
const sendFailed = () => { toast('Não foi possível enviar a foto. Confira a conexão e tente de novo.'); return false; };
async function uploadMomentPhoto(m, foto) {
  const used = new Set(photosOf(m.id).map(p => p.position)), position = [0, 1, 2].find(n => !used.has(n));
  if (position === undefined) return false;
  const path = await sendPhoto(`${m.family_id}/${m.id}`, foto);
  if (!path) return false;
  const { data, error } = await sb.from('milestone_photos').insert({ family_id: m.family_id, milestone_id: m.id, path, position }).select().single();
  if (error) { await dropPhotos([path]); return false; }
  st.photos.push(data); await signPaths([path]); return true;
}
// O caminho de uma foto salva não muda no banco: envia a nova, troca a linha na mesma posição e só então apaga os
// arquivos antigos. Se a troca falhar, a linha antiga volta.
async function replaceMomentPhoto(m, p, foto) {
  const path = await sendPhoto(`${m.family_id}/${m.id}`, foto);
  if (!path) return false;
  const insert = x => sb.from('milestone_photos').insert({ family_id: m.family_id, milestone_id: m.id, path: x, position: p.position }).select().single();
  if ((await sb.from('milestone_photos').delete().eq('id', p.id)).error) { await dropPhotos([path]); return false; }
  const { data, error } = await insert(path);
  if (error) {
    const old = await insert(p.path);
    st.photos = st.photos.filter(x => x.id !== p.id); if (old.data) st.photos.push(old.data);
    await dropPhotos([path]); return false;
  }
  st.photos = [...st.photos.filter(x => x.id !== p.id), data]; await signPaths([path]); await dropPhotos([p.path]); return true;
}
async function removeMomentPhoto(p) {
  const { error } = await sb.from('milestone_photos').delete().eq('id', p.id);
  if (error) return false;
  await dropPhotos([p.path]); st.photos = st.photos.filter(x => x.id !== p.id); return true;
}
async function setBabyPhoto(foto) {
  const b = st.baby, old = b.photo_path, path = await sendPhoto(`${b.family_id}/bebe`, foto);
  if (!path) return false;
  const { error } = await sb.from('babies').update({ photo_path: path }).eq('id', b.id);
  if (error) { await dropPhotos([path]); return false; }
  b.photo_path = path; if (old) { await dropPhotos([old]); PHOTO_URL.delete(old); }
  await signPaths([path]); return true;
}
/* ---------- medidas, momentos e dúvidas (item 184) ---------- */
// Não têm canal ao vivo. Buscados ao abrir o app ou trocar de bebê, ao puxar para atualizar e ao entrar
// numa tela que os mostra (também ao voltar para o app já nela); não a cada volta ao app.
const extras = oneLoad();
let extrasOf = null, extrasAt = 0, extrasDue = false, seenScreen = '';
const EXTRAS_AGAIN = 30000;   // alternar entre as abas não busca de novo
// O que está no celular (para saber se algo foi salvo aqui durante a busca, ou se a tela precisa mudar).
const byId = l => [...l].sort((a, b) => a.id < b.id ? -1 : 1);
const extrasData = () => JSON.stringify([st.measures, st.milestones, byId(st.photos), byId(st.questions)]);
const extrasView = () => extrasData() + JSON.stringify([st.growthOk, st.questionsOk, st.vaccines, [...PHOTO_URL.values()].sort()]);
function loadExtras() {
  const b = st.baby;
  if (!b) { st.measures = st.weights = st.lengths = []; st.milestones = []; st.photos = []; st.vaccines = []; st.questions = []; return Promise.resolve(); }
  return extras.run(b.id, 0, latest => fetchExtras(b, latest, 1));
}
// Os dados antigos ficam na tela até os novos chegarem inteiros; uma busca que falha não apaga o que há.
async function fetchExtras(b, latest, again) {
  const before = extrasData(), had = extrasOf === b.id;
  const [g, q] = await Promise.all([fetchGrowth(b), sb.from('questions').select('*').eq('baby_id', b.id)]);
  if (!latest() || st.baby?.id !== b.id) return;
  // Salvaram algo neste celular durante a busca: o que veio pode não ter; busca de novo.
  if (extrasData() !== before) return again ? fetchExtras(b, latest, again - 1) : undefined;
  // Sem a tabela (SQL 052 ainda não rodado) ou sem rede, fica o que já estava na tela.
  if (g.vaccines) st.vaccines = g.vaccines;
  if (!had || g.ok) {
    st.growthOk = g.tables; st.measures = g.measures; st.milestones = g.milestones; st.photos = g.photos;
    splitMeasures();
  }
  if (!had || !q.error) { st.questionsOk = !q.error; st.questions = q.data || []; }
  if (g.ok && !q.error) { extrasOf = b.id; extrasAt = Date.now(); }
}
async function fetchGrowth(b) {
  const [w, m, v] = await Promise.all([sb.from('weights').select('*').eq('baby_id', b.id),
                                       sb.from('milestones').select('*').eq('baby_id', b.id),
                                       sb.from('vaccine_doses').select('*').eq('baby_id', b.id)]);
  const milestones = sortMilestones(m.data || []), p = await fetchPhotos(milestones);
  await signPaths([...p.photos.map(x => x.path), b.photo_path]);
  const tables = !w.error && !m.error;
  return { ok: tables && p.ok, tables, measures: sortWeights(w.data || []), milestones, photos: p.photos, vaccines: v.error ? null : v.data || [] };
}
// Cada medida pode ter peso, comprimento ou os dois. O resto do app usa só os pesos.
function splitMeasures() {
  st.weights = st.measures.filter(r => r.grams != null);
  st.lengths = st.measures.filter(r => r.cm != null);
}
// Busca de novo e, se mudou alguma coisa, redesenha.
function refreshExtras(force) {
  if (!st.baby || (!force && extrasOf === st.baby.id && Date.now() - extrasAt < EXTRAS_AGAIN)) return Promise.resolve();
  const before = extrasView();
  return loadExtras().then(() => { if (extrasView() !== before) redrawExtras(); }).catch(() => {});
}
// As telas que mostram medidas, momentos ou dúvidas: Meu bebê, Família e os resumos da semana e do mês.
// O peso no alto da tela Hoje não conta, senão toda volta ao app buscaria tudo de novo.
const extrasScreen = () => st.tab === 'mb' || st.tab === 'family' ? st.tab : st.tab === 'home' && st.view !== 'day' ? st.view : '';
function checkExtras() {
  if (S) return;   // com uma folha aberta, espera fechar
  const k = extrasScreen(); if (k === seenScreen && !(k && extrasDue)) return;
  seenScreen = k; if (!k) return;
  extrasDue = false; refreshExtras();
}
// Sem redesenhar com o dedo na tela (arrasto) nem por baixo de uma folha (ao fechar, ela redesenha).
let touching = false, redrawDue = false;
function redrawExtras() {
  if (S) return;
  if (touching) { redrawDue = true; return; }
  // A linha do tempo não volta para o fim se a pessoa estava olhando para trás.
  const x = st.tab === 'mb' && $('paneMb').querySelector('.mbt'), at = x ? x.scrollLeft : 0, end = x && at >= x.scrollWidth - x.clientWidth - 2;
  render();
  const n = x && !end && $('paneMb').querySelector('.mbt'); if (n) n.scrollLeft = at;
}
addEventListener('touchstart', () => { touching = true; }, { passive: true, capture: true });
for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => {
  touching = e.touches.length > 0;
  // Depois do toque virar clique, para o botão tocado não sumir antes.
  if (!touching && redrawDue) setTimeout(() => { redrawDue = false; redrawExtras(); }, 350);
}, { passive: true, capture: true });
// Botões da família. Canal ao vivo à parte: antes do 008 a tabela não existe, e ela no mesmo canal
// dos registros poderia derrubar a sincronização de tudo.
// Mudou algo vindo de outro celular: redesenha a tela e, se estiver aberta, a lista de remédios.
function refresh() { if (!S) render(); else if (S.mode === 'meds') { render(); drawMeds(); } else if (S.mode === 'tasks' || S.mode === 'task') { render(); redrawTasks(); } else if (S.mode === 'sono') { render(); drawSono(); }
  else if (S.mode === 'consulta' && document.activeElement?.id !== 'duvNew') { render(); drawConsulta(); } }

function subscribe(fid) {
  if (st.channel) sb.removeChannel(st.channel);
  st.channel = sb.channel('familia-' + fid)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'entries', filter: 'family_id=eq.' + fid }, async p => {
      applyEntry(st.entries, p); entryQ?.push(p); olderQ?.push(p); remLater();
      if (p.eventType !== 'DELETE' && st.baby && p.new.baby_id === st.baby.id) await loadNames([p.new.author_id, p.new.done_by]);
      refresh();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'medicines', filter: 'family_id=eq.' + fid }, p => {
      const m = p.new; if (!m?.id || !st.baby || m.baby_id !== st.baby.id) return;
      MED_SCHED.set(m.id, m.schedule);
      st.meds = st.meds.filter(x => x.id !== m.id);
      if (!m.stopped_at) st.meds = [...st.meds, m].sort((a, b) => a.created_at < b.created_at ? -1 : 1);
      refresh();
    })
    .subscribe();
  // Tarefas num canal à parte: antes do 023 a tabela não existe e poderia derrubar o canal dos registros.
  if (st.taskChannel) sb.removeChannel(st.taskChannel);
  st.taskChannel = sb.channel('tarefas-' + fid)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'routines', filter: 'family_id=eq.' + fid }, p => {
      const r = p.new; if (!r?.id || !st.baby || r.baby_id !== st.baby.id) return;
      st.routines = st.routines.filter(x => x.id !== r.id);
      if (!r.stopped_at) st.routines = [...st.routines, r].sort((a, b) => a.created_at < b.created_at ? -1 : 1);
      refresh();
    })
    .subscribe();
}

/* ---------- tela do dia ---------- */
// Os registros em ordem de horário. Um redesenho pede várias vezes: ordena uma vez e vale até o fim dele.
// Quem usa não pode mexer na lista (só filter, slice, map).
let sortedC = null;
function sortedEntries() {
  if (sortedC?.map === st.entries && sortedC.n === st.entries.size) return sortedC.list;
  const list = [...st.entries.values()].sort((a, b) => a.t - b.t);
  sortedC = { map: st.entries, n: st.entries.size, list };
  queueMicrotask(() => { sortedC = null; });
  return list;
}
// Primeiro dia que dá para ver: o app carrega os últimos 60 dias.
const firstDay = () => addDays(startOfDay(Date.now()), -(KEEP_DAYS - 1));
// Resumo do mês: do mês do nascimento (sem a data anotada, do mês do cadastro) até o atual; o mês
// anterior sempre, como antes.
const monthStart = (t, n = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };
const curMonth = () => monthStart(Date.now()), prevMonth = () => monthStart(Date.now(), -1);
const firstMonth = () => { const b = st.baby; return !b ? prevMonth() : Math.min(prevMonth(), monthStart(b.birth_date ? dayOf(b.birth_date) : Date.parse(b.created_at))); };
const clampMonth = t => Math.min(curMonth(), Math.max(monthStart(t), firstMonth()));
// Última mamada em que marcaram o peito (no banco, só a mamada no peito tem peito marcado).
const lastBreast = evs => evs.findLast(e => e.kind === 'feed' && e.side);

// Redesenha a aba aberta e a barra de baixo. Hoje é redesenhada sempre, mesmo escondida: é leve e
// fica pronta para quando a pessoa voltar.
const PANES = { trends: 'paneTrends', home: 'paneHome', mb: 'paneMb', family: 'paneFamily', profile: 'paneProfile' };
function render() {
  if ($('scrMain').hidden) return;
  if (st.tab !== 'home') pullOff();
  for (const k in PANES) $(PANES[k]).hidden = k !== st.tab;
  if (st.tab !== 'home') closePop();
  const from = ligaFrom();   // medida antes de os botões sumirem
  $('dock').hidden = st.tab !== 'home';
  document.querySelectorAll('#tabbar [data-tab]').forEach(x => x.dataset.tab === st.tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  if (st.tab === 'family') drawFamilyPane(); else if (st.tab === 'profile') drawProfilePane();
  else if (st.tab === 'trends') drawTrendsPane();
  else if (st.tab === 'mb') drawMbPane();
  cartaoPopup();   // antes das outras janelas (item 169)
  renderHome(); renderBv(); medAlertsLater(); taskAlertsLater(); badgeLater(); winSyncLater(); sono?.later(); dockSize(); winMsgs();
  ligaTo(st.tab === 'home', from);   // depois de a faixa estar desenhada
  checkExtras();
}
// Trocar de aba: começa do alto. Tocar na aba aberta volta para o alto dela. "anchor" leva até uma seção.
function goTab(t, anchor) {
  if (t === st.tab && !anchor) return window.scrollTo({ top: 0, behavior: smooth() });
  if (t !== st.tab) { if (st.tab === 'family') FP.invite = null; mbCar = null; st.tab = t; window.scrollTo(0, 0); }
  render();
  if (anchor) spotlight(anchor);
}
const smooth = () => reduceMotion() ? 'auto' : 'smooth';
// Rola até a seção e deixa ela em destaque por um instante.
function spotlight(id) {
  const el = $(id); if (!el) return;
  el.scrollIntoView({ block: 'center', behavior: smooth() });
  el.classList.remove('spot'); void el.offsetWidth; el.classList.add('spot');
  clearTimeout(spotlight.t); spotlight.t = setTimeout(() => el.classList.remove('spot'), 2200);
}
// O cartão do bebê (foto, nome e idade): o mesmo no alto do Diário e da Família.
const babyIdent = b => `${avatarHtml(b)}<div><div class="bn">${esc(b ? b.name : 'Sem bebê')}</div><div class="ba">${esc(!b ? 'toque para cadastrar'
  : [ageText(b.birth_date), st.weights.length ? kg(st.weights.at(-1).grams) : ''].filter(Boolean).join(' · '))}</div></div>`;
const babyChips = () => st.babies.map(x => `<button data-baby="${esc(x.id)}" class="${x.id === st.baby?.id ? 'on' : ''}">${esc(x.name)}</button>`).join('');

// Sono que nunca terminou (Bruno, 17/10): um "Dormiu" sem "Acordou" há mais de 14 horas (decidido em
// 27/10) vira a pergunta "Ainda dormindo?" e fica fora dos gráficos e das médias até alguém corrigir.
const liveOpen = (open, now) => open !== null && now - open > LONG_SLEEP ? null : open;
/* Ninar (item 121; prévia v04 aprovada em 29/11: https://claude.ai/artifact/XQCt3vCTei78bhK66Mvh34). Um
   registro "ninar" sem duração é a ninada em andamento (regras em util.js; banco no supabase/034). "Dormiu"
   encerra a ninada e começa o sono; "Parar" só encerra. A função Ninar está sempre disponível; a chave do Perfil (cartão de notificações, só deste
   aparelho, vem ligada) liga só o cronômetro na tela de bloqueio. */
const NINAR_NOTIF_KEY = 'cad-ninar-notif';   // só a notificação; o 'cad-ninar' antigo é ignorado de propósito
const ninarNotifOn = () => lsGet(NINAR_NOTIF_KEY) !== '0';
let ninarBusy = false;
const ninarLine = () => '<div class="li" id="profNinar"><span>Ninar</span>'
  + `<button class="swb" role="switch" aria-checked="${ninarNotifOn()}" data-act="ninarSw" aria-label="Ninar"><span class="sw${ninarNotifOn() ? ' on' : ''}" aria-hidden="true"><i></i></span></button></div>`;
const ninarOpen = () => openLull(sortedEntries(), Date.now());
// Encerra no banco só se ainda estiver aberta: se outro celular encerrou antes, recarrega e devolve false.
async function ninarClose(n, end) {
  const { data, error } = await sb.from('entries').update({ duration_min: lullMinutes(n.t, end) }).eq('id', n.id).is('duration_min', null).select();
  if (error) { toast('Não foi possível salvar. Confira a conexão.'); return false; }
  if (!data?.length) { staleEntries(); await loadEntries(); render(); return false; }
  st.entries.set(n.id, withT(data[0])); return true;
}
// O Desfazer do "Dormiu" e do "Parar": apaga o sono (se houve) e a ninada volta a contar.
async function ninarUndo(id, sleepId) {
  if (sleepId && !await deleteEntry(sleepId)) return;
  const { data, error } = await sb.from('entries').update({ duration_min: null }).eq('id', id).select().single();
  if (error) return toast('Não foi possível salvar. Confira a conexão.');
  st.entries.set(id, withT(data)); render();
}
// Os botões da faixa: Dormiu (slept) e Parar. O "Dormiu" fecha a ninada pelo próprio addEntry.
async function ninarEnd(btn, slept) {
  const n = ninarOpen(); if (!n || ninarBusy) return;
  ninarBusy = stripBusy = true; busy(btn, true);
  const t = Date.now(), conf = confirmSave(btn, slept ? ICON.sleep : CHECK);
  let row = null, ok = false;
  try {
    if (slept) { row = await addEntry({ kind: 'sleep', t }); ok = !!row; }
    else ok = await ninarClose(n, t);
    if (ok) await conf?.done;
  } finally { ninarBusy = stripBusy = false; }
  if (!ok) { conf?.cancel(); busy(btn, false); return render(); }
  render();
  toast((slept ? 'Dormiu às ' : 'Salvo às ') + hm(t), () => ninarUndo(n.id, row?.id));
}
// Com o bebê dormindo, um toque em Ninar grava o "Acordou" e já começa a ninada, sem confirmar (29/11).
async function ninarFromSleep(btn) {
  if (ninarBusy) return;
  ninarBusy = true;
  const t = Date.now(), conf = confirmSave(btn, ICON.ninar);
  try {
    if (await addEntry({ kind: 'wake', t }) && await addEntry({ kind: 'ninar', t: t + 1 })) await conf?.done;
    else conf?.cancel();
  } finally { ninarBusy = false; closePop(); render(); }
}
async function ninarStart(btn) {
  const t = S.time === S.t0 && S.base === startOfDay(Date.now()) ? Date.now() : computeT();
  if (ninarOpen()) return closeSheet();
  busy(btn, true);
  const conf = confirmSave(btn, ICON.ninar);
  const row = await addEntry({ kind: 'ninar', t });
  if (!row) { conf?.cancel(); return busy(btn, false); }
  await conf?.done;
  closeSheet();
}

const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// Virou o dia: quem estava em "hoje" continua em hoje (sem isto, o Diário ficava preso no dia de ontem).
let shownDay = startOfDay(Date.now());
function followDay(today) {
  if (today === shownDay) return;
  if (st.viewDay === shownDay) st.viewDay = today;
  if (st.weekEnd === shownDay) st.weekEnd = today;
  if (st.month === monthStart(shownDay, 0)) st.month = 0;
  shownDay = today;
}
function renderHome() {
  const evs = sortedEntries(), now = Date.now(), b = st.baby;
  followDay(startOfDay(now));
  $('babyBtn').innerHTML = babyIdent(b);

  const tabs = $('babyTabs');
  tabs.hidden = st.babies.length < 2;
  tabs.innerHTML = babyChips();

  const last = kinds => { for (let i = evs.length - 1; i >= 0; i--) if (kinds.includes(evs[i].kind)) return evs[i]; return null; };
  const { out: intervals, open: open0 } = sleepIntervals(evs), open = liveOpen(open0, now);
  const old = open0 !== null && open === null;
  $('sleepBanner').hidden = !old;
  if (old) { const d = new Date(open0); $('sleepOldTxt').textContent = `O último "Dormiu" foi ${DIAS_LONGOS[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}, às ${pad(d.getHours())}h${pad(d.getMinutes())}. Faltou anotar quando acordou?`; }
  renderWin(last, open, now, intervals);
  renderDock(last, open, now, intervals);
  renderLast(last, open, now, evs, intervals);
  renderMeds(); renderTasks(); novCardLater(); verCardLater();

  const today = startOfDay(now), week = st.view === 'week', month = st.view === 'month';
  $('tabDay').setAttribute('aria-selected', st.view === 'day'); $('tabWeek').setAttribute('aria-selected', week); $('tabMonth').setAttribute('aria-selected', month);
  $('dayView').hidden = st.view !== 'day'; $('weekView').hidden = !week; $('monthView').hidden = !month;
  $('prevDay').setAttribute('aria-label', week ? 'Semana anterior' : month ? 'Mês anterior' : 'Dia anterior');
  $('nextDay').setAttribute('aria-label', week ? 'Próxima semana' : month ? 'Próximo mês' : 'Próximo dia');
  // O resumo segue os botões da família (sem Ordenha ligada, não fala de ordenha).
  const sleep = { out: intervals, open }, logs = { weights: st.weights, lengths: st.lengths, milestones: moments(), on: isOn };
  if (month) {
    st.month = clampMonth(st.month || now);
    const d = new Date(st.month), end = monthStart(st.month, 1), partial = end > now;
    const title = MESES_L[d.getMonth()] + ' ' + d.getFullYear();
    $('dayText').textContent = navMonthTitle(st.month); $('dayTitle').setAttribute('aria-label', title + '. Escolher no calendário');
    $('nextDay').disabled = st.month >= curMonth(); $('toToday').hidden = st.month >= curMonth(); $('prevDay').disabled = st.month <= firstMonth();
    if (!b) { st.shareText = ''; $('monthView').innerHTML = '<div class="empty">Cadastre um bebê para começar.</div>'; return; }
    // Mês de mais de 60 dias atrás: os registros dele ainda estão chegando.
    if (olderMissing(st.month)) {
      loadOlder(st.month); st.shareText = '';
      $('monthView').innerHTML = `<div class="empty">${olderFailed() ? 'Não foi possível carregar os registros.' : 'Carregando…'}</div>`;
      return;
    }
    const s = periodStats({ a: st.month, z: end, evs, sleep, now, ...logs, sex: b.sex, rule: ruleOf(b) });
    const div = division({ a: st.month, z: end, evs, now, name: firstName });
    const heading = MESES_L[d.getMonth()] + ' de ' + b.name + (partial ? ', até ' + shortDate(localDate(now)) : '');
    st.shareText = s.any ? reportText(s, { title: heading, name: b.name, span: 'mês', div }) : '';
    const ref = refHtml({ birth: b.birth_date, at: localDate(Math.min(end - 1, now)), name: b.name, sleep: s.sleepDay, pee: s.peeDay,
                          cap: 'Médias de ' + MESES_L[d.getMonth()].toLowerCase() + ', nos dias com registros.' });
    $('monthView').innerHTML = monthHtml(s, { heading }) + ref + divisionHtml(div, { name: b.name })
      + (s.any ? shareHtml(st.shareText) : '') + nightsHtml({ a: st.month, z: end, evs, sleeps: intervals, now, rule: ruleOf(b), de: deName(b) });
    return;
  }
  if (week) {
    // Os 7 dias ficam dentro do que o app carrega.
    st.weekEnd = Math.min(today, Math.max(st.weekEnd, addDays(firstDay(), 6)));
    const title = rangeTitle(addDays(st.weekEnd, -6), st.weekEnd);
    $('dayText').textContent = navRangeTitle(addDays(st.weekEnd, -6), st.weekEnd); $('dayTitle').setAttribute('aria-label', title + '. Escolher no calendário');
    $('nextDay').disabled = $('toToday').hidden = st.weekEnd >= today;
    $('prevDay').disabled = st.weekEnd <= addDays(firstDay(), 6);
    // No fim do painel, o resumo destes 7 dias pronto para mandar.
    const wa = addDays(st.weekEnd, -6), wz = addDays(st.weekEnd, 1);
    const s = b && periodStats({ a: wa, z: wz, evs, sleep, now, ...logs, sex: b.sex, rule: ruleOf(b) });
    const div = b && division({ a: wa, z: wz, evs, now, name: firstName });
    st.shareText = s?.any ? reportText(s, { title: 'Semana de ' + b.name + ', ' + title, name: b.name, span: 'semana', div }) : '';
    $('weekView').innerHTML = !b ? '<div class="empty">Cadastre um bebê para começar.</div>'
      : weekHtml({ end: st.weekEnd, evs, sleep, now, show: st.show, metric: st.metric, on: isOn, zoom: st.zoom.week, rule: ruleOf(b),
                   ref: refHtml({ birth: b.birth_date, at: localDate(Math.min(wz - 1, now)), name: b.name, sleep: s.sleepDay, pee: s.peeDay,
                                  cap: 'Médias destes 7 dias, nos dias com registros.' }) })
        + divisionHtml(div, { name: b.name })
        + (st.shareText ? shareHtml(st.shareText, { heading: 'Mandar a semana para a família', note: 'Os totais destes 7 dias, para mandar no WhatsApp ou por mensagem.' }) : '');
    return;
  }

  const d0 = st.viewDay, d1 = addDays(d0, 1);
  $('dayText').textContent = navDayTitle(d0); $('dayTitle').setAttribute('aria-label', dayTitle(d0) + '. Escolher no calendário');
  $('nextDay').disabled = $('toToday').hidden = d0 >= today;
  $('prevDay').disabled = d0 <= firstDay();

  const day = evs.filter(e => e.t >= d0 && e.t < d1);
  // O gráfico do dia, numa linha só, como no painel da semana. Os totais ficam na faixa do alto (item 130).
  const sleeps = open === null ? intervals : [...intervals, [open, now]];
  const slept = sleeps.some(([a, z]) => z > d0 && a < d1);
  $('summary').innerHTML = !b || (!day.length && !slept) ? ''
    : `<div class="card daycard">${dayLine({ d0, evs, sleeps, now, on: isOn })}</div>`;

  // Dose pulada não entra na linha do tempo; continua em "Remédios e horários", com Desfazer.
  const rows = day.filter(e => !(e.kind === 'med' && e.skipped));
  const n82 = n82Group(rows);
  $('timeline').innerHTML = !b ? '<div class="empty">Cadastre um bebê para começar.</div>'
    : !rows.length ? `<div class="empty">${d0 === today ? 'Toque num botão abaixo para anotar o primeiro.' : 'Nada registrado neste dia.'}</div>`
    : rows.slice().reverse().map(e => {
        if (n82.includes(e)) return e === n82[n82.length - 1] ? n82Row(n82) : '';
        // A pomada da troca de fralda vai junto da troca (prévia de 08/11): duas linhas, um horário só.
        if (e.kind === 'ointment' && e.diaper_id && st.entries.has(e.diaper_id)) return '';
        const o = e.kind === 'diaper' && diaperOint(e.id);
        if (o) return `<div class="rg"><span class="h">${hm(e.t)}</span><div>${rowIn(e, evs, b, e.id)}${rowIn(o, evs, b, e.id)}</div></div>`;
        return `<button class="row" data-id="${esc(e.id)}"><span class="h">${hm(e.t)}</span>${rowBody(e, evs, b)}</button>`;
      }).join('');
  enterFresh();
}

// Uma linha da linha do tempo, sem o horário: o ícone, o que foi e, embaixo, o detalhe e quem fez.
function rowBody(e, evs, b) {
  const noteIsName = e.kind === 'other' || e.kind === 'care' || (e.kind === 'symptom' && e.symptom === 'outro');
  const sub = [esc(detail(e)), !noteIsName && e.note ? esc(e.note) : '', esc(byText(e))].filter(Boolean).join(' · ');
  return `<span class="d k-${e.kind}">${ICON[e.kind]}</span><span><span class="l">${esc(label(e, evs, b.sex))}${e.poo_alert ? '<span class="brownpill">alerta marrom</span>' : ''}</span>${sub ? `<span class="s">${sub}</span>` : ''}</span>`;
}
// Linha dentro do par fralda + pomada: as duas abrem a troca.
const rowIn = (e, evs, b, id) => `<button class="row rin" data-id="${esc(id)}">${rowBody(e, evs, b)}</button>`;

// Há quanto tempo (Patrick, 07/11; prévia https://claude.ai/artifact/8uHTiptEmsVdo7KzRgdbxi): última
// mamada (do começo dela), sono e fralda, logo acima do gráfico. Fala de agora, por isso fica em Dia,
// Semana e Mês. Ao rolar, gruda embaixo do cartão do bebê e os dois viram um cartão só.
function renderLast(last, open, now, evs, intervals) {
  const el = $('lastRow'), b = st.baby;
  const f = last(['feed']), w = last(['wake']), d = last(['diaper']), t = ftGet();
  el.hidden = !b || (!f && !w && !d && open === null && !t);
  if (el.hidden) return;
  const cell = (k, lbl, val, sub) => `<div class="lc"><span class="ic k-${k}">${ICON[k]}</span><span><small>${lbl}</small><b>${val}</b>${sub ? `<small class="tot">${sub}</small>` : ''}</span></div>`;
  // Totais de hoje (item 130), numa linha embaixo de cada um: vieram do cartão do gráfico.
  const d0 = startOfDay(now), sleeps = open === null ? intervals : [...intervals, [open, now]];
  const slept = sleeps.reduce((a, [i, z]) => a + Math.max(0, Math.min(z, now) - Math.max(i, d0)), 0);
  const total = slept ? 'total ' + dur(slept) : '';
  const ml = evs.reduce((a, e) => a + (e.kind === 'feed' && e.t >= d0 && e.t <= now && e.ml || 0), 0);
  const since = x => x ? ago(x) : 'sem registro';
  const vol = ml ? ml + ' ml hoje' : '';
  // Fraldas de hoje (item 136): a que tem xixi e cocô conta nos dois.
  const dia = evs.filter(e => e.kind === 'diaper' && e.t >= d0 && e.t <= now);
  const trocas = dia.length ? dia.filter(e => e.pee).length + ' xixi · ' + dia.filter(e => e.poo).length + ' cocô' : '';
  el.innerHTML = (t ? cell('feed', 'Mamando', ago(t.start), vol) : cell('feed', 'Última mamada', since(f?.t), vol))
    + (open !== null ? cell('sleep', 'Dormindo', ago(open), total) : cell('sleep', 'Acordou', since(w?.t), total))
    + cell('diaper', 'Última fralda', since(d?.t), trocas);
  stickLast();
}
// A faixa grudou no cartão do bebê? Então os dois viram um cartão só.
function stickLast() {
  const el = $('lastRow'), hc = document.querySelector('#paneHome .hcard');
  if (!hc) return;
  document.documentElement.style.setProperty('--hch', hc.offsetHeight + 'px');
  const stuck = !el.hidden && !$('paneHome').hidden && el.getBoundingClientRect().top <= hc.getBoundingClientRect().bottom + 1;
  $('paneHome').classList.toggle('lstuck', stuck);
}
addEventListener('scroll', stickLast, { passive: true });

/* ---------- janela de sono (item 60) ---------- */
// No cartão do bebê, no alto (prévia 9, opção 2, escolhida em 13/11): com o bebê acordado, "Acordada há
// 45 min · Janela de sono em 15 min" e a régua. Dormindo, some: volta a faixa "Dormindo há" de baixo. De 12
// meses em diante e sem nascimento, só o contador. 2ª etapa (prévia 13, aprovada em 16/11): a faixa vem dos
// registros do bebê quando há 5 dias com soneca e vale a semana (item 119, weekWin); antes disso, a da idade com as 5
// bolinhas do item 73. Perto da noite, só o "Acordada há" ou a frase da soneca que pode atrapalhar.
const lastWake = (last, open, now) => {
  if (open !== null || last(['sleep', 'wake'])?.kind !== 'wake') return null;
  const w = last(['wake']);
  return w && now - w.t >= 0 && now - w.t <= WAKE_MAX ? w : null;
};
const feedTimes = () => sortedEntries().filter(e => e.kind === 'feed').map(e => e.t);
const winOf = (b, sleeps, now) => weekWin(sleeps, ruleOf(b), b.birth_date, now, feedTimes());
// A última janela do dia diferente das outras (preNight, itens 162 e 164) só vale para quem tem a janela própria.
const preOf = (b, sleeps, now, bw) => bw.own ? preNight(sleeps, ruleOf(b), b.birth_date, now, feedTimes()) : null;
// A janela que a faixa, o i e o aviso mostram com o bebê acordado desde wake: a do dia ou, depois da última
// soneca, a última do dia (pre).
function shownWin(b, sleeps, wake, now) {
  const bw = winOf(b, sleeps, now), pre = preOf(b, sleeps, now, bw);
  return pre && lastNap(sleeps, ruleOf(b), bw.ref, wake, now, feedTimes()) ? { ...bw, ref: pre, pre: true, last: true } : { ...bw, last: !!pre };
}
// Item 95: soneca em andamento perto da noite, a frase no pé da faixa "Dormindo há" (janela.js).
const napWarn = (open, now, sleeps) => {
  const b = st.baby;
  return !!b && open !== null && st.track !== false && asleepNearNight(open, winOf(b, sleeps, now).ref, ruleOf(b), now);
};
// A capivara da prateleira está acordada: o olho aberto no lugar do fechado (item 214).
const CAPI_AWAKE = CAPI.replace(/<path vector-effect="non-scaling-stroke" d="M85\.5 26\.5[^>]*>/, '<circle cx="90" cy="27" r="2.6"/>');
function renderWin(last, open, now, sleeps) {
  const el = $('sleepWin'), b = st.baby, w = b && st.track !== false && lastWake(last, open, now);
  if (!w) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; } return; }
  const awake = now - w.t, bw = shownWin(b, sleeps, w.t, now), ref = bw.ref;
  const night = nightOf(ruleOf(b), w.t, now);
  // Depois da última soneca, a última janela do dia entra no lugar da frase da soneca.
  const near = bw.pre ? (now >= night ? 'noite' : null) : nearNight(w.t, ref, night, bw.nap, bw.mid, now), full = ref && !near;
  // O botão i (item 74): sempre que há janela (ref), com a faixa, a frase da soneca ou o "direto até a noite".
  // Item 214: a primeira parte pequena, o que vem depois do "·" grande; a régua é a prateleira da capivara.
  const [head, ...tail] = winText(awake, ref, b.sex, near).split(' · ');
  const text = tail.length ? `<span class="hws">${head}</span><span class="hwb">${tail.join(' · ')}</span>` : head;
  const h = `<span class="hwr"><span class="hwt">${text}</span>`
    + (ref ? `<button class="hwi" data-act="winInfo" aria-label="${INFO_TITLE}">i</button>` : '') + '</span>'
    + `<span class="shelf">${CAPI_AWAKE}${full ? rulerHtml(awake, ref) : ''}</span>`
    + (full && !bw.own ? counterHtml(bw.valid, b) : '');
  if (el.innerHTML !== h) el.innerHTML = h;
  el.classList.toggle('bare', !full);
  el.hidden = false;
}
// A folha do botão i (item 74, texto B aprovado em 16/11): fecha com "Entendi", com um toque fora ou com o
// voltar do Android (como as outras folhas). Os números são os da faixa de agora.
$('sleepWin').addEventListener('click', e => {
  if (!e.target.closest('[data-act="winInfo"]') || !st.baby) return;
  const b = st.baby, now = Date.now(), bw = winOf(b, sleepIntervals(sortedEntries()).out, now);
  if (!bw.ref) return;
  S = { mode: 'winInfo' };
  const evs = sortedEntries(), { out, open } = sleepIntervals(evs);
  const w = lastWake(kinds => evs.findLast(x => kinds.includes(x.kind)) || null, liveOpen(open, now), now);
  const shown = w ? shownWin(b, out, w.t, now) : bw;
  openPanel(`<div class="grab"></div><h3>${INFO_TITLE}</h3><div class="winfo">` + infoHtml(bw, b, monthsOld(b.birth_date, now), shown.pre ? shown.ref : null, shown.last)
    + '</div><button class="save" data-act="close">Entendi</button>');
});
// O aviso no celular: quem disse Sim no onboarding, e só com "Acompanhar o sono" ligado na família (item 65). Fica no perfil da pessoa
// (sleep_alert, 024) e, sem o 024, só neste celular.
/* Botão central das notificações (item 63, no item 75): vale só neste celular, numa chave só. Ausente = ligado;
   '0' = desligado. Não mexe nas chaves de cada aviso (cad-janela, cad-medalert-<bebê>,
   cad-tarefaalert-<bebê>): por isso, ao ligar de novo, cada aviso volta como estava. Desligado, nada é agendado
   (as quatro rotinas de agendamento olham allOn()) e o que já estava agendado é cancelado. */
const NOTIF_ALL = 'cad-avisos';
const allOn = () => lsGet(NOTIF_ALL) !== '0';
const winOn = () => lsGet('cad-janela') === '1' || (lsGet('cad-janela') == null && !!st.profile?.sleep_alert);
async function setWinAlert(on, quiet) {
  lsSet('cad-janela', on ? '1' : '0');
  if (st.profile) st.profile.sleep_alert = on;
  await sb.from('profiles').update({ sleep_alert: on }).eq('id', st.user.id);
  if (!quiet) winSyncLater();
}
// Um aviso por soneca, 5 min antes do começo da janela, nunca antes de 30 min acordado, só durante o dia
// do bebê e nunca perto da noite (decisões de 16/11; regra em janela.js). O celular guarda um aviso por
// bebê; um "Acordou" novo troca o aviso, e o "Dormiu" cancela o que não tocou.
const winId = id => alertId('janela-' + id);
let winTimer = 0;
const winSyncLater = () => { if (medNotif) { clearTimeout(winTimer); winTimer = setTimeout(winSync, 1000); } };
async function winSync() {
  const b = st.baby; if (!medNotif || !b) return;
  try {
    const now = Date.now(), evs = sortedEntries();
    const last = kinds => { for (let i = evs.length - 1; i >= 0; i--) if (kinds.includes(evs[i].kind)) return evs[i]; return null; };
    const { out, open: open0 } = sleepIntervals(evs), open = liveOpen(open0, now), w = lastWake(last, open, now);
    const base = w && winOn() && allOn() && st.track !== false && winNotice(w.t, shownWin(b, out, w.t, now), b, ruleOf(b));
    // A vez das duas frases (winTurn). Só conta o aviso que ainda vai ser marcado.
    const vk = 'cad-janela-vez-' + b.id;
    let v = null; try { v = JSON.parse(lsGet(vk)); } catch {}
    const turn = winTurn(v, w?.t, base && base.at > now + 5000 && base, now), n = turn.notice;
    if (turn.save) lsSet(vk, JSON.stringify(turn.save));
    const want = n && n.at > now + 5000 ? n.at + '|' + n.title + '|' + n.body : '';
    const key = 'cad-janela-at-' + b.id;
    if ((lsGet(key) || '') === want) return;
    await medNotif.cancel({ notifications: [{ id: winId(b.id) }] });
    lsSet(key, want || null);
    if (!want) return;
    // Sem permissão, não fica como marcado: quando a pessoa permitir, o aviso é marcado.
    if (!(await notifGranted())) return lsSet(key, null);
    if (ANDROID) await medNotif.createChannel({ id: 'janela', name: 'Janela de sono', importance: 4, visibility: 1, vibration: true });
    await medNotif.schedule({ notifications: [{ id: winId(b.id), title: n.title, body: n.body, schedule: { at: new Date(n.at), allowWhileIdle: true },
      channelId: 'janela', smallIcon: 'ic_stat_sono', extra: { baby: b.id, go: 'day' } }] });
  } catch {}
}
// Aviso de novidade (prévia 13, textos aprovados em 16/11) e aviso de janela nova (item 119, 29/11). A
// novidade sai uma vez por pessoa (marca neste celular), ao abrir o app atualizado, só com a janela ligada e
// o bebê com janela (até 12 meses, com nascimento); quem entrou na família depois dela não vê. O aviso de
// janela nova é um popup sem chave própria (quem usa a janela de sono vê): sai quando a janela muda, com o
// texto de parabéns na primeira vez que ela vem do bebê. cad-janela-vista-<bebê>: a última janela mostrada
// neste celular. cad-troca60-<bebê> '0' (versão anterior): a pessoa viu a faixa da idade.
// Os testes (testes/cenarios.js) mudam a data por window.testeNovDesde.
const NOV_DESDE = window.testeNovDesde || Date.parse('2026-11-17T00:00:00-03:00');
const seenKey = b => 'cad-janela-vista-' + b.id;
function winSeen(b) {
  try { const v = JSON.parse(lsGet(seenKey(b))); if (v) return v; } catch {}
  return lsGet('cad-troca60-' + b.id) === '0' ? { r: null, own: false, ever: false } : null;
}
let jw = null;   // o popup de janela nova aberto
function jwDraw() {
  $('ask').innerHTML = `<div class="cbox jw" role="dialog" aria-modal="true" aria-labelledby="jwT">${newWinHtml(jw.kind, jw.b, jw.ref, jw.before, jw.pre, jw.am)}</div>`;
  $('ask').hidden = false; $('ask').querySelector('.save').focus();
}
function winMsgs() {
  const b = st.baby, u = st.user;
  if (novSegura() || !b || !u || !st.family || st.track === false || S || !$('sheet').hidden || st.tab !== 'home') return;
  if (!$('ask').hidden || !$('rpView').hidden || $('scrMain').hidden) return;
  // Só com os registros deste bebê carregados hoje: com registros velhos, a conta poderia sair errada.
  if (st.entriesFor !== b.id || startOfDay(st.entriesAt) !== startOfDay(Date.now())) return;
  const sleeps = sleepIntervals(sortedEntries()).out, bw = winOf(b, sleeps, Date.now());
  if (!bw.ref) return;
  const nk = 'cad-nov60-' + u.id, me = st.members.find(m => m.user_id === u.id);
  // A soneca da manhã (item 163) também só vale para quem tem a janela própria.
  const am = bw.own ? morningNap(sleeps, ruleOf(b), b.birth_date, Date.now(), feedTimes()) : null;
  const seen = winSeen(b), c = winChange(seen, bw, preOf(b, sleeps, Date.now(), bw), am);
  if (lsGet(nk) == null) {
    lsSet(nk, '1');
    if (Date.parse(me?.joined_at) < NOV_DESDE) {
      // A novidade toma o lugar do popup: a soneca da manhã fica para a próxima vez.
      lsSet(seenKey(b), JSON.stringify({ ...c.save, am: seen?.am }));
      S = { mode: 'nov60', b, title: novTitle(b), text: novText(b, bw.own), ask: !!medNotif && !winOn() };
      return openPanel(novHtml());
    }
  }
  lsSet(seenKey(b), JSON.stringify(c.save));
  if (!c.show) return;
  jw = { kind: c.show, b, ref: c.save.r, before: seen?.r, pre: c.save.n, am: c.am ? am : null };
  jwDraw();
}
$('ask').addEventListener('click', e => {
  const a = e.target.closest('[data-jw]')?.dataset.jw; if (!a || !jw) return;
  if (a === 'ok') return closeAsk();
  if (a === 'back') return jwDraw();
  $('ask').innerHTML = `<div class="cbox finfo" role="dialog" aria-modal="true" aria-labelledby="jwiT"><h3 id="jwiT">${WHEN_TITLE}</h3>${whenHtml(jw.b)}<button class="save" data-jw="back">Entendi</button></div>`;
  $('ask').querySelector('.save').focus();
});
const novHtml = () => head(S.title) + `<p>${esc(S.text)}</p>`
  + (S.ask ? `<p class="lbl">${NOV_ASK}</p><button class="save" data-act="novYes">Sim</button><button class="link" data-act="close">Agora não</button>`
           : '<button class="save" data-act="close">Entendi</button>');
async function novAction(a) {
  if (a !== 'novYes') return;
  if (!(await notifPerm()).ok) { closeSheet(); return toast(NOTIF_DENIED); }
  closeSheet(); await setWinAlert(true);
}
addEventListener('resize', stickLast);

/* ---------- noite de cada bebê e "Acompanhar o sono" (item 65) ---------- */
// Decidido com o Patrick em 13/11; prévias aprovadas: https://claude.ai/artifact/8qdYxEkgAWJ5LdszNH7bMZ
// (tela de edição e abas) e https://claude.ai/artifact/MLAYnM3BS8u4eMxnp35AyL (onboarding e aba Família);
// textos aprovados palavra por palavra. A regra está em noite.js. A noite aparece e muda nas abas Bebê
// (seção Noite) e Família (seção Sono), sempre, com o "Acompanhar o sono" ligado ou não: o interruptor
// só liga e desliga a janela de sono (a faixa no cartão e o aviso no celular).
const ruleMemo = new WeakMap();
const ruleOf = b => { if (!b) return OLD_RULE; let r = ruleMemo.get(b); if (!r) ruleMemo.set(b, r = nightRule(b)); return r; };
// "Lembrar de começar a rotina da noite?" (item 102): o cartão da rotina da noite, para a família toda (030).
async function setNightCard(on) {
  st.nightCard = on; render(); redrawSono();
  const { error } = await sb.from('family_settings').upsert({ family_id: st.family.id, night_card: on });
  if (error) { st.nightCard = !on; render(); redrawSono(); toast(errMsg(error)); }
}
async function setTrack(on) {
  st.track = on; render(); redrawSono(); winSyncLater(); remLater();
  const { error } = await sb.from('family_settings').upsert({ family_id: st.family.id, sleep_track: on });
  if (error) { st.track = !on; render(); redrawSono(); winSyncLater(); remLater(); toast(errMsg(error)); }
}
// A tela de edição: Começa (16h a 23h), Termina (4h a 9h), a régua de 24 h e os exemplos no botão i.
function nightSheet(b) {
  if (!b) return;
  const c = nightNow(b);
  S = { mode: 'night', b, start: c.start, end: c.end, info: false }; drawNight();
}
const h24 = h => (h % 24) + 'h';
function nightRuler(c) {
  const W = 300, x = h => (h / 24 * W).toFixed(1);
  let s = `<svg class="nrul" viewBox="0 0 ${W} 48" role="img" aria-label="Régua de 24 horas com a noite de ${c.start}h às ${c.end}h">`
    + `<rect class="nday" x="0" y="6" width="${W}" height="18" rx="6"/>`
    + `<rect class="nnight" x="${x(c.start)}" y="6" width="${(W - x(c.start)).toFixed(1)}" height="18" rx="6"/>`
    + `<rect class="nnight" x="0" y="6" width="${x(c.end)}" height="18" rx="6"/>`;
  for (const h of [0, 6, 12, 18, 24]) s += `<line x1="${x(h)}" x2="${x(h)}" y1="26" y2="30"/><text x="${Math.min(Math.max(+x(h), 8), W - 8)}" y="43" text-anchor="middle">${h24(h)}</text>`;
  return s + '</svg>';
}
function drawNight() {
  const { b, start, end, info } = S, opts = (hs, v) => hs.map(h => `<option value="${h}"${h === v ? ' selected' : ''}>${h}h</option>`).join('');
  let h = `<div class="grab"></div><div class="shead"><h3 class="nth">${esc(nightTitle(b))}<button class="tri" data-act="nInfo" aria-expanded="${info}" aria-controls="nEx" aria-label="O que conta como noite">i</button></h3><button class="x" data-act="close" aria-label="Fechar">×</button></div>`;
  if (info) h += `<div class="nex" id="nEx" role="note"><b>O que conta como noite</b>`
    + `<p><i class="nnight"></i>Dormiu às ${h24(start - 1)}40: o sono conta inteiro como noite.</p>`
    + `<p><i class="nnight"></i>Acordou e voltou a dormir entre ${h24(start)} e ${h24(end)}: conta como despertar.</p>`
    + `<p><i class="nline"></i>Só dormiu às ${h24(start + 1)}30: o tempo acordado antes não conta como despertar.</p>`
    + `<p><i class="nnap"></i>Dormiu às ${h24(end + 1)}: conta como soneca.</p></div>`;
  h += `<div class="arm"><div class="nicho ntimes"><div><label class="lbl" for="nStart">Começa</label><select class="field" id="nStart">${opts(STARTS, start)}</select></div>`
    + `<div><label class="lbl" for="nEnd">Termina</label><select class="field" id="nEnd">${opts(ENDS, end)}</select></div></div>`
    + `<div class="nicho nbox">${nightRuler({ start, end })}</div></div>`
    + '<p class="dim">Vale para todos da família, a partir de hoje. Os dias anteriores ficam como estavam.</p>'
    + '<div class="err" id="nErr" hidden></div><button class="save" data-act="saveNight">Salvar</button>'
    + `<button class="link" data-act="nightReset">Voltar para ${NEW_NIGHT_START}h às ${NIGHT_END}h</button>`;
  openPanel(h);
}
async function saveNight(btn) {
  const b = S.b, night = nightSave(b, S.start, S.end, Date.now());
  busy(btn, true);
  const { data, error } = await sb.from('babies').update({ night }).eq('id', b.id).select('id');
  busy(btn, false);
  if (error || !data?.length) return err('nErr', errMsg(error));
  b.night = night; ruleMemo.delete(b);
  const up = S?.up; leaveSheet(); if (up) render(); toast('Salvo');
}
function nightAction(a, b) {
  if (a === 'nInfo') { S.info = !S.info; return drawNight(); }
  if (a === 'nightReset') { S.start = NEW_NIGHT_START; S.end = NIGHT_END; return drawNight(); }
  if (a === 'saveNight') return saveNight(b);
}
$('sheetIn').addEventListener('change', e => {
  if (S?.mode !== 'night' || !['nStart', 'nEnd'].includes(e.target.id)) return;
  S[e.target.id === 'nStart' ? 'start' : 'end'] = +e.target.value;
  if (S.info) return drawNight();
  $('sheetIn').querySelector('.nbox').innerHTML = nightRuler(S);
});

/* ---------- boas-vindas ---------- */
// Cartões para quem acabou de entrar numa família, um de cada vez e na ordem: boas-vindas (quem criou)
// ou "Você entrou" (quem veio por convite), o convite e a semana (com 3 dias de registros). Visto ou pulado, não volta; a marca fica neste celular, uma por família. Só para
// quem entrou na família a partir de BV_DESDE: quem já usava o Soneca não vê nada novo.
// Os testes (testes/cenarios.js) mudam a data por window.testeBvDesde.
const BV_DESDE = window.testeBvDesde || Date.parse('2026-10-30T00:00:00-03:00');
// Na faixa do sono, a mesma capivara com dois z acima da cabeça: o pequeno aparece, depois o grande
// (em cima), e os dois somem juntos (prévia de 08/11). Parados para quem pede menos movimento.
// O corpo vai num grupo à parte, para se espreguiçar no "Acordou" (item 129) sem levar os z.
const CAPI_Z = CAPI.replace('aria-hidden="true">', 'aria-hidden="true"><g class="bd">').replace('d="M85.5', 'class="ea" d="M85.5')
  .replace('</svg>', '<circle class="eo" cx="90" cy="27" r="2.6"/></g><g class="zz"><path class="z z1" vector-effect="non-scaling-stroke" d="M93 4H99L93 10H99"/>'
  + '<path class="z z2" vector-effect="non-scaling-stroke" d="M103 -14H112L103 -5H112"/></g></svg>');
const bvKey = () => 'cad-bv-' + st.family.id;
const bvDone = () => { try { return JSON.parse(lsGet(bvKey())) || []; } catch { return []; } };
const bvSkip = k => lsSet(bvKey(), JSON.stringify([...new Set([...bvDone(), k])]));
// Quando a pessoa adiou o convite pela primeira vez (ms), para ele voltar uma vez 3 dias depois.
const bvAdiou = () => +lsGet(bvKey() + '-convite') || 0;
// "a Marina", "o Pedro"; sem menina ou menino anotado, só o nome.
const artigo = (b, a, o, nada) => b.sex === 'F' ? a : b.sex === 'M' ? o : nada;
function bvCard() {
  const b = st.baby, f = st.family, me = st.members.find(m => m.user_id === st.user.id);
  const joined = me ? Date.parse(me.joined_at) : NaN;
  if (!b || !f || !(joined >= BV_DESDE)) return null;
  const done = bvDone(), evs = [...st.entries.values()], creator = f.creator_id === st.user.id;
  // O sono anotado no onboarding (item 57) não conta: o cartão pergunta a última mamada mesmo assim.
  if (creator && !evs.some(x => x.kind !== 'sleep' && x.kind !== 'wake')) return done.includes('ola') ? null : 'ola';
  if (!creator && !done.includes('entrou')) return 'entrou';
  // Item 56 (prévia aprovada em 12/11: https://claude.ai/artifact/CUY2ZjNWqmbAEr3b1GbiMw): o primeiro
  // "Agora não" (ou ×) só adia o convite; ele volta uma única vez, 3 dias do calendário depois, com outro
  // texto ('convite2'). O segundo encerra. O convite da aba Família fica sempre. Saiu o cartão da semana.
  if (!creator || st.members.length >= 2 || done.includes('convite')) return null;
  const adiou = bvAdiou();
  if (!adiou) return 'convite';
  return startOfDay(Date.now()) >= addDays(startOfDay(adiou), 3) ? 'convite2' : null;
}
// O redesenho de 30 em 30 s só troca o cartão que mudou, para não apagar o que a pessoa digitou nele.
const bvHtml = {};
const bvPaint = (id, h) => { if (bvHtml[id] === h) return false; bvHtml[id] = $(id).innerHTML = h; return true; };
function renderBv() {
  const k = bvCard(), b = st.baby;
  const x = `<button class="x" data-bv="${k}" aria-label="Fechar">×</button>`;
  const go = (label, no) => `<div class="btns"><button class="save" data-bvgo="${k}">${label}</button>${no ? `<button class="link" data-bv="${k}">${no}</button>` : ''}</div>`;
  const card = h => `<div class="card bv">${h}</div>`;
  const nome = b ? esc(b.name) : '';
  // Item 30 (prévia aprovada em 07/11): o primeiro registro já sai do cartão, com a última mamada. Desde o
  // onboarding novo (13/11), no jeito que a família escolheu: peito com o lado, mamadeira com os ml, e nos
  // dois "Como foi". Sem resposta (antes do 024), como antes: o peito.
  if (!bvTimeV) bvTimeV = hm(Date.now()); // item 70: no iPhone o campo vazio não mostra nada; começa na hora de agora
  const fd = b?.feeding, src = fd === 'bottle' ? 'bottle' : fd === 'both' ? bvSrc : 'breast';
  const top = k === 'ola' ? card(x + `<div class="bvtop">${CAPI}<h3>Tudo pronto para ${artigo(b, 'a ', 'o ', '')}${nome}</h3></div>`
      + '<p>Quando foi a última mamada?</p>'
      + `<div class="bvrow"><div><div class="lbl">Horário</div><input class="field bvtime" type="time" id="bvTime" value="${esc(bvTimeV)}" aria-label="Horário da última mamada"></div>`
      + (src === 'bottle' ? `<div><div class="lbl">ml</div><input class="field bvml" id="bvMl" inputmode="numeric" maxlength="4" value="${esc(bvMlV)}" aria-label="Mililitros"></div>` : '') + '</div>'
      + (fd === 'both' ? '<div><div class="lbl">Como foi</div><div class="seg bvside k-feed">'
        + ['breast', 'bottle'].map(v => `<button class="opt${src === v ? ' on' : ''}" data-bvsrc="${v}" aria-pressed="${src === v}">${v === 'breast' ? 'Peito' : 'Mamadeira'}</button>`).join('') + '</div></div>' : '')
      + (src === 'breast' ? '<div><div class="lbl">Peito</div><div class="seg bvside k-feed">'
        + '<button class="opt" data-bvside="left" aria-pressed="false">Esquerdo</button><button class="opt" data-bvside="right" aria-pressed="false">Direito</button></div></div>' : '')
      + '<p class="err" id="bvErr" hidden></p>'
      + '<div class="btns"><button class="save" data-bvfeed="1">Anotar mamada</button><button class="link" data-bv="ola">Pular</button></div>')
    : k === 'entrou' ? card(`<div class="bvtop">${CAPI}<h3>Você entrou na ${esc(famName(st.family.name))}</h3></div>`
      + '<p>O que alguém anota aparece para todos.</p>' + go('Entendi'))
    : k ? '' : (noite82Card() || (mamadeiraPede(st.baby) ? '' : avisoCard()));
  if (!k) { mamadeiraPopup(); semanaPopup(); opiniaoPopup(); }
  if (bvPaint('bvTop', top) && k === 'ola') bvSide = null;
  bvPaint('bvEnd', k === 'convite' ? card(x + '<h3>Primeiro registro anotado</h3><p>O Soneca fica melhor com quem cuida junto: quem você convidar vê e anota na mesma linha do tempo.</p>' + go('Convidar alguém', 'Agora não'))
    : k === 'convite2' ? card(x + '<h3>Alguém mais cuida junto?</h3><p>Quem você convidar vê e anota na mesma linha do tempo. Se preferir depois, o convite fica na aba Time&nbsp;&amp;&nbsp;Tarefas.</p>' + go('Convidar alguém', 'Agora não'))
    : conviteMostrar(k) ? convite35Html(b.name) : '');
}
// Item 35 (prévia aprovada em 22/11: https://claude.ai/artifact/X9yccQXyZncFKHYaFPUf4z): convite à família para
// quem tem 1 membro e registros em 3 dias. Regra, textos e o que fica guardado: convite35.js. Um cartão por vez:
// com algum cartão de boas-vindas ou o convite do 56 na tela (k), este espera. Sem SQL.
const conviteGuardado = () => convite35Ler(lsGet(convite35Key(st.family.id)));
function conviteMostrar(k) {
  if (!st.baby || !st.family) return false;
  // Entrou o 2º membro: some de vez, mesmo que ele saia depois.
  if (st.members.length >= 2) { if (conviteGuardado().n < 2) lsSet(convite35Key(st.family.id), JSON.stringify(convite35Encerrado())); return false; }
  return convite35Mostrar({ membros: st.members.length, tempos: [...st.entries.values()].map(e => e.t), guardado: conviteGuardado(), agora: Date.now(), outroCartao: !!k });
}
$('paneHome').addEventListener('click', e => {
  const b = e.target.closest('[data-cv]'); if (!b) return;
  // "Convidar" abre o convite que já existe, em Família › Membros; "Agora não" e × contam um fechamento.
  if (b.dataset.cv === 'go') return goTab('family', 'famMembers');
  lsSet(convite35Key(st.family.id), JSON.stringify(convite35Fechar(conviteGuardado(), Date.now())));
  render();
});
// A última mamada do cartão "Tudo pronto": horário de hoje (ou de ontem, se ainda não chegou) e o peito, se marcado.
let bvSide = null, bvSrc = 'breast', bvTimeV = '', bvMlV = '';
$('paneHome').addEventListener('click', async e => {
  const c = e.target.closest('[data-bvsrc]');
  if (c) {
    bvSrc = c.dataset.bvsrc; bvTimeV = $('bvTime')?.value || ''; bvMlV = $('bvMl')?.value || '';
    bvSide = null; return renderBv();
  }
  const s = e.target.closest('[data-bvside]');
  if (s) {
    bvSide = bvSide === s.dataset.bvside ? null : s.dataset.bvside;
    for (const o of $('bvTop').querySelectorAll('[data-bvside]')) { const on = o.dataset.bvside === bvSide; o.classList.toggle('on', on); o.setAttribute('aria-pressed', on); }
    return;
  }
  const f = e.target.closest('[data-bvfeed]');
  if (f) {
    const v = $('bvTime').value, err = $('bvErr');
    if (!/^\d\d:\d\d$/.test(v)) { err.textContent = 'Informe o horário da última mamada.'; err.hidden = false; return $('bvTime').focus(); }
    const now = Date.now(), d0 = startOfDay(now);
    let t = atTime(d0, v); if (t > now) t = atTime(addDays(d0, -1), v);
    const fd = st.baby.feeding, src = fd === 'bottle' ? 'bottle' : fd === 'both' ? bvSrc : bvSide || fd ? 'breast' : null;
    const ml = src === 'bottle' ? +($('bvMl')?.value || '').replace(/\D/g, '') : null;
    if (src === 'bottle' && !(ml > 0)) { err.textContent = 'Informe quantos ml.'; err.hidden = false; return $('bvMl').focus(); }
    if (ml > 1000) { err.textContent = 'No máximo 1000 ml.'; err.hidden = false; return $('bvMl').focus(); }
    busy(f, true);
    const ok = await addEntry({ kind: 'feed', t, src, side: src === 'breast' ? bvSide : null, ml });
    busy(f, false);
    if (ok) { bvSkip('ola'); toast('Salvo às ' + hm(t)); }
    return;
  }
}, true);
$('paneHome').addEventListener('click', e => {
  const b = e.target.closest('[data-bv],[data-bvgo]'); if (!b) return;
  const k = b.dataset.bv || b.dataset.bvgo;
  // Primeiro "Agora não" (ou ×) do convite: só adia. Convidar, ou dispensar a volta, encerra o convite.
  if (k === 'convite' && !b.dataset.bvgo) lsSet(bvKey() + '-convite', String(Date.now()));
  else bvSkip(k === 'convite2' ? 'convite' : k);
  if (!b.dataset.bvgo || k === 'entrou') return render();
  if (k === 'convite' || k === 'convite2') return goTab('family', 'famMembers');
});

/* ---------- Aviso: programe um remédio ou uma tarefa (item 83, prévia aprovada em 19/11) ---------- */
// Cartão na tela Hoje, abaixo de boas-vindas, versão nova e novidades; um por abertura do app, sem capivara.
// A regra (marco zero = bebê mais antigo, 3 h de espera, dias 0/3/5 e 1/4/6, nada depois do dia 6) está em
// aviso83.js. Remédio e tarefa valem para a família toda; st.meds e st.routines só têm o bebê aberto, por isso
// a família é conferida uma vez ao abrir (avisoLoad). "Agora não" e o que já foi mostrado ficam neste celular
// (cad-aviso83-<família>-<tipo>: os dias do calendário já usados). Sem SQL.
const avFam = { fid: null, ok: false, remedio: false, tarefa: false };   // o que a família já tem
let avSess = null, avDesde = 0, avFim = false;                            // o cartão desta abertura; fim = já foi dispensado
async function avisoLoad() {
  const fid = st.family?.id, ids = st.babies.map(b => b.id);
  Object.assign(avFam, { fid, ok: false, remedio: false, tarefa: false });
  avSess = null; avFim = false; avDesde = Date.now();
  if (!fid || !ids.length) return;
  try {
    const [m, r] = await Promise.all([
      sb.from('medicines').select('start_date,days').in('baby_id', ids).is('stopped_at', null).limit(200),
      sb.from('routines').select('id').in('baby_id', ids).is('stopped_at', null).limit(1)]);
    if (m.error || r.error || st.family?.id !== fid) return;
    const t0 = startOfDay(Date.now());
    avFam.remedio = m.data.some(x => medEnd(x) > t0); avFam.tarefa = r.data.length > 0; avFam.ok = true;
    render();
  } catch {}
}
const avVistos = (fid, tipo) => { try { return JSON.parse(lsGet(avisoKey(fid, tipo))) || []; } catch { return []; } };
const avFalta = () => ({
  remedio: !avFam.remedio && !st.meds.some(m => medEnd(m) > startOfDay(Date.now())),
  tarefa: !avFam.tarefa && !st.routines.length });
function avisoCard() {
  const fid = st.family?.id;
  if (!fid || avFam.fid !== fid || !avFam.ok || avFim) return '';
  const falta = avFalta();
  if (avSess && !falta[avSess]) avSess = null;
  if (!avSess) {
    // Só na abertura, na tela Hoje, sem outra janela aberta; no app espera um pouco a versão nova e as novidades.
    if (st.tab !== 'home' || S || !$('ask').hidden || !$('sheet').hidden || !$('rpView').hidden || $('scrMain').hidden) return '';
    const espera = (NATIVE ? 4000 : 0) - (Date.now() - avDesde);
    if (espera > 0) { setTimeout(render, espera + 50); return ''; }
    const me = st.members.find(m => m.user_id === st.user.id);
    const vistos = { tarefa: avVistos(fid, 'tarefa'), remedio: avVistos(fid, 'remedio') };
    const e = avisoEscolher({ marco: avisoMarco(st.babies), entrada: me ? Date.parse(me.joined_at) : NaN, agora: Date.now(), falta, vistos });
    if (!e) { avFim = true; return ''; }
    for (const t in e.consumir) lsSet(avisoKey(fid, t), JSON.stringify([...new Set([...vistos[t], ...e.consumir[t]])]));
    avSess = e.tipo;
  }
  return avisoHtml(avSess);
}
$('paneHome').addEventListener('click', e => {
  const b = e.target.closest('[data-av]'); if (!b) return;
  const tipo = avSess; avSess = null; avFim = true;
  render();
  if (b.dataset.av === 'go') { if (tipo === 'remedio') medForm(null); else pickSheet(); }
});

/* ---------- Popup: o que vai na mamadeira (item 98; texto aprovado pelo Patrick em 29/11) ---------- */
// Para quem usa mamadeira (marcou no onboarding ou já anotou uma) e ainda não escolheu o padrão do bebê aberto.
// Aparece no meio da tela, uma vez por abertura do app, no Diário. Tocar numa opção já salva no bebê, para a
// família toda. O × esconde para sempre neste celular; fora da janela ou no voltar, fica para a próxima abertura.
const bmKey = b => 'cad-mamadeira98-' + b.id;
const usaMamadeira = b => b.feeding === 'bottle' || b.feeding === 'both' || [...st.entries.values()].some(e => e.src === 'bottle');
const mamadeiraPede = b => !!b && !b.bottle_milk && !lsGet(bmKey(b)) && usaMamadeira(b);
const BM_OPTS = [['breast_milk', 'Leite materno'], ['formula', 'Fórmula'], ['both', 'Leite + Fórmula']];
const bmVisto = new Set();   // bebês que já viram o popup nesta abertura
let bmPronto = false, bmTimer = 0, bmBusy = false;
const bmLivre = () => st.tab === 'home' && !S && $('ask').hidden && $('sheet').hidden && $('rpView').hidden && !$('scrMain').hidden;
function bmDraw(b) {
  $('ask').innerHTML = '<div class="cbox bm98" role="dialog" aria-modal="true" aria-labelledby="bmT"><button class="x" data-bm="x" aria-label="Fechar">×</button>'
    + '<div class="bmtop"><h3 id="bmT">Novidade no Soneca!</h3><button class="tri" data-bm="i" aria-label="Por que perguntamos isso?">i</button></div>'
    + '<p>Agora você pode escolher o que vai na mamadeira.</p>'
    + '<div class="bmpick k-feed" role="group" aria-label="O que vai na mamadeira">' + BM_OPTS.map(([v, n]) => `<button class="opt" data-bm="${v}"><span class="sgi">${n}</span></button>`).join('') + '</div>'
    + `<button class="link" data-bm="go">Abrir o perfil ${esc(deName(b))}</button></div>`;
  $('ask').hidden = false;
}
function mamadeiraPopup() {
  const b = st.baby;
  if (novSegura() || !mamadeiraPede(b) || bmVisto.has(b.id) || !bmLivre()) return;
  // Espera um pouco para a versão nova, as novidades e a folha da troca de idade abrirem antes.
  if (!bmPronto) { bmTimer ||= setTimeout(() => { bmPronto = true; render(); }, NATIVE ? 4000 : 1500); return; }
  bmVisto.add(b.id); bmDraw(b);
}
function bmInfo() {
  $('ask').innerHTML = '<div class="cbox finfo" role="dialog" aria-modal="true" aria-labelledby="bmiT"><h3 id="bmiT">Por que perguntamos isso?</h3>'
    + '<p>Para o Soneca ficar do jeito da sua família! Cada mamadeira nova já começa com a sua escolha. Em Leite + Fórmula, ela começa em Leite materno.</p>'
    + '<button class="save" data-bm="back">Entendi</button></div>';
  $('ask').querySelector('.save').focus();
}
$('ask').addEventListener('click', async e => {
  const btn = e.target.closest('[data-bm]'), b = st.baby; if (!btn || !b || bmBusy) return;
  const v = btn.dataset.bm;
  if (v === 'i') return bmInfo();
  if (v === 'back') return bmDraw(b);
  if (v === 'go') { closeAsk(); return babySheet(b); }
  if (v === 'x') { lsSet(bmKey(b), '1'); closeAsk(); return render(); }
  bmBusy = true; btn.classList.add('on');
  const conf = startConfirm(btn);
  const { data, error } = await sb.from('babies').update({ bottle_milk: v }).eq('id', b.id).select('*').single();
  if (error || !data) { bmBusy = false; stopConfirm(btn, conf); btn.classList.remove('on'); return toast('Não foi possível salvar. Confira a conexão e tente de novo.'); }
  await conf?.done;
  bmBusy = false; Object.assign(b, data); if (btn.isConnected) closeAsk(); render();
});

/* ---------- Semana do bebê (item 156; textos aprovados pelo Patrick em 10/12) ---------- */
// No Diário, sem outra janela aberta, uma vez por semana em cada celular. Regra e imagem em semana.js.
let semPronto = false, semTimer = 0;
// No app, o menu de compartilhar é o do aparelho (o WebView do Android não manda arquivos): a imagem é
// gravada no cache e o menu recebe o endereço dela. No navegador, o compartilhar do próprio navegador.
const sharePlugin = NATIVE ? window.Capacitor.registerPlugin('Share') : null;
const filePlugin = NATIVE ? window.Capacitor.registerPlugin('Filesystem') : null;
async function semArquivo(d, hide) {
  const f = await weekFile(d, hide);
  if (!NATIVE) return () => navigator.share({ files: [f] });
  const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
  const { uri } = await filePlugin.writeFile({ path: hide ? 'soneca-semana-bebe.png' : 'soneca-semana.png', data, directory: 'CACHE' });
  return () => sharePlugin.share({ files: [uri] });
}
function semanaPopup() {
  const b = st.baby;
  if (novSegura() || !b || st.entriesFor !== b.id || startOfDay(st.entriesAt) !== startOfDay(Date.now()) || !bmLivre() || !$('pop').hidden || mamadeiraPede(b)) return;
  const evs = sortedEntries(), { out, open } = sleepIntervals(evs);
  const d = weekData({ evs, sleep: { out, open }, now: Date.now(), baby: b, name: firstName });
  if (!d || (lsGet(semanaKey(b.id)) || '') >= d.key) return;
  // Espera a versão nova, as novidades e a troca de idade abrirem antes.
  if (!semPronto) { semTimer ||= setTimeout(() => { semPronto = true; render(); }, NATIVE ? 4200 : 1700); return; }
  lsSet(semanaKey(b.id), d.key);
  const share = NATIVE || canShareImage();
  askYes = null; $('ask').innerHTML = weekPopHtml(d, share); $('ask').hidden = false; $('ask').querySelector('.cbox').focus();
  if (!share) return;
  const hide = $('semHide'), btn = $('ask').querySelector('[data-sem="share"]');
  let manda = null;
  const prepara = () => { manda = null; const h = hide.checked; semArquivo(d, h).then(f => { if (hide.checked === h) manda = f; }).catch(() => {}); };
  hide.onchange = prepara; prepara();
  btn.onclick = () => { manda?.().catch(() => {}); };
}

/* ---------- Popup do criador (item 105; textos aprovados pelo Patrick em 09/12) ---------- */
// No Diário, sem outra janela aberta e sem nenhuma outra antes nesta abertura. A pergunta da janela de sono
// só vai para quem já a viu. Regra e textos em opiniao.js.
let opPronto = false, opTimer = 0, opJanela = null, opBusy = false;
const viuJanela = () => st.babies.some(b => winSeen(b)) || (st.track !== false && !!winOf(st.baby, sleepIntervals(sortedEntries()).out, Date.now()).ref);
function opiniaoPopup() {
  if (novSegura() || askUsada || bmVisto.size || !st.user || !st.baby || mamadeiraPede(st.baby) || st.entriesFor !== st.baby.id || !bmLivre() || !$('pop').hidden) return;
  const key = opiniaoKey(st.user.id), guardado = opiniaoLer(lsGet(key));
  if (!opiniaoMostrar({ tempos: [...st.entries.values()].map(e => e.t), guardado, agora: Date.now() })) return;
  // Espera a versão nova, as novidades e a troca de idade abrirem antes.
  if (!opPronto) { opTimer ||= setTimeout(() => { opPronto = true; render(); }, NATIVE ? 4500 : 2000); return; }
  lsSet(key, JSON.stringify(opiniaoVista(guardado, Date.now())));
  opJanela = null; opBusy = false;
  $('ask').innerHTML = opiniaoHtml(viuJanela());
  $('ask').hidden = false; $('ask').querySelector('.cbox').focus();   // sem foco no campo: o teclado não sobe sozinho
}
const opPode = () => { const b = $('ask').querySelector('[data-op="send"]'); if (b) b.disabled = opBusy || !(opJanela || $('opText').value.trim()); };
$('ask').addEventListener('input', e => { if (e.target.id === 'opText') opPode(); });
$('ask').addEventListener('click', async e => {
  const btn = e.target.closest('[data-op]'); if (!btn || opBusy) return;
  const v = btn.dataset.op;
  if (v === 'no') return closeAsk();
  if (v !== 'send') {
    opJanela = opJanela === v ? null : v;
    for (const o of $('ask').querySelectorAll('.oppick .opt')) { const on = o.dataset.op === opJanela; o.classList.toggle('on', on); o.setAttribute('aria-pressed', on); }
    return opPode();
  }
  const message = $('opText').value.trim().slice(0, OPINIAO_MAX) || null;
  // O botão diz "Obrigado" no lugar do check, e fica um instante a mais para dar tempo de ler.
  opBusy = true; busy(btn, true); const conf = confirmSave(btn, `<span>${OPINIAO_TEXTO.obrigado}</span>`);
  const { error } = await sb.from('feedback').insert({ family_id: st.family.id, kind: 'popup', window_answer: opJanela, message, device: deviceText() });
  if (error) { opBusy = false; stopConfirm(btn, conf); opPode(); return toast('Não foi possível enviar. Confira a conexão e tente de novo.'); }
  if (!conf) btn.querySelector('.sgi').textContent = OPINIAO_TEXTO.obrigado;   // sem animação (movimento reduzido)
  await conf?.done; await new Promise(r => setTimeout(r, 700));
  opBusy = false; if (btn.isConnected && $('ask').contains(btn)) closeAsk();
});

/* ---------- Cartão da rotina da noite (item 82, prévia aprovada em 22/11) ---------- */
// Na tela Hoje, a partir de 1 h antes de a noite do bebê começar (noite.js) até o começo dela, e só com o
// bebê acordado (item 95). O × anota as tarefas marcadas e dispensa só por hoje, neste celular (cad-noite82-dia); a família liga e desliga
// em "Lembrar de começar a rotina da noite?" (item 102, supabase/030). Item 122: um passo fixo de ambiente
// (registro 'care' com esse nome) mais as tarefas com "Incluir na rotina da noite" (routines.night,
// supabase/035). Item 104: só contam com todos. Até lá, as marcas ficam neste celular; no último, os que faltam
// são gravados juntos, e o Diário mostra todos numa linha só.
const N82_DIA = 'cad-noite82-dia';
const N82_CALM = 'Deixar o ambiente calmo: menos luz, barulho e estímulos';
// Os 3 passos de ambiente de antes do 122: valem pelo passo fixo (app antigo na família e dias antigos).
const N82_OLD = ['Levar o bebê para um ambiente com menos estímulos', 'Diminuir as luzes', 'Fazer menos barulho'];
const n82Steps = () => [['care', N82_CALM], ...st.routines.filter(r => r.night).map(r => [r.kind, taskName(r)])];
// Uma tarefa da família conta se foi marcada pelo cartão (observação N82_NOTA; 'care' leva o nome) ou anotada
// a partir de 2 h antes da noite, para a da manhã não contar. A mesma folga na linha do Diário.
const N82_FOLGA = 2 * HOUR, N82_NOTA = 'Rotina da noite';
const n82Marked = e => (e.note || '').trim() === N82_NOTA;
const n82Note = e => (e.note || '').trim().toLowerCase();
const n82Is = (e, k, nome) => e.kind === k && (k !== 'care' || n82Note(e) === nome.toLowerCase());
function n82Done(k, nome) {
  const d0 = startOfDay(Date.now()), ini = d0 + nightNow(st.baby).start * HOUR - N82_FOLGA;
  // A tarefa avulsa não conta na rotina da noite (03/12), como não conta na rotina de tarefas.
  const today = sortedEntries().filter(e => e.t >= d0 && !e.loose), has =n => today.some(e => n82Is(e, 'care', n));
  if (nome === N82_CALM) return has(N82_CALM) || N82_OLD.every(has);
  return today.some(e => n82Is(e, k, nome) && ((k !== 'care' && n82Marked(e)) || e.t >= ini));
}
// Até o último passo ou o ×, as marcas ficam só neste celular (só as de hoje).
const N82_MARCAS = 'cad-noite82-marcas';
const n82Key = () => localDate(Date.now()) + '|' + st.baby.id;
const n82Pend = () => { try { const v = JSON.parse(lsGet(N82_MARCAS)); return v.k === n82Key() ? v.l : []; } catch { return []; } };
const n82SetPend = l => lsSet(N82_MARCAS, JSON.stringify({ k: n82Key(), l, t: Date.now() }));
// Hora do último toque nas marcas de hoje (item 145): no início manual, depois da hora da noite, é com ela que as
// marcas pendentes são gravadas, não com o horário do começo da noite.
const n82LastTap = () => { try { const v = JSON.parse(lsGet(N82_MARCAS)); return v.k === n82Key() && v.l.length ? v.t || 0 : 0; } catch { return 0; } };
// Item 145 (prévia v08, aprovada em 07/12): "Iniciar rotina da noite" em Tarefas traz o cartão a qualquer hora, neste
// celular, só por hoje. Passa na frente da janela de 1 h, do × do dia, do bebê dormindo e do aviso desligado no Perfil.
const N82_FORCA = 'cad-noite82-forca';
const n82Forced = () => lsGet(N82_FORCA) === localDate(Date.now());
let n82Busy = false;   // gravando ou fechando: o cartão não aceita toque
// Item 200: o check de um passo não trava os outros. Aqui ficam os passos com a animação rodando (só o próprio
// passo ignora o toque, para o toque duplo não desmarcar). Enquanto houver um, o cartão não é redesenhado.
const n82Anim = new Set();
// No Diário, os passos do dia viram uma linha só (os registros continuam separados no banco).
const N82_TIT = 'Rotina da noite iniciada';
// O passo fixo só é gravado pelo cartão com tudo marcado: se está no dia, a rotina começou. A linha junta ele,
// o que foi gravado no mesmo instante e as tarefas da rotina feitas até 2 h antes. Assim, mudar a rotina depois
// não desfaz a linha dos dias anteriores.
function n82Group(day) {
  const calm = day.filter(e => n82Is(e, 'care', N82_CALM)).sort((a, b) => b.t - a.t)[0];
  if (!calm) return n82GroupOld(day);
  const out = day.filter(e => e.t === calm.t && (e === calm || e.kind === 'care' || n82Marked(e)));
  for (const [k, nome] of n82Steps().slice(1)) {
    if (out.some(e => n82Is(e, k, nome))) continue;
    const e = day.filter(e => !e.loose && n82Is(e, k, nome) && e.t <= calm.t && calm.t - e.t <= N82_FOLGA).sort((a, b) => b.t - a.t)[0];
    if (e) out.push(e);
  }
  return out.sort((a, b) => a.t - b.t);
}
// Dias de antes do 122: os 3 passos de ambiente e o banho.
function n82GroupOld(day) {
  const care = day.filter(e => e.kind === 'care' && N82_OLD.some(n => n.toLowerCase() === n82Note(e)));
  if (new Set(care.map(n82Note)).size < N82_OLD.length) return [];
  // Um banho só: o marcado pelo cartão ou, sem ele, o mais perto dos outros passos.
  const far = e => Math.min(...care.map(c => Math.abs(c.t - e.t)));
  const bath = day.filter(e => e.kind === 'bath' && (n82Marked(e) || far(e) <= N82_FOLGA)).sort((a, b) => n82Marked(b) - n82Marked(a) || far(a) - far(b))[0];
  return bath ? [...care, bath].sort((a, b) => a.t - b.t) : [];
}
const n82Name = e => e.kind === 'care' ? e.note : TASK_NAME[e.kind];
const n82Row = l => `<button class="row" data-n82day="${startOfDay(l[0].t)}"><span class="h">${hm(l[l.length - 1].t)}</span><span class="d k-sleep">${ICON.sleep}</span><span><span class="l">${N82_TIT}</span></span></button>`;
function n82Sheet(d0) { S = { mode: 'n82', d0 }; drawN82(); $('sheet').scrollTop = 0; }
function drawN82() {
  const l = n82Group(sortedEntries().filter(e => e.t >= S.d0 && e.t < addDays(S.d0, 1)));
  openPanel(`<div class="grab"></div><div class="shead"><div class="htitle"><span class="d k-sleep">${ICON.sleep}</span><h3>Rotina da noite<small>${esc(dayTitle(S.d0))}</small></h3></div><button class="x" data-act="close" aria-label="Fechar">×</button></div>`
    + '<div class="tl">' + l.map(e => `<button class="row" data-act="histRow" data-val="${esc(e.id)}"><span class="h">${hm(e.t)}</span><span class="d k-${e.kind}">${ICON[e.kind]}</span><span><span class="l">${esc(n82Name(e))}</span><span class="s">${esc(byText(e))}</span></span></button>`).join('') + '</div>');
}
function n82Started() {
  $('ask').innerHTML = `<div class="cbox n82pop" role="status"><span class="n82moon">${ICON.sleep}</span><h3>${N82_TIT}</h3></div>`;
  $('ask').hidden = false;
  if (!reduceMotion()) $('ask').querySelector('.n82moon').animate([{ transform: 'rotate(-120deg) scale(.4)', opacity: 0 }, { offset: .65, transform: 'rotate(0deg) scale(1.2)', opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: M_EASE, fill: 'both' });
  setTimeout(() => { if ($('ask').querySelector('.n82pop')) closeAsk(); }, 1800);
}
// Grava de uma vez os passos que faltam, todos no mesmo horário. Se um falhar, desfaz os outros.
async function n82Save() {
  const t = Date.now(), saved = [];
  for (const [k, n] of n82Steps().filter(([k, n]) => !n82Done(k, n))) {
    const row = await addEntry({ kind: k, t, note: k === 'care' ? n : N82_NOTA });
    if (!row) { for (const id of saved) await deleteEntry(id); return false; }
    saved.push(row.id);
  }
  return true;
}
const n82Full = marks => n82Steps().every(([k, n]) => n82Done(k, n) || marks.includes(n));
// O último passo pode vir de fora do cartão (o banho marcado em Tarefas, ou por outra pessoa): a rotina fecha
// sozinha. Se a gravação falhar, espera o próximo toque no cartão.
let n82Stuck = false;
async function n82Auto() {
  const marks = n82Pend();
  if (n82Busy || n82Stuck || !marks.length || !n82Full(marks)) return;
  if (n82Steps().every(([k, n]) => n82Done(k, n))) { n82SetPend([]); return render(); }
  n82Busy = true;
  let ok = false;
  try { ok = await n82Save(); } finally { n82Busy = false; }
  if (!ok) { n82Stuck = true; return render(); }
  n82SetPend([]); buzz(); render(); n82Started();
}
// Se o cartão está na hora de aparecer (os cartões de boas-vindas passam na frente dele).
function n82Visible() {
  const b = st.baby, now = Date.now();
  if (!b || bvCard()) return false;
  if (n82Forced()) return true;
  if (st.nightCard === false || lsGet(N82_DIA) === localDate(now)) return false;
  const ini = startOfDay(now) + nightNow(b).start * HOUR;
  if (now < ini - HOUR || now >= ini) return false;
  // Item 95 (25/11): com o bebê dormindo, o cartão espera ele acordar, para a tela não ficar poluída.
  return liveOpen(sleepIntervals(sortedEntries()).open, now) === null;
}
function noite82Card() {
  if (n82Busy || n82Anim.size) return bvHtml.bvTop || '';   // um botão está confirmando: o cartão espera
  const b = st.baby, now = Date.now();
  if (b && n82Pend().length && !n82Forced()) { const ini = startOfDay(now) + nightNow(b).start * HOUR; if (now >= ini) setTimeout(n82Night, 0, ini); }
  if (!n82Visible()) return '';
  // Item 123: com tudo feito, o cartão sai. As marcas que sobraram saem junto, para o n82Auto não regravar um passo apagado depois.
  if (n82Steps().every(([k, n]) => n82Done(k, n))) { if (n82Pend().length) n82SetPend([]); return ''; }
  const nome = (b.name || '').trim() ? deName(b) : 'do bebê';
  if (n82Pend().length && n82Full(n82Pend())) setTimeout(n82Auto);
  return `<section class="card bv n82" aria-labelledby="n82T"><button class="x" data-n82="x" aria-label="Fechar">×</button>`
    + `<div class="bvtop">${CAPI}<h3 id="n82T">Hora de começar a rotina de sono ${esc(nome)}</h3></div>`
    + '<p>Essa rotina, repetida todas as noites, pode ajudar o bebê a dormir melhor.</p>'
    + '<div class="n82g">' + n82Steps().map(([k, n]) => { const on = n82Done(k, n) || n82Pend().includes(n);
        return `<button class="n82t${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-n82="${esc(k + '|' + n)}"><span class="sgi"><span class="n82b">${on ? CHECK : ''}</span><span>${esc(n)}</span></span></button>`; }).join('') + '</div>'
    + '<button class="lnk n82add" data-n82="build">+ Montar minha rotina</button></section>';
}
// Quando o cartão sai de vez (o × ou o começo da noite), as tarefas marcadas nele são anotadas, para não
// voltarem como pendentes (02/12). O passo de ambiente não é gravado: sozinho, ele diria no Diário que a rotina
// começou. Falso se alguma gravação falhar.
const n82Loaded = () => st.entriesFor === st.baby.id && st.routinesFor === st.baby.id;
async function n82Record(t) {
  const pend = n82Pend();
  // Sem os registros e as tarefas carregados, gravar perderia (ou repetiria) as marcas: ficam para depois.
  if (pend.length && !n82Loaded()) { toast('Não foi possível salvar. Confira a conexão.'); return false; }
  for (const [k, n] of n82Steps().slice(1).filter(([k, n]) => pend.includes(n) && !n82Done(k, n)))
    if (!await addEntry({ kind: k, t, note: k === 'care' ? n : N82_NOTA })) return false;
  n82SetPend([]);
  return true;
}
async function n82Close() {
  if (n82Busy) return;
  n82Busy = true;
  // Início manual (item 145): as marcas levam a hora do último toque, não a do × (que pode vir horas depois).
  const forca = n82Forced(), t = forca ? n82LastTap() || Date.now() : Date.now();
  try { if (await n82Record(t)) { n82Anim.clear(); lsSet(N82_DIA, localDate(Date.now())); if (forca) lsSet(N82_FORCA, ''); } }   // o × não espera o check de um passo
  finally { n82Busy = false; render(); }
}
// A noite começou: anota com o horário de um minuto antes, quando o cartão ainda estava na tela.
async function n82Night(ini) {
  if (n82Busy || n82Stuck || !n82Pend().length || !n82Loaded()) return;
  n82Busy = true;
  let ok = false;
  try { ok = await n82Record(ini - MIN); } finally { n82Busy = false; }
  if (!ok) n82Stuck = true;
  render();
}
// Muda só o quadradinho do passo, sem redesenhar o cartão (que cortaria a animação dos outros).
function n82Paint(btn, on) {
  btn.classList.toggle('on', on); btn.setAttribute('aria-checked', on); btn.querySelector('.n82b').innerHTML = on ? CHECK : '';
}
// Redesenha quando nada mais está animando. Esquece o último desenho: os quadradinhos foram mudados por fora dele.
function n82Redraw() {
  if (!n82Busy && !n82Anim.size) delete bvHtml.bvTop;
  render();
}
$('paneHome').addEventListener('click', async e => {
  const b = e.target.closest('[data-n82]'); if (!b) return;
  if (b.dataset.n82 === 'x') return n82Close();
  if (b.dataset.n82 === 'build') return nightRoutine('card');
  const [k, ...n] = b.dataset.n82.split('|'), nome = n.join('|'), pend = n82Pend();
  if (n82Busy || n82Anim.has(nome) || n82Done(k, nome)) return;
  // A pomada pede quais foram passadas, como em "Hora da tarefa".
  if (k === 'ointment') { const r = st.routines.find(x => x.kind === k); return r && taskScreen(r, 'home'); }
  n82Stuck = false;
  if (pend.includes(nome)) { n82SetPend(pend.filter(x => x !== nome)); n82Paint(b, false); return n82Redraw(); }
  const marks = [...pend, nome], full = n82Full(marks);
  n82Anim.add(nome);
  // A marca fica guardada no toque. A do último passo só depois de gravar: se falhar, ele volta desmarcado.
  if (full) n82Busy = true; else n82SetPend(marks);
  const conf = startConfirm(b);
  if (!conf) n82Paint(b, true);   // movimento reduzido: o check aparece na hora
  const anim = conf ? conf.done : wait(500);
  let ok = true;
  try {
    if (full) { ok = await n82Save(); if (ok) n82SetPend([]); }
    if (ok) await anim;   // falhou: o check sai na hora
  } finally { n82Anim.delete(nome); if (full) n82Busy = false; }
  stopConfirm(b, conf);
  n82Paint(b, ok && (n82Pend().includes(nome) || n82Done(k, nome)));
  if (!ok) n82Stuck = true;
  n82Redraw();
  if (full && ok) { buzz(); n82Started(); }
});

/* ---------- botões da tela inicial ---------- */
// Os botões ficam presos embaixo, em cima das abas, numa linha só (prévia aprovada em 06/11:
// https://claude.ai/artifact/K2FDN2JaaYbKBhc937hAHE): Mamada, Sono, Fralda, Ordenha (se a família ligou) e
// Outros. Outros abre, logo acima, uma linha com Remédio, Sintomas e Tarefas (os que a família ligou) e
// Anotação livre. Um toque anota; segurar abre os últimos 3 dias daquele registro.
// Item 127 (prévia aprovada em 13/12: https://claude.ai/artifact/YEYcDUKJpiVohT6WEbAx1Q): cada pessoa escolhe
// os quatro botões da barra, guardados na conta (profiles.home_buttons, supabase/043); o resto fica na caixa.
const BTN = {
  feed: ['Mamada', 'k-feed'], sleep: ['Sono', 'k-sleep'], ninar: ['Ninar', 'k-ninar'], diaper: ['Fralda', 'k-diaper'],
  med: ['Remédio', 'k-med'], symptom: ['Sintomas', 'k-symptom'], pump: ['Ordenha', 'k-pump'], care: ['Tarefas', 'k-care'],
  food: ['Comida', 'k-food'], other: ['Livre', 'k-other'],
};
// Todos os registros ligados para todas as famílias (Patrick, 07/11). Fica a função para os resumos e
// gráficos, que perguntam por ela; o que as versões antigas guardaram em family_settings não vale mais.
const isOn = () => true;
// O último sintoma de hoje, para o leitor de tela: "febre há 2h". Vômito conta como sintoma.
function symptomSub(last, now) {
  const e = last(['symptom', 'vomit']);
  if (!e || e.t < startOfDay(now)) return 'nada hoje';
  return (e.kind === 'vomit' ? 'vômito' : e.symptom === 'outro' ? 'outro' : (SYMPTOM[e.symptom] || 'sintoma').toLowerCase()) + ' ' + ago(e.t);
}
// Desde o onboarding novo (itens 40 e 61, 13/11), os botões seguem as respostas do bebê aberto: na mamadeira,
// sem Ordenha; com "Já come", existe o botão Comida. Nenhum registro some dos resumos.
const allKeys = () => ['feed', 'sleep', 'diaper', ...(isOn('pump') && st.baby?.feeding !== 'bottle' ? ['pump'] : []),
  ...(st.baby?.eats_food ? ['food'] : []), 'ninar', ...['med', 'symptom', 'care'].filter(isOn), 'other'];
// Sem nada escolhido: Mamada, Sono, Fralda e Ordenha; na mamadeira, Comida (se já come) ou Ninar.
const defaultKeys = () => ['feed', 'sleep', 'diaper',
  st.baby?.feeding !== 'bottle' ? 'pump' : st.baby?.eats_food ? 'food' : 'ninar'];
const barKeys = () => homeBar(st.profile?.home_buttons, allKeys(), defaultKeys());
const rowKeys = () => [...barKeys(), 'more'];
const popKeys = () => { const bar = barKeys(); return allKeys().filter(k => !bar.includes(k)); };
// Contador de pendências (item 113): doses e tarefas de hoje que passaram da hora e ninguém marcou nem pulou
// ("Hoje não" conta como pulada, só neste celular). Tarefa sem horário não conta. Sem nada, some.
const lateMeds = id => todayDoses().filter(d => d.state === 'late' && (!id || d.m.id === id)).length;
const lateTasks = id => st.routines.filter(r => r.schedule === 'fixed' && (!id || r.id === id))
  .reduce((n, r) => n + taskSlots(r).filter(x => x.due < Date.now() && !x.e && !isOff(x.id)).length, 0);
const pendingOf = k => k === 'med' ? lateMeds() : k === 'care' ? lateTasks() : k === 'more' ? popKeys().reduce((n, x) => n + (x === 'med' || x === 'care' ? pendingOf(x) : 0), 0) : 0;
const badge = n => n ? `<i class="bdg" aria-hidden="true">${n}</i>` : '';
const pendingText = n => !n ? '' : n === 1 ? ', 1 pendente' : `, ${n} pendentes`;
// Um botão de registro, igual na barra e na caixa. Na barra, `sub` é o "há quanto tempo" para o leitor de tela.
function keyBtn(k, sub = '', joined = '') {
  if (k === 'more') return `<button class="rb k-other" data-k="more" aria-haspopup="dialog" aria-expanded="false" aria-label="Outros${pendingText(pendingOf('more'))}">${ICON.other}<b>Outros</b>${badge(pendingOf('more'))}</button>`;
  const neck = joined ? '<span class="neck" aria-hidden="true"><i class="l"></i><i class="r"></i></span>' : '';
  if (k === 'food') return `<button class="rb k-food" data-k="food" aria-haspopup="dialog">${ICON.food}<b>Comida</b></button>`;
  if (k === 'other') return `<button class="rb k-other" data-k="other">${ICON.edit}<b>Livre</b></button>`;
  if (k === 'ninar') return `<button class="rb k-ninar" data-k="ninar" aria-label="Anotar ninar"><span class="sgi">${ICON.ninar}<b>Ninar</b></span></button>`;
  const hold = HIST[k] ? '. Segure para ver os últimos 3 dias' : '';
  return `<button class="rb ${BTN[k][1]}${joined}" data-k="${k}" aria-label="Anotar ${esc(ADD[k])}${sub ? ` (${esc(sub)})` : ''}${pendingText(pendingOf(k))}${hold}">${ICON[k]}<b>${BTN[k][0]}</b>${badge(pendingOf(k))}${neck}</button>`;
}
function renderGrid(last, open, now, joined) {
  if (drag) return;   // no meio de um arrasto a barra não é redesenhada: o botão sumiria debaixo do dedo
  // Há quanto tempo, só para o leitor de tela: na tela, a linha do tempo logo acima já mostra a hora.
  const sub = k => {
    const e = last([k === 'sleep' ? 'wake' : k]);
    if (k === 'sleep') return open !== null ? 'dormindo' : e ? 'acordou ' + ago(e.t) : 'sem registro';
    if (k === 'diaper') return e ? 'troca ' + ago(e.t) : 'sem registro';
    if (k === 'feed') { const t = ftGet(); if (t) return t.run ? 'mamando' : 'pausada'; }
    if (k === 'med') return medSub();
    if (k === 'symptom') return symptomSub(last, now);
    if (k === 'care') { const c = last(Object.keys(CARE)); return c ? (c.kind === 'care' ? 'outra tarefa' : c.kind === 'burp' ? (c.burp === 'put' ? 'pôs para arrotar' : 'arrotou') : CARE[c.kind].toLowerCase()) + ' ' + ago(c.t) : 'sem registro'; }
    return e ? ago(e.t) : 'sem registro';
  };
  $('grid').innerHTML = rowKeys().map((k, i) =>
    keyBtn(k, ['more', 'food', 'ninar', 'other'].includes(k) ? '' : sub(k), k === joined ? ` joined${i === 0 ? ' jl' : ''}` : '')).join('');
}
// Outros: a caixa com o que não está na barra, logo acima dela; um toque fora fecha.
function drawPop() {
  $('popIn').innerHTML = `<div class="ptop">${btnEdit ? '<span class="phint">Segure e arraste</span>' : ''}<button class="rb k-edit" data-k="edit" aria-pressed="${btnEdit}"><span class="sgi">${btnEdit ? CHECK : ICON.gear}<b>${btnEdit ? 'Pronto' : 'Editar'}</b></span></button></div>`
    + popKeys().map(k => keyBtn(k)).join('');
}
function openPop() {
  const bt = $('grid').querySelector('.rb').getBoundingClientRect();
  $('popIn').classList.remove('still');
  drawPop();
  $('pop').style.bottom = (window.innerHeight - bt.top + 12) + 'px';
  $('pop').hidden = $('popScrim').hidden = false;
  document.body.classList.add('pop-open');
  document.querySelector('#grid [data-k="more"]')?.setAttribute('aria-expanded', 'true');
}
function closePop() {
  if ($('pop').hidden) return false;
  dragStop(); setEdit(false);
  $('pop').hidden = $('popScrim').hidden = true;
  document.body.classList.remove('pop-open');
  document.querySelector('#grid [data-k="more"]')?.setAttribute('aria-expanded', 'false');
  return true;
}

/* ---------- editar os botões (item 127) ---------- */
// "Editar" faz os botões tremerem; segurar e arrastar um sobre outro troca os dois de lugar. Cada troca é
// guardada na hora (na ordem em que foi feita); "Pronto" confirma e fecha a caixa.
let btnEdit = false, barChanged = false, barSaving = Promise.resolve(), drag = null;
function setEdit(on) {
  btnEdit = on;
  if (on) barChanged = false;
  document.body.classList.toggle('btn-edit', on);
}
function saveBar(bar) {
  const p = st.profile; if (!p) return;
  const before = p.home_buttons ?? null;
  p.home_buttons = bar; barChanged = true;
  barSaving = barSaving.then(async () => {
    const { error } = await sb.from('profiles').update({ home_buttons: bar }).eq('id', p.id);
    if (!error || p.home_buttons !== bar) return;   // uma troca mais nova já vai gravar a barra inteira
    p.home_buttons = before;
    toast('Não foi possível salvar. Confira a conexão.');
    render(); if (!$('pop').hidden) drawPop();
  });
}
let editBusy = false;
async function editTap(btn) {
  if (editBusy) return;
  $('popIn').classList.add('still');   // redesenhar a caixa não repete a entrada dos botões
  if (!btnEdit) { setEdit(true); return drawPop(); }
  if (barChanged) {
    editBusy = true;
    const conf = confirmSave(btn, CHECK);
    await Promise.all([barSaving, conf?.done]);
    editBusy = false;
  }
  closePop();
}
// O arrasto é feito com os eventos de ponteiro, que valem para dedo e mouse (o arrastar-e-soltar do
// navegador não funciona com o toque no iPhone). O botão levanta depois de um instante parado ou assim
// que o dedo anda; a cópia dele segue o dedo, um pouco acima, para não ficar escondida.
function dragDown(e) {
  const b = e.target.closest('[data-k]');
  if (!btnEdit || drag || !e.isPrimary || !b || b.dataset.k === 'more' || b.dataset.k === 'edit') return;
  e.preventDefault();
  drag = { id: e.pointerId, k: b.dataset.k, el: b, x: e.clientX, y: e.clientY, ghost: null, over: null };
  drag.t = setTimeout(dragLift, 150);
}
function dragLift() {
  if (!drag || drag.ghost) return;
  clearTimeout(drag.t);
  const r = drag.el.getBoundingClientRect(), g = drag.el.cloneNode(true);
  g.classList.add('dragging'); g.classList.remove('joined', 'jl'); g.querySelector('.neck')?.remove();
  Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.appendChild(g);
  drag.ghost = g; drag.el.classList.add('lifted');
  buzz();
}
function dragMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.ghost) { if (Math.hypot(dx, dy) < 5) return; dragLift(); }
  drag.ghost.style.transform = `translate(${dx}px,${dy - 24}px) scale(1.12)`;
  const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('#grid [data-k], #popIn [data-k]');
  const over = t && t.dataset.k !== 'more' && t.dataset.k !== 'edit' && swapBar(barKeys(), drag.k, t.dataset.k) ? t : null;
  if (over === drag.over) return;
  drag.over?.classList.remove('over'); over?.classList.add('over');
  drag.over = over;
}
// Encerra o arrasto sem trocar nada.
function dragStop() {
  if (!drag) return;
  clearTimeout(drag.t); drag.ghost?.remove();
  drag.el.classList.remove('lifted'); drag.over?.classList.remove('over');
  drag = null;
}
function dragUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const bar = e.type === 'pointerup' && drag.over ? swapBar(barKeys(), drag.k, drag.over.dataset.k) : null;
  dragStop();
  if (bar) { saveBar(bar); buzz(); }
  render(); drawPop();
}

/* ---------- faixa do sono e da mamada ---------- */
// Com o bebê dormindo ou a mamada no cronômetro, o botão dela cresce para cima numa faixa da mesma cor,
// com o tempo correndo (prévia de 06/11). A faixa vaza do botão em círculo ao começar e, ao acordar ou
// terminar, estreita e desce de volta para dentro dele. Com as duas ao mesmo tempo, fica a da mamada.
let stripK = null, stripBusy = false, stripReady = false;
// RASCUNHO item 146: o botão do lugar. O texto é o da próxima ação.
const PLACE_NEXT = { colo: 'Coloquei no berço', berco: 'Voltou para o colo' };
const openSleep = () => sleepOf(Date.now() + MIN);
// Sem o supabase/051 o registro vem sem "places": o botão não aparece e nada é gravado nele.
const hasPlaces = () => !!openSleep() && 'places' in openSleep();
const placeNow = () => openSleep()?.places?.at(-1)?.p === 'berco' ? 'berco' : 'colo';
async function savePlaces(id, places) {
  const { data, error } = await sb.from('entries').update({ places }).eq('id', id).select().single();
  if (error) { toast('Não foi possível salvar. Confira a conexão.'); return false; }
  st.entries.set(id, withT(data)); return true;
}
async function placeStrip(btn) {
  const e = openSleep(); if (!e || stripBusy) return;
  const before = e.places || [], p = placeNow() === 'berco' ? 'colo' : 'berco', t = Date.now();
  stripBusy = true; btn.disabled = true;
  const conf = confirmSave(btn, CHECK);
  const ok = await savePlaces(e.id, [...before, { t, p }]);
  if (ok) await conf?.done; else conf?.cancel();
  stripBusy = false; $('strip').innerHTML = ''; render();
  if (ok) toast((p === 'berco' ? 'No berço às ' : 'No colo às ') + hm(t), async () => { await savePlaces(e.id, before); $('strip').innerHTML = ''; render(); });
}
function stripHtml(k, open, now, warn) {
  if (k === 'ninar') return `<div class="ext k-ninar nin">${CAPI}<span class="tx"><small>Ninando há</small><span class="t" id="stripT">${dur(now - ninarOpen().t)}</span></span><span class="nbtns"><button class="spill nok" data-strip="slept"><span class="sgi">Dormiu</span></button><button class="nstop" data-strip="stop"><span class="sgi">Parar</span></button></span></div>`;
  if (k === 'sleep') return `<div class="ext k-sleep${warn ? ' nn' : ''}">${CAPI_Z}<span class="tx"><small>Dormindo há</small><span class="t" id="stripT">${dur(now - open)}</span></span><span class="nbtns nbpl"><button class="spill nok" data-strip="wake">Acordou</button>${hasPlaces() ? `<button class="pbtn" data-strip="place"><span class="sgi">${PLACE_NEXT[placeNow()]}</span></button>` : ''}</span>${warn ? '<p class="nnl">' + NAP_ASLEEP_TEXT + '</p>' : ''}</div>`;
  const t = ftGet();
  return `<div class="ext k-feed" data-strip="open" role="button" tabindex="0" aria-label="Abrir o cronômetro da mamada"><span class="fi">${ICON.feed}</span><span class="tx"><small>${t.run ? 'Mamando há' : 'Mamada pausada'}</small><span class="t" id="stripT">${dur(ftTotal(t, now))}</span><small class="sd">${t.run ? 'no ' + FT_SIDE[t.run] : 'começou às ' + hhmm(t.start)}</small></span><button class="spill" data-strip="end">Terminar</button></div>`;
}
function renderDock(last, open, now, sleeps) {
  const warn = napWarn(open, now, sleeps);
  const want = ftGet() ? 'feed' : open !== null ? 'sleep' : ninarOpen() ? 'ninar' : null;
  if (stripBusy) return;
  if (want !== stripK && stripK && stripReady && !reduceMotion() && !$('dock').hidden) { closeStrip(); return; }
  const opening = want && want !== stripK && stripReady && !reduceMotion() && !$('dock').hidden;
  stripK = want; stripReady = true;
  renderGrid(last, open, now, want === 'ninar' ? null : want);
  // A faixa do sono que já está na tela só troca o tempo: recriá-la reiniciava os zz no meio do ciclo.
  const keep = want === 'sleep' && $('strip').querySelector(warn ? '.ext.k-sleep.nn:not(.woke)' : '.ext.k-sleep:not(.nn):not(.woke)')
    && ($('strip').querySelector('.pbtn')?.textContent ?? '') === (hasPlaces() ? PLACE_NEXT[placeNow()] : '') && $('strip').querySelector('.ext.k-sleep');
  if (keep) $('stripT').textContent = dur(now - open);
  else if (want === 'ninar' && $('strip').querySelector('.ext.nin')) $('stripT').textContent = dur(now - ninarOpen().t);
  else $('strip').innerHTML = want ? stripHtml(want, open, now, warn) : '';
  $('din').classList.toggle('on', !!want);
  // Com a tela de registro aberta (ou fechando), a faixa espera escondida: a tela encolhe até ela.
  if (opening) { if (closing || (S && !$('sheet').hidden)) $('din').classList.add('pre'); else openStrip(); }
  // A faixa do Ninar não tem botão ligado para esperar: escondida, ficaria um espaço vazio no lugar (item 232).
  if (want === 'ninar') $('din').classList.remove('pre');
  dockSize();
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const fadeAll = (els, a, b, ms, step = 0) => Promise.all(els.map((el, i) => el.animate([{ opacity: a }, { opacity: b }], { duration: ms, delay: i * step, easing: 'ease-out', fill: 'both' }).finished));
// Ida: a cor sai do alto do botão em círculo, enchendo a emenda e a faixa juntas; os cantos de cima do
// botão ficam retos; por fim o conteúdo aparece.
async function openStrip() {
  const ext = $('strip').firstElementChild, btn = $('grid').querySelector('.joined'), neck = btn?.querySelector('.neck');
  if (!ext || !btn) return;
  stripBusy = true;
  const kids = [...ext.children]; kids.forEach(k => k.style.opacity = 0);
  const e = ext.getBoundingClientRect(), b = btn.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top;
  const R = Math.max(...[[e.left, e.top], [e.right, e.top], [e.left, e.bottom], [e.right, e.bottom]].map(([x, y]) => Math.hypot(x - cx, y - cy))) + 4;
  const circ = (el, r) => { const q = el.getBoundingClientRect(); return `circle(${r}px at ${cx - q.left}px ${cy - q.top}px)`; };
  const ms = 490, ease = 'cubic-bezier(.4,0,.2,1)';
  const raio = getComputedStyle(btn).borderBottomLeftRadius;   // o arredondado do botão, do CSS
  btn.animate([{ borderTopLeftRadius: raio, borderTopRightRadius: raio }, { borderTopLeftRadius: '0px', borderTopRightRadius: '0px' }], { duration: ms * 0.3, easing: 'ease-out' });
  try {
    await Promise.all([ext, neck].filter(Boolean).map(el => el.animate([{ clipPath: circ(el, 0) }, { clipPath: circ(el, R) }], { duration: ms, easing: ease }).finished));
    await Promise.all(kids.map((k, i) => k.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 200, delay: i * 35, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }).finished));
  } catch {}
  kids.forEach(k => k.style.opacity = '');
  stripBusy = false; render();
}
// Volta: a forma inteira (faixa, emenda, as curvinhas dos lados e os cantos do botão) é redesenhada a cada
// quadro, para a faixa continuar ligada ao botão até entrar nele, sem bolha nem quina.
function rrPath(x, y, w, h, tl, tr, br, bl) {
  return `M${x + tl} ${y}H${x + w - tr}${tr ? `A${tr} ${tr} 0 0 1 ${x + w} ${y + tr}` : ''}V${y + h - br}${br ? `A${br} ${br} 0 0 1 ${x + w - br} ${y + h}` : ''}H${x + bl}${bl ? `A${bl} ${bl} 0 0 1 ${x} ${y + h - bl}` : ''}V${y + tl}${tl ? `A${tl} ${tl} 0 0 1 ${x + tl} ${y}` : ''}Z`;
}
async function closeStrip() {
  const ext = $('strip').firstElementChild, btn = $('grid').querySelector('.joined');
  if (!ext || !btn) { stripK = null; return render(); }
  stripBusy = true;
  await fadeAll([...ext.children], 1, 0, 90).catch(() => {});
  const din = $('din'), d = din.getBoundingClientRect(), e = ext.getBoundingClientRect(), b = btn.getBoundingClientRect();
  const X = v => v - d.left, Y = v => v - d.top, gap = b.top - e.bottom, midTop = e.top + e.height * 0.35;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'shape s-' + stripK); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<path/>'; const path = svg.firstChild;
  din.insertBefore(svg, $('grid'));
  din.classList.add('pre');
  const raio = parseFloat(getComputedStyle(btn).borderBottomLeftRadius);
  const lerp = (a, z, k) => a + (z - a) * k, ease = t => 1 - Math.pow(1 - t, 1.6);
  const draw = t => {
    const u = ease(t); let L, R, top, bot;
    if (u <= .55) { const a = u / .55; L = lerp(e.left, b.left, a); R = lerp(e.right, b.right, a); top = lerp(e.top, midTop, a); bot = e.bottom; }
    else { const c = (u - .55) / .45; L = b.left; R = b.right; top = lerp(midTop, b.top, c); bot = lerp(e.bottom, b.bottom, c); }
    const exL = Math.max(0, b.left - L), exR = Math.max(0, R - b.right), rt = Math.min(18, (R - L) / 2, (bot - top) / 2);
    // os cantos de baixo da forma só arredondam ao chegar nos do botão, para não sobrar ponta por fora dele
    const fim = Math.max(0, bot - (b.bottom - raio));
    let dd = rrPath(X(L), Y(top), R - L, bot - top, rt, rt, Math.max(fim, Math.min(18, exR)), Math.max(fim, Math.min(18, exL)));
    if (bot < b.top) {
      dd += rrPath(X(b.left), Y(bot) - .5, b.width, b.top - bot + 1, 0, 0, 0, 0);
      const fL = Math.min(gap, exL), fR = Math.min(gap, exR), y = Y(bot);
      if (fL > .5) { const x = X(b.left); dd += `M${x - fL} ${y}L${x} ${y}L${x} ${y + fL}A${fL} ${fL} 0 0 0 ${x - fL} ${y}Z`; }
      if (fR > .5) { const x = X(b.right); dd += `M${x + fR} ${y}L${x} ${y}L${x} ${y + fR}A${fR} ${fR} 0 0 1 ${x + fR} ${y}Z`; }
    }
    path.setAttribute('d', dd);
    // os cantos de cima do botão ficam retos enquanto há cor em cima dele e arredondam quando ela chega
    const r = Math.max(0, Math.min(raio, raio - (b.top - top))) + 'px';
    btn.style.borderTopLeftRadius = r; btn.style.borderTopRightRadius = r;
  };
  draw(0);
  // Se o app for para o fundo no meio (sem quadros), a volta termina mesmo assim.
  await new Promise(res => { const t0 = performance.now(), ms = 430; setTimeout(res, ms + 200);
    const step = now => { const t = Math.min(1, (now - t0) / ms); draw(t); t < 1 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); });
  svg.remove(); din.classList.remove('pre', 'on'); $('strip').innerHTML = '';
  stripK = null; stripBusy = false; render();
}
/* ---------- a aba Diário ligada aos botões (item 213) ---------- */
// Ao entrar no Diário, a cor sobe da aba e abre a bandeja em círculo, como a faixa do sono, por trás dos botões, que já
// estão lá. Ao sair, a tela nova entra na hora e só a cor (uma cópia) desce de volta para a aba.
let ligaWas = null, ligaAnims = [], ligaGhost = null;
const ligaFrom = () => ligaWas && st.tab !== 'home' && !$('dock').hidden ? $('tray').getBoundingClientRect() : null;
function ligaTo(on, from) {
  const was = ligaWas; ligaWas = on;
  if (was === null || was === on) return;   // primeira tela ou redesenho: nada se mexe
  ligaAnims.forEach(a => a.cancel()); ligaAnims = []; ligaGhost?.remove(); ligaGhost = null;
  if (reduceMotion()) return;
  const tab = document.querySelector('#tabbar [data-tab="home"]'), liga = tab.querySelector('.liga');
  const t = tab.getBoundingClientRect(), cx = t.left + t.width / 2, cy = $('tabbar').getBoundingClientRect().top;
  const circ = (q, r) => `circle(${r}px at ${cx - q.left}px ${cy - q.top}px)`;
  const far = q => Math.hypot(Math.max(cx - q.left, q.right - cx), cy - q.top) + 4;
  // o pescoço cresce de baixo para cima; as margens negativas deixam as curvinhas dos lados de fora do corte
  const neck = [{ clipPath: 'inset(100% -10px 0px -10px)', visibility: 'visible' }, { clipPath: 'inset(-2px -10px 0px -10px)', visibility: 'visible' }];
  const ease = 'cubic-bezier(.4,0,.2,1)';
  const go = (el, kf, duration, delay = 0, easing = ease) => ligaAnims.push(el.animate(kf, { duration, delay, easing, fill: 'backwards' }));
  if (on) {
    const q = $('tray').getBoundingClientRect();
    go(liga, neck, 150);
    go($('tray'), [{ clipPath: circ(q, 0) }, { clipPath: circ(q, far(q)) }], 340, 90);
  } else if (from) {
    const g = ligaGhost = document.createElement('span');
    g.className = 'tray ghost'; g.setAttribute('aria-hidden', 'true');
    Object.assign(g.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
    document.body.append(g);
    const a = g.animate([{ clipPath: circ(from, far(from)), opacity: .7 }, { clipPath: circ(from, 0), opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
    ligaAnims.push(a); a.finished.then(() => g.remove(), () => {});
    go(liga, [neck[1], neck[0]], 140, 120);
  }
}
// A altura das abas e dos botões, para a tela rolar até o fim sem nada escondido atrás deles.
function dockSize() {
  const r = document.documentElement.style;
  r.setProperty('--tabh', $('tabbar').offsetHeight + 'px');
  r.setProperty('--dockh', ($('dock').hidden ? 0 : $('dock').offsetHeight) + 'px');
}
// O registro que acabou de ser anotado aqui: os de baixo descem e ele entra da esquerda.
let freshT = 0;
function enterFresh() {
  if (!st.freshId || freshT) return;
  freshT = setTimeout(() => {
    freshT = 0; const id = st.freshId; st.freshId = null;
    const r = $('timeline').querySelector(`[data-id="${CSS.escape(id)}"]`); if (!r || reduceMotion()) return;
    const h = r.offsetHeight, cs = getComputedStyle(r), pt = cs.paddingTop, pb = cs.paddingBottom;
    r.animate([
      { height: '0px', paddingTop: '0px', paddingBottom: '0px', transform: 'translateX(-105%)', opacity: 0, offset: 0 },
      { height: h + 'px', paddingTop: pt, paddingBottom: pb, transform: 'translateX(-105%)', opacity: 0, offset: .4 },
      { height: h + 'px', paddingTop: pt, paddingBottom: pb, transform: 'none', opacity: 1 }
    ], { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)' });
  }, 40);
}

// O nome de cada botão no "Anotar…" e no título dos últimos 3 dias.
const ADD = { ninar: 'ninar', feed: 'mamada', sleep: 'sono', diaper: 'fralda', med: 'remédio', symptom: 'sintoma', pump: 'ordenha', care: 'tarefa' };

/* ---------- gravar registros ---------- */
// As colunas do sintoma só vão no sintoma, e as do tamanho do cocô só quando há tamanho ou alerta:
// assim, se o 008 ou o 009 ainda não rodou, o resto continua salvando.
function fields(ev) {
  const f = { kind: ev.kind, at: new Date(ev.t).toISOString(), src: ev.src ?? null, ml: ev.ml ?? null,
           side: ev.side ?? null, left_min: ev.left_min ?? null, right_min: ev.right_min ?? null,
           pee: ev.pee ?? null, poo: ev.poo ?? null, note: ev.note ?? null,
           medicine_id: ev.medicine_id ?? null, med_name: ev.med_name ?? null, med_amount: ev.med_amount ?? null,
           dose_at: ev.dose_at ?? null, skipped: ev.skipped ?? null };
  if (ev.kind === 'symptom') Object.assign(f, { symptom: ev.symptom, temp_c: ev.temp_c ?? null, duration_min: ev.duration_min ?? null });
  if ('poo_size' in ev) Object.assign(f, { poo_size: ev.poo_size ?? null, poo_alert: ev.poo_alert ?? null });
  if (CARE[ev.kind]) f.duration_min = ev.duration_min ?? null;
  // A tarefa avulsa não dá baixa na rotina (037). Só vai quando é avulsa; editar não mexe.
  if (ev.loose) f.loose = true;
  // Ml de cada peito na Ordenha (044): só vai quando há o que mandar (ou limpar).
  if ('left_ml' in ev) Object.assign(f, { left_ml: ev.left_ml ?? null, right_ml: ev.right_ml ?? null });
  // Tipo de leite da mamadeira (029): só vai quando há o que mandar (ou limpar).
  if ('milk' in ev) f.milk = ev.milk ?? null;
  if ('lap_min' in ev) f.lap_min = ev.lap_min ?? null;
  if ('places' in ev) f.places = ev.places ?? null;
  if (ev.kind === 'ninar') f.duration_min = ev.duration_min ?? null;
  if (ev.kind === 'burp') f.burp = ev.burp;
  if (ev.kind === 'ointment') { f.ointments = ev.ointments; f.diaper_id = ev.diaper_id ?? null; }
  // Quem fez e o "pegou no sono sozinha" também só vão quando há o que mandar (ou apagar): sem o 022.
  if ('done_by' in ev) f.done_by = ev.done_by ?? null;
  if ('self_settled' in ev) f.self_settled = ev.self_settled ?? null;
  return f;
}
async function addEntry(ev) {
  const lull = ev.kind === 'sleep' ? ninarOpen() : null;
  const { data, error } = await sb.from('entries')
    .insert({ family_id: st.family.id, baby_id: st.baby.id, ...fields(ev) }).select().single();
  // 23505: a dose já foi marcada (duas pessoas marcaram juntas). Recarrega para mostrar quem marcou.
  if (error?.code === '23505') { toast('Alguém já marcou esta dose.'); staleEntries(); await loadEntries(); refresh(); return null; }
  if (error) { toast('Não foi possível salvar. Confira a conexão.'); return null; }
  umaVez('registro:app', 'primeiro_registro', { origem: 'app' });
  if (lull && lull.t <= ev.t) await ninarClose(lull, ev.t);
  st.entries.set(data.id, withT(data)); st.freshId = data.id; render(); remLater();
  // Quem viu o pedido do sono (item 116) não vê o de avaliação no mesmo registro.
  sonoAsk(st.entries.get(data.id)).catch(() => false).then(shown => { if (!shown) askReview(data); });
  return data;
}
// Pedido de avaliação na loja, só no app. A janela é a do próprio celular (a Apple não aceita outra): o
// iPhone mostra no máximo 3 vezes por ano, e o app não fica sabendo se ela apareceu nem se a pessoa
// avaliou. Por isso só pedimos em boa hora: logo depois de um registro de rotina, entre 8h e 17h, para
// quem anotou pelo menos 7 dias atrás e em 5 dias diferentes, e no máximo uma vez a cada 60 dias.
// Nunca depois de febre, sintomas ou remédio.
const ROUTINE = ['feed', 'pump', 'sleep', 'wake', 'diaper'];
const appReview = NATIVE ? window.Capacitor.registerPlugin('AppReview') : null;
// No Android (item 23, prévia aprovada em 07/11), no lugar da janela do Google, o nosso pedido no meio da
// tela, com o link para a Play Store: o Google não aceita pergunta nossa antes da janela dele, e a janela
// pode não aparecer (cota). "Avaliar" não pede mais; "Agora não" volta em 60 dias, pela mesma regra.
const STORE_URL = ANDROID ? 'https://play.google.com/store/apps/details?id=br.app.soneca' : 'https://apps.apple.com/app/id6821448149?action=write-review';
const STORE_NAME = ANDROID ? 'Play Store' : 'App Store';
const RATE_TEXT = 'O Soneca é feito pelos pais da Marina, e sua avaliação seria muito importante para nós!';
function askReview(e) {
  if (novNesta || !appReview || !ROUTINE.includes(e.kind) || lsGet('cad-review-feito')) return;
  const h = new Date().getHours(); if (h < 8 || h >= 17) return;
  if (Date.now() - (+lsGet('cad-review') || 0) < 60 * DAY) return;
  const days = new Set([...st.entries.values()].filter(x => x.author_id === st.user.id && ROUTINE.includes(x.kind)).map(x => startOfDay(x.t)));
  if (days.size < 5 || Math.min(...days) > startOfDay(Date.now()) - 7 * DAY) return;
  lsSet('cad-review', String(Date.now()));
  setTimeout(() => ANDROID ? ratePopup() : appReview.requestReview().catch(() => {}), 1500);   // depois de o painel fechar
}
function ratePopup() {
  if (!$('ask').hidden) return;
  $('ask').innerHTML = `<div class="cbox rate" role="dialog" aria-modal="true" aria-describedby="rateP"><p id="rateP">${esc(RATE_TEXT)}</p>`
    + `<a class="save" data-rate="go" href="${STORE_URL}">Avaliar na ${STORE_NAME}</a><button class="link" data-rate="no">Agora não</button></div>`;
  $('ask').hidden = false; $('ask').querySelector('[data-rate="go"]').focus();
}
// O link segue para a loja (o app abre fora dele); o popup fecha nos dois casos.
// Comida, primeira etapa (item 61): só o aviso, com a capivara de capacete. Nada é gravado.
function foodSoon() {
  if (!$('ask').hidden) return;
  $('ask').innerHTML = `<div class="cbox soon" role="dialog" aria-modal="true" aria-labelledby="soonH">${CAPI_HAT}<h3 id="soonH">Em construção</h3>`
    + '<p>O registro de comida chega numa próxima versão.</p><button class="save" data-soon="1">Entendi</button></div>';
  $('ask').hidden = false; $('ask').querySelector('[data-soon]').focus();
}
$('ask').addEventListener('click', e => {
  if (e.target.closest('[data-soon]') || (e.target === $('ask') && $('ask').querySelector('.soon'))) return closeAsk();
  const b = e.target.closest('[data-rate]'); if (!b) return;
  if (b.dataset.rate === 'go') lsSet('cad-review-feito', '1');
  closeAsk();
});

/* ---------- Cartão de novidades da versão (item 77, prévia aprovada em 17/11) ---------- */
// Uma vez por versão, na primeira abertura do app depois de atualizar, na tela Hoje. A última versão vista fica
// neste aparelho (NOV_KEY); sem SQL. Quem acaba de instalar e passa pelo onboarding não vê (novSeen grava a marca).
// Vem antes do aviso de versão nova (item 72, que espera 2,5 s e só abre se a janela estiver livre). O aviso de
// notificações bloqueadas (item 63) só abre por toque da pessoa, então não coincide. Os textos ficam em novidades.js.
let novVer = null;   // a versão do app, lida uma vez
// Item 194: as novidades não se empilham com as outras janelas automáticas. Enquanto há novidade por
// mostrar, e depois de mostrada até o app sair da tela, as outras esperam a próxima abertura.
let novNesta = false;
const novSegura = () => novNesta || (NATIVE && !!appPlugin && (novVer === null || !!novFor(novVer, lsGet(NOV_KEY))));
document.addEventListener('visibilitychange', () => { if (document.hidden) novNesta = false; });
const novVersion = async () => novVer ||= (await appPlugin.getInfo().catch(() => null))?.version || '';
async function novSeen() { if (NATIVE && appPlugin) { const v = await novVersion(); if (v) lsSet(NOV_KEY, v); } }
let novBusy = false;
async function novCardLater() {
  if (!NATIVE || !appPlugin || novBusy) return;
  novBusy = true;
  try {
    const v = await novVersion(), n = novFor(v, lsGet(NOV_KEY));
    if (!n) return;
    // Só na tela Hoje, sem outra janela aberta; se não der agora, tenta na próxima vez que a tela Hoje desenhar.
    if (st.tab !== 'home' || S || !$('ask').hidden || !$('sheet').hidden || !$('rpView').hidden || $('scrMain').hidden) return;
    lsSet(NOV_KEY, v); novNesta = true;
    $('ask').innerHTML = novCardHtml(n);
    $('ask').hidden = false; $('ask').querySelector('.cbox').focus();
  } finally { novBusy = false; }
}
$('ask').addEventListener('click', e => { if (e.target.closest('[data-nov]')) closeAsk(); });

/* ---------- Dia em que abriu o app (item 93, supabase/028) e os avisos (itens 172 e 148, supabase/045) ---------- */
// Dado técnico de uso: uma linha por pessoa e por dia, sem hora. No app, a linha leva também a plataforma, a
// permissão de notificação do celular (só lê, nunca pede) e a chave "Todas as notificações". O celular pede uma
// vez por dia e de novo se algo disso mudar (a marca fica neste aparelho); o dia certo é o do banco. Sem a
// tabela, sem rede ou com erro: não grava e não avisa, e tenta de novo na próxima abertura.
async function logOpen() {
  if (!st.user) return;
  let dados;
  if (NATIVE) {
    // 'prompt-with-rationale' (Android): a pessoa já recusou uma vez.
    const perm = (await medNotif.checkPermissions().catch(() => null))?.display;
    dados = { p_platform: ANDROID ? 'android' : 'ios', p_notif: !perm ? null : perm === 'granted' || perm === 'prompt' ? perm : 'denied', p_all_on: allOn() };
  }
  const marca = [localDate(Date.now()), ...Object.values(dados || {})].join();
  if (lsGet('cad-aberto') === marca) return;
  let { error } = await sb.rpc('log_open', dados);
  // Antes de rodar o supabase/045 o banco só conhece a função sem dados: grava ao menos o dia.
  if (error?.code === 'PGRST202' && dados) return void sb.rpc('log_open').then(() => {}, () => {});
  if (!error) lsSet('cad-aberto', marca);
}

/* ---------- Aviso de versão nova (item 72, prévia aprovada em 17/11: o cartão) ---------- */
// No app, na tela Hoje: se a loja já liberou uma versão maior que a instalada (tabela app_versions, 026),
// o cartão "Versão nova do Soneca". No máximo uma vez por dia, até atualizar. Nunca bloqueia o uso.
// Sem rede, sem a tabela ou sem resposta: não avisa e não mostra erro.
const VER_STORE = ANDROID ? 'https://play.google.com/store/apps/details?id=br.app.soneca' : 'https://apps.apple.com/app/id6821448149';
const verNum = v => String(v || '').split('.').map(n => parseInt(n, 10) || 0);
function verLess(a, b) { const x = verNum(a), y = verNum(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); } return false; }
let verCheck = null;   // uma consulta por abertura do app
function verCardLater() {
  if (!NATIVE || !appPlugin || verCheck) return;
  if (lsGet('cad-versao-aviso') === localDate(Date.now())) return;
  verCheck = (async () => {
    const [info, r] = await Promise.all([appPlugin.getInfo(), sb.from('app_versions').select('latest').eq('platform', ANDROID ? 'android' : 'ios').maybeSingle()]);
    return !r.error && r.data?.latest && info?.version && verLess(info.version, r.data.latest);
  })().catch(() => false);
  verCheck.then(newer => { if (newer) setTimeout(verCard, 2500); });   // depois do pedido de avaliação, que usa a mesma janela
}
function verCard() {
  // Só na tela Hoje, sem outra janela aberta; se não der agora, tenta na próxima vez que a tela Hoje desenhar.
  if (st.tab !== 'home' || S || !$('ask').hidden || !$('rpView').hidden || $('scrMain').hidden) { verCheck = null; return; }
  lsSet('cad-versao-aviso', localDate(Date.now()));
  $('ask').innerHTML = `<div class="cbox rate ver" role="dialog" aria-modal="true" aria-labelledby="verT"><h3 id="verT">Versão nova do Soneca</h3><p>Atualize para ter as novidades do app.</p>`
    + `<a class="save" href="${VER_STORE}">Atualizar na ${STORE_NAME}</a><button class="link" data-ver="no">Agora não</button></div>`;
  $('ask').hidden = false; $('ask').querySelector('.save').focus();
}
$('ask').addEventListener('click', e => { if (e.target.closest('[data-ver]') || e.target.closest('.ver .save')) closeAsk(); });

/* ---------- Lembrete de registrar (item 120, no lugar do item 30; textos e regras aprovados em 29/11) ---------- */
// Até 4 avisos locais por parada, conforme a situação da família (regra e textos em lembrete.js). Segue a
// chave "Todas as notificações" e usa a permissão que o app já tem: não pede nenhuma. Todo registro que chega
// a este celular (feito aqui ou por outra pessoa) remarca e recomeça a contagem. Sem servidor: com o app
// fechado, o celular não fica sabendo do que outra pessoa anotou.
// REM_OLD: os avisos do item 30 que ainda estejam marcados no celular. cad-lembrete-desde: a primeira vez
// desta regra neste celular (quem já tinha parado antes conta daí). cad-lembrete-at: o que foi marcado.
const REM_IDS = [9121, 9122, 9123, 9124], REM_OLD = [9101, 9102, 9103, 9111, 9113, 9117];
const remCancel = async () => medNotif?.cancel({ notifications: [...REM_IDS, ...REM_OLD].map(id => ({ id })) });
const remSaved = () => { try { return JSON.parse(lsGet('cad-lembrete-at')) || {}; } catch { return {}; } };
// A permissão de avisos do celular (das chaves do Perfil e dos outros avisos): pede só se ainda não tem. Devolve se ficou liberada e se a janela apareceu.
const NOTIF_DENIED = 'Permita as notificações do Soneca nas configurações do celular.';
const notifGranted = async () => (await medNotif.checkPermissions().catch(() => ({}))).display === 'granted';
async function notifPerm() {
  if (await notifGranted()) return { ok: true, asked: false };
  const p = await medNotif.requestPermissions().catch(() => ({}));
  return { ok: p.display === 'granted', asked: true };
}
let remTimer = 0, remQueue = Promise.resolve();
const remLater = () => { if (medNotif) { clearTimeout(remTimer); remTimer = setTimeout(remSync, 1500); } };
// Uma de cada vez: duas remarcações juntas deixariam avisos sobrando.
const remSync = () => remQueue = remQueue.then(remRun);
async function remRun() {
  const fam = st.family, b = st.baby;
  // Só com os registros do bebê aberto já no celular (o X da mensagem 2 sai deles).
  if (!medNotif || !fam || !b || st.entriesFor !== b.id) return;
  try {
    let since = +lsGet('cad-lembrete-desde');
    if (!since) lsSet('cad-lembrete-desde', String(since = Date.now()));
    if (!allOn() || st.track === false || !(await notifGranted())) { await remCancel(); return lsSet('cad-lembrete-at', null); }
    // A família inteira, todos os bebês. Com o que já está no celular quando basta (item 184); senão, o
    // banco. Sem resposta, o que está marcado fica como está.
    let rows = [...st.entries.values()];
    const ask = remAsk({ babies: st.babies.length, rows, created: Date.parse(b.created_at), from: entriesFrom });
    if (ask) {
      const { data, error } = await sb.from('entries').select('at,created_at').eq('family_id', fam.id)
        .order('created_at', { ascending: false }).limit(ask);
      if (error) return;
      rows = rows.concat(data);
    }
    if (st.family !== fam || st.baby !== b) return;
    const { last, days } = remSeen(rows);
    const base = Math.max(since, last || Date.parse(b.created_at) || 0);
    const now = Date.now(), old = remSaved(), passed = old.base === base ? old.ats.filter(t => t <= now) : [];
    const plan = remPlan({ base, days, now, sent: passed.length > 0, baby: b, rule: ruleOf(b), sleeps: sleepIntervals(sortedEntries()).out });
    await remCancel();
    lsSet('cad-lembrete-at', null);
    if (!plan.length) return;
    if (ANDROID) await medNotif.createChannel({ id: 'lembrete', name: 'Lembrete para anotar', importance: 3, visibility: 1 });
    await medNotif.schedule({ notifications: plan.map(x => ({ id: REM_IDS[x.i], title: 'Soneca', body: x.body,
      schedule: { at: new Date(x.at), allowWhileIdle: true }, channelId: 'lembrete', smallIcon: 'ic_stat_mamada', extra: { baby: b.id, go: 'day' } })) });
    lsSet('cad-lembrete-at', JSON.stringify({ base, ats: [...passed, ...plan.map(x => x.at)] }));
  } catch {}
}
// Tocar num aviso do lembrete abre a tela Hoje ou a Semana (o "ouvido" fica junto do aviso do remédio).
let remTap = null;
async function openRemTap() {
  const x = remTap; if (!x || !st.family || $('scrMain').hidden) return;
  remTap = null;
  if (st.baby?.id !== x.baby && st.babies.some(b => b.id === x.baby)) await selectBaby(x.baby);
  st.view = x.go === 'week' ? 'week' : 'day'; st.weekEnd = st.viewDay = startOfDay(Date.now());
  goTab('home');
}
async function updateEntry(id, ev) {
  const { data, error } = await sb.from('entries').update(fields(ev)).eq('id', id).select().single();
  if (error) { toast('Não foi possível salvar. Confira a conexão.'); return false; }
  st.entries.set(data.id, withT(data)); render(); return true;
}
async function deleteEntry(id) {
  const { error } = await sb.from('entries').delete().eq('id', id);
  if (error) { toast('Não foi possível apagar. Confira a conexão.'); return false; }
  st.entries.delete(id);
  // A pomada da troca de fralda vai junto (no banco, apagada em cascata).
  for (const e of [...st.entries.values()]) if (e.diaper_id === id) st.entries.delete(e.id);
  render(); remLater(); return true;
}

/* ---------- painel de registro ---------- */
let S = null;   // estado do painel aberto (null = fechado)
const TITLE = { ninar:'Ninar', feed:'Mamada', pump:'Ordenha', sleep:'Sono', wake:'Sono', diaper:'Fralda', vomit:'Vômito', other:'Outros', med:'Remédio',
                symptom:'Sintomas', care:'Tarefa avulsa' };
// As opções do botão Sintomas, na ordem da tela. Vômito grava o registro de vômito de sempre.
const SYMPTOM_OPTS = [['febre', 'Febre'], ['colica', 'Cólica'], ['choro', 'Choro inconsolável'], ['vomito', 'Vômito'],
                      ['diarreia', 'Diarreia'], ['muco', 'Muco nas fezes'], ['tosse', 'Tosse'], ['assadura', 'Assadura'],
                      ['urticaria', 'Urticária'], ['vacina', 'Reação à vacina'], ['dentes', 'Incômodo dos dentes'], ['outro', 'Outro']];
const withDuration = sym => sym === 'colica' || sym === 'choro';
// Atalhos de minutos no tummy time e no banho de sol.
const CARE_CHIPS = [3, 5, 10, 15];
// Atalhos do tempo no colo, no Dormiu e no Acordou.
const LAP_CHIPS = [10, 20, 30, 60];
// Atalhos embaixo do relógio: agora ou tantos minutos antes do horário que está nele.
const QUICK_TIME = '<div class="time quick"><button class="small" data-act="now">Agora</button>'
  + [5, 10, 30].map(m => `<button class="small" data-act="back" data-val="${m}">−${m} min</button>`).join('') + '</div>';
function openPanel(html) {
  pullOff();
  const from = sheetFrom, was = !$('sheet').hidden; sheetFrom = null;
  $('scrim').hidden = false; $('sheet').hidden = false; $('sheetIn').innerHTML = html;
  // A tela de uma tarefa ocupa a tela inteira (prévia de 08/11).
  $('sheet').classList.toggle('full', S?.mode === 'consulta' || S?.mode === 'vacinas');
  $('sheet').classList.toggle('sfix', !!S?.sfix);
  $('sheet').classList.toggle('assina', S?.mode === 'assina');
  // Item 223: as telas abertas pela Família, e as de dentro delas, têm a parede e os armários do quarto (item 214).
  $('sheet').classList.toggle('qto', ['sono', 'meds', 'tasks', 'night', 'consulta', 'question', 'vacinas', ...QUARTO_DENTRO].includes(S?.mode));
  if (was) return;
  sheetK = from ? from.home : null; stripAtOpen = stripK;
  if (from && !reduceMotion()) growSheet(from);
}
function closeSheet() {
  const sh = $('sheet'), k = sheetK, anim = !sh.hidden && k && !reduceMotion() && !$('dock').hidden;
  const r = anim ? sh.getBoundingClientRect() : null, surf = anim ? getComputedStyle(sh).backgroundColor : '';
  sheetK = null; closing = !!anim;
  S = null; $('scrim').hidden = true; sh.hidden = true; sh.classList.remove('full', 'assina'); render(); closing = false;
  // A faixa do sono ou da mamada que começou com a tela aberta esperou escondida: a tela encolhe até
  // ela (quando é o mesmo registro) ou ela sai do botão como antes.
  // Quando é o mesmo registro de antes de abrir a tela, só reaparece: senão ficava escondida (item 232).
  if ($('din').classList.contains('pre') && !stripBusy) {
    if (stripK && stripK !== stripAtOpen) {
      if (anim && k === stripK) return shrinkToStrip(r, surf);
      $('din').classList.remove('pre'); openStrip();
    } else $('din').classList.remove('pre');
  }
  if (anim) shrinkToBtn(r, surf, k);
}

/* ---------- o botão vira a tela (prévia aprovada em 07/11) ---------- */
// Tocar num botão de registro: a cor do botão cresce até a tela de salvar (menos de 0,2 s) e clareia até o
// fundo dela; fechar faz o caminho de volta. Os botões de Outros voltam para o Outros.
let sheetFrom = null, sheetK = null, stripAtOpen = null, closing = false;
const M_EASE = 'cubic-bezier(.3,.7,.2,1)';
const boxOf = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
// O que a tela precisa do botão: onde ele está, a cor, o ícone e o nome, e para qual botão ela volta.
function fromBtn(b, home) {
  const cs = getComputedStyle(b), svg = b.querySelector('svg');
  return { rect: b.getBoundingClientRect(), bg: cs.backgroundColor, ic: svg ? getComputedStyle(svg).color : '', html: (svg?.outerHTML || '') + (b.querySelector('b')?.outerHTML || ''), home };
}
function morphEl(html, ic) {
  const m = document.createElement('div'); m.className = 'morph';
  if (html) { m.innerHTML = `<span class="mi">${html}</span>`; const s = m.querySelector('svg'); if (s) s.style.color = ic; }
  document.body.appendChild(m); return m;
}
function scrimFx(a, z, ms) {
  const f = document.createElement('div'); f.className = 'scrimfx'; document.body.appendChild(f);
  f.animate([{ opacity: a }, { opacity: z }], { duration: ms, easing: a ? 'ease-in' : 'ease-out', fill: 'forwards' }).finished.catch(() => {}).then(() => f.remove());
}
async function growSheet(from) {
  const sh = $('sheet'), r = sh.getBoundingClientRect(), surf = getComputedStyle(sh).backgroundColor, ms = 180;
  sh.style.visibility = 'hidden'; $('scrim').style.opacity = 0;
  const m = morphEl(from.html, from.ic);
  $('scrim').animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
  m.querySelector('.mi')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: 'forwards' });
  try {
    await m.animate([
      { ...boxOf(from.rect), borderRadius: '16px', backgroundColor: from.bg },
      { offset: .55, backgroundColor: from.bg },
      { ...boxOf(r), borderRadius: '24px 24px 0 0', backgroundColor: surf }
    ], { duration: ms, easing: M_EASE, fill: 'forwards' }).finished;
  } catch {}
  m.remove(); sh.style.visibility = ''; $('scrim').style.opacity = '';
  for (const c of $('sheetIn').children) c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 90, easing: M_EASE });
}
async function shrinkToBtn(r, surf, k) {
  const b = document.querySelector(`#grid [data-k="${k}"]`); if (!b) return;
  const to = fromBtn(b), ms = 150, m = morphEl(to.html, to.ic);
  scrimFx(1, 0, ms);
  m.querySelector('.mi')?.animate([{ opacity: 0 }, { offset: .7, opacity: 0 }, { opacity: 1 }], { duration: ms, fill: 'forwards' });
  try {
    await m.animate([
      { ...boxOf(r), borderRadius: '24px 24px 0 0', backgroundColor: surf },
      { offset: .45, backgroundColor: to.bg },
      { ...boxOf(to.rect), borderRadius: '16px', backgroundColor: to.bg }
    ], { duration: ms, easing: M_EASE, fill: 'forwards' }).finished;
  } catch {}
  m.remove();
}
// Dormiu agora ou um peito tocado: a tela encolhe direto até a faixa que conta o tempo. Dois pedaços saem
// juntos, um vira a faixa e o outro a ligação até o botão; como um sempre cobre a borda do outro, a forma
// fica presa ao botão em todos os quadros. Depois aparece o conteúdo da faixa.
async function shrinkToStrip(r, surf) {
  const din = $('din'), ext = $('strip').firstElementChild, btn = $('grid').querySelector('.joined');
  if (!ext || !btn) { din.classList.remove('pre'); return; }
  stripBusy = true;
  const e = ext.getBoundingClientRect(), b = btn.getBoundingClientRect(), bg = getComputedStyle(ext).backgroundColor, ms = 180;
  const first = btn.classList.contains('jl'), kids = [...ext.children];
  const neck = { left: b.left, top: e.bottom - 18, width: b.width, height: b.top + 2 - (e.bottom - 18) };
  kids.forEach(c => c.style.opacity = 0);
  const mA = morphEl(), mB = morphEl();
  // As curvinhas da emenda (item 228) vêm junto com a ligação, em vez de aparecerem de uma vez no fim.
  mB.style.overflow = 'visible'; mB.style.setProperty('--kbg', bg);
  mB.innerHTML = (first ? '' : '<i class="mc l"></i>') + '<i class="mc r"></i>';
  for (const c of mB.children) c.animate([{ opacity: 0 }, { offset: .5, opacity: 0 }, { opacity: 1 }], { duration: ms, easing: M_EASE, fill: 'forwards' });
  scrimFx(1, 0, ms);
  const kf = (to, rad) => [{ ...boxOf(r), borderRadius: '24px 24px 0 0', backgroundColor: surf }, { offset: .5, backgroundColor: bg }, { ...boxOf(to), borderRadius: rad, backgroundColor: bg }];
  try {
    await Promise.all([
      mA.animate(kf(e, first ? '18px 18px 18px 0' : '18px'), { duration: ms, easing: M_EASE, fill: 'forwards' }).finished,
      mB.animate(kf(neck, '0'), { duration: ms, easing: M_EASE, fill: 'forwards' }).finished
    ]);
  } catch {}
  din.classList.remove('pre'); mA.remove(); mB.remove();
  try { await Promise.all(kids.map(c => c.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 90, easing: M_EASE }).finished)); } catch {}
  kids.forEach(c => c.style.opacity = '');
  stripBusy = false; render();
}
// O botão de salvar confirma (07/11): o texto gira e some, e no lugar gira a lua (Sono) ou o check (Fralda e
// Ordenha), que cresce um pouco e fica à vista um instante. Uns 0,8 s; o registro salva ao mesmo tempo.
function confirmSave(btn, icon) {
  const sgi = btn.querySelector('.sgi'); if (!sgi || reduceMotion()) return null;
  btn.insertAdjacentHTML('beforeend', `<span class="sgok" aria-hidden="true">${icon}</span>`);
  const ok = btn.lastElementChild; ok.style.opacity = 0;
  const as = [];
  const done = (async () => {
    as.push(sgi.animate([{ transform: 'none', opacity: 1 }, { transform: 'rotate(120deg) scale(.5)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }));
    await as[0].finished; ok.style.opacity = '';
    as.push(ok.animate([{ transform: 'rotate(-120deg) scale(.4)', opacity: 0 }, { offset: .65, transform: 'rotate(0deg) scale(1.3)', opacity: 1 }, { transform: 'rotate(0deg) scale(1.15)', opacity: 1 }], { duration: 380, easing: M_EASE, fill: 'forwards' }));
    await as[1].finished; await new Promise(res => setTimeout(res, 250));
  })().catch(() => {});
  return { done, cancel: () => { as.forEach(a => a.cancel()); ok.remove(); } };
}
// Nos botões de Remédios e Tarefas: trava o botão e confirma; se não salvar, volta como estava.
const startConfirm = btn => { busy(btn, true); return confirmSave(btn, CHECK); };
const stopConfirm = (btn, conf) => { conf?.cancel(); busy(btn, false); };
// Caixa de confirmação para apagar (e sair, remover): o primeiro toque abre a caixa, só o botão de
// dentro age. Cancelar, Esc ou um toque fora fecham sem fazer nada.
let askYes = null;
function askConfirm(title, text, yes, onYes, cls = 'go-del', no = 'Cancelar') {
  askYes = onYes;
  $('ask').innerHTML = `<div class="cbox" role="alertdialog" aria-modal="true" aria-labelledby="askT"${text ? ' aria-describedby="askP"' : ''}><h3 id="askT">${esc(title)}</h3>${text ? `<p id="askP">${esc(text)}</p>` : ''}
    <div class="row2"><button class="ghost" data-ask="no">${esc(no)}</button><button class="${cls}" data-ask="yes">${esc(yes)}</button></div></div>`;
  $('ask').hidden = false; $('ask').querySelector('[data-ask="no"]').focus();
}
function closeAsk() { if ($('ask').querySelector('.c169')) lsSet(cartaoKey(st.user.id), '1'); $('ask').hidden = true; $('ask').innerHTML = ''; askYes = null; askUsada = true; }
let askUsada = false;   // já houve uma janela nesta abertura: a do criador (item 105) espera a próxima
$('ask').addEventListener('click', async e => {
  const b = e.target.closest('[data-ask]');
  // Com texto escrito para o criador (item 105), o toque fora não fecha: não perde o que a pessoa digitou.
  if (!b) { if (e.target === $('ask') && !$('ask').querySelector('#opText')?.value) closeAsk(); return; }
  if (b.dataset.ask === 'no' || !askYes) return closeAsk();
  const f = askYes; busy(b, true); await f(b); closeAsk();
});
// "Dormiu, hoje às 13h05": o registro na caixa de apagar.
const askWhen = t => { const d = new Date(t), d0 = startOfDay(Date.now()), day = startOfDay(t);
  return (day === d0 ? 'hoje' : day === addDays(d0, -1) ? 'ontem' : pad(d.getDate()) + '/' + pad(d.getMonth() + 1)) + ' às ' + pad(d.getHours()) + 'h' + pad(d.getMinutes()); };
const ymdDdmm = ymd => ymd.slice(8, 10) + '/' + ymd.slice(5, 7);   // "2026-10-01" vira "01/10"
const head = t => `<div class="grab"></div><div class="shead"><h3>${esc(t)}</h3><button class="x" data-act="close" aria-label="Fechar">×</button></div>`;
const opt = (txt, on, act, val, big) => `<button class="opt${big ? ' big' : ''}${on ? ' on' : ''}" data-act="${act}" data-val="${val}">${txt}</button>`;
const mlBlock = k => `<div><div class="lbl">Quantidade</div><div class="seg k-${k}" style="background:none;margin-bottom:10px">${bottleMls(st.baby.birth_date).map(v => opt(v + ' ml', +S.ml === v, 'ml', v)).join('')}</div>
  <div class="ml"><button data-act="mlstep" data-val="-10" aria-label="Menos 10 ml">−</button><input id="mlIn" inputmode="numeric" value="${esc(S.ml)}" placeholder="0" aria-label="Mililitros"><em>ml</em><button data-act="mlstep" data-val="10" aria-label="Mais 10 ml">+</button></div></div>`;
// Quem fez (02/11): opcional, nada marcado de saída; um toque escolhe, outro desmarca. Só com duas
// pessoas ou mais na família. Não têm: peito e ordenha (só quem amamenta faz), o Acordou e o sono que
// pegou sozinho (ninguém fez dormir), sintomas, vômito e Outro. A dose pulada também não.
const canBy = () => st.members.length > 1 && (S.k === 'feed' ? S.src === 'bottle'
  : S.k === 'sleep' ? S.sk === 'sleep' && !S.alone : S.k === 'med' ? !S.edit?.skipped : S.k === 'diaper' || S.k === 'care');
// Você primeiro, depois os outros pelo primeiro nome, dividindo a linha por igual (4 pessoas: 2 por linha).
function byHtml(k, lbl) {
  const ms = [...st.members].sort((a, b) => (b.user_id === st.user.id) - (a.user_id === st.user.id));
  const n = ms.length === 4 ? 2 : Math.min(ms.length, 3);
  return `<div><div class="lbl">${lbl} <small>(opcional)</small></div><div class="whos k-${k}" style="--n:${n};background:none">${ms.map(m =>
    opt(m.user_id === st.user.id ? 'Você' : esc(firstName(m.user_id)), S.by === m.user_id, 'by', esc(m.user_id))).join('')}</div></div>`;
}
// O "Dormiu" que um "Acordou" às t fecha: o primeiro depois do último "Acordou", como em sleepIntervals.
function sleepOf(t) {
  let s = null;
  for (const e of sortedEntries()) {
    if (e.t >= t) break;
    if (e.kind === 'sleep' && (!s || e.t - s.t > LONG_SLEEP)) s = e;
    if (e.kind === 'wake') s = null;
  }
  return s;
}
// O tempo no colo some no sono que pegou sozinho: no "Dormiu" marcado e no "Acordou" que fecha esse sono.
const lapShown = () => S.sk === 'sleep' ? !S.alone : !sleepOf(computeT())?.self_settled;
// Peito na mamada: um toque marca o peito; mexer nos minutos também marca, desmarcar apaga os minutos.
const CHECK =`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>`;
const sideRow = (key, name) => `<div class="side${S[key] ? ' on' : ''}" id="row-${key}">
  <button class="pick" data-act="pick" data-val="${key}" aria-pressed="${S[key]}"><span class="ck">${CHECK}</span><b>${name}</b></button>
  <div class="step"><button data-act="minstep" data-val="${key}:-1" aria-label="Menos 1 minuto no peito ${name.toLowerCase()}">−</button>
  <input id="min-${key}" inputmode="numeric" value="${esc(S[key + 'min'])}" placeholder="–" aria-label="Minutos no peito ${name.toLowerCase()} (opcional)"><em>min</em>
  <button data-act="minstep" data-val="${key}:1" aria-label="Mais 1 minuto no peito ${name.toLowerCase()}">+</button></div></div>`;
// Cada peito no seu lado, uma coluna para cada (v10d): o mesmo bloco na edição e na Mamada nova.
const sideCols = (more = '') => `<div class="g2">${sideRow('l', 'Esquerdo')}${sideRow('r', 'Direito')}${more}</div>`;
const totalText = () => { const t = (+S.lmin || 0) + (+S.rmin || 0); return t ? 'Total: ' + dur(t * MIN) : ''; };
function markSide(key) { const r = $('row-' + key); if (!r) return; r.classList.toggle('on', S[key]); r.querySelector('.pick').setAttribute('aria-pressed', S[key]); }

// Cronômetro da mamada (Ca, 17/10; prévia aprovada em 28/10): cada peito começa ou pausa o seu tempo, e
// só um conta por vez. Fica só no celular de quem começou, sem banco: a hora do primeiro toque, o tempo já
// contado de cada peito e, se um está contando, desde quando. Depois de 2 horas contando, pausa sozinho.
const FT_MAX = 2 * HOUR;
const ftKey = () => st.baby ? 'cad-feedtimer-' + st.baby.id : null;
const ftMs = (t, key, now) => t[key] + (t.run === key ? now - t.since : 0);
const ftTotal = (t, now) => ftMs(t, 'l', now) + ftMs(t, 'r', now);
// Tela de bloqueio (item 13): a notificação fixa do Android e a Atividade ao Vivo do iPhone recebem o
// estado a cada mudança; no Android, "ask" pede a permissão de notificações na mamada que acabou de começar.
const mamadaPlugin = NATIVE ? window.Capacitor.registerPlugin('Mamada') : null;
function ftSet(t, ask) {
  const k = ftKey(); if (!k) return;
  if (t) { t.at = Date.now(); t.baby = st.baby.id; }
  lsSet(k, t ? JSON.stringify(t) : null);
  mamadaPlugin?.update({ state: t ? JSON.stringify(t) : null, ask: !!ask }).catch(() => {});
}
// Ao abrir ou voltar ao app: adota o que a notificação mudou ("Pausar", "Trocar de peito", "Continuar") e grava a
// mamada se alguém tocou em "Terminar" nela.
async function ftSync() {
  if (!mamadaPlugin || !st.baby) return;
  const r = await mamadaPlugin.get().catch(() => null); if (!r) return;
  let n = null; try { n = r.state ? JSON.parse(r.state) : null; } catch {}
  if (n && n.baby === st.baby.id) { const t = ftGet(); if (!t || (n.at || 0) > (t.at || 0)) lsSet(ftKey(), JSON.stringify(n)); }
  if (r.finish) return ftFinish();
  if (S?.mode === 'entry' && S.k === 'feed') drawEntry(); else if (!S) render();
}
mamadaPlugin?.addListener('changed', ftSync);
function ftGet() {
  const k = ftKey(); if (!k) return null;
  let t; try { t = JSON.parse(lsGet(k)); } catch { return null; }
  if (!t || typeof t.start !== 'number') return null;
  const now = Date.now();
  if (t.run && ftTotal(t, now) > FT_MAX) { t[t.run] += FT_MAX - t.l - t.r; t.run = null; ftSet(t); }
  return t;
}
// Um toque no peito parado começa a contar (e pausa o outro); no peito que conta, pausa.
function ftTap(key) {
  const now = Date.now(), old = ftGet(), t = old || { start: now, l: 0, r: 0, run: null, since: 0 };
  if (t.run) t[t.run] += now - t.since;
  t.run = t.run === key ? null : key; t.since = now;
  if (t.run) t.last = t.run;   // "Continuar" na tela de bloqueio volta para este peito
  ftSet(t, !old);
}
function ftPause() { const t = ftGet(); if (t?.run) { t[t.run] += Date.now() - t.since; t.run = null; ftSet(t); } return t; }
// Minutos de cada peito: o mais próximo; menos de 30 segundos não conta.
const ftMin = ms => ms < 30000 ? 0 : Math.max(1, Math.round(ms / MIN));
const hhmm = t => { const d = new Date(t); return pad(d.getHours()) + 'h' + pad(d.getMinutes()); };
const mss = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + pad(s % 60); };
const FT_SIDE = { l: 'esquerdo', r: 'direito' };
function ftSidesHtml(t, now) {
  const one = (key, name) => {
    const run = t?.run === key, ms = t ? ftMs(t, key, now) : 0;
    return `<button class="tside${run ? ' run' : ''}" data-act="ftTap" data-val="${key}" aria-pressed="${run}"><b>${name}</b><span class="tm" id="ft-${key}">${mss(ms)}</span><small>${run ? 'tocar para pausar' : ms ? 'pausado' : 'tocar para começar'}</small></button>`;
  };
  return one('l', 'Esquerdo') + one('r', 'Direito');
}
const ftTotalText = (t, now) => 'Total: ' + dur(ftTotal(t, now)) + ' · começou às ' + hhmm(t.start);
async function ftFinish() {
  const t = ftPause(); if (!t) return;
  const lm = ftMin(t.l), rm = ftMin(t.r);
  if (S?.mode === 'entry') closeSheet();
  if (!lm && !rm) return ftDiscard(t);
  const ev = { kind: 'feed', t: t.start, src: 'breast', side: lm && rm ? 'both' : lm ? 'left' : 'right' };
  if (lm) ev.left_min = lm;
  if (rm) ev.right_min = rm;
  ftSet(null); render();
  const row = await addEntry(ev);
  if (!row) { ftSet(t); return render(); }
  toast(savedText(ev, true), () => deleteEntry(row.id));
}
function ftDiscard(t = ftGet()) {
  if (!t) return;
  ftSet(null);
  if (S?.mode === 'entry') closeSheet(); else render();
  toast('Mamada descartada', () => { ftSet(t); render(); });
}
// A cada segundo: os relógios da folha e da faixa; se o cronômetro pausou sozinho, redesenha.
let ftRun;
setInterval(() => {
  const t = ftGet(), now = Date.now(), run = t ? t.run : undefined;
  if (run !== ftRun) { ftRun = run; if (S?.mode === 'entry' && S.k === 'feed') drawEntry(); if (!S) render(); return; }
  if (!t) return;
  for (const key of ['l', 'r']) { const el = $('ft-' + key); if (el) el.textContent = mss(ftMs(t, key, now)); }
  const tot = $('ftTotal'); if (tot) tot.textContent = ftTotalText(t, now);
  if (stripK === 'feed' && !stripBusy && $('stripT')) $('stripT').textContent = dur(ftTotal(t, now));
}, 1000);

// A Mamada nova abre em Mamadeira para quem só mama na mamadeira ou marcou só Fórmula no que vai nela (Leite + Fórmula não conta).
// Com o cronômetro do peito rodando, abre no Peito, onde ele está.
const newFeedSrc = () => !ftGet() && (st.baby.feeding === 'bottle' || st.baby.bottle_milk === 'formula') ? 'bottle' : 'breast';
// A Mamadeira nova abre no volume da última anotada; na primeira, em 90 se houver o botão, senão vazia.
const firstMl = () => sortedEntries().findLast(e => e.kind === 'feed' && e.src === 'bottle' && e.ml > 0)?.ml
  ?? (bottleMls(st.baby.birth_date).includes(90) ? 90 : '');
function openEntry(k, edit, avulsa) {
  if (!st.baby) return babySheet(null);
  if (k === 'med' && !edit) return medsSheet();
  // Tarefas (08/11): o botão abre a lista da rotina; a tarefa avulsa é o formulário de antes.
  if (k === 'care' && !edit && !avulsa) return tasksSheet();
  // A pomada marcada na Fralda abre a própria troca.
  if (edit?.kind === 'ointment' && edit.diaper_id && st.entries.get(edit.diaper_id)) { edit = st.entries.get(edit.diaper_id); k = 'diaper'; }
  // Um "Dormiu" esquecido (mais de 14 h) não conta: o Sono abre em "Dormiu agora", como na tela inicial.
  const open = liveOpen(sleepIntervals(sortedEntries()).open, Date.now());
  const t = edit ? edit.t : Date.now(), side = edit?.side;
  S = { mode: 'entry', k: k === 'wake' ? 'sleep' : CARE[k] ? 'care' : k, edit, ck: CARE[k] && k !== 'care' || edit?.kind === 'care' ? k : null, base: startOfDay(t), time: hm(t),
        milk: edit ? (edit.milk || '') : ({ formula: 'formula', breast_milk: 'breast_milk', both: 'breast_milk' }[st.baby.bottle_milk] || ''), src: edit ? (edit.src || '') : newFeedSrc(), ml: edit ? (edit.ml || '') : k === 'pump' ? '' : firstMl(),
        l: side === 'left' || side === 'both', r: side === 'right' || side === 'both',
        lmin: edit?.left_min || '', rmin: edit?.right_min || '',
        lml: splitMl(edit)?.[0] || '', rml: splitMl(edit)?.[1] || '',
        pee: edit ? !!edit.pee : false, poo: edit ? !!edit.poo : false, bput: edit?.burp === 'put' || edit?.burp === 'both', bdone: edit?.burp === 'done' || edit?.burp === 'both', psize: edit?.poo_size || null, palert: !!edit?.poo_alert,
        sk: edit ? edit.kind : (open !== null ? 'wake' : 'sleep'), note: edit?.note || '', err: '',
        sym: edit?.symptom || null, temp: edit?.temp_c != null ? String(edit.temp_c).replace('.', ',') : '', dmin: edit?.duration_min || edit?.lap_min || '',
        by: edit?.done_by || null, alone: !!edit?.self_settled,
        oint: new Set(edit?.kind === 'ointment' ? edit.ointments : edit?.kind === 'diaper' ? diaperOint(edit.id)?.ointments || [] : []) };
  S.other = startOfDay(t) < addDays(startOfDay(Date.now()), -1);
  // Sono, Fralda e Ordenha (novos e edição) e Mamada nova abrem a tela curta.
  S.seg = !edit && S.sk === 'wake';
  S.compact = S.k === 'ninar' || S.k === 'sleep' || S.k === 'diaper' || S.k === 'pump' || (!edit && S.k === 'feed') || !!(edit && S.k === 'feed' && (edit.src === 'breast' || edit.src === 'bottle')); S.openO = false; S.openT = false; S.t0 = S.time; S.pl = null; S.plDone = false;
  drawEntry();
}
// Cor do ajuste de horário para cada tipo de registro.
const INK = { wake: 'sleep', vomit: 'vomit', symptom: 'vomit' };
// Telas curtas do Sono e da Mamada (prévia aprovada em 06/11), e da Fralda e da Ordenha (07/11): o caso
// comum num toque, e o resto em "Outras opções" e no horário, recolhidos. O botão grande fica no pé,
// perto do polegar. Sem Observação no Sono, na Mamada e na Ordenha (07/11); a Fralda tem, em Outras opções (08/11).
const orow = (act, txt, open) => `<button class="orow${open ? ' open' : ''}" data-act="${act}" aria-expanded="${open}"><span>${txt}</span><i class="cv" aria-hidden="true">›</i></button>`;
// Relógio redondo do Soneca (item 88). Toca ou arrasta nas horas (anel de fora 1 a 12, de dentro 13 a 00)
// e, ao soltar, passa para os minutos.
const DIAL_R = 104, DIAL_C = 130;
const dialPt = (i, r) => [DIAL_C + r * Math.sin(i * Math.PI / 6), DIAL_C - r * Math.cos(i * Math.PI / 6)];
function dialInner(ink) {
  const [H, M] = S.time.split(':').map(Number), mode = S.dm || 'h', R = DIAL_R;
  let nums = '', hx, hy, knob = 20;
  if (mode === 'h') {
    for (let k = 0; k < 12; k++) {
      const [x, y] = dialPt(k, R * .8); nums += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="16">${k || 12}</text>`;
      const [x2, y2] = dialPt(k, R * .5); nums += `<text x="${x2}" y="${y2 + 4}" text-anchor="middle" font-size="13" opacity=".75">${k ? k + 12 : '00'}</text>`;
    }
    const inner = H === 0 || H > 12; [hx, hy] = dialPt(H % 12, inner ? R * .5 : R * .8); if (inner) knob = 16;
  } else {
    for (let k = 0; k < 12; k++) { const [x, y] = dialPt(k, R * .8); nums += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="16">${pad(k * 5)}</text>`; }
    [hx, hy] = [DIAL_C + R * .8 * Math.sin(M * Math.PI / 30), DIAL_C - R * .8 * Math.cos(M * Math.PI / 30)];
  }
  const shown = mode === 'h' ? pad(H) : pad(M);
  const seg = (m, v) => `<button class="dh${mode === m ? ' on' : ''}" data-act="dm" data-val="${m}" aria-pressed="${mode === m}" aria-label="${m === 'h' ? 'Escolher a hora' : 'Escolher os minutos'}">${v}</button>`;
  return `<div class="dtop">${seg('h', pad(H))}<span class="dcolon">:</span>${seg('m', pad(M))}</div>
    <svg class="dface" viewBox="0 0 260 260" role="img" aria-label="Relógio: toque ou arraste para escolher ${mode === 'h' ? 'a hora' : 'os minutos'}" >
    <circle cx="130" cy="130" r="124" class="dbg"/><line x1="130" y1="130" x2="${hx}" y2="${hy}" class="dhand"/><circle cx="130" cy="130" r="4" class="dpin"/>
    <circle cx="${hx}" cy="${hy}" r="${knob}" class="dknob"/><g class="dnum">${nums}</g><text x="${hx}" y="${hy + 5}" text-anchor="middle" font-size="15" class="dsel">${shown}</text></svg>`;
}
const dialHtml = ink => `<div class="dial" id="dialBox" data-ink="${ink}" style="--di:var(--${ink});--dc:var(--c-${ink})">${dialInner(ink)}</div>`;
// A data da janela do relógio: Hoje, Ontem ou "21 nov".
function tdlgDate() {
  const d0 = startOfDay(computeT()), t0 = startOfDay(Date.now());
  return d0 === t0 ? 'Hoje' : d0 === addDays(t0, -1) ? 'Ontem' : shortDate(localDate(d0));
}
function dialPoint(e) {
  const box = $('dialBox'), sv = box.querySelector('svg'), r = sv.getBoundingClientRect(), sc = r.width / 260;
  const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const ang = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360, dist = Math.hypot(dx, dy) / sc;
  let [H, M] = S.time.split(':').map(Number);
  if ((S.dm || 'h') === 'h') { const k = Math.round(ang / 30) % 12, inner = dist < DIAL_R * .65; H = inner ? (k === 0 ? 0 : k + 12) : (k === 0 ? 12 : k); }
  else M = Math.round(ang / 6) % 60;
  S.time = pad(H) + ':' + pad(M);
  // Na edição, a hora escolhida vale para o dia mais próximo do horário original (00:10 e escolheu 23:50: ontem às 23:50),
  // a menos que a pessoa tenha escolhido a data no seletor.
  if (S.edit && !S.dateSet) {
    const o = S.edit.t, b0 = startOfDay(o); let best = null;
    for (const off of [-1, 0, 1]) { const t = addDays(b0, off) + H * HOUR + M * MIN; if (t > Date.now() + 5 * MIN) continue; if (best === null || Math.abs(t - o) < Math.abs(best - o)) best = t; }
    if (best !== null) S.base = startOfDay(best);
  }
  box.innerHTML = dialInner(box.dataset.ink);
  if ($('tdate')) $('tdate').textContent = tdlgDate();
  $('daySeg')?.insertAdjacentHTML('afterend', daySeg()); $('daySeg')?.remove();
}
let dialDown = false;
document.addEventListener('pointerdown', e => { const b = e.target.closest('#dialBox svg'); if (!b) return; dialDown = true; dialPoint(e); e.preventDefault(); });
document.addEventListener('pointermove', e => { if (dialDown && $('dialBox')) dialPoint(e); });
document.addEventListener('pointerup', () => { if (!dialDown) return; dialDown = false; if ($('dialBox') && (S.dm || 'h') === 'h') { S.dm = 'm'; $('dialBox').innerHTML = dialInner($('dialBox').dataset.ink); } });
// Linha do horário das telas curtas. Item 99: o relógio abre na mesma janela da edição. Na folha, o horário grande na linha toda e,
// embaixo, −5, −10 e −30 min, que somam a cada toque (Patrick, 26/11). Na edição não há atalho.
function timeRow(k) {
  const tc = timeCells(' tbig span2', k);
  return `<div class="g2 tblock">${tc.cell}<div class="g2 g3 span2">${[5, 10, 30].map(m => `<button class="cell qk" data-act="back" data-val="${m}">−${m} min</button>`).join('')}</div></div>` + tc.rest;
}
const sfoot = (k, txt) => `<div class="sfoot">${S.err ? `<div class="err">${esc(S.err)}</div>` : ''}<button class="save sgo k-${k}" data-act="save"><span class="sgi">${ICON[k]}<span>${txt}</span></span></button></div>`;
// Com um sono aberto, Dormiu | Acordou no alto (nasce em Acordou). Outras opções: no Dormiu, "pegou no sono
// sozinha", colo e quem fez; no Acordou, só o colo, e some quando o sono pegou sozinho.
const sleepSeg = () => `<div class="g2 k-sleep" style="background:none">${opt('Dormiu', S.sk === 'sleep', 'sk', 'sleep', 1)}${opt('Acordou', S.sk === 'wake', 'sk', 'wake', 1)}</div>`;
const aloneLabel = () => { const t = aloneText(st.baby.sex); return t[0].toUpperCase() + t.slice(1); };
function drawSleepCompact() {
  let h = head('Sono') + (S.seg ? sleepSeg() : '');
  const whole = S.sk === 'wake' && !movedPlaces(sleepOf(computeT()));
  if (S.sk === 'sleep' || whole) {
    h += orow('openO', 'Outras opções', S.openO);
    if (S.openO) {
      h += '<div class="ofold">';
      if (S.sk === 'sleep') h += `<div class="alone k-sleep" style="background:none">${opt(aloneLabel(), S.alone, 'alone', 1)}</div>`;
      if (whole) h += placePick();
      if (canBy()) h += byHtml('sleep', 'Quem fez');
      h += '</div>';
    }
  }
  h += timeRow('sleep');
  // "Dormiu agora" salva com a hora de agora; mexeu em algo, o botão vira "Dormiu" (no Acordou, "Salvar"): ao lado do
  // "Começar a ninar", "Salvar" não dizia que era o registro de sono (usuário, 28/12).
  const changed = S.openO || S.time !== S.t0 || S.base !== startOfDay(Date.now());
  let foot = sfoot('sleep', changed ? (S.sk === 'sleep' ? 'Dormiu' : 'Salvar') : S.sk === 'sleep' ? 'Dormiu agora' : 'Acordou agora');
  if (S.sk === 'sleep' && !ninarOpen() && !S.seg) foot = foot.replace('<button class="save', `<button class="save sgo nstart" data-act="ninar"><span class="sgi">${ICON.ninar}<span>Começar a ninar</span></span></button><button class="save`);
  h += foot;
  openPanel(h);
}
// RASCUNHO item 146. Sem troca de lugar no meio: Colo | Berço vale para o sono todo (item 34). Com troca:
// o total de cada um e, embaixo, cada toque com a hora, que dá para corrigir ou apagar.
const movedPlaces = e => !!e?.places?.some(x => x.t > e.t + MIN);
const editSleep = () => !S.edit ? sleepOf(computeT()) : S.edit.kind === 'sleep' ? S.edit : sleepOf(S.edit.t);
const editEnd = () => { const e = editSleep(); return S.edit?.kind === 'wake' ? computeT() : sortedEntries().find(x => x.kind === 'wake' && x.t > e.t)?.t ?? Date.now(); };
const editPlaces = () => S.pl ?? (editSleep()?.places || []);
const whole = p => editPlaces()[0]?.p === p;
function placePick() {
  return `<div class="g2 k-sleep" style="background:none">${opt('Colo', whole('colo'), 'pw', 'colo', 1)}${opt('Berço', whole('berco'), 'pw', 'berco', 1)}</div>`;
}
function placeBlock() {
  const e = editSleep(); if (!e) return '';
  const ps = editPlaces(), moved = ps.some(x => x.t > e.t + MIN), next = ps.at(-1)?.p === 'berco' ? 'colo' : 'berco';
  const add = `<button class="padd span2" data-act="padd">+ ${next === 'berco' ? 'Coloquei no berço' : 'Voltou para o colo'}</button>`;
  if (!moved) {
    const old = !ps.length && !S.pl && e.lap_min ? `<div class="g2"><div class="ptot span2"><small>no colo</small><b>${dur(e.lap_min * MIN)}</b></div></div>` : '';
    return old + placePick() + `<div class="g2">${add}</div>`;
  }
  const parts = placeParts(e, e.t, editEnd());
  const tot = (p, n) => `<div class="ptot"><small>${n}</small><b>${dur(placeSum(parts, p))}</b></div>`;
  return `<div class="g2">${tot('colo', 'no colo')}${tot('berco', 'no berço')}${ps.map((x, i) => x.t <= e.t + MIN ? '' :
    `<div class="pmove span2"><button data-act="popen" data-val="${i}"><span>${x.p === 'berco' ? 'Coloquei no berço' : 'Voltou para o colo'}</span><b>${hm(x.t)}</b><span class="pen" aria-hidden="true">${ICON.edit}</span></button><button class="pdel" data-act="pdel" data-val="${i}" aria-label="Apagar">×</button></div>`).join('')}${add}</div>`;
}
// Edição do Sono (item 88): a grade da edição da Mamada. Dormiu | Acordou; minutos no colo; horário grande e
// centralizado, como no registro novo; "pegou no sono sozinha" na linha toda; Quem fez.
function drawSleepEditCompact() {
  S.sfix = true;
  const tc = timeCells(' tbig span2', 'sleep');
  let h = editHead() + `<div class="sbody">${sleepSeg()}`;
  h += `<div class="g2">${tc.cell}</div>`;
  h += placeBlock();
  if (S.sk === 'sleep') h += `<div class="g2 k-sleep" style="background:none">${opt(aloneLabel(), S.alone, 'alone', 1, 1).replace('opt big', 'opt big span2')}</div>`;
  h += whoRows('sleep') + '</div>' + sfoot('sleep', 'Salvar') + tc.rest;
  openPanel(h); fitWho();
}
// Edição da Mamada (item 88), no desenho da tela curta.
const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/></svg>';
// v10d: o horário é sempre um cartão de uma coluna da grade. Tocar nele abre só o relógio numa janela pequena por cima da folha
// (a folha fica atrás, escurecida), com Cancelar e OK. Cancelar devolve a hora e o dia que estavam antes de abrir.
function timeCells(more = '', kind = 'feed') {
  const d0 = startOfDay(computeT()), t0 = startOfDay(Date.now());
  const day = d0 < addDays(t0, -1) ? shortDate(localDate(d0)) + ', ' : d0 === addDays(t0, -1) ? 'Ontem, ' : '';
  const cell = `<button class="cell tm${more}" data-act="openT" aria-haspopup="dialog" aria-label="Horário: ${day}${S.time}. Editar o horário"><span class="v">${day}${S.time}</span><span class="pen" aria-hidden="true">${ICON.edit}</span></button>`;
  if (!S.openT) return { cell, rest: '' };
  const dt = tdlgDate(), lo = localDate(addDays(t0, -BACK_DAYS)), hi = localDate(Date.now());
  return { cell, rest: `<div class="tdlg"><div class="tscrim" data-act="tcancel"></div><div class="tbox t-${kind}" role="dialog" aria-modal="true" aria-label="Horário">
    <div class="g2 tdate"><div class="cell tm datrow"><span class="v" id="tdate">${dt}</span><span class="pen" aria-hidden="true">${ICON.edit}</span><input type="date" id="dayNative" min="${lo}" max="${hi}" value="${localDate(d0)}" aria-label="Data: ${dt}. Escolher a data"></div></div>
    ${dialHtml(kind)}
    <div class="g2 tbtns"><button data-act="tcancel">Cancelar</button><button class="ok" data-act="tok">OK</button></div></div></div>` };
}
// Edição da Mamadeira (item 88): mesma grade do peito. Quantidade (− 140 ml +) na linha toda e, embaixo, o horário grande; os atalhos de 30 a 180 ml
// saem da edição (o campo aceita digitar). "Quem fez" só com duas pessoas ou mais, dois botões por linha, com o rótulo em cima.
// Item 96: Leite materno | Fórmula, uma em cada coluna. Nasce no padrão do bebê (Fórmula já vem marcada; "Leite + Fórmula" começa em Leite materno; sem padrão: nenhuma);
// mamadeira antiga não tem tipo; tocar de novo desmarca.
const milkRow = () => `<div class="g2 k-feed" style="background:none">${opt('Leite materno', S.milk === 'breast_milk', 'milk', 'breast_milk', 1)}${opt('Fórmula', S.milk === 'formula', 'milk', 'formula', 1)}</div>`;
function whoRows(k) {
  if (!canBy()) return '';
  const ms = [...st.members].sort((a, b) => (b.user_id === st.user.id) - (a.user_id === st.user.id));
  return `<div class="g2 k-${k}${ms.length <= 3 ? ' g3 who' : ''}" style="background:none"><div class="lbl span2">Quem fez</div>${ms.map(m => opt(m.user_id === st.user.id ? 'Você' : esc(firstName(m.user_id)), S.by === m.user_id, 'by', esc(m.user_id), 1)).join('')}</div>`;
}
function mlEditRows(timeCell) {
  return `<div class="g2"><div class="cell mlcell span2"><div class="step"><button data-act="mlstep" data-val="-10" aria-label="Menos 10 ml">−</button><input id="mlIn" inputmode="numeric" value="${esc(S.ml)}" placeholder="0" aria-label="Mililitros"><em>ml</em><button data-act="mlstep" data-val="10" aria-label="Mais 10 ml">+</button></div></div></div><div class="g2">${timeCell}</div>${whoRows('feed')}`;
}
// "Quem fez" numa linha só: nome comprido não vira reticências, a fonte da linha toda diminui (de 18 até 13 px, o mínimo legível) até caber no botão.
function fitWho() {
  const bs = [...document.querySelectorAll('#sheet .g3.who .opt.big')]; if (!bs.length) return;
  let px = 18; const over = () => bs.some(b => b.scrollWidth > b.clientWidth);
  bs.forEach(b => { b.style.fontSize = px + 'px'; });
  while (px > 13 && over()) { px--; bs.forEach(b => { b.style.fontSize = px + 'px'; }); }
}
const editHead = () => `<div class="grab"></div><div class="shead"><h3>Editar</h3><div class="rt"><button class="tr" data-act="del" aria-label="Apagar registro">${TRASH}</button><button class="x" data-act="close" aria-label="Fechar">×</button></div></div>`;
function drawFeedEditCompact() {
  let h = editHead();
  S.sfix = true;   // cabeçalho e Salvar fixos, só o meio rola
  // Grade invisível de 2 colunas (veja .g2 no styles.css). Peito | Mamadeira; Esquerdo | Direito (minutos dentro do cartão) e o Total embaixo; horário grande na linha toda.
  const tc = timeCells(' tbig span2');
  h += `<div class="sbody"><div class="g2 k-feed" style="background:none">${opt('Peito', S.src === 'breast', 'src', 'breast', 1)}${opt('Mamadeira', S.src === 'bottle', 'src', 'bottle', 1)}</div>
      ${S.src === 'bottle' ? milkRow() + mlEditRows(tc.cell) : `${sideCols(`<div class="cell tcell span2" id="total">${totalText() || 'Total: –'}</div>`)}
      <div class="g2">${tc.cell}</div>`}</div>` + sfoot('feed', 'Salvar') + tc.rest;
  openPanel(h); fitWho();
}
function drawFeedCompact() {
  let h = head('Mamada') + `<div class="seg k-feed" style="background:none">${opt('Peito', S.src === 'breast', 'src', 'breast', 1)}${opt('Mamadeira', S.src === 'bottle', 'src', 'bottle', 1)}</div>`;
  if (S.src === 'breast') {
    // Tocar num peito já começa o cronômetro: a tela fecha e a faixa sai do botão Mamada.
    const lb = lastBreast(sortedEntries());
    h += `<div><div class="lbl">Qual peito</div>${lb ? `<div class="hint">Última no peito: ${esc(SIDE_SHORT[lb.side])}, ${esc(ago(lb.t))}</div>` : ''}<div class="tsides">${ftSidesHtml(null, Date.now())}</div></div>`;
    h += orow('openO', 'Outras opções', S.openO);
    if (S.openO) {
      h += `<div class="ofold"><div><div class="lbl">Digitar os minutos</div>${sideCols()}<div class="total" id="total">${S.edit ? totalText() : ''}</div></div></div>`;
      h += timeRow('feed') + sfoot('feed', 'Salvar');
    }
    return openPanel(h);
  }
  // Mamadeira: os atalhos e, ao lado de 150 e 180, o campo de ml com − e + (dá para digitar qualquer valor).
  h += milkRow();
  h += `<div class="mlg" role="group" aria-label="Quantidade">${bottleMls(st.baby.birth_date).map(v => opt(v + ' ml', +S.ml === v, 'ml', v)).join('')}
    <div class="mls"><button data-act="mlstep" data-val="-10" aria-label="Menos 10 ml">−</button><label><input id="mlIn" inputmode="numeric" value="${esc(S.ml)}" placeholder="0" aria-label="Mililitros"><em>ml</em></label><button data-act="mlstep" data-val="10" aria-label="Mais 10 ml">+</button></div></div>`;
  if (canBy()) { h += orow('openO', 'Outras opções', S.openO); if (S.openO) h += `<div class="ofold">${byHtml('feed', 'Quem fez')}</div>`; }
  h += timeRow('feed') + sfoot('feed', 'Salvar');
  openPanel(h);
}
// Fralda: Xixi e Cocô; com cocô, o tamanho (sem título) e o alerta marrom. Outras opções sempre, por
// causa da Observação (08/11); o Quem fez só com duas pessoas ou mais.
function drawDiaperCompact() {
  let h = head('Fralda') + `<div class="seg k-diaper" style="background:none">${opt('Xixi', S.pee, 'pee', 1, 1)}${opt('Cocô', S.poo, 'poo', 1, 1)}</div>`;
  if (S.poo) h += `<div>${pooHtml()}</div>`;
  S.wig = false;
  h += ointList() || ointNudge();
  h += orow('openO', 'Outras opções', S.openO);
  if (S.openO) h += `<div class="ofold">${canBy() ? byHtml('diaper', 'Quem fez') : ''}${noteField('Observação (opcional)')}</div>`;
  h += timeRow('diaper') + sfoot('diaper', 'Salvar');
  openPanel(h);
}
// Edição da Fralda (item 88): a grade da edição da Mamada. Xixi | Cocô; com cocô, os quatro tamanhos numa linha e o
// alerta marrom; Pomada; horário grande e centralizado, como no registro novo; Quem fez; Observação.
function drawDiaperEditCompact() {
  S.sfix = true;
  const tc = timeCells(' tbig span2', 'diaper');
  let h = editHead() + `<div class="sbody"><div class="g2 k-diaper" style="background:none">${opt('Xixi', S.pee, 'pee', 1, 1)}${opt('Cocô', S.poo, 'poo', 1, 1)}`;
  if (S.poo) h += `<div class="span2 dpoo">${pooHtml()}</div>`;
  S.wig = false;
  h += `</div>${ointList(diaperOint(S.edit.id)?.ointments)}<div class="g2">${tc.cell}</div>${whoRows('diaper')}`;
  h += `<div class="g2"><div class="span2 dnote">${noteField('Observação (opcional)')}</div></div></div>` + sfoot('diaper', 'Salvar') + tc.rest;
  openPanel(h); fitWho();
}
// Ordenha: a última ordenha, o peito (opcional, um ou os dois) e os ml, como na mamadeira. Sem "Quem fez"
// (só quem amamenta faz), então sem Outras opções.
function drawPumpCompact() {
  const lp = sortedEntries().findLast(e => e.kind === 'pump');
  const last = lp ? 'Última ordenha: ' + [lp.ml ? lp.ml + ' ml' : '', SIDE_SHORT[lp.side] || '', ago(lp.t)].filter(Boolean).join(', ') : '';
  let h = head('Ordenha') + `<div>${last ? `<div class="hint">${esc(last)}</div>` : ''}<div class="seg k-pump" style="background:none">${opt('Esquerdo', S.l, 'pick', 'l', 1)}${opt('Direito', S.r, 'pick', 'r', 1)}</div></div>`;
  h += S.l && S.r ? sideMl() : `<div><div class="lbl">Quantidade</div><div class="mlg k-pump" role="group" aria-label="Quantidade" style="background:none">${[30, 60, 90, 120, 150, 180].map(v => opt(v + ' ml', +S.ml === v, 'ml', v)).join('')}
    <div class="mls"><button data-act="mlstep" data-val="-10" aria-label="Menos 10 ml">−</button><label><input id="mlIn" inputmode="numeric" value="${esc(S.ml)}" placeholder="0" aria-label="Mililitros"><em>ml</em></label><button data-act="mlstep" data-val="10" aria-label="Mais 10 ml">+</button></div></div></div>`;
  h += timeRow('pump') + sfoot('pump', 'Salvar');
  openPanel(h);
}
// Edição da Ordenha (item 88): a grade da edição da Mamada. Esquerdo | Direito; a quantidade na linha toda (os atalhos
// de 30 a 180 ml saem da edição, como na Mamadeira); horário grande e centralizado, como no registro novo.
function drawPumpEditCompact() {
  S.sfix = true;
  const tc = timeCells(' tbig span2', 'pump');
  let h = editHead() + `<div class="sbody"><div class="g2 k-pump" style="background:none">${opt('Esquerdo', S.l, 'pick', 'l', 1)}${opt('Direito', S.r, 'pick', 'r', 1)}</div>`;
  h += S.l && S.r ? sideMl() : `<div class="g2 k-pump" style="background:none"><div class="cell mlcell span2"><div class="step"><button data-act="mlstep" data-val="-10" aria-label="Menos 10 ml">−</button><input id="mlIn" inputmode="numeric" value="${esc(S.ml)}" placeholder="0" aria-label="Mililitros"><em>ml</em><button data-act="mlstep" data-val="10" aria-label="Mais 10 ml">+</button></div></div></div>`;
  h += `<div class="g2">${tc.cell}</div></div>` + sfoot('pump', 'Salvar') + tc.rest;
  openPanel(h);
}
// Os dois peitos marcados (item 112): um campo de ml para cada um, e a soma em "Total". Com os dois vazios,
// vale o total que já estava (registro antigo, ou digitado antes de marcar o segundo peito).
function sideMl() {
  const col = (s, lado) => `<div class="mls"><button data-act="mlstep" data-val="-10" data-side="${s}" aria-label="Menos 10 ml, ${lado}">−</button><label><input id="ml-${s}" data-side="${s}" inputmode="numeric" value="${esc(S[s + 'ml'])}" placeholder="0" aria-label="Mililitros, ${lado}"><em>ml</em></label><button data-act="mlstep" data-val="10" data-side="${s}" aria-label="Mais 10 ml, ${lado}">+</button></div>`;
  return `<div><div class="lbl" id="mlTotal">${mlTotalText()}</div><div class="g2 mlsides">${col('l', 'peito esquerdo')}${col('r', 'peito direito')}</div></div>`;
}
const mlTotalText = () => 'Total: ' + (+S.ml || 0) + ' ml';
const sideSum = () => (+S.lml || 0) + (+S.rml || 0) || '';
const noteField = ph => `<input class="field" id="noteIn" maxlength="300" placeholder="${ph}" value="${esc(S.note)}">`;
// O tamanho do cocô e, embaixo, o alerta marrom, para quando vazou da fralda.
const pooHtml = () => `<div class="psize">${Object.entries(POO_SIZE).map(([id, n]) => opt(n[0].toUpperCase() + n.slice(1), S.psize === id, 'psize', id)).join('')}</div>
    <button class="brown${S.palert ? ' on' : ''}${S.wig ? ' wig' : ''}" data-act="palert" aria-pressed="${S.palert}">${ICON.siren}<span><b>Alerta marrom</b><small>aperte em caso de emergência</small></span></button>`;

// Pomada na Fralda e na tarefa avulsa (prévia de 08/11): as pomadas da família numa lista de marcar, com
// o círculo da dose. Sem nenhuma cadastrada, não aparece. extra: os nomes de um registro antigo que já
// não estão na lista (para dar para desmarcar).
const ointRoutine = () => st.routines.find(r => r.kind === 'ointment');
function ointList(extra) {
  const names = [...new Set([...(ointRoutine()?.items || []), ...(extra || [])])];
  if (!names.length) return '';
  return `<div><div class="lbl">Pomada</div><div class="olist">${names.map(n => { const on = S.oint.has(n);
    return `<button class="oline${on ? ' on' : ''}" data-act="oint" data-val="${esc(n)}" role="checkbox" aria-checked="${on}"><span class="ck">${CHECK}</span><span>${esc(n)}</span></button>`; }).join('')}</div></div>`;
}
// Sem pomada cadastrada (prévia de 09/11, https://claude.ai/artifact/LuTpMQ8LQ3uGNeqHBY1hBo): no lugar da
// lista, o aviso que leva à tela da Pomada. Some 15 dias depois de aparecer pela primeira vez neste
// celular, para este bebê, se ninguém cadastrar pomada (Patrick, 09/11). Antes do 023, não aparece.
const NUDGE_DAYS = 15;
function ointNudge() {
  if (!st.routinesOk || ointRoutine()) return '';
  const k = 'cad-pomada-aviso-' + st.baby.id, first = +lsGet(k) || 0, now = Date.now();
  if (!first) lsSet(k, String(now));
  if (first && now - first > NUDGE_DAYS * DAY) return '';
  return `<div><div class="lbl">Pomada</div><button class="ointcfg" data-act="ointCfg">${ICON.ointment}<span>Configure aqui as pomadas</span><i class="cv" aria-hidden="true">›</i></button></div>`;
}
// A pomada marcada numa troca de fralda.
const diaperOint = id => { for (const e of st.entries.values()) if (e.kind === 'ointment' && e.diaper_id === id) return e; return null; };

function drawNinarNew() {
  const changed = S.time !== S.t0 || S.base !== startOfDay(Date.now());
  openPanel(head('Ninar') + timeRow('ninar') + sfoot('ninar', changed ? 'Salvar' : 'Ninar agora'));
}
// Edição do Ninar: a grade da edição do Sono. Minutos (só na ninada encerrada) e o horário em que começou.
function drawNinarEdit() {
  S.sfix = true;
  // O fim fica parado quando o começo muda: a Duração é recalculada no OK do relógio (item 131). Mudar a
  // Duração muda o fim e mantém o começo.
  if (S.edit.duration_min != null && !S.openT) {
    const t = computeT();
    if (S.nstart !== undefined && t !== S.nstart) {
      if (S.dmin) S.nend = S.nstart + S.dmin * MIN;
      S.dmin = lullShift(S.nend, t);
    } else if (S.dmin) S.nend = t + S.dmin * MIN;
    S.nstart = t;
  }
  const tc = timeCells(' tbig span2', 'ninar');
  let h = editHead() + '<div class="sbody">';
  if (S.edit.duration_min != null) h += '<div class="g2 k-ninar" style="background:none"><div class="lbl span2">Duração</div><div class="cell mlcell span2 nmin"><div class="step"><button data-act="lapstep" data-val="-1" aria-label="Menos 1 minuto">−</button>'
    + `<input id="durIn" inputmode="numeric" value="${esc(S.dmin)}" aria-label="Minutos ninando"><em>min</em><button data-act="lapstep" data-val="1" aria-label="Mais 1 minuto">+</button></div></div></div>`;
  h += `<div class="g2">${tc.cell}</div></div>` + sfoot('ninar', 'Salvar') + tc.rest;
  openPanel(h);
}
function drawEntry() {
  const k = S.k, c = 'k-' + k;
  if (k === 'ninar') return S.edit ? drawNinarEdit() : drawNinarNew();
  if (S.compact && k === 'sleep') return S.edit ? drawSleepEditCompact() : drawSleepCompact();
  if (S.compact && S.edit && k === 'feed') return drawFeedEditCompact();
  if (S.compact && k === 'feed' && !S.manual && !ftGet()) return drawFeedCompact();
  if (S.compact && k === 'diaper') return S.edit ? drawDiaperEditCompact() : drawDiaperCompact();
  if (S.compact && k === 'pump') return S.edit ? drawPumpEditCompact() : drawPumpCompact();
  let h = head(S.edit ? (k === 'symptom' ? 'Editar sintoma' : k === 'care' ? 'Editar tarefa' : 'Editar ' + TITLE[k].toLowerCase()) : TITLE[k]);
  if (k === 'feed') {
    h += `<div><div class="lbl">Como foi</div><div class="seg ${c}" style="background:none">${opt('Peito', S.src === 'breast', 'src', 'breast', 1)}${opt('Mamadeira', S.src === 'bottle', 'src', 'bottle', 1)}</div></div>`;
    // Mamada nova no peito: o cronômetro. "Digitar os minutos" volta para os minutos digitados.
    if (S.src === 'breast' && !S.edit && !S.manual) {
      const t = ftGet(), now = Date.now(), lb = !t && lastBreast(sortedEntries());
      h += `<div><div class="lbl">Qual peito</div>${lb ? `<div class="hint">Última no peito: ${esc(SIDE_SHORT[lb.side])}, ${esc(ago(lb.t))}</div>` : ''}<div class="tsides">${ftSidesHtml(t, now)}</div>${t ? `<div class="total" id="ftTotal">${ftTotalText(t, now)}</div>` : ''}</div>`;
      if (t) h += `<button class="save" data-act="ftEnd">Terminar mamada</button>`;
      h += `<div class="ftlinks"><button class="lnk" data-act="ftManual">Digitar os minutos</button>${t ? '<button class="lnk mut" data-act="ftDrop">Descartar mamada</button>' : ''}</div>`;
      return openPanel(h);
    }
    if (S.src === 'breast') {
      const lb = !S.edit && lastBreast(sortedEntries());
      h += `<div><div class="lbl">Qual peito <small>(minutos opcionais)</small></div>${lb ? `<div class="hint">Última no peito: ${esc(SIDE_SHORT[lb.side])}, ${esc(ago(lb.t))}</div>` : ''}${sideCols()}<div class="total" id="total">${S.edit ? totalText() : ''}</div></div>`;
    }
    if (S.src === 'bottle') h += mlBlock(k);
  }
  if (k === 'diaper') h += `<div><div class="lbl">Marque o que tinha</div><div class="seg ${c}" style="background:none">${opt('Xixi', S.pee, 'pee', 1, 1)}${opt('Cocô', S.poo, 'poo', 1, 1)}</div></div>`;
  // Com cocô: o tamanho, opcional, e embaixo o alerta marrom, para quando vazou da fralda.
  if (k === 'diaper' && S.poo) h += `<div>${pooHtml()}</div>`;
  if (k === 'diaper') h += ointList(S.edit && diaperOint(S.edit.id)?.ointments) || (S.edit ? '' : ointNudge());
  S.wig = false;   // a sirene balança só no toque que liga o alerta, não a cada redesenho
  if (k === 'other') h += `<div><div class="lbl">O que aconteceu</div><input class="field" id="noteIn" placeholder="Consulta com o pediatra" value="${esc(S.note)}"></div>`;
  if (k === 'med') h += `<div class="soft"><b>${esc(label(S.edit))}</b> · ${esc(detail(S.edit))}</div>`;
  // Sintomas: o que aconteceu; a febre pode ter a temperatura, a cólica e o choro a duração.
  if (k === 'symptom') {
    const opts = S.edit ? SYMPTOM_OPTS.filter(([id]) => id !== 'vomito') : SYMPTOM_OPTS;
    h += `<div><div class="lbl">O que aconteceu</div><div class="seg ${c}" style="background:none">${opts.map(([id, n]) => opt(n, S.sym === id, 'sym', id)).join('')}</div></div>`;
    if (S.sym === 'febre') h += `<div><div class="lbl">Temperatura <small>(opcional)</small></div><div class="ml"><input id="tempIn" inputmode="decimal" class="tbox" value="${esc(S.temp)}" aria-label="Temperatura em graus Celsius"><em>°C</em></div></div>`;
    if (withDuration(S.sym)) h += `<div><div class="lbl">Quanto tempo durou <small>(opcional)</small></div><div class="ml"><input id="durIn" inputmode="numeric" value="${esc(S.dmin)}" placeholder="30" aria-label="Minutos"><em>min</em></div></div>`;
  }
  // Tarefa avulsa: qual foi; tummy time e banho de sol podem ter os minutos; a pomada, quais foram
  // passadas; a outra tarefa, o que foi feito.
  if (k === 'care') {
    h += `<div><div class="lbl">Qual tarefa</div><div class="copts">${Object.entries(CARE).map(([id, n]) => `<button class="copt${S.ck === id ? ' on' : ''}" data-act="ck" data-val="${id}" aria-pressed="${S.ck === id}">${ICON[id]}<span>${id === 'care' ? 'Outra' : n}</span></button>`).join('')}</div></div>`;
    if (S.ck === 'ointment') h += ointList(S.edit?.ointments) || '<div class="soft">Cadastre as pomadas em Tarefas, na Pomada para assadura.</div>';
    if (CARE_MIN.includes(S.ck)) h += `<div><div class="lbl">Quanto tempo <small>(opcional)</small></div><div class="ml"><input id="durIn" inputmode="numeric" value="${esc(S.dmin)}" placeholder="10" aria-label="Minutos"><em>min</em></div>
      <div class="seg" style="margin-top:8px">${CARE_CHIPS.map(m => `<button class="small${+S.dmin === m ? ' on' : ''}" data-act="dchip" data-val="${m}">${m} min</button>`).join('')}</div></div>`;
    // Arroto: como xixi e cocô, um ou os dois; cada registro é só o momento, sem tempo.
    if (S.ck === 'burp') h += `<div><div class="lbl">Marque o que aconteceu</div><div class="seg ${c}" style="background:none">${opt('Pôs para arrotar', S.bput, 'bput', 1, 1)}${opt('Arrotou', S.bdone, 'bdone', 1, 1)}</div></div>`;
  }
  // Mamada nova (minutos depois do cronômetro, ou mamadeira com ele correndo): o mesmo horário em janela (item 99) e o mesmo Salvar (item 94).
  if (k === 'feed' && !S.edit) {
    if (canBy()) h += byHtml(k, 'Quem fez');
    return openPanel(h + timeRow('feed') + sfoot('feed', 'Salvar'));
  }
  h += daySeg();
  if (S.other) h += `<div><div class="lbl">Dia</div><input class="field" type="date" id="dayIn" min="${localDate(addDays(startOfDay(Date.now()), -BACK_DAYS))}" max="${localDate(Date.now())}" value="${localDate(S.base)}"></div>`;
  h += `<div><div class="lbl">Horário</div>${clockHtml('timeIn', S.time, INK[k] || k)}${QUICK_TIME}</div>`;
  if (canBy()) h += byHtml(k, k === 'med' ? 'Quem deu' : 'Quem fez');
  // Sono, Mamada e Ordenha não têm Observação (07/11), nem ao editar; a que já existe continua salva.
  if (!['other', 'sleep', 'feed', 'pump'].includes(k)) h += noteField((k === 'symptom' && S.sym === 'outro') || (k === 'care' && S.ck === 'care') ? 'O que foi feito' : 'Observação (opcional)');
  if (S.err) h += `<div class="err">${esc(S.err)}</div>`;
  // Na tarefa avulsa o mesmo botão confirma ao salvar (item 87).
  h += k === 'care' ? `<button class="save sgo" data-act="save"><span class="sgi">Salvar</span></button>` : `<button class="save" data-act="save">Salvar</button>`;
  if (k === 'symptom') h += '<p class="dim">O Soneca só anota o que a família marcar; não avalia nem orienta.</p>';
  if (S.edit) h += '<button class="del" data-act="del">Apagar registro</button>';
  openPanel(h);
}
// Um pouco de humor só na rotina. O Cocolossal e o alerta marrom têm frase sempre; nos outros registros
// novos da rotina, uma frase sorteada a cada 3 (nunca a mesma duas vezes seguidas). Remédio, sintomas,
// vômito, peso e os cuidados fora o banho ficam só com "Salvo". Editar não ganha frase.
const CHEER = {
  feed: ['Barriguinha cheia.', 'Mais uma pra conta.', 'Leite servido.'],
  pump: ['Estoque reforçado.'],
  sleep: ['Shhh…', 'Bons sonhos.', 'Silêncio na casa.'],
  wake: ['Tô vivo, gente!', 'De volta ao mundo.'],
  pee: ['Bebê sequinho.', 'Troca feita.'],
  poo: ['Missão cumprida.'],
  bath: ['Cheirinho de bebê.'],
};
function cheer(ev) {
  const list = CHEER[ev.kind === 'diaper' ? (ev.poo ? 'poo' : 'pee') : ev.kind];
  if (!list || ++cheer.n % 3) return '';
  const opts = list.length > 1 ? list.filter(p => p !== cheer.last) : list;
  cheer.last = opts[Math.floor(Math.random() * opts.length)];
  return '. ' + cheer.last;
}
cheer.n = 0;
const savedText = (ev, fresh) => ev.poo_alert ? 'Alerta marrom às ' + hm(ev.t) + '. Coragem!'
  : ev.poo_size === 'gigante' ? 'Salvo às ' + hm(ev.t) + '. Que fralda!'
  // Febre: o aviso repete o que foi anotado, sem interpretar ("Febre de 38,5 °C anotada às 03:12").
  : ev.kind === 'symptom' && ev.symptom === 'febre' ? 'Febre' + (ev.temp_c != null
    ? ' de ' + tempText(ev.temp_c) : '') + ' anotada às ' + hm(ev.t)
  : 'Salvo às ' + hm(ev.t) + (fresh ? cheer(ev) : '');
function computeT() {
  const [H, M] = (S.time || hm(Date.now())).split(':').map(Number);
  let t = S.base + H * HOUR + M * MIN;
  // Hoje com uma hora que ainda não chegou: foi ontem. Outro dia escolhido vale como está.
  if (!S.edit && S.base === startOfDay(Date.now()) && t > Date.now() + 5 * MIN) t -= DAY;
  return t;
}
// Hoje / Ontem / Outro dia, em cima do relógio (Bruno, 16/10): até 30 dias para trás, decidido em 27/10.
const BACK_DAYS = 30;
function daySeg() {
  const d0 = startOfDay(computeT()), t0 = startOfDay(Date.now());
  const on = S.other ? 'other' : d0 === t0 ? 'today' : d0 === addDays(t0, -1) ? 'yesterday' : 'other';
  return `<div class="seg" id="daySeg">${opt('Hoje', on === 'today', 'day', 'today')}${opt('Ontem', on === 'yesterday', 'day', 'yesterday')}${opt('Outro dia', on === 'other', 'day', 'other')}</div>`;
}
async function saveEntry(btn) {
  const k = S.k;
  if (k === 'ninar') {
    if (!S.edit) return ninarStart(btn);
    const min = +S.dmin;
    if (S.edit.duration_min != null && !(min >= 1 && min <= 600)) { S.err = 'O tempo vai de 1 a 600 minutos.'; return drawEntry(); }
    busy(btn, true);
    const conf = confirmSave(btn, CHECK), t = computeT();
    if (await updateEntry(S.edit.id, { kind: 'ninar', t, note: S.edit.note, duration_min: S.edit.duration_min != null ? min : null })) { await conf?.done; closeSheet(); toast(savedText({ kind: 'ninar', t })); }
    else { conf?.cancel(); busy(btn, false); }
    return;
  }
  if (k === 'diaper' && !S.pee && !S.poo) { S.err = 'Marque xixi, cocô ou os dois.'; return drawEntry(); }
  if (k === 'other' && !S.note.trim()) { S.err = 'Escreva o que aconteceu.'; return drawEntry(); }
  if (k === 'feed' && !S.src) { S.err = 'Escolha peito ou mamadeira.'; return drawEntry(); }
  if (k === 'feed' && S.src === 'bottle' && !S.edit && !(+S.ml > 0)) { S.err = 'Informe quantos ml.'; return drawEntry(); }
  if (k === 'pump' && !(+S.ml > 0)) { S.err = 'Informe quantos ml saíram.'; return drawEntry(); }
  if ((k === 'pump' || (k === 'feed' && S.src === 'bottle')) && +S.ml > 1000) { S.err = 'No máximo 1000 ml.'; return drawEntry(); }
  const okMin = v => v === '' || (+v >= 1 && +v <= 180);
  if (k === 'feed' && S.src === 'breast' && !(okMin(S.lmin) && okMin(S.rmin))) { S.err = 'O tempo em cada peito vai de 1 a 180 min.'; return drawEntry(); }
  const temp = parseFloat(String(S.temp).replace(',', '.')), dmin = +S.dmin;
  if (k === 'symptom') {
    if (!S.sym) { S.err = 'Escolha o que aconteceu.'; return drawEntry(); }
    if (S.sym === 'outro' && !S.note.trim()) { S.err = 'Escreva o que aconteceu.'; return drawEntry(); }
    if (S.sym === 'febre' && S.temp !== '' && !(temp >= 34 && temp <= 43)) { S.err = 'A temperatura vai de 34 a 43 °C. Ex.: 37,8'; return drawEntry(); }
    if (withDuration(S.sym) && S.dmin !== '' && !(dmin >= 1 && dmin <= 600)) { S.err = 'A duração vai de 1 a 600 minutos.'; return drawEntry(); }
  }
  if (k === 'care') {
    if (!S.ck) { S.err = 'Escolha a tarefa.'; return drawEntry(); }
    if (S.ck === 'ointment' && !S.oint.size) { S.err = 'Marque a pomada que passou.'; return drawEntry(); }
    if (S.ck === 'care' && !S.note.trim()) { S.err = 'Escreva o que foi feito.'; return drawEntry(); }
    if (S.ck === 'burp' && !S.bput && !S.bdone) { S.err = 'Marque pôs para arrotar, arrotou ou os dois.'; return drawEntry(); }
    if (CARE_MIN.includes(S.ck) && S.dmin !== '' && !(dmin >= 1 && dmin <= 600)) { S.err = 'O tempo vai de 1 a 600 minutos.'; return drawEntry(); }
  }
  if (k === 'sleep' && S.dmin !== '' && !(dmin >= 1 && dmin <= 600) && lapShown()) { S.err = 'O tempo no colo vai de 1 a 600 minutos.'; return drawEntry(); }
  // Vômito, escolhido em Sintomas, grava o registro de vômito de sempre. A tarefa avulsa grava a tarefa escolhida.
  const ev = { kind: k === 'sleep' ? S.sk : k === 'symptom' && S.sym === 'vomito' ? 'vomit' : k === 'care' ? S.ck : k, t: computeT() };
  // Na tela curta, sem mexer no horário, vale o instante do toque (não o minuto cheio): assim um "Dormiu
  // agora" logo depois de um "Acordou" fica depois dele.
  // Só no registro novo: a edição guarda o horário que já estava salvo.
  if (!S.edit && S.compact && S.time === S.t0 && S.base === startOfDay(Date.now())) ev.t = Date.now();
  // Só manda o colo quando há o que mandar (ou apagar): sem o 020, o resto do sono continua salvando.
  // No sono que pegou sozinho, o colo vai vazio.
  const lap = k === 'sleep' && lapShown() && S.dmin !== '';
  if (k === 'sleep' && (lap || S.edit?.lap_min)) ev.lap_min = lap ? dmin : null;
  if (k === 'sleep' && S.pl) {
    const e = editSleep(), lapMin = Math.round(placeSum(placeParts({ places: S.pl }, e.t, editEnd()), 'colo') / MIN);
    if ('places' in e) ev.places = S.pl;
    ev.lap_min = S.pl.length && lapMin ? lapMin : null;
  }
  // Quem fez e o "pegou no sono sozinha", do mesmo jeito: sem o 022, o resto continua salvando.
  const by = canBy() ? S.by : null, alone = k === 'sleep' && S.sk === 'sleep' && S.alone;
  if (by || S.edit?.done_by) ev.done_by = by;
  if (alone || S.edit?.self_settled) ev.self_settled = alone || null;
  if (k === 'care' && !S.edit) ev.loose = true;
  if (k === 'care') ev.duration_min = CARE_MIN.includes(S.ck) && S.dmin !== '' ? dmin : null;
  if (ev.kind === 'burp') ev.burp = S.bput && S.bdone ? 'both' : S.bput ? 'put' : 'done';
  if (ev.kind === 'ointment') { ev.ointments = [...S.oint]; ev.diaper_id = null; }
  // As pomadas marcadas na Fralda viram um registro de pomada ligado à troca.
  const oint = k === 'diaper' ? [...S.oint] : null;
  if (ev.kind === 'symptom') {
    ev.symptom = S.sym;
    if (S.sym === 'febre' && S.temp !== '') ev.temp_c = Math.round(temp * 10) / 10;
    if (withDuration(S.sym) && S.dmin !== '') ev.duration_min = dmin;
  }
  const side = S.l && S.r ? 'both' : S.l ? 'left' : S.r ? 'right' : null;
  if (k === 'feed') {
    ev.src = S.src;
    if (S.src === 'bottle' && +S.ml > 0) ev.ml = +S.ml;
    // Sem o 029, o resto continua salvando: só manda o tipo quando há o que mandar (ou limpar).
    if (S.src === 'bottle' ? (S.milk || S.edit?.milk) : S.edit?.milk) ev.milk = S.src === 'bottle' && S.milk ? S.milk : null;
    if (S.src === 'breast') { ev.side = side; if (S.l && +S.lmin) ev.left_min = +S.lmin; if (S.r && +S.rmin) ev.right_min = +S.rmin; }
  }
  if (k === 'pump') {
    ev.side = side; ev.ml = +S.ml;
    // Cada peito só vai com os dois campos preenchidos; com um só, fica o total. Sem o 044, o resto
    // continua salvando: só manda quando há o que mandar (ou limpar).
    const each = side === 'both' && +S.lml > 0 && +S.rml > 0;
    if (each || S.edit?.left_ml) { ev.left_ml = each ? +S.lml : null; ev.right_ml = each ? +S.rml : null; }
  }
  if (k === 'diaper') {
    ev.pee = !!S.pee; ev.poo = !!S.poo;
    // Só manda o tamanho e o alerta quando há o que mandar (ou apagar): sem o 009, o resto continua salvando.
    if ((S.poo && (S.psize || S.palert)) || S.edit?.poo_size || S.edit?.poo_alert) {
      ev.poo_size = S.poo ? S.psize : null; ev.poo_alert = S.poo && S.palert ? true : null;
    }
  }
  if (k === 'med') for (const f of ['medicine_id', 'med_name', 'med_amount', 'dose_at', 'skipped']) ev[f] = S.edit[f];
  if (S.note.trim()) ev.note = S.note.trim().slice(0, 300);
  busy(btn, true);
  if (S.edit) {
    const id = S.edit.id;
    const conf0 = k === 'care' || S.compact && (k === 'feed' || k === 'sleep' || k === 'diaper' || k === 'pump') ? confirmSave(btn, k === 'sleep' ? ICON.sleep : CHECK) : null;
    if (await updateEntry(id, ev)) { if (oint) await setDiaperOint(id, ev, oint); await conf0?.done; closeSheet(); toast(savedText(ev)); } else { conf0?.cancel(); busy(btn, false); }
    return;
  }
  const fromTimer = S.fromTimer && ev.kind === 'feed' && ev.src === 'breast';
  // Na tarefa avulsa e na tela curta do Sono, da Mamada, da Fralda e da Ordenha, o botão confirma enquanto o registro salva.
  const conf = k === 'care' || S.compact && (k === 'sleep' || k === 'feed' || k === 'diaper' || k === 'pump') ? confirmSave(btn, k === 'sleep' ? ICON.sleep : CHECK) : null;
  const row = await addEntry(ev);
  if (!row) { conf?.cancel(); return busy(btn, false); }
  if (oint?.length) await setDiaperOint(row.id, { ...ev, t: Date.parse(row.at) }, oint);
  await conf?.done;
  if (fromTimer) ftSet(null);
  closeSheet(); toast(savedText(ev, true), () => deleteEntry(row.id));
}

// Grava, troca ou apaga a pomada ligada a uma troca de fralda: mesmo horário e mesmo quem fez da troca.
async function setDiaperOint(did, ev, names) {
  const old = diaperOint(did);
  if (!names.length) return old ? deleteEntry(old.id) : true;
  const o = { kind: 'ointment', t: ev.t, ointments: names, diaper_id: did };
  if ('done_by' in ev) o.done_by = ev.done_by;
  return old ? updateEntry(old.id, o) : addEntry(o);
}

/* ---------- últimos 3 dias de um botão ---------- */
// Tocar no botão (fora do +) mostra hoje, ontem e anteontem daquele registro, do mais novo para o
// mais antigo, com a hora, o detalhe e quem anotou. Tocar numa linha abre para editar.
const HIST = { ninar: ['Ninar', ['ninar']], feed: ['Mamadas', ['feed']], sleep: ['Sono', ['sleep', 'wake']], diaper: ['Fraldas', ['diaper']], med: ['Remédios', ['med']],
               symptom: ['Sintomas', ['symptom', 'vomit']], pump: ['Ordenhas', ['pump']], care: ['Tarefas', Object.keys(CARE)] };
function histSheet(k) {
  if (!st.baby) return babySheet(null);
  S = { mode: 'hist', k }; drawHist(); $('sheet').scrollTop = 0;
}
function drawHist() {
  const [title, kinds] = HIST[S.k], evs = sortedEntries(), today = startOfDay(Date.now());
  let h = `<div class="grab"></div><div class="shead"><div class="htitle"><span class="d k-${S.k}">${ICON[S.k]}</span><h3>${esc(title)}<small>últimos 3 dias</small></h3></div><button class="x" data-act="close" aria-label="Fechar">×</button></div>`;
  for (let i = 0; i < 3; i++) {
    const d0 = addDays(today, -i), d1 = addDays(d0, 1);
    const rows = evs.filter(e => kinds.includes(e.kind) && e.t >= d0 && e.t < d1).reverse();
    h += `<div class="hday"><h4>${esc(dayTitle(d0))}</h4>` + (!rows.length ? '<div class="empty">Nada anotado.</div>' : '<div class="tl">' + rows.map(e => {
      const noteIsName = e.kind === 'other' || e.kind === 'care' || (e.kind === 'symptom' && e.symptom === 'outro');
      const sub = [esc(detail(e)), !noteIsName && e.note ? esc(e.note) : '', esc(byText(e))].filter(Boolean).join(' · ');
      return `<button class="row" data-act="histRow" data-val="${esc(e.id)}"><span class="h">${hm(e.t)}</span><span class="d k-${e.kind}">${ICON[e.kind]}</span><span><span class="l">${esc(label(e, evs, st.baby.sex))}${e.poo_alert ? '<span class="brownpill">alerta marrom</span>' : ''}</span>${sub ? `<span class="s">${sub}</span>` : ''}</span></button>`;
    }).join('') + '</div>') + '</div>';
  }
  h += `<button class="save" data-act="histAdd">+ Anotar ${esc(ADD[S.k])}</button>`;
  openPanel(h);
}
function histAction(a, v) {
  if (a === 'histAdd') return openEntry(S.k);
  if (a === 'histRow') { const ev = st.entries.get(v); if (ev) openEntry(ev.kind, ev); }
}

/* ---------- calendário ---------- */
// No modo Semana, o dia escolhido é o último dos 7; no Mês, o último dia do mês que já chegou.
const chosenDay = () => st.view === 'week' ? st.weekEnd
  : st.view === 'month' ? Math.min(startOfDay(Date.now()), addDays(monthStart(st.month || Date.now(), 1), -1)) : st.viewDay;
function calSheet() { const d = new Date(chosenDay()); S = { mode: 'cal', y: d.getFullYear(), m: d.getMonth() }; drawCal(); }
function drawCal() {
  const today = startOfDay(Date.now()), week = st.view === 'week', month = st.view === 'month', sel = chosenDay();
  const min = month ? firstMonth() : firstDay(), from = week ? addDays(sel, -6) : month ? monthStart(sel) : sel;
  // No Mês, os pontos de um mês antigo aparecem quando os registros dele chegam.
  if (month) loadOlder(new Date(S.y, S.m, 1).getTime());
  const has = new Set([...st.entries.values()].map(e => startOfDay(e.t)));
  const ym = t => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); }, cur = S.y * 12 + S.m;
  const first = new Date(S.y, S.m, 1), days = new Date(S.y, S.m + 1, 0).getDate();
  let cells = '<span></span>'.repeat(first.getDay());
  for (let dd = 1; dd <= days; dd++) {
    const d0 = new Date(S.y, S.m, dd).getTime(), off = d0 > today || d0 < min;
    const cls = [has.has(d0) && 'has', d0 === today && 'today', d0 === sel && 'sel', d0 >= from && d0 < sel && 'wk'].filter(Boolean).join(' ');
    cells += `<button class="${cls}" data-act="pickDay" data-val="${d0}"${off ? ' disabled' : ''}${d0 === sel ? ' aria-current="date"' : ''} aria-label="${esc(dayTitle(d0))}${has.has(d0) ? ', com registros' : ''}">${dd}</button>`;
  }
  const arrow = (dir, ok, name, path) => `<button data-act="mon" data-val="${dir}"${ok ? '' : ' disabled'} aria-label="${name}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="${path}"/></svg></button>`;
  openPanel(head(week ? 'Escolher semana' : month ? 'Escolher mês' : 'Escolher dia') +
    `<div class="mhead">${arrow(-1, cur > ym(min), 'Mês anterior', 'M15 5l-7 7 7 7')}<b>${MESES_L[S.m]} ${S.y}</b>${arrow(1, cur < ym(today), 'Próximo mês', 'M9 5l7 7-7 7')}</div>
    <div class="wdays" aria-hidden="true">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(w => `<span>${w}</span>`).join('')}</div>
    <div class="cal">${cells}</div>
    <div class="calkey"><i></i>dia com registros${month ? '' : ` · o Soneca mostra os últimos ${KEEP_DAYS} dias`}</div>
    ${week ? '<p class="dim">O painel mostra os 7 dias que terminam no dia escolhido.</p>' : ''}
    <button class="ghost" data-act="pickDay" data-val="${today}">Ir para hoje</button>`);
}
function calAction(a, v) {
  if (a === 'mon') { const d = new Date(S.y, S.m + (+v), 1); S.y = d.getFullYear(); S.m = d.getMonth(); return drawCal(); }
  if (a === 'pickDay') { if (st.view === 'week') st.weekEnd = +v; else if (st.view === 'month') st.month = clampMonth(+v); else st.viewDay = +v; closeSheet(); }
}

/* ---------- remédios ---------- */
// A família programa o remédio e os horários; o Soneca só lembra. Cada horário do dia é uma dose,
// identificada por "remédio@horário" (ms). Marcar ou pular a dose grava um registro de remédio.
const SOON = HOUR;   // uma hora antes, a dose aparece na tela inicial com a caixinha
const DASH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M7 12h10"/></svg>`;
const EVERY = [4, 6, 8, 12];
const dayOf = ymd => startOfDay(new Date(ymd + 'T00:00').getTime());
const medTimes = m => (m.times || []).map(x => x.slice(0, 5)).sort();
const medEnd = m => m.days ? addDays(dayOf(m.start_date), m.days) : Infinity;   // primeiro dia sem o remédio
const medOn = (m, d0) => m.schedule !== 'prn' && d0 >= dayOf(m.start_date) && d0 < medEnd(m);
// De X em X horas: os horários do dia que saem da conta, a partir da primeira dose.
function everyTimes(every, first) {
  const [H, M] = (first || '08:00').split(':').map(Number), step = every * 60, out = [];
  for (let k = (H * 60 + M) % step; k < 1440; k += step) out.push(pad(Math.floor(k / 60)) + ':' + pad(k % 60));
  return out;
}
// O primeiro nome de quem fez, para a divisão de tarefas (vai no texto para mandar: nunca "você").
const firstName = id => (st.names[id] || 'alguém').split(' ')[0];
// Quem deu a dose: quem fez ou, sem quem fez, quem marcou.
const whoGave = e => { const id = e.done_by || e.author_id; return id === st.user.id ? 'você' : (st.names[id] || 'alguém').split(' ')[0]; };
// A linha de baixo do registro: "por Carol" (quem fez; sem quem fez, quem anotou) e, quando quem fez
// não é quem anotou, "por Carol, anotado por Pedro".
function byText(e) {
  const by = e.done_by && e.done_by !== e.author_id && st.names[e.done_by] ? e.done_by : null;
  const author = e.author_id && st.names[e.author_id] ? firstName(e.author_id) : '';
  if (!by) return author ? 'por ' + author : '';
  return 'por ' + firstName(by) + (author ? ', anotado por ' + author : '');
}
const whenText = t => { const d0 = startOfDay(t), t0 = startOfDay(Date.now()); return (d0 === t0 ? 'hoje' : d0 === addDays(t0, -1) ? 'ontem' : shortDay(d0)) + ' às ' + hm(t); };
const dayWord = t => { const d0 = startOfDay(t), t0 = startOfDay(Date.now()); return d0 === t0 ? '' : d0 < t0 ? 'ontem' : 'amanhã'; };

// As doses com horário entre a e z, com o estado de cada uma. Horário de antes de o remédio ser
// programado não conta: quem programa às 8h40 um remédio de 6 em 6 horas não tem a dose das 7h.
// As doses marcadas, por "remédio@horário". Um redesenho pergunta várias vezes (cartão, botão, lista):
// monta uma vez e vale até o fim desse redesenho. Os registros só mudam depois de um await, já em outro.
let markedC = null;
function markedDoses() {
  if (markedC?.map === st.entries && markedC.n === st.entries.size) return markedC.m;
  const m = new Map();
  for (const e of st.entries.values()) if (e.kind === 'med' && e.dose_at) m.set(e.medicine_id + '@' + Date.parse(e.dose_at), e);
  markedC = { map: st.entries, n: st.entries.size, m };
  queueMicrotask(() => { markedC = null; });
  return m;
}
function dosesFrom(a, z) {
  const marked = markedDoses();
  const now = Date.now(), out = [];
  for (let d0 = startOfDay(a); d0 < z; d0 = addDays(d0, 1))
    for (const m of st.meds) if (medOn(m, d0)) for (const hhmm of medTimes(m)) {
      const due = atTime(d0, hhmm); if (due < a || due >= z || due < Date.parse(m.created_at)) continue;
      const id = m.id + '@' + due, e = marked.get(id);
      const state = e ? (e.skipped ? 'skip' : 'done') : now >= due ? 'late' : now >= due - SOON ? 'soon' : 'later';
      out.push({ id, m, due, hhmm, e, state });
    }
  return out.sort((x, y) => x.due - y.due || x.m.name.localeCompare(y.m.name));
}
const doseById = id => { const due = +id.split('@')[1]; return dosesFrom(due, due + 1).find(d => d.id === id); };
const todayDoses = () => { const t0 = startOfDay(Date.now()); return dosesFrom(t0, addDays(t0, 1)); };
function doseStatus(d) {
  return d.state === 'done' ? 'dada por ' + whoGave(d.e) + ' às ' + hm(d.e.t)
    : d.state === 'skip' ? 'pulada por ' + whoGave(d.e)
    : d.state === 'late' ? 'passou ' + dur(Date.now() - d.due) + ' · ainda não marcada'
    : d.state === 'soon' ? 'daqui a ' + dur(d.due - Date.now()) : '';
}
// A linha fina, igual para dose e tarefa (item 113): check · nome · hora, com "Pular" pequeno à direita, só
// perto da hora ou atrasada. Na tela do remédio (inItem), o nome já está no alto: check · hora · quem deu.
function doseRow(d, { all = false, tag = '', inItem = false } = {}) {
  const m = d.m, name = esc(m.name), status = [tag, doseStatus(d)].filter(Boolean).join(' · ');
  const hot = d.state === 'soon' || d.state === 'late', can = hot || (all && d.state === 'later');
  const ck = can
      ? `<button class="ck" role="checkbox" aria-checked="false" data-act="check" data-val="${d.id}" aria-label="Marcar ${name} das ${d.hhmm} como dada">${CHECK}</button>`
    : d.e
      ? `<button class="ck" role="checkbox" aria-checked="true" data-act="dose" data-val="${d.id}" aria-label="${name} das ${d.hhmm}, ${esc(status)}. Ver ou desmarcar">${d.state === 'skip' ? DASH : CHECK}</button>`
    : '<span class="ck" aria-hidden="true"></span>';
  const skip = hot ? `<button class="skipbtn" data-act="skipDose" data-val="${d.id}" aria-label="Pular ${name} das ${d.hhmm}: não foi dada">Pular</button>` : '';
  const body = inItem
    ? `<span class="tm">${d.hhmm}</span><span class="nm st">${d.e ? esc(doseStatus(d)) : ''}</span>`
    : `<span class="nm"><b>${name}</b>${m.amount ? ` <span class="q">· ${esc(m.amount)}</span>` : ''}</span><span class="tm">${tag ? `<small>${tag}</small> ` : ''}${d.hhmm}</span>`;
  return `<div class="dose slim${inItem ? ' ritem' : ''} ${d.state}${can ? ' can' : ''}">${ck}<button class="di" data-act="dose" data-val="${d.id}" aria-label="${name}, ${d.hhmm}${status ? ', ' + esc(status) : ''}">${body}</button>${skip}</div>`;
}

// Tela inicial: só o que precisa de alguém. De cada remédio, a dose mais recente que já está a uma
// hora ou menos do horário, se ninguém marcou nem pulou; dose marcada sai do cartão. Uma dose de hoje
// mais antiga que ficou sem marcar vira um aviso para a lista.
function homeDoses() {
  const now = Date.now(), ds = dosesFrom(now - DAY, now + SOON + 1), cur = new Map();
  for (const d of ds) cur.set(d.m.id, d);   // em ordem de horário: fica a mais recente de cada remédio
  const shown = ds.filter(d => cur.get(d.m.id) === d && (d.state === 'soon' || d.state === 'late'));
  const missed = ds.filter(d => d.state === 'late' && !shown.includes(d) && !dayWord(d.due)).length;
  return { shown, missed };
}
// Marcar ou pular na tela inicial: a linha dá o check na hora, fica meio segundo e encolhe. Enquanto
// isso o cartão não é redesenhado (medsBusy); se não salvar, ele volta como estava.
let medsBusy = 0;
const pause = ms => new Promise(r => setTimeout(r, reduceMotion() ? 0 : ms));
async function markHome(b, skipped) {
  const row = b.closest('.dose'); if (!row || row.classList.contains('done') || row.classList.contains('skip')) return;
  const ck = row.querySelector('.ck'), stx = row.querySelector('.st');
  medsBusy++;
  row.classList.add('ticking', skipped ? 'skip' : 'done');
  ck.innerHTML = skipped ? DASH : CHECK; ck.setAttribute('aria-checked', 'true');
  if (stx) stx.textContent = skipped ? 'pulada por você' : 'dada por você às ' + hm(Date.now());
  const [saved] = await Promise.all([giveDose(b.dataset.val, Date.now(), null, skipped), pause(550)]);
  if (saved) {
    row.classList.add('fade'); await pause(250);
    row.style.height = row.offsetHeight + 'px'; row.offsetHeight;
    row.classList.add('shrink'); row.style.height = '0px'; await pause(220);
    row.remove();
    if (medsBusy === 1 && !$('meds').querySelector('.dose') && !homeDoses().shown.length) { $('meds').classList.add('gone'); await pause(250); }
  }
  medsBusy--; if (!medsBusy) { $('meds').classList.remove('gone'); render(); }
}
function renderMeds() {
  if (medsBusy) return;
  const box = $('meds'), { shown, missed } = homeDoses();
  box.hidden = !shown.length && !missed; if (box.hidden) return;
  const n = todayDoses().length, more = shown.length ? 'Mais ' : '';
  box.innerHTML = `<div class="mh"><h3>${ICON.med}<span>${shown.length ? 'Hora do remédio' : 'Remédios'}</span></h3><button class="lnk" data-act="allMeds">Ver todas${n ? ' (' + n + ')' : ''}</button></div>
    ${shown.length ? `<div class="doses">${shown.map(d => doseRow(d, { tag: dayWord(d.due) })).join('')}</div>` : ''}
    ${missed ? `<button class="more" data-act="missed">${missed === 1 ? more + '1 dose de hoje sem marcar' : more + missed + ' doses de hoje sem marcar'}</button>` : ''}`;
}
function medSub() {
  const now = Date.now(), { shown, missed } = homeDoses(), next = dosesFrom(now, now + DAY).find(d => !d.e);
  if (missed || shown.some(d => d.state === 'late')) return 'dose sem marcar';
  const soon = shown.find(d => d.state === 'soon');
  if (soon) return 'daqui a ' + dur(soon.due - now);
  if (next) return 'próxima ' + (dayWord(next.due) ? dayWord(next.due) + ' ' : '') + 'às ' + next.hhmm;
  return st.meds.length ? 'remédios e horários' : 'programar horários';
}

/* ---------- Remédio e tarefa: a mesma estrutura (item 113): lista → tela do item → formulário ---------- */
const fromList = from => from === 'meds' || from === 'tasks';
function rHead(title, sub, { back, edit, trash, info } = {}) {
  return `<div class="grab"></div><div class="shead rhead">${back ? `<button class="rbk" data-act="${back}" aria-label="Voltar">${BACK}</button>` : ''}<h3>${esc(title)}${sub ? `<span class="ps">${esc(sub)}</span>` : ''}</h3><div class="rt">`
    + (info ? `<button class="tri" data-act="${info.act}" aria-label="${info.label}">i</button>` : '')
    + (edit ? `<button class="tr" data-act="${edit}" aria-label="Editar">${ICON.edit}</button>` : '')
    + (trash ? `<button class="tr" data-act="${trash}" aria-label="Tirar da rotina">${TRASH}</button>` : '')
    + '<button class="x" data-act="close" aria-label="Fechar">×</button></div></div>';
}
// Cabeçalho da tarefa (item 122): a própria tarefa é o destaque, com o ícone dela; o que se faz vai embaixo.
function tHead(kind, sub, name, { back, edit, trash } = {}) {
  return rHead(name, sub, { back, edit, trash }).replace('class="shead rhead">', 'class="shead rhead thead">').replace('<h3>', `<span class="thi" aria-hidden="true">${ICON[kind]}</span><h3>`);
}
function rPanel(head, body, foot = '', rest = '') {
  S.sfix = true;
  const top = $('sheetIn').querySelector('.sbody')?.scrollTop || 0;
  openPanel(head + `<div class="sbody">${body}</div>` + (foot ? `<div class="sfoot">${S.err ? `<div class="err">${esc(S.err)}</div>` : ''}${foot}</div>` : '') + rest);
  if (QUARTO_DENTRO.includes(S.mode)) nichos($('sheetIn').querySelector('.sbody'));
  $('sheetIn').querySelector('.sbody').scrollTop = top;
}
// Item 223: cada grupo das telas de dentro vai num armário. O título do grupo ("Hoje") fica na parede e o
// texto solto também.
const QUARTO_DENTRO = ['med', 'medform', 'dose', 'loose', 'task', 'taskform', 'taskpick', 'nightr'];
function nichos(body) {
  for (const el of [...body.children]) {
    if (el.matches('p, .arm')) continue;
    const arm = document.createElement('div');
    arm.className = 'arm';
    if (el.matches('.rg2')) { arm.append(...[...el.children].filter((x, i) => i || !x.matches('.lbl'))); el.append(arm); }
    else { el.before(arm); arm.append(el); }
    // "Quem deu": o título vai dentro de um nicho, com a grade dos nomes como está.
    if (el.querySelector(':scope>.lbl') && !el.matches('.rg2')) { const box = document.createElement('div'); box.className = 'nicho'; el.before(box); box.append(el); }
  }
}
const rSave = (k, txt, act) => `<button class="save sgo k-${k}" data-act="${act}"><span class="sgi">${ICON[k]}<span>${txt}</span></span></button>`;
const rRow = (act, id, k, name, sub, right) => `<button class="trow k${k}" data-act="${act}" data-val="${esc(id)}"><span class="ti">${ICON[k]}</span><span><b>${esc(name)}</b><small>${esc(sub)}</small></span>${right || '<span></span>'}<span class="cv" aria-hidden="true">›</span></button>`;
// À direita da linha: o próximo horário de hoje sem marcar (colorido se já passou) ou o check de tudo feito.
const rNext = (slots, k) => {
  if (!slots.length) return '';
  const n = slots.find(x => !x.e);
  return n ? `<span class="tp${n.due <= Date.now() ? ' lt ' + k : ''}">${n.hh || n.hhmm}</span>` : `<span class="tp" aria-label="feito hoje">${CHECK}</span>`;
};
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const pastRows = list => list.length ? `<div class="rg2"><div class="lbl">Últimos dias</div><div class="hist2">${list.map(([a, b]) => `<div><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}</div></div>` : '';

// A lista de remédios.
const activeMeds = () => st.meds.filter(m => medEnd(m) > startOfDay(Date.now()));
// Até dois horários, eles; com mais, quantas vezes (a linha não quebra em 360 px).
const medSched = m => m.schedule === 'prn' ? 'quando precisar' : medTimes(m).length > 2 ? medTimes(m).length + ' vezes por dia' : medTimes(m).join(', ');
const medUntil = m => m.days ? 'até ' + shortDate(localDate(medEnd(m) - DAY / 2)) : '';
function medsSheet() { S = { mode: 'meds' }; drawMeds(); if (activeMeds().some(m => m.schedule !== 'prn')) askAlerts('med'); }
function drawMeds() {
  const meds = activeMeds(), today = todayDoses();
  const body = meds.length ? meds.map(m => rRow('mOpen', m.id, 'med', m.name, [m.amount, medSched(m)].filter(Boolean).join(' · '), rNext(today.filter(d => d.m.id === m.id), 'med'))).join('')
    : '<p class="dim tvazio nicho">Nenhum remédio programado.</p>';
  rPanel(rHead('Remédios', 'de ' + st.baby.name), `<div class="arm">${body}${fRemind()}</div>`, '<button class="save" data-act="newMed">Programar remédio</button><button class="rlink" data-act="looseMed">Anotar dose avulsa</button>');
}
// A tela de um remédio: Hoje, últimos dias e o lápis para editar.
function medItem(id, from) { S = { mode: 'med', id, from }; drawMed(); }
function drawMed() {
  const m = activeMeds().find(x => x.id === S.id); if (!m) return medsSheet();
  const prn = m.schedule === 'prn', t0 = startOfDay(Date.now());
  const mine = sortedEntries().filter(e => e.kind === 'med' && e.medicine_id === m.id);
  let body = '', foot = '';
  if (prn) {
    const last = lastGiven(m), next = prnNext(m, last), todays = mine.filter(e => e.t >= t0 && !e.skipped);
    body = `<div class="rg2"><div class="lbl">Hoje</div>${todays.length ? `<div class="hist2">${todays.reverse().map(e => `<div><span>${hm(e.t)}</span><span>por ${esc(whoGave(e))}</span></div>`).join('')}</div>` : '<p class="dim rnone">Nenhuma dose hoje.</p>'}`
      + (next ? `<p class="dim rnone">Pode dar de novo a partir das ${hm(next)}.</p>` : '') + '</div>';
    if (S.prnAsk) body += `<p class="soft">A última foi há ${dur(Date.now() - last.t)}.</p>`;
    foot = rSave('med', S.prnAsk ? 'Marcar mesmo assim' : 'Marcar agora', 'prnNow');
  } else {
    // As doses avulsas de hoje vão embaixo das programadas.
    const slots = todayDoses().filter(d => d.m.id === m.id).map(d => doseRow(d, { all: true, inItem: true })).join('');
    const loose = mine.filter(e => e.t >= t0 && !e.dose_at).reverse();
    body = `<div class="rg2"><div class="lbl">Hoje</div><div class="doses">${slots || (loose.length ? '' : '<p class="dim rnone">Nenhuma dose hoje.</p>')}</div>`
      + (loose.length ? `<div class="hist2">${loose.map(e => `<div><span>${hm(e.t)} · dose avulsa</span><span>por ${esc(whoGave(e))}</span></div>`).join('')}</div>` : '') + '</div>';
  }
  body += pastRows(mine.filter(e => e.t < t0 && e.t >= addDays(t0, -7)).slice(-5).reverse().map(e => [cap1(whenText(e.t)), (e.skipped ? 'pulada por ' : 'por ') + whoGave(e)]));
  rPanel(rHead(m.name, [m.amount, prn ? 'quando precisar' : 'todo dia', medUntil(m)].filter(Boolean).join(' · '), { back: fromList(S.from) ? 'toMeds' : '', edit: 'editMed' }), body, foot + '<button class="rlink" data-act="looseMed">Anotar dose avulsa</button>');
}
const redrawMeds = () => { if (S?.mode === 'meds') drawMeds(); else if (S?.mode === 'med') drawMed(); };
// "N doses sem marcar" no Diário: se são de um remédio só, abre a tela dele.
function openMissed() {
  const ids = [...new Set(todayDoses().filter(d => d.state === 'late').map(d => d.m.id))];
  return ids.length === 1 ? medItem(ids[0], 'home') : medsSheet();
}
const lastGiven = m => [...st.entries.values()].filter(e => e.kind === 'med' && e.medicine_id === m.id && !e.skipped).reduce((b, e) => !b || e.t > b.t ? e : b, null);
// "Só quando precisar" com intervalo: quando pode dar de novo (nulo se já pode).
const prnNext = (m, last = lastGiven(m)) => last && m.every_hours && last.t + m.every_hours * HOUR > Date.now() ? last.t + m.every_hours * HOUR : null;
const medWhen = m => (m.schedule === 'every' ? `de ${m.every_hours} em ${m.every_hours} horas` : 'todo dia')
  + (m.days ? ' · até ' + dayTitle(medEnd(m) - DAY / 2).toLowerCase() : ' · sem data para acabar');
// Marcar (ou pular) uma dose. Se outra pessoa marcou antes, addEntry avisa e recarrega. by: quem deu,
// quando foi escolhido (só vai quando há, para salvar mesmo sem o 022).
// Vibração bem curta quando a dose fica marcada: o toque leve do sistema. Se falhar, segue sem vibrar.
const haptics = NATIVE ? window.Capacitor.registerPlugin('Haptics') : null;
const buzz = () => haptics?.impact({ style: 'LIGHT' }).catch(() => {});
async function giveDose(id, t, note, skipped, by, after) {
  const d = doseById(id); if (!d) return;
  const row = await addEntry({ kind: 'med', t, medicine_id: d.m.id, med_name: d.m.name, med_amount: d.m.amount,
                               dose_at: new Date(d.due).toISOString(), skipped: skipped || null, note: note || null, ...(by ? { done_by: by } : {}) });
  if (!row) return;
  if (!skipped) buzz();
  await after?.();
  if (S?.mode === 'meds' || S?.mode === 'med') { redrawMeds(); $('sheetIn').querySelector(`.ck[data-val="${id}"]`)?.closest('.dose').classList.add('ticking'); }
  const msg = skipped ? 'Dose de ' + d.m.name + ' pulada'
    : d.due - t > SOON ? 'Dose das ' + d.hhmm + ' marcada às ' + hm(t) : 'Dose de ' + d.m.name + ' marcada às ' + hm(t);
  toast(msg, async () => { if (await deleteEntry(row.id)) redrawMeds(); });
  return row;
}
async function prnNow(mid, after) {
  const m = st.meds.find(x => x.id === mid); if (!m) return;
  const row = await addEntry({ kind: 'med', t: Date.now(), medicine_id: m.id, med_name: m.name, med_amount: m.amount });
  if (!row) return;
  buzz();
  await after?.();
  redrawMeds();
  toast('Dose de ' + m.name + ' marcada às ' + hm(Date.parse(row.at)), async () => { if (await deleteEntry(row.id)) redrawMeds(); });
}

// Uma dose: marcar com outro horário, pular ou desmarcar. "back" volta para a lista ou a tela do remédio.
function doseSheet(id, back, from) { S = { mode: 'dose', k: 'med', id, back, from, base: startOfDay(Date.now()), time: hm(Date.now()), note: '', openT: false, err: '' }; drawDose(); }
function drawDose() {
  const d = doseById(S.id); if (!d) return closeSheet();
  const m = d.m, when = dayWord(d.due);
  const head = rHead(m.name, [m.amount, 'dose das ' + d.hhmm + (when ? ' de ' + when : '')].filter(Boolean).join(' · '));
  if (d.e) {
    return rPanel(head, `<div class="given${d.e.skipped ? ' skip' : ''}"><span class="ck">${d.e.skipped ? DASH : CHECK}</span><span>${d.e.skipped ? 'Pulada por ' + esc(whoGave(d.e)) : 'Dada por ' + esc(whoGave(d.e)) + ' às ' + hm(d.e.t)}</span></div>`,
      `<button class="ghost" data-act="unmark">${d.e.skipped ? 'Desfazer' : 'Desmarcar'}</button>`);
  }
  const tc = timeCells(' tbig span2', 'med');
  const body = `<div class="g2">${tc.cell}<div class="g2 g3 span2">${[5, 10, 30].map(v => `<button class="cell qk" data-act="back" data-val="${v}">−${v} min</button>`).join('')}</div></div>`
    + (st.members.length > 1 ? whoRows('med').replace('Quem fez', 'Quem deu') : '') + `<div class="g2"><div class="span2 dnote">${noteField('Observação')}</div></div>`;
  rPanel(head, body, rSave('med', 'Marcar como dada', 'give') + '<button class="del" data-act="skip">Pular</button>', tc.rest);
  fitWho();
}
const leaveDose = () => S.back === 'meds' ? medsSheet() : S.back === 'med' ? medItem(S.mid, S.from) : closeSheet();

/* Dose avulsa: um remédio dado fora do programado. Vai sem dose_at, então não marca nem gasta nenhuma dose.
   Com nome digitado, vai também sem medicine_id (precisa do supabase/032).
   Aberta da tela de um remédio (mid), ele já vem escolhido, e voltar ou salvar levam de volta a ela (item 124). */
function looseSheet(mid, from) {
  const m = activeMeds().find(x => x.id === mid);
  S = { mode: 'loose', k: 'med', mid: m?.id, from, pick: m ? m.id : activeMeds().length ? null : 'other', name: '', amount: m?.amount || '',
        base: startOfDay(Date.now()), time: hm(Date.now()), by: null, openT: false, err: '' };
  drawLoose();
}
const leaveLoose = () => S.mid ? medItem(S.mid, S.from) : medsSheet();
const looseMed = () => activeMeds().find(m => m.id === S.pick) || null;
function drawLoose() {
  const meds = activeMeds(), last = S.prnAsk && lastGiven(looseMed());
  let h = '';
  if (meds.length) h += `<div class="g2 k-med rq" style="background:none">${meds.map(m => opt(esc(m.name), S.pick === m.id, 'lPick', esc(m.id), 1)).join('')}${opt('Outro', S.pick === 'other', 'lPick', 'other', 1)}</div>`;
  if (S.pick) h += `<div class="g2">${S.pick === 'other' ? `<input class="field rf span2" id="mName" maxlength="40" placeholder="Nome do remédio" aria-label="Nome do remédio" value="${esc(S.name)}">` : ''}`
    + `<input class="field rf span2" id="mAmount" maxlength="30" placeholder="Quanto, ex.: 2 gotas" aria-label="Quanto (opcional)" value="${esc(S.amount)}"></div>`;
  const tc = timeCells(' tbig span2', 'med');
  h += `<div class="g2">${tc.cell}<div class="g2 g3 span2">${[5, 10, 30].map(v => `<button class="cell qk" data-act="back" data-val="${v}">−${v} min</button>`).join('')}</div></div>`;
  if (st.members.length > 1) h += whoRows('med').replace('Quem fez', 'Quem deu');
  // O aviso fica no pé, junto do botão: no meio da folha ele ficaria escondido embaixo.
  rPanel(rHead('Dose avulsa', 'de ' + st.baby.name, { back: 'toMeds' }), h, (last ? `<p class="soft">A última foi há ${dur(Date.now() - last.t)}.</p>` : '') + rSave('med', last ? 'Marcar mesmo assim' : 'Salvar', 'looseSave'), tc.rest);
  fitWho();
}
async function saveLoose(btn) {
  const m = looseMed(), name = m ? m.name : S.name.trim();
  if (!name) { S.pick = 'other'; S.err = 'Escreva o nome do remédio.'; return drawLoose(); }
  // Remédio "Quando precisar" com intervalo e dose recente: o mesmo aviso da tela dele.
  if (m?.schedule === 'prn' && prnNext(m) && !S.prnAsk) { S.prnAsk = true; return drawLoose(); }
  const s0 = S, conf = startConfirm(btn), t = computeT();
  const row = await addEntry({ kind: 'med', t, medicine_id: m?.id ?? null, med_name: name, med_amount: S.amount.trim() || null, ...(S.by ? { done_by: S.by } : {}) });
  if (!row) return stopConfirm(btn, conf);
  buzz();
  await conf?.done;
  if (S === s0) leaveLoose();
  toast('Dose de ' + name + ' marcada às ' + hm(t), async () => { if (await deleteEntry(row.id)) redrawMeds(); });
}
function looseAction(a, v, btn) {
  if (a === 'looseSave') return saveLoose(btn);
  if (a === 'lPick') { S.pick = v; S.amount = looseMed()?.amount || ''; S.prnAsk = false; }
  else if (a === 'back') { const t = computeT() - (+v) * MIN; S.base = startOfDay(t); S.time = hm(t); }
  else if (a === 'by') S.by = S.by === v ? null : v;
  else if (a === 'openT') { S.openT = true; S.tsnap = { time: S.time, base: S.base, dateSet: S.dateSet }; S.dm = 'h'; }
  else if (a === 'tok') S.openT = false;
  else if (a === 'tcancel') { Object.assign(S, S.tsnap || {}); S.openT = false; }
  else if (a === 'dm') S.dm = v;
  S.err = ''; drawLoose();
}

/* Formulário (remédio e tarefa): grade de 2 colunas, horário grande que abre o relógio em janela, Salvar fixo. */
function formTimes() {
  const cells = S.times.map((t, i) => `<div class="span2 rtime"><button class="cell tm tbig" data-act="openTime" data-val="${i}" aria-haspopup="dialog" aria-label="Horário ${i + 1}: ${t}. Mudar"><span class="v">${t}</span><span class="pen" aria-hidden="true">${ICON.edit}</span></button>${S.times.length > 1 ? `<button class="rmx" data-act="rmTime" data-val="${i}" aria-label="Tirar o horário ${t}">×</button>` : ''}</div>`).join('');
  return cells + (S.times.length < 8 ? '<button class="cell qk span2" data-act="addTime">+ Horário</button>' : '');
}
const clockWin = kind => !S.openT ? '' : `<div class="tdlg"><div class="tscrim" data-act="tcancel"></div><div class="tbox t-${kind}" role="dialog" aria-modal="true" aria-label="Horário">
    ${dialHtml(kind)}<div class="g2 tbtns"><button data-act="tcancel">Cancelar</button><button class="ok" data-act="tok">OK</button></div></div></div>`;
const openClock = i => { S.ti = i; S.time = S.times[i]; S.openT = true; S.dm = 'h'; };
// Os toques do horário, iguais nos dois formulários. Devolve true se o toque era dele.
function timeAction(a, v) {
  if (a === 'openTime') openClock(+v);
  else if (a === 'addTime') { const [H, M] = (S.times.at(-1) || '09:00').split(':').map(Number); S.times.push(pad((H + 6) % 24) + ':' + pad(M)); openClock(S.times.length - 1); S.added = true; }
  else if (a === 'rmTime') S.times.splice(+v, 1);
  else if (a === 'tok') { S.times[S.ti] = S.time; S.times = [...new Set(S.times)].sort(); S.openT = false; S.added = false; }
  else if (a === 'tcancel') { if (S.added) S.times.splice(S.ti, 1); S.openT = false; S.added = false; }
  else if (a === 'dm') S.dm = v;
  else return false;
  return true;
}
const stepCell = (act, out, unit, less, more) => `<div class="cell mlcell span2"><div class="step"><button data-act="${act}" data-val="-1" aria-label="${less}">−</button><output>${out}</output>${unit ? `<em>${unit}</em>` : ''}<button data-act="${act}" data-val="1" aria-label="${more}">+</button></div></div>`;

// Programar ou editar um remédio. "back" é 'pane' quando veio da aba Família: ao salvar, volta para ela.
function medForm(m, back) {
  const prn = m?.schedule === 'prn';
  S = { mode: 'medform', edit: m || null, name: m?.name || '', amount: m?.amount || '', sched: prn ? 'prn' : 'day',
        times: m && !prn ? medTimes(m) : ['09:00'], every: prn ? m.every_hours || 0 : 0,
        dur: m?.days ? 'days' : 'none', days: m?.days || 7, start: m ? dayOf(m.start_date) : startOfDay(Date.now()),
        dateSet: true, base: startOfDay(Date.now()), time: '09:00', openT: false, err: '', back };
  drawMedForm();
}
function drawMedForm() {
  let h = `<div class="g2"><input class="field rf span2" id="mName" maxlength="40" placeholder="Nome do remédio" aria-label="Nome do remédio" value="${esc(S.name)}">
    <input class="field rf span2" id="mAmount" maxlength="30" placeholder="Quanto, ex.: 2 gotas" aria-label="Quanto (opcional)" value="${esc(S.amount)}"></div>`;
  h += `<div class="g2 k-med rq" style="background:none">${opt('Todo dia', S.sched === 'day', 'sched', 'day', 1)}${opt('Quando precisar', S.sched === 'prn', 'sched', 'prn', 1)}</div>`;
  if (S.sched === 'day') {
    // "De X em X horas" é um atalho: preenche os horários a partir do primeiro.
    const now = S.times.join();
    h += `<div class="g2">${formTimes()}${EVERY.map(n => `<button class="cell qk k-med${everyTimes(n, S.times[0]).sort().join() === now ? ' on' : ''}" data-act="fill" data-val="${n}">De ${n} em ${n} h</button>`).join('')}</div>`;
    h += `<div class="g2 k-med" style="background:none">${opt('Sem data final', S.dur === 'none', 'dur', 'none', 1)}${opt('Alguns dias', S.dur === 'days', 'dur', 'days', 1)}`
      + (S.dur === 'days' ? stepCell('days', S.days, (S.days === 1 ? 'dia' : 'dias') + ', até ' + shortDate(localDate(addDays(S.start, S.days - 1))), 'Menos um dia', 'Mais um dia') : '') + '</div>';
  } else h += `<div class="g2 k-med" style="background:none"><div class="lbl span2">Intervalo mínimo</div>${stepCell('gapstep', S.every ? S.every + ' h' : 'Nenhum', '', 'Menos horas', 'Mais horas')}</div>`;
  rPanel(rHead(S.edit ? 'Editar remédio' : 'Programar remédio', '', { trash: S.edit ? 'stopMed' : '' }), h, rSave('med', 'Salvar', 'saveMed'), clockWin('med'));
}
async function saveMed(btn) {
  const name = S.name.trim(), amount = S.amount.trim();
  const prn = S.sched === 'prn', times = prn ? null : [...new Set(S.times.filter(Boolean))].sort();
  if (!name) { S.err = 'Escreva o nome do remédio.'; return drawMedForm(); }
  if (!prn && !times.length) { S.err = 'Escolha pelo menos um horário.'; return drawMedForm(); }
  const row = { name, amount: amount || null, schedule: prn ? 'prn' : 'fixed', times, every_hours: prn && S.every ? S.every : null,
                days: !prn && S.dur === 'days' ? S.days : null };
  const back = S.back, isNew = !S.edit;
  const s0 = S, conf = startConfirm(btn);
  const q = S.edit ? sb.from('medicines').update(row).eq('id', S.edit.id)
                   : sb.from('medicines').insert({ family_id: st.family.id, baby_id: st.baby.id, start_date: localDate(Date.now()), ...row });
  const { data, error } = await q.select().single();
  if (error) { stopConfirm(btn, conf); S.err = 'Não foi possível salvar. Confira a conexão e tente de novo.'; return drawMedForm(); }
  MED_SCHED.set(data.id, data.schedule);
  st.meds = [...st.meds.filter(x => x.id !== data.id), data].sort((a, b) => a.created_at < b.created_at ? -1 : 1);
  avFam.remedio = true;
  await conf?.done;
  if (S === s0) leaveMedForm(back, isNew ? null : data.id);
  toast('Salvo');
  if (row.schedule !== 'prn') askAlerts('med', true);
}
// Parar não apaga: o remédio some da lista e das doses, e os registros continuam na linha do tempo.
async function stopMed(btn) {
  const back = S.back;
  busy(btn, true);
  const { error } = await sb.from('medicines').update({ stopped_at: new Date().toISOString() }).eq('id', S.edit.id);
  busy(btn, false);
  if (error) { S.err = 'Não foi possível parar. Confira a conexão e tente de novo.'; return drawMedForm(); }
  st.meds = st.meds.filter(x => x.id !== S.edit.id);
  leaveMedForm(back); toast('Remédio parado');
}
const leaveMedForm = (back, id) => { if (back === 'pane') return closeSheet(); render(); if (id) medItem(id, back); else medsSheet(); };

// Aviso na hora do remédio (só no app): o próprio celular agenda as doses dos próximos dias do bebê
// aberto que ninguém marcou. Sem servidor: se outra pessoa marcar com este app fechado, o aviso toca
// mesmo assim. A chave fica guardada no celular, por bebê; quem programa um remédio fica com ela ligada.
const medNotif = NATIVE ? window.Capacitor.registerPlugin('LocalNotifications') : null;
const ALERT_DAYS = 3, ALERT_MAX = 48;   // o iPhone guarda no máximo 64 avisos agendados por app
const alertKey = id => 'cad-medalert-' + id;
const alertOn = () => !!st.baby && lsGet(alertKey(st.baby.id)) === '1';
// A pergunta do aviso (item 103), uma para cada tipo: ao salvar um remédio ou tarefa com horário com o aviso
// desligado neste celular; e, uma vez, ao abrir a lista com a chave nunca mexida. "Sim" liga só aquele aviso.
const ALERT_ASK = { med: 'Quer receber uma notificação para lembrar do remédio?', care: 'Quer receber uma notificação para lembrar da tarefa?', yes: 'Sim', no: 'Agora não' };
async function askAlerts(k, saved) {
  if (!medNotif || !st.baby) return;
  const med = k === 'med', key = (med ? alertKey : taskAlertKey)(st.baby.id);
  if (saved ? allOn() && lsGet(key) === '1' && await notifGranted() : !allOn() || lsGet(key) != null) return;
  if (lsGet(key) == null) lsSet(key, '0');   // mostrada uma vez, não volta ao abrir a lista
  askConfirm(ALERT_ASK[k], '', ALERT_ASK.yes, async () => {
    if (!(await notifPerm()).ok) return toast(NOTIF_DENIED);
    // Com "Todas as notificações" desligado, o Sim religa: cada aviso volta como estava.
    if (!allOn()) { lsSet(NOTIF_ALL, null); winSync(); medAlertsSync(); taskAlertsSync(); remLater(); }
    await (med ? setMedAlert : setTaskAlert)(true);
    badgeSync();
    if (st.tab === 'profile') drawProfilePane();
  }, 'save', ALERT_ASK.no);
}
// Número do aviso: sai da dose e do texto, então mudar o nome ou o horário troca o aviso.
const alertId = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) || 1; };
let alertTimer = 0;
const medAlertsLater = () => { if (medNotif) { clearTimeout(alertTimer); alertTimer = setTimeout(medAlertsSync, 800); } };
async function medAlertsSync() {
  const b = st.baby; if (!medNotif || !b) return;
  try {
    const now = Date.now(), ok = alertOn() && allOn() && await notifGranted();
    const want = (ok ? dosesFrom(now + 5000, now + ALERT_DAYS * DAY).filter(d => !d.e).slice(0, ALERT_MAX) : []).map(d => withBadge(alertFor(d, b)));
    if (ANDROID && want.length) await medNotif.createChannel({ id: 'remedio', name: 'Hora do remédio', importance: 4, visibility: 1, vibration: true });
    const { notifications: old } = await medNotif.getPending();
    const mine = old.filter(n => n.extra?.baby === b.id && n.extra?.dose), keep = new Set(want.map(n => n.id)), have = new Set(mine.map(n => +n.id));
    const redo = changedBadge(mine, want);
    const drop = mine.filter(n => !keep.has(+n.id) || redo.has(+n.id)), add = want.filter(n => !have.has(n.id) || redo.has(n.id));
    if (drop.length) await medNotif.cancel({ notifications: drop.map(n => ({ id: +n.id })) });
    if (add.length) await medNotif.schedule({ notifications: add });
    // Item 45: a dose marcada (dada ou pulada), aqui ou por outra pessoa, tira da central de notificações
    // o aviso que já tocou. Achado pelo número do aviso, que o iPhone e o Android devolvem igual.
    const doneIds = new Set(dosesFrom(now - ALERT_DAYS * DAY, now + 5000).filter(d => d.e).map(d => alertFor(d, b).id));
    if (!doneIds.size) return;
    const { notifications: shown = [] } = await medNotif.getDeliveredNotifications();
    const clear = shown.filter(n => doneIds.has(+n.id));
    if (clear.length) await medNotif.removeDeliveredNotifications({ notifications: clear });
  } catch {}
}
// O aviso de uma dose. O número sai da dose e do texto, então é o mesmo antes e depois de tocar.
function alertFor(d, b) {
  const title = 'Hora do remédio de ' + b.name, body = [d.m.name, d.m.amount, 'dose das ' + d.hhmm].filter(Boolean).join(' · ');
  return { id: alertId(d.id + title + body), title, body, schedule: { at: new Date(d.due), allowWhileIdle: true },
           channelId: 'remedio', smallIcon: 'ic_stat_remedio', extra: { baby: b.id, dose: d.id } };
}
// Ligar a chave pede a permissão de avisos na primeira vez. Negada, a chave volta a ficar desligada.
async function setMedAlert(on) {
  if (!medNotif || !st.baby) return;
  const k = alertKey(st.baby.id);
  if (on) {
    if (!(await notifPerm()).ok) { lsSet(k, '0'); toast(NOTIF_DENIED); return S?.mode === 'meds' && drawMeds(); }
  }
  lsSet(k, on ? '1' : '0');
  redrawMeds();
  medAlertsSync();
}
/* Número no ícone do app (item 115): a mesma conta do contador (item 113), do bebê aberto. Sem servidor: cada aviso
   agendado leva o número daquele horário (campo badge) e, com o app aberto, o Badge baixa ao marcar. No iPhone,
   o Badge.set pede a permissão de avisos sozinho: por isso só é chamado com a permissão já dada. */
const appBadge = NATIVE ? window.Capacitor.registerPlugin('Badge') : null;
// Sem interruptor no app (decisão de 29/11): quem esconde o número é o celular. Apaga a chave do interruptor antigo.
lsSet('cad-numero', null);
// Quantas estarão atrasadas no horário t, com o que está marcado agora.
function lateAt(t) {
  const d0 = startOfDay(t);
  return dosesFrom(d0, t + 1).filter(d => !d.e).length + taskSlotsFrom(d0, t + 1).filter(x => !x.e && !isOff(x.id)).length;
}
function withBadge(n) {
  const count = lateAt(+n.schedule.at);
  return { ...n, badge: count, extra: { ...n.extra, n: count } };
}
// Os avisos já agendados com outro número são agendados de novo.
function changedBadge(old, want) {
  const m = new Map(want.map(n => [n.id, n.extra.n]));
  return new Set(old.filter(n => m.has(+n.id) && m.get(+n.id) !== n.extra?.n).map(n => +n.id));
}
// Só chama o Badge quando o número muda (no iPhone, pôr 0 pode limpar os avisos da central) ou ao voltar ao app.
let badgeTimer = 0, badgeLast = null;
const badgeLater = () => { if (appBadge) { clearTimeout(badgeTimer); badgeTimer = setTimeout(badgeSync, 600); } };
async function badgeSync() {
  if (!appBadge || !st.baby) return;
  try {
    if (!(await notifGranted())) return;
    const count = allOn() ? lateMeds() + lateTasks() : 0;
    if (count === badgeLast) return;
    await appBadge.set({ count }); badgeLast = count;
  } catch {}
}

// Tocar no aviso abre a dose. Com o app ainda abrindo, espera a família carregar.
let alertTap = null, linkAt = 0;
medNotif?.addListener('localNotificationActionPerformed', a => {
  const x = a.notification?.extra;
  alertTap = x?.dose ? x : null;
  if (x?.dose || x?.go) linkAt = Date.now();   // o aviso tocado ganha da volta para hoje (item 216)
  if (alertTap) openAlertDose(); else if (x?.go) { remTap = x; openRemTap(); }
});
async function openAlertDose() {
  const x = alertTap; if (!x || !st.family || $('scrMain').hidden) return;
  alertTap = null;
  if (st.baby?.id !== x.baby) { if (!st.babies.some(b => b.id === x.baby)) return; await selectBaby(x.baby); }
  if (doseById(x.dose)) doseSheet(x.dose);
}

function medInput(el) {
  const id = el.id, v = el.value;
  if (id === 'mName') S.name = v;
  else if (id === 'mAmount') S.amount = v;
  else if (id.startsWith('mt-')) { S.times[+id.slice(3)] = v; const l = $('mtl-' + id.slice(3)); if (l) l.textContent = v; }
  else if (id === 'mFirst') { S.first = v; $('everyHint').textContent = everyHint(); }
  else if (id === 'timeIn') S.time = v;
  else if (id === 'noteIn') S.note = v;
  if (S.err) { S.err = ''; $('sheetIn').querySelector('.err')?.remove(); }
}
async function medAction(a, v, btn) {
  if (a === 'toMeds') return S.mode === 'loose' ? leaveLoose() : medsSheet();
  if (S.mode === 'loose') return looseAction(a, v, btn);
  if (S.mode === 'meds') {
    if (a === 'newMed') return medForm(null);
    if (a === 'looseMed') return looseSheet();
    if (a === 'mOpen') return medItem(v, 'meds');
    return;
  }
  if (S.mode === 'med') {
    const m = st.meds.find(x => x.id === S.id);
    if (a === 'editMed') return medForm(m, S.from);
    if (a === 'looseMed') return looseSheet(S.id, S.from);
    if (a === 'prnNow') {
      if (m && prnNext(m) && !S.prnAsk) { S.prnAsk = true; return drawMed(); }
      S.prnAsk = false;
      const conf = startConfirm(btn);
      if (!await prnNow(S.id, () => conf?.done)) stopConfirm(btn, conf);
      return;
    }
    if (a === 'check' || a === 'skipDose') {
      busy(btn, true);
      await giveDose(v, Date.now(), null, a === 'skipDose');
      return busy(btn, false);
    }
    if (a === 'dose') { const { id, from } = S; doseSheet(v, 'med', from); S.mid = id; return; }
    return;
  }
  if (S.mode === 'dose') {
    if (a === 'now') { S.base = startOfDay(Date.now()); S.time = hm(Date.now()); }
    else if (a === 'back') { const t = computeT() - (+v) * MIN; S.base = startOfDay(t); S.time = hm(t); }
    else if (a === 'by') S.by = S.by === v ? null : v;
    else if (a === 'openT') { S.openT = true; S.tsnap = { time: S.time, base: S.base, dateSet: S.dateSet }; S.dm = 'h'; }
    else if (a === 'tok') S.openT = false;
    else if (a === 'tcancel') { Object.assign(S, S.tsnap || {}); S.openT = false; }
    else if (a === 'dm') S.dm = v;
    else if (a === 'give' || a === 'skip') {
      const s0 = S, { id, note, by } = S, t = a === 'give' ? computeT() : Date.now();
      if (a === 'skip') { leaveDose(); return giveDose(id, t, note.trim().slice(0, 300), true, null); }
      const conf = startConfirm(btn);
      // Se a pessoa fechou a folha durante a animação, ela não volta.
      const row = await giveDose(id, t, note.trim().slice(0, 300), false, by, async () => { await conf?.done; if (S === s0) leaveDose(); });
      if (!row) stopConfirm(btn, conf);
      return;
    }
    else if (a === 'unmark') {
      const d = doseById(S.id); leaveDose();
      if (d?.e && await deleteEntry(d.e.id)) { redrawMeds(); toast(d.e.skipped ? 'Dose de volta' : 'Dose desmarcada'); }
      return;
    }
    return drawDose();
  }
  if (a === 'saveMed') return saveMed(btn);
  if (a === 'stopMed') return askConfirm('Parar este remédio?', 'Os registros continuam no Diário.', 'Parar', stopMed);
  if (!timeAction(a, v)) {
    if (a === 'sched') S.sched = v;
    else if (a === 'dur') S.dur = v;
    else if (a === 'fill') S.times = everyTimes(+v, S.times[0] || '08:00').sort();
    else if (a === 'gapstep') { const L = [0, ...EVERY]; S.every = L[Math.max(0, Math.min(L.length - 1, L.indexOf(S.every) + (+v)))]; }
    else if (a === 'days') S.days = Math.max(1, Math.min(60, S.days + (+v)));
  }
  S.err = ''; drawMedForm();
}

/* ---------- Tarefas: a rotina programada (antes Cuidados, 08/11) ---------- */
// Prévia aprovada: https://claude.ai/artifact/GDAaPiB7wR9iuqMVHfFT8r. O botão Tarefas abre a lista da
// rotina logo abaixo do título (sem nada programado, só a capivara). Cada tarefa abre uma tela só dela.
// Na hora marcada, a tarefa de horário fixo aparece em "Hora da tarefa", no alto da tela inicial, como a
// dose do remédio; "Vezes por dia" não tem hora e fica só na lista. Marcar vibra como na dose. "Hoje não"
// tira do alto só neste celular. A tarefa avulsa é um registro à parte: não marca
// horário nem conta nas "vezes por dia" (02/12).
const TASKS = [['sunbath', 'Banho de sol'], ['tummy', 'Tummy time'], ['ointment', 'Pomada para assadura'], ['bath', 'Banho'],
               ['massage', 'Massagem'], ['nasal', 'Lavagem nasal'], ['care', 'Outra tarefa']];
const TASK_NAME = Object.fromEntries(TASKS);
const taskName = r => r.kind === 'care' ? r.name : TASK_NAME[r.kind];
// "Banho de sol marcado", "Massagem marcada": o feminino de cada tarefa.
const TASK_FEM = ['massage', 'nasal', 'ointment', 'care'];
const fem = (k, m, f) => TASK_FEM.includes(k) ? f : m;
const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
// Os horários (ou as vezes) de um dia: a conta está em tarefas.js.
const taskSlots = (r, d0 = startOfDay(Date.now())) => daySlots(r, sortedEntries(), d0);
// "Hoje não": só neste celular, só naquele horário.
const OFF = 'cad-tarefa-hoje-nao';
const offList = () => { try { return JSON.parse(lsGet(OFF)) || []; } catch { return []; } };
const isOff = id => offList().includes(id);
const setOff = id => lsSet(OFF, JSON.stringify([...offList().filter(x => +x.split('@')[1] > Date.now() - 2 * DAY), id]));

// Tela inicial: de cada tarefa de horário fixo, o horário mais recente que já chegou, sem marcar.
function homeTasks() {
  const now = Date.now(), out = [], noite = n82Visible(), marcadas = st.baby ? n82Pend() : [];
  for (const r of st.routines) {
    // Com o cartão da rotina da noite na tela, as tarefas da rotina ficam só nele. A já marcada nele conta
    // como feita mesmo com o cartão esperando o bebê acordar.
    if (r.schedule !== 'fixed' || (r.night && (noite || marcadas.includes(taskName(r))))) continue;
    const x = taskSlots(r).filter(x => x.due <= now).at(-1);
    if (x && !x.e && !isOff(x.id)) out.push({ r, ...x });
  }
  return out.sort((a, b) => a.due - b.due);
}
let tasksBusy = 0;
function renderTasks() {
  if (tasksBusy) return;
  const box = $('tasks'), list = homeTasks();
  box.hidden = !list.length; if (box.hidden) return;
  box.innerHTML = `<div class="mh"><h3>${ICON.care}<span>Hora da tarefa</span></h3><button class="lnk" data-act="allTasks">Ver todas (${st.routines.length})</button></div>
    <div class="doses">${list.map(x => `<div class="dose slim soon can"><button class="ck" role="checkbox" aria-checked="false" data-act="tcheck" data-val="${esc(x.id)}" aria-label="Marcar ${esc(taskName(x.r))} das ${x.hh} como feito">${CHECK}</button><button class="di" data-act="topen" data-val="${esc(x.r.id)}"><span class="nm"><b>${esc(taskName(x.r))}</b></span><span class="tm">${x.hh}</span></button><button class="skipbtn" data-act="tskip" data-val="${esc(x.id)}">Hoje não</button></div>`).join('')}</div>`;
}
// Marcar na tela inicial: como a dose, o check na hora, um instante, e a linha encolhe.
async function markTaskHome(b, off) {
  const row = b.closest('.dose'); if (!row || row.classList.contains('done')) return;
  const [rid] = b.dataset.val.split('@'), r = st.routines.find(x => x.id === rid);
  if (!r) return;
  if (r.kind === 'ointment' && !off) return taskScreen(r, 'home');   // a pomada pede quais foram passadas
  tasksBusy++;
  if (!off) { row.classList.add('ticking', 'done'); row.querySelector('.ck').setAttribute('aria-checked', 'true'); }
  const [saved] = await Promise.all([off ? (setOff(b.dataset.val), true) : doTask(r), pause(off ? 0 : 550)]);
  if (saved) {
    row.classList.add('fade'); await pause(250);
    row.style.height = row.offsetHeight + 'px'; row.offsetHeight;
    row.classList.add('shrink'); row.style.height = '0px'; await pause(220);
    row.remove();
    if (tasksBusy === 1 && !$('tasks').querySelector('.dose')) { $('tasks').classList.add('gone'); await pause(250); }
  }
  tasksBusy--; if (!tasksBusy) { $('tasks').classList.remove('gone'); render(); taskAlertsLater(); }
}
// Marca a tarefa agora: o mesmo registro da tarefa avulsa, com a vibração leve da dose.
async function doTask(r, ointments) {
  const ev = { kind: r.kind, t: Date.now() };
  if (r.kind === 'care') ev.note = r.name;
  if (r.kind === 'ointment') ev.ointments = ointments;
  const row = await addEntry(ev);
  if (!row) return null;
  buzz();
  toast(r.kind === 'care' ? 'Tarefa marcada às ' + hm(Date.parse(row.at)) : taskName(r) + fem(r.kind, ' marcado', ' marcada') + ' às ' + hm(Date.parse(row.at)),
        async () => { if (await deleteEntry(row.id)) redrawTasks(); });
  return row;
}
const redrawTasks = () => { if (S?.mode === 'tasks') drawTasks(); else if (S?.mode === 'task') drawTask(); };

// A lista de tarefas: a mesma da de remédios.
function tasksSheet() { S = { mode: 'tasks' }; drawTasks(); if (st.routines.some(r => r.schedule === 'fixed')) askAlerts('care'); }
const taskWhen = r => r.schedule === 'fixed' ? 'todo dia' : r.schedule === 'count' ? (r.per_day === 1 ? '1 vez por dia' : r.per_day + ' vezes por dia') : r.schedule === 'need' ? 'quando precisar' : 'na troca de fralda';
function taskRow(r) {
  const slots = taskSlots(r), done = slots.filter(x => x.e).length;
  if (r.schedule === 'count') return rRow('tOpen', r.id, r.kind, taskName(r), taskWhen(r) + ' · ' + done + ' de ' + r.per_day, `<span class="dots" aria-hidden="true">${slots.map(x => `<i${x.e ? ' class="f"' : ''}></i>`).join('')}</span>`);
  return rRow('tOpen', r.id, r.kind, taskName(r), r.schedule === 'fixed' ? taskTimes(r).join(', ') : taskWhen(r), rNext(slots, 'care'));
}
const taskAlertKey = id => 'cad-tarefaalert-' + id;
const taskAlertOn = () => !!st.baby && lsGet(taskAlertKey(st.baby.id)) === '1';
function drawTasks() {
  const body = st.routines.length ? st.routines.map(taskRow).join('') : `<div class="lake nicho">${CAPI.replace(' class="capi"', '')}</div>`;
  rPanel(rHead('Tarefas', 'de ' + st.baby.name), `<div class="arm">${nrStartBtn()}</div><div class="arm">${body}${fRemind()}</div>`, '<button class="save" data-act="tNew">Programar tarefa</button><button class="rlink" data-act="tLoose">Anotar tarefa avulsa</button>');
}
// Item 145: o botão está sempre em Tarefas e em Rotina de sono. Com a rotina de hoje feita, vira o aviso "iniciada", sem ação.
function nrStartBtn() {
  const fim = !!st.baby && st.routinesFor === st.baby.id && n82Steps().every(([k, n]) => n82Done(k, n));
  return fim ? `<div class="nrstart done" role="status">${CHECK}<span>${N82_TIT}</span></div>`
    : '<button class="nrstart" data-act="nrStart"><span class="sgi">Iniciar rotina da noite</span></button>';
}
// Rotina de sono (item 223): a tela que a linha da Família abre. Junta o que era o bloco da Família e a
// montagem da rotina da noite, que ficava em Tarefas.
function sonoSheet() { if (!st.baby) return closeSheet(); S = { mode: 'sono' }; drawSono(); }
function drawSono() {
  const b = st.baby, names = [N82_CALM, ...st.routines.filter(r => r.night).map(taskName)];
  const body = `<div class="arm"><button class="fc frow" data-act="editNight"><span>Noite do bebê</span><span class="fval">${esc(nightText(nightNow(b)))}</span>${fGo('Mudar')}</button>`
    + `<button class="fc" data-act="nrOpen"><span class="ftop"><span>Rotina da noite</span>${fGo('Editar')}</span>${names.map(n => `<small>${esc(n)}</small>`).join('')}</button>${nrStartBtn()}</div>`
    + `<div class="arm">${fSwitch('sleepTrack', st.track !== false, 'Mostrar a próxima janela de sono?')}${fSwitch('nightCard', st.nightCard !== false, 'Lembrar de começar a rotina da noite?')}${fRemind()}</div>`;
  rPanel(rHead('Rotina de sono', 'de ' + b.name, { info: { act: 'sonoInfo', label: 'Sobre a rotina de sono' } }), `<div class="sono">${body}</div>`);
}
const redrawSono = () => { if (S?.mode === 'sono') drawSono(); };
function sonoAction(a, v, btn) {
  if (a === 'sonoInfo') return sonoInfoSheet();
  if (a === 'editNight') { nightSheet(st.baby); S.up = 'sono'; return; }
  if (a === 'nrOpen') return nightRoutine('sono');
  if (a === 'nrStart') return nightStart(btn);
  if (a === 'sleepTrack') return setTrack(st.track === false);
  if (a === 'nightCard') return setNightCard(st.nightCard === false);
}
// O × e o "voltar" de uma folha aberta por cima de Rotina de sono voltam para ela.
const leaveSheet = () => S?.up === 'sono' ? sonoSheet() : S?.mode === 'question' && S.back === 'consulta' ? consultaSheet(S.top) : closeSheet();
// Programar: primeiro escolhe qual tarefa. As que já estão na rotina não aparecem (a outra tarefa pode ter várias).
function pickSheet(nr) {
  S = { mode: 'taskpick', nr: nr || null };
  const free = TASKS.filter(([k]) => k === 'care' || !st.routines.some(r => r.kind === k));
  rPanel(rHead('Programar tarefa', 'de ' + st.baby.name, { back: nr ? 'nrBack' : '' }), `<div class="tlist">${free.map(([k, n]) => `<button class="trow" data-act="tPick" data-val="${k}"><span class="ti">${ICON[k]}</span><span><b>${esc(n)}</b></span><span></span><span class="cv" aria-hidden="true">›</span></button>`).join('')}</div>`);
}
// A rotina da noite num lugar só: marca quais tarefas entram, sem abrir uma por uma. A ação de ambiente é
// fixa. Tarefa criada daqui entra nas Tarefas e já volta marcada. from: 'card' (Diário) ou 'sono' (Rotina de sono).
function nightRoutine(from, sel) {
  S = { mode: 'nightr', from, err: '', sel: new Set(sel || st.routines.filter(r => r.night).map(r => r.id)) };
  drawNightRoutine();
}
function drawNightRoutine() {
  const line = (on, name, attrs) => `<button class="oline${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" ${attrs}><span class="ck">${CHECK}</span><span>${esc(name)}</span></button>`;
  const body = '<div class="olist">' + line(true, N82_CALM, 'disabled')
    + st.routines.map(r => line(S.sel.has(r.id), taskName(r), `data-act="nrPick" data-val="${esc(r.id)}"`)).join('')
    + '</div><button class="ghost nradd" data-act="nrAdd">+ Adicionar tarefa</button>';
  rPanel(rHead('Rotina da noite', 'de ' + st.baby.name, { back: S.from === 'sono' ? 'toSono' : '' }), body, rSave('care', 'Salvar', 'nrSave'));
}
// Item 145: leva a Hoje e o cartão aparece (ver n82Visible). Confirma como os outros botões; nada é gravado aqui,
// quem grava são as marcas do cartão.
async function nightStart(btn) {
  if (n82Busy) return;
  const conf = startConfirm(btn);
  lsSet(N82_FORCA, localDate(Date.now())); n82Stuck = false;
  await conf?.done;
  closeSheet();
  if (st.tab !== 'home') goTab('home'); else window.scrollTo(0, 0);
}
async function saveNightRoutine(btn) {
  const s0 = S, conf = startConfirm(btn);
  for (const on of [true, false]) {
    const ids = st.routines.filter(r => s0.sel.has(r.id) === on && !!r.night !== on).map(r => r.id);
    if (!ids.length) continue;
    const { error } = await sb.from('routines').update({ night: on }).in('id', ids);
    if (error) { stopConfirm(btn, conf); s0.err = 'Não foi possível salvar. Confira a conexão e tente de novo.'; if (S === s0) drawNightRoutine(); return; }
    st.routines = st.routines.map(r => ids.includes(r.id) ? { ...r, night: on } : r);
  }
  await conf?.done;
  if (S === s0) { if (s0.from === 'sono') sonoSheet(); else closeSheet(); }
  render(); toast('Salvo');
}
// Tarefa programada abre a tela dela; tarefa nova, o formulário. from: de onde veio. ret: a Fralda esperando.
function taskScreen(r, from, kind, ret) {
  if (!r) return taskForm(null, from, kind, ret);
  S = { mode: 'task', r, kind: r.kind, from, oint: new Set(), err: '' };
  drawTask();
}
function slotRow(r, x) {
  const name = esc(taskName(r)), when = x.hh || x.n + 'ª vez';
  if (x.e) return `<div class="dose slim ritem done"><span class="ck" aria-hidden="true">${CHECK}</span><span class="di"><span class="tm">${when}</span><span class="nm st">${esc(fem(r.kind, 'feito', 'feita') + ' por ' + whoGave(x.e) + ' às ' + hm(x.e.t))}</span></span></div>`;
  return `<div class="dose slim ritem later can"><button class="ck" role="checkbox" aria-checked="false" data-act="tTick" aria-label="Marcar ${name} (${when}) como feito">${CHECK}</button><span class="di"><span class="tm">${when}</span><span class="nm"></span></span></div>`;
}
function drawTask() {
  const r = st.routines.find(x => x.id === S.r.id); if (!r) return tasksSheet();   // tirada da rotina em outro celular
  S.r = r;
  const t0 = startOfDay(Date.now()), mine = sortedEntries().filter(e => sameTask(r, e));
  let body = '', foot = '';
  if (r.kind === 'ointment') {
    body = `<div class="rg2"><div class="lbl">Passou agora</div><div class="olist">${(r.items || []).map(n => { const on = S.oint.has(n);
      return `<button class="oline${on ? ' on' : ''}" data-act="tOint" data-val="${esc(n)}" role="checkbox" aria-checked="${on}"><span class="ck">${CHECK}</span><span>${esc(n)}</span></button>`; }).join('')}</div></div>`;
    if (S.oint.size) foot = rSave('care', 'Marcar', 'tMark');
  }
  if (r.schedule === 'fixed' || r.schedule === 'count') body += `<div class="rg2 cs"><div class="lbl">Hoje</div><div class="doses">${taskSlots(r).map(x => slotRow(r, x)).join('')}</div></div>`;
  if (r.schedule === 'need') {
    const todays = mine.filter(e => e.t >= t0).reverse();
    body += `<div class="rg2"><div class="lbl">Hoje</div>${todays.length ? `<div class="hist2">${todays.map(e => `<div><span>${hm(e.t)}</span><span>${esc(byText(e))}</span></div>`).join('')}</div>` : '<p class="dim rnone">Nada hoje.</p>'}</div>`;
    foot = rSave('care', 'Marcar agora', 'tTick');
  }
  body += pastRows(mine.filter(e => e.t < t0 && e.t >= addDays(t0, -7)).slice(-5).reverse().map(e => [cap1(whenText(e.t)) + (e.kind === 'ointment' ? ' · ' + e.ointments.join(', ') : ''), byText(e)]));
  rPanel(tHead(r.kind, taskWhen(r), taskName(r), { back: fromList(S.from) ? 'toTasks' : '', edit: 'tEdit' }), body, foot);
}
function taskForm(r, from, kind, ret) {
  const k = r ? r.kind : kind, sc = r?.schedule || (k === 'ointment' ? 'diaper' : 'fixed');
  S = { mode: 'taskform', r: r || null, kind: k, from, ret: ret || null, name: r?.name || '',
        sched: sc === 'need' || sc === 'diaper' ? sc : 'day', timed: sc !== 'count',
        times: r && sc === 'fixed' ? taskTimes(r) : ['09:00'], per: r?.per_day || 3, items: [...(r?.items || [])], item: '', addOpen: false,
        night: !!r?.night, dateSet: true, base: startOfDay(Date.now()), time: '09:00', openT: false, err: '' };
  drawTaskForm();
}
function drawTaskForm() {
  const k = S.kind;
  let h = '';
  if (k === 'care') h += `<div class="g2"><input class="field rf span2" id="tName" maxlength="40" placeholder="Nome da tarefa" aria-label="Nome da tarefa" value="${esc(S.name)}"></div>`;
  h += `<div class="g2 k-care rq tseg" style="background:none">${k === 'ointment'
    ? opt('Na troca de fralda', S.sched === 'diaper', 'tSched', 'diaper', 1) + opt('Todo dia', S.sched === 'day', 'tSched', 'day', 1)
    : opt('Todo dia', S.sched === 'day', 'tSched', 'day', 1) + opt('Quando precisar', S.sched === 'need', 'tSched', 'need', 1)}</div>`;
  if (S.sched === 'day') {
    h += `<div class="g2 twhen"><button class="cell rsw span2" role="switch" aria-checked="${S.timed}" data-act="tTimed"><span>Com horário</span><span class="sw${S.timed ? ' on' : ''}" aria-hidden="true"><i></i></span></button>`
      + (S.timed ? formTimes() : stepCell('tPer', S.per, S.per === 1 ? 'vez por dia' : 'vezes por dia', 'Menos uma vez', 'Mais uma vez')) + '</div>';
  }
  if (k === 'ointment') {
    h += `<div class="rg2 toint"><div class="lbl">Pomadas</div>${S.items.map((n, i) => `<div class="li"><span>${esc(n)}</span><button data-act="tRmItem" data-val="${i}">Tirar</button></div>`).join('')}`
      + (S.addOpen || !S.items.length ? `<div class="addrow"><input class="field" id="tItem" maxlength="40" placeholder="Nome da pomada" value="${esc(S.item)}"><button class="small" data-act="tAddItem">Adicionar</button></div>`
                                      : (S.items.length < 12 ? '<button class="ghost" data-act="tNewItem">+ Nova pomada</button>' : '')) + '</div>';
  }
  h += `<div class="g2 tnight"><button class="cell rsw span2" role="switch" aria-checked="${S.night}" data-act="tNight"><span class="tmoon" aria-hidden="true">${ICON.sleep}</span><span>Incluir na rotina da noite</span><span class="sw${S.night ? ' on' : ''}" aria-hidden="true"><i></i></span></button></div>`;
  const name = k === 'care' && S.r ? S.r.name : TASK_NAME[k];
  rPanel(tHead(k, S.r ? 'Editar tarefa' : 'Programar tarefa', name, { trash: S.r ? 'tStop' : '' }), h, rSave('care', 'Salvar', 'tSave'), clockWin('care'));
}
async function saveTask(btn) {
  const k = S.kind, name = S.name.trim();
  const sched = S.sched === 'day' ? (S.timed ? 'fixed' : 'count') : S.sched;
  const times = sched === 'fixed' ? [...new Set(S.times.filter(Boolean))].sort() : null;
  if (k === 'care' && !name) { S.err = 'Escreva o nome da tarefa.'; return drawTaskForm(); }
  if (sched === 'fixed' && !times.length) { S.err = 'Escolha pelo menos um horário.'; return drawTaskForm(); }
  if (k === 'ointment' && S.item.trim() && !S.items.includes(S.item.trim())) S.items.push(S.item.trim().slice(0, 40));
  if (k === 'ointment' && !S.items.length) { S.err = 'Escreva o nome de pelo menos uma pomada.'; return drawTaskForm(); }
  const row = { name: k === 'care' ? name : null, schedule: sched, times, per_day: sched === 'count' ? S.per : null,
                items: k === 'ointment' ? S.items : null };
  // Só vai quando muda: sem o 035 no banco, o resto das tarefas continua salvando.
  if (S.night !== !!S.r?.night) row.night = S.night;
  const r0 = S.r, ret = S.ret, added = S.items, from = S.from;
  const s0 = S, conf = startConfirm(btn);
  const q = r0 ? sb.from('routines').update(row).eq('id', r0.id)
               : sb.from('routines').insert({ family_id: st.family.id, baby_id: st.baby.id, kind: k, ...row });
  const { data, error } = await q.select().single();
  if (error) { stopConfirm(btn, conf); S.err = error.code === '23505' ? 'Esta tarefa já está na rotina.' : 'Não foi possível salvar. Confira a conexão e tente de novo.'; return drawTaskForm(); }
  st.routines = [...st.routines.filter(x => x.id !== data.id), data].sort((a, b) => a.created_at < b.created_at ? -1 : 1);
  avFam.tarefa = true;
  await conf?.done;
  if (S !== s0) { toast('Salvo'); return taskAlertsLater(); }
  // Veio da Fralda: volta para a mesma troca, com as pomadas novas já marcadas.
  if (from === 'night') { nightRoutine(s0.nr.from, [...s0.nr.sel, data.id]); toast('Salvo'); if (sched === 'fixed') askAlerts('care', true); return taskAlertsLater(); }
  if (ret) { S = ret; for (const n of added) S.oint.add(n); drawEntry(); toast('Salvo'); if (sched === 'fixed') askAlerts('care', true); return taskAlertsLater(); }
  if (from === 'pane') closeSheet(); else if (r0) taskScreen(data, from); else tasksSheet();
  toast('Salvo');
  taskAlertsLater();
  if (sched === 'fixed') askAlerts('care', true);
}
// Tirar da rotina não apaga: a tarefa some da lista e do alto, e os registros continuam na linha do tempo.
async function stopTask(btn) {
  const id = S.r.id;
  busy(btn, true);
  const { error } = await sb.from('routines').update({ stopped_at: new Date().toISOString() }).eq('id', id);
  busy(btn, false);
  if (error) return toast('Não foi possível tirar da rotina. Confira a conexão e tente de novo.');
  st.routines = st.routines.filter(x => x.id !== id);
  tasksSheet(); toast('Tirada da rotina'); taskAlertsLater();
}
function taskInput(el) {
  const id = el.id, v = el.value;
  if (id === 'tName') S.name = v;
  else if (id === 'tItem') S.item = v;
  if (S.err) { S.err = ''; $('sheetIn').querySelector('.err')?.remove(); }
}
async function taskAction(a, v, btn) {
  if (a === 'toTasks') return tasksSheet();
  if (a === 'toSono') return sonoSheet();
  if (a === 'nrStart') return nightStart(btn);
  if (a === 'nrBack') return nightRoutine(S.nr.from, S.nr.sel);
  if (S.mode === 'nightr') {
    if (a === 'nrSave') return saveNightRoutine(btn);
    if (a === 'nrAdd') return pickSheet(S);
    if (a === 'nrPick') { if (!S.sel.delete(v)) S.sel.add(v); drawNightRoutine(); }
    return;
  }
  if (S.mode === 'tasks') {
    if (a === 'tNew') return pickSheet();
    if (a === 'tLoose') return openEntry('care', null, true);
    if (a === 'tOpen') { const r = st.routines.find(x => x.id === v); return r && taskScreen(r, 'tasks'); }
    return;
  }
  if (S.mode === 'taskpick') {
    if (a !== 'tPick') return;
    const nr = S.nr;
    taskForm(null, nr ? 'night' : 'pick', v);
    // Criada pela rotina da noite: já entra nela e, em vez de um horário às 9h, nasce em "Quando precisar".
    if (nr) { Object.assign(S, { nr, night: true, sched: v === 'ointment' ? 'diaper' : 'need' }); drawTaskForm(); }
    return;
  }
  if (S.mode === 'task') {
    if (a === 'tEdit') return taskForm(S.r, S.from);
    if (a === 'tTick' || a === 'tMark') {
      // Marcou, fecha a folha inteira e volta ao Diário (item 87). O botão grande confirma como todo salvar; a
      // caixinha de um horário (sem .sgi) mostra o check por um instante, como na tela inicial.
      const s0 = S, o = a === 'tMark' ? [...S.oint] : undefined, row = btn.closest('.dose'), conf = startConfirm(btn);
      row?.classList.add('ticking', 'done'); if (row) btn.setAttribute('aria-checked', 'true');
      const [saved] = await Promise.all([doTask(S.r, o), pause(row ? 550 : 0)]);
      if (!saved) { row?.classList.remove('ticking', 'done'); if (row) btn.setAttribute('aria-checked', 'false'); return stopConfirm(btn, conf); }
      await conf?.done;
      if (S !== s0) return;   // a pessoa já saiu daqui enquanto salvava
      closeSheet(); if (st.tab !== 'home') goTab('home');
      return;
    }
    if (a === 'tOint') { if (S.oint.has(v)) S.oint.delete(v); else S.oint.add(v); }
    return drawTask();
  }
  if (a === 'tSave') return saveTask(btn);
  if (a === 'tStop') return askConfirm('Tirar da rotina?', 'Os registros continuam no Diário.', 'Tirar', stopTask);
  if (!timeAction(a, v)) {
    if (a === 'tSched') S.sched = v;
    else if (a === 'tTimed') S.timed = !S.timed;
    else if (a === 'tNight') S.night = !S.night;
    else if (a === 'tPer') S.per = Math.max(1, Math.min(12, S.per + (+v)));
    else if (a === 'tNewItem') S.addOpen = true;
    else if (a === 'tAddItem') { const n = S.item.trim().slice(0, 40); if (n && !S.items.includes(n) && S.items.length < 12) S.items.push(n); S.item = ''; S.addOpen = false; }
    else if (a === 'tRmItem') S.items.splice(+v, 1);
  }
  S.err = ''; drawTaskForm();
}

// Aviso na hora da tarefa (só no app, como o do remédio): o celular agenda os horários fixos dos próximos
// dias que ninguém marcou. Só com a chave ligada (vem desligada), guardada neste celular, por bebê.
// O iPhone guarda no máximo 64 avisos: 48 do remédio, 4 do lembrete e 10 das tarefas.
const TASK_ALERT_MAX = 10;
let taskAlertTimer = 0;
const taskAlertsLater = () => { if (medNotif) { clearTimeout(taskAlertTimer); taskAlertTimer = setTimeout(taskAlertsSync, 900); } };
function taskAlertFor(r, x, b) {
  const title = taskName(r) + ' de ' + b.name, body = 'Está na hora. Toque para marcar quando fizer.';
  return { id: alertId('t' + x.id + title), title, body, schedule: { at: new Date(x.due), allowWhileIdle: true },
           channelId: 'tarefa', smallIcon: 'ic_stat_mamada', extra: { baby: b.id, task: x.id, go: 'day' } };
}
function taskSlotsFrom(a, z) {
  const out = [];
  for (let d0 = startOfDay(a); d0 < z; d0 = addDays(d0, 1))
    for (const r of st.routines) if (r.schedule === 'fixed') for (const x of taskSlots(r, d0)) if (x.due >= a && x.due < z) out.push({ r, ...x });
  return out.sort((p, q) => p.due - q.due);
}
async function taskAlertsSync() {
  const b = st.baby; if (!medNotif || !b) return;
  try {
    const now = Date.now(), ok = taskAlertOn() && allOn() && await notifGranted();
    const want = (ok ? taskSlotsFrom(now + 5000, now + ALERT_DAYS * DAY).filter(x => !x.e && !isOff(x.id)).slice(0, TASK_ALERT_MAX) : []).map(x => withBadge(taskAlertFor(x.r, x, b)));
    if (ANDROID && want.length) await medNotif.createChannel({ id: 'tarefa', name: 'Hora da tarefa', importance: 4, visibility: 1, vibration: true });
    const { notifications: old } = await medNotif.getPending();
    const mine = old.filter(n => n.extra?.baby === b.id && n.extra?.task), keep = new Set(want.map(n => n.id)), have = new Set(mine.map(n => +n.id));
    const redo = changedBadge(mine, want);
    const drop = mine.filter(n => !keep.has(+n.id) || redo.has(+n.id)), add = want.filter(n => !have.has(n.id) || redo.has(n.id));
    if (drop.length) await medNotif.cancel({ notifications: drop.map(n => ({ id: +n.id })) });
    if (add.length) await medNotif.schedule({ notifications: add });
    // A tarefa marcada tira da central de notificações o aviso que já tocou, como a dose.
    const doneIds = new Set(taskSlotsFrom(now - ALERT_DAYS * DAY, now + 5000).filter(x => x.e).map(x => taskAlertFor(x.r, x, b).id));
    const { notifications: shown = [] } = await medNotif.getDeliveredNotifications();
    const clear = shown.filter(n => doneIds.has(+n.id));
    if (clear.length) await medNotif.removeDeliveredNotifications({ notifications: clear });
  } catch {}
}
// Ligar a chave pede a permissão de avisos na primeira vez. Negada, a chave volta a ficar desligada.
async function setTaskAlert(on) {
  if (!medNotif || !st.baby) return;
  const k = taskAlertKey(st.baby.id);
  if (on) {
    if (!(await notifPerm()).ok) { lsSet(k, '0'); toast(NOTIF_DENIED); return S?.mode === 'tasks' && drawTasks(); }
  }
  lsSet(k, on ? '1' : '0');
  if (S?.mode === 'tasks') drawTasks();
  taskAlertsSync();
}

/* ---------- peso e marcos (Família › Rotina e Peso) ---------- */
// Peso e comprimento (sobre as curvas da OMS), remédios programados, marcos e, no fim, nome e
// nascimento. Só guarda o que a família anota; as curvas mostram as linhas, sem avaliar o bebê.
const LOG = {
  weight:    { table: 'weights',    list: 'measures',   day: 'measured_on', sort: sortWeights },
  milestone: { table: 'milestones', list: 'milestones', day: 'happened_on', sort: sortMilestones },
};
/* ---------- peso, comprimento e cabeça (aba Meu bebê; antes em Tendências › Peso, item 75 etapa 3) ---------- */
// Moravam na Família; o gráfico, as curvas da OMS e o zoom são os mesmos de antes.
// Peso ou comprimento, sobre as curvas da OMS quando há nascimento e menina ou menino; senão, só os
// pontos no tempo. G.win: o pedaço visível em meses (nulo: o padrão, até um pouco depois da última medida).
const G = { kind: 'weight', win: null, baby: null };
const G_PRESETS = [['6 meses', 6], ['1 ano', 12], ['2 anos', 24], ['5 anos', 60]];
const gRows = () => G.kind === 'weight' ? st.weights : G.kind === 'head' ? st.measures.filter(r => r.head_cm != null).map(r => ({ ...r, cm: r.head_cm })) : st.lengths;
const gCurves = () => !!(st.baby.birth_date && st.baby.sex);
function gWin() {
  if (G.baby !== st.baby.id) { G.baby = st.baby.id; G.win = null; }
  return G.win || growthWindow(gRows(), st.baby.birth_date);
}
function growthSvg(small) {
  const b = st.baby, rows = gRows(), [a, z] = gWin();
  if (gCurves()) return growthChart({ rows, kind: G.kind, sex: b.sex, birth: b.birth_date, a, b: z, id: 'gch', ...(small ? { H: 150 } : {}) });
  return rows.length >= 2 ? weightChart(rows, G.kind) : '';
}
function growthHtml(mb, pane) {
  if (!mb && G.kind === 'head') G.kind = 'weight';
  const b = st.baby, curves = gCurves(), [a, z] = gWin(), w = G.kind === 'weight';
  let h = `<div class="seg2" role="tablist">${(mb ? [['weight', 'Peso'], ['length', 'Comprimento'], ['head', 'Cabeça']] : [['weight', 'Peso'], ['length', 'Comprimento']]).map(([k, n]) => `<button role="tab" aria-selected="${G.kind === k}" class="${G.kind === k ? 'on' : ''}" data-act="gKind" data-val="${k}">${n}</button>`).join('')}</div>`;
  if (curves && !pane) h += `<div class="gpre">${G_PRESETS.filter(([, m]) => w || m <= MAX_MONTHS).map(([n, m]) => `<button class="${a === 0 && z === m ? 'on' : ''}" data-act="gWin" data-val="${m}">${n}</button>`).join('')}</div>`;
  const svg = growthSvg(pane);
  if (svg) h += pane ? `<div class="svgbox" id="gBox" data-act="mbCurves">${svg}</div>` : `<div class="svgbox${curves ? ' gzoom' : ''}" id="gBox">${svg}</div>`;
  // Na aba, o texto embaixo também abre a lista: sem gráfico (sem menina ou menino e uma medida só), é o caminho para editar.
  if (curves) h += `<p class="dim"${pane ? ' data-act="mbCurves"' : ''}>${mb ? 'Faixa da OMS' : w ? 'Curva peso OMS' : 'Curva crescimento OMS'}</p>`;
  else h += `<p class="dim"${pane ? ' data-act="mbCurves"' : ''}>${!gRows().length ? (w ? 'Nenhum peso anotado. ' : G.kind === 'head' ? 'Nenhum perímetro da cabeça anotado. ' : 'Nenhum comprimento anotado. ') : ''}Para ver as curvas da OMS, anote ${!b.birth_date && !b.sex ? 'o nascimento e se é menina ou menino' : !b.birth_date ? 'o nascimento' : 'se é menina ou menino'} em <button class="lnk inl" data-act="editBaby" data-val="${esc(b.id)}">Dados do bebê</button>.</p>`;
  return h;
}
// Zoom no gráfico: rodinha do mouse, pinça com dois dedos e arrastar para os lados.
function bindZoom() {
  const box = $('gBox'); if (!box || !box.classList.contains('gzoom')) return;
  const set = (a, z) => {
    let sp = Math.min(MAX_MONTHS, Math.max(3, z - a));
    a = Math.min(Math.max(0, a), MAX_MONTHS - sp); G.win = [a, a + sp];
    box.innerHTML = growthSvg();
    box.parentElement.querySelectorAll('.gpre button').forEach(e => e.classList.toggle('on', G.win[0] === 0 && G.win[1] === +e.dataset.val));
  };
  const frac = cx => { const r = box.getBoundingClientRect(); return Math.min(1, Math.max(0, (cx - r.left - r.width * 30 / 340) / (r.width * 280 / 340))); };
  box.addEventListener('wheel', e => {
    e.preventDefault();
    const [a, z] = gWin(), f = frac(e.clientX), m = a + (z - a) * f, sp = (z - a) * Math.exp(e.deltaY * .0015);
    set(m - sp * f, m - sp * f + sp);
  }, { passive: false });
  const pts = new Map(); let s0 = null;
  const start = () => { s0 = pts.size ? { win: gWin(), p: new Map(pts) } : null; };
  box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); pts.set(e.pointerId, e.clientX); start(); });
  box.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !s0) return;
    pts.set(e.pointerId, e.clientX);
    const [a, z] = s0.win, sp0 = z - a, w = box.getBoundingClientRect().width * 280 / 340;
    if (pts.size === 1 && s0.p.size === 1) { const dx = e.clientX - [...s0.p.values()][0]; set(a - dx / w * sp0, z - dx / w * sp0); }
    else if (pts.size >= 2 && s0.p.size >= 2) {
      const [p1, p2] = [...pts.values()], [q1, q2] = [...s0.p.values()], fc = frac((q1 + q2) / 2), mc = a + sp0 * fc;
      const sp = sp0 * (Math.abs(q2 - q1) || 1) / (Math.abs(p2 - p1) || 1);
      set(mc - sp * fc, mc - sp * fc + sp);
    }
  });
  const up = e => { pts.delete(e.pointerId); start(); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
}

// Tendências: a 5ª aba (item 58). A janela aberta pode ir além dos 60 dias que o app carrega: busca o
// que falta como o resumo de um mês antigo (loadOlder).
const trendFirst = b => b.birth_date ? dayOf(b.birth_date) : startOfDay(Date.parse(b.created_at));
function drawTrendsPane() {
  const b = st.baby, el = $('paneTrends'), t = st.trend;
  if (!b) { el.innerHTML = '<div class="ptitle"><h2>Tendências</h2></div><div class="soft">Cadastre o bebê da família para ver as tendências.</div>'; return; }
  const now = Date.now(), first = trendFirst(b);
  let loading = '';
  if (t.tab !== 'ord') {
    const { a } = trendWindow(t.mode, t.off, now, first);
    if (olderMissing(a)) { loadOlder(a); loading = olderFailed() ? 'Não foi possível carregar os registros.' : 'Carregando…'; }
  }
  const tabsX = el.querySelector('.trt')?.scrollLeft || 0;   // redesenhar não pode esconder a guia escolhida (a 5ª fica fora da tela)
  el.innerHTML = trendsHtml({ t, evs: sortedEntries(), now, first, pump: isOn('pump'), loading, milk: b.bottle_milk, routines: st.routines.map(r => ({ ...r, label: taskName(r) })), rule: ruleOf(b), night: { de: deName(b), c: nightNow(b) },
    who: [b.name, ageText(b.birth_date)].filter(Boolean).join(' · '), chips: st.babies.length > 1 ? `<div class="babies">${babyChips()}</div>` : '' });
  const trt = el.querySelector('.trt'); if (trt) trt.scrollLeft = tabsX;
}
/* ---------- dúvidas para a consulta ---------- */
// A família anota a dúvida quando lembra e escreve a resposta embaixo dela (itens 31 e 102). Com resposta, a
// dúvida vai para "Orientações do pediatra". A bolinha quer dizer "já perguntei" (item 237) e as que
// faltam perguntar vão todas no relatório. O Soneca só guarda.
const Q_MAX = 300, A_MAX = 500;
const byCreated = (a, b) => a.created_at < b.created_at ? -1 : 1;
const openQuestions = () => st.questions.filter(q => !q.asked_on).sort(byCreated);
const putQuestion = q => { st.questions = [...st.questions.filter(x => x.id !== q.id), q]; };
function questionForm(q, back) {
  S = { mode: 'question', edit: q, back: back || null, body: q.body, answer: q.answer || '', err: '' };
  drawQuestion(); $('sheet').scrollTop = 0;
}
function drawQuestion() {
  const q = S.edit;
  const body = `<div class="arm"><div class="nicho"><label class="lbl" for="qBody">A dúvida</label><textarea class="field" id="qBody" maxlength="${Q_MAX}">${esc(S.body)}</textarea>
    <div class="fbmeta"><span></span><span id="qCount">${S.body.length} de ${Q_MAX}</span></div></div>
    <div class="nicho"><label class="lbl" for="qAnswer">O que o pediatra disse <small>(se quiser)</small></label><textarea class="field short" id="qAnswer" maxlength="${A_MAX}" placeholder="Com as palavras da família">${esc(S.answer)}</textarea></div></div>`;
  rPanel(rHead('Dúvida', 'Anotada em ' + shortDate(localDate(Date.parse(q.created_at)))), body,
    '<button class="save sgo" data-act="saveQ"><span class="sgi">Salvar</span></button><button class="del" data-act="delQ">Apagar dúvida</button>');
}
function questionInput(el) {
  if (el.id === 'qBody') { S.body = el.value; $('qCount').textContent = S.body.length + ' de ' + Q_MAX; }
  else if (el.id === 'qAnswer') S.answer = el.value;
  if (S.err) { S.err = ''; $('sheetIn').querySelector('.err')?.remove(); }
}
async function saveQuestion(btn) {
  const body = S.body.trim();
  if (!body) { S.err = 'Escreva a dúvida.'; return drawQuestion(); }
  const conf = startConfirm(btn);
  // Com resposta, vale a data em que ela foi escrita; sem resposta, a dúvida volta para as que faltam.
  // A data só vai quando a resposta a muda: sem isso, salvar desfaria a marca feita por outra pessoa (item 237).
  const answer = S.answer.trim() || null, patch = { body, answer };
  if (answer && !S.edit.asked_on) patch.asked_on = localDate(Date.now());
  else if (!answer && S.edit.answer) patch.asked_on = null;
  const { data, error } = await sb.from('questions').update(patch).eq('id', S.edit.id).select().single();
  if (error) { stopConfirm(btn, conf); S.err = 'Não foi possível salvar. Confira a conexão e tente de novo.'; return drawQuestion(); }
  await conf?.done;
  if ('asked_on' in patch) duvLugar.delete(data.id);
  putQuestion(data); leaveForm(S?.back); toast('Salvo');
}
async function delQuestion(btn) {
  const id = S.edit.id;
  busy(btn, true);
  const { error } = await sb.from('questions').delete().eq('id', id);
  busy(btn, false);
  if (error) { S.err = 'Não foi possível apagar. Confira a conexão e tente de novo.'; return drawQuestion(); }
  st.questions = st.questions.filter(x => x.id !== id);
  leaveForm(S.back); toast('Apagado');
}
function questionAction(a, v, btn) {
  if (a === 'editQ') return questionForm(st.questions.find(q => q.id === v));
  if (a === 'saveQ') return saveQuestion(btn);
  if (a === 'delQ') return askConfirm('Apagar esta dúvida?', 'Não dá para desfazer.', 'Apagar', delQuestion);
}

/* ---------- relatório para pediatra ---------- */
// Escolhe o período e o que entra; o PDF sai pelo imprimir do celular (salvar em PDF ou
// compartilhar). As escolhas valem até fechar o app. Dúvidas ainda não perguntadas vão todas (item 237);
// orientações só as marcadas (on). Item 225.
const RP = { n: 14, parts: { routine: true, symptoms: true, meds: true, growth: true }, on: new Set() };
const RP_PARTS = [['routine', 'Rotina: mamadas, sono e fraldas'], ['symptoms', 'Sintomas e vômitos'], ['meds', 'Remédios e doses'],
                  ['growth', 'Peso e marcos']];
// O último peso anotado numa consulta, para "desde a última consulta". Só aparece se o período fica
// maior que 7 dias e cabe no que o app carrega (60 dias).
function lastConsult() {
  const c = st.weights.filter(w => /consulta|pediatr|m[ée]dic/i.test(w.note || '')).at(-1);
  const d0 = c && dayOf(c.measured_on);
  return c && d0 < addDays(startOfDay(Date.now()), -6) && d0 >= firstDay() ? c : null;
}
function reportStart() {
  const c = RP.n === 'since' && lastConsult();
  if (RP.n === 'since' && !c) RP.n = 14;
  return c ? dayOf(c.measured_on) : addDays(startOfDay(Date.now()), -(RP.n - 1));
}
// Como o remédio está programado hoje, para ir junto das doses.
function medPlan(id) {
  const m = st.meds.find(x => x.id === id); if (!m) return null;
  if (m.schedule === 'prn') return 'só quando precisar' + (m.every_hours ? `, de ${m.every_hours} em ${m.every_hours} horas` : '');
  const t = m.schedule === 'every' ? '' : medTimes(m).join(', ');
  return medWhen(m).replace('todo dia', 'todo dia' + (t ? ' às ' + t : '')).replace(' · ', ', ');
}
function reportArgs() {
  const now = Date.now(), a = reportStart(), evs = sortedEntries(), { out, open } = sleepIntervals(evs);
  const sleeps = liveOpen(open, now) === null ? out : [...out, [open, now]];
  return { baby: st.baby, a, now, evs, sleeps, stats: reportStats({ a, now, evs, sleeps, on: isOn }), weights: st.weights, lengths: st.lengths, milestones: moments(),
           questions: st.questionsOk ? unanswered() : [],
           orients: st.questionsOk ? answered().filter(q => RP.on.has(q.id)) : [], parts: RP.parts, medPlan };
}
/* Consulta com o pediatra (item 225): a tela que a linha da Família abre. Dúvidas, orientações e o relatório
   num lugar só; o relatório leva as dúvidas por perguntar e as orientações marcadas. */
function consultaSheet(top = 0) {
  if (!st.baby) return closeSheet();
  S = { mode: 'consulta', nova: S?.nova || '' }; drawConsulta();
  const b = $('sheetIn').querySelector('.sbody'); if (b) b.scrollTop = top;
}
// Item 237: a linha não muda de lugar enquanto a tela está aberta, mesmo marcando ou desmarcando.
// duvLugar: id → null (em Dúvidas) ou o dia da consulta (em Orientações). Com resposta, sempre em Orientações.
const duvLugar = new Map();
function qPlace(q) {
  if (q.answer) return qDay(q);
  if (!duvLugar.has(q.id)) duvLugar.set(q.id, q.asked_on ? qDay(q) : null);
  return duvLugar.get(q.id);
}
// A bolinha quer dizer "já perguntei" e grava na hora; o texto abre a dúvida.
// Um grupo com título na parede; os armários vão no corpo (um grupo pode ter mais de um).
const cGroup = (id, title, body) => `<section class="fb" id="${id}"><div class="fbh"><h4>${title}</h4></div>${body}</section>`;
const arm = body => `<div class="arm">${body}</div>`;
const cMarkBtn = q => `<button class="cmark${q.asked_on ? ' on' : ''}" role="checkbox" aria-checked="${!!q.asked_on}" aria-label="${esc('Já perguntei: ' + q.body)}" data-act="cMark" data-val="${esc(q.id)}"><span>${CHECK}</span></button>`;
const cText = (q, sub) => `<button class="ctxt" data-act="editQ" data-val="${esc(q.id)}"><b>${esc(q.body)}</b>${sub}</button>`;
const dRow = q => `<div class="fc frow crow">${cMarkBtn(q)}${cText(q, '')}</div>`;
// Orientação: com resposta não tem bolinha (a resposta nunca é apagada por um toque). Ir no relatório é escolha
// à parte, num botão com palavras, para a bolinha ter um sentido só na tela.
function oRow(q) {
  const on = RP.on.has(q.id), asked = q.answer || q.asked_on;
  return `<div class="fc frow crow">${q.answer ? '' : cMarkBtn(q)}<div class="cbody">${cText(q, `<span class="fans">${q.answer ? '→ ' + esc(q.answer) : 'Sem resposta anotada'}</span>`)}`
    + `<button class="crp${on ? ' on' : ''}${asked ? '' : ' off'}" aria-pressed="${on}" aria-label="${esc('Levar no relatório: ' + q.body)}" data-act="cRel" data-val="${esc(q.id)}">${on ? CHECK + 'No relatório' : 'Levar no relatório'}</button></div></div>`;
}
function consultaQuestions() {
  if (!st.questionsOk) return arm('<div class="soft">Não foi possível carregar as dúvidas. Confira a conexão e abra de novo.</div>');
  const duv = [], days = new Map();
  for (const q of [...st.questions].sort(byCreated)) {
    const k = qPlace(q);
    if (k === null) duv.push(q); else { if (!days.has(k)) days.set(k, []); days.get(k).push(q); }
  }
  return cGroup('cDuv', 'Dúvidas', arm('<div class="fc frow fnew"><input class="field" id="duvNew" maxlength="' + Q_MAX + '" placeholder="Escreva sua dúvida..." aria-label="Escreva sua dúvida" value="' + esc(S.nova) + '"><button class="fpill spill" data-act="duvAdd"><span class="sgi">Anotar</span></button></div>'
      + duv.map(dRow).join('')))
    + cGroup('cOrient', 'Orientações do pediatra', [...days].sort(([a], [b]) => a < b ? 1 : -1).map(([d, l]) => `<h5 class="cday">Consulta de ${esc(shortDate(d))}</h5>`
      + arm(l.map(oRow).join(''))).join('')
      || arm('<p class="dim nicho">O Soneca só guarda o que a família anotou da consulta.</p>'));
}
// Marca ou desmarca "já perguntei": muda na hora e volta se a gravação falhar. O segundo toque de um toque
// duplo, ou um toque enquanto grava, não faz nada.
const duvGravando = new Set();
async function duvMark(id) {
  const q = st.questions.find(x => x.id === id);
  if (!q || q.answer || duvGravando.has(id)) return;
  duvGravando.add(id);
  const before = q.asked_on, asked_on = before ? null : localDate(Date.now()), t0 = Date.now();
  const redraw = () => { render(); if (S?.mode === 'consulta') drawConsulta(); };
  putQuestion({ ...q, asked_on }); redraw();
  const { data, error } = await sb.from('questions').update({ asked_on }).eq('id', id).select().single();
  const now = st.questions.find(x => x.id === id);
  if (now) putQuestion(error ? { ...now, asked_on: before } : data);
  if (error) toast('Não foi possível salvar. Confira a conexão.');
  redraw();
  setTimeout(() => duvGravando.delete(id), Math.max(0, 500 - (Date.now() - t0)));
}
function drawConsulta() {
  const R = reportArgs(), today = startOfDay(Date.now()), c = lastConsult();
  const per = n => periodShort(addDays(today, -(n - 1)), today);
  const o = (val, txt, sub) => `<button class="opt${RP.n === val ? ' on' : ''}" data-act="rpN" data-val="${val}" aria-pressed="${RP.n === val}">${txt}<small>${esc(sub)}</small></button>`;
  const n = R.stats.symptoms.length, nm = R.stats.meds.length;
  const subs = { routine: 'média por dia e os dias lado a lado', symptoms: n ? n + ' no período' : 'nenhum no período',
                 meds: nm ? (nm === 1 ? '1 remédio' : nm + ' remédios') + ' com doses no período' : 'nenhuma dose no período',
                 growth: 'peso desde o nascimento' };   // rascunho (item 217): os marcos seguem o período
  const report = arm(`<div class="nicho"><div class="seg rpper">${[7, 14, 30].map(v => o(v, v + ' dias', per(v))).join('')}${c ? o('since', 'Desde ' + shortDate(c.measured_on), 'último peso de consulta') : ''}</div></div>`)
    + '<h5 class="cday">O que vai junto</h5>' + arm(RP_PARTS.map(([k, t]) =>
      `<button class="fc frow" role="switch" aria-checked="${RP.parts[k]}" data-act="rpPart" data-val="${k}"><span>${t}<small class="tsub">${esc(subs[k])}</small></span><span class="sw${RP.parts[k] ? ' on' : ''}" aria-hidden="true"><i></i></span></button>`).join(''))
    + '<p class="dim cnone">O PDF sai pelo imprimir do celular: escolha salvar em PDF ou compartilhar. Só junta o que foi registrado no Soneca; não avalia o bebê.</p>';
  rPanel(rHead('Consulta com o pediatra', 'de ' + st.baby.name), `<div class="consulta">${consultaQuestions()}${cGroup('cRel', 'Relatório para o pediatra', report)}</div>`,
    '<button class="save" data-act="rpPdf">Emitir PDF</button><div class="row2"><button class="ghost" data-act="rpView">Ver antes</button><button class="ghost" data-act="rpCopy">Copiar texto</button></div>');
}
// A folha fica pronta em #rpView: aberta em "Ver antes"; escondida, só para imprimir, em "Emitir PDF".
function paintReport() { $('rpPaper').innerHTML = reportHtml(reportArgs()); }
function printReport() {
  paintReport();
  const t = document.title; document.title = pdfName(st.baby, Date.now());
  const back = () => { document.title = t; };
  window.addEventListener('afterprint', back, { once: true }); setTimeout(back, 60000);
  // No app (iPhone e Android), o window.print() não faz nada: a folha de imprimir do celular (com "Salvar
  // em Arquivos"/"Salvar como PDF" e "Compartilhar") vem pelo plugin Printer, com as mesmas regras de
  // impressão da página.
  if (NATIVE) {
    const botoes = [...document.querySelectorAll('#rpPrint,[data-act="rpPdf"]')];
    botoes.forEach(b => busy(b, true));
    return window.Capacitor.registerPlugin('Printer').printWebView({ name: document.title })
      .catch(() => toast('Não foi possível abrir o PDF. Tente de novo.')).finally(() => { botoes.forEach(b => busy(b, false)); back(); });
  }
  window.print();
}
let rpTop = 0;   // onde a tela da consulta estava, para voltar do "Ver antes" no mesmo lugar
const consultaTop = () => $('sheetIn').querySelector('.sbody')?.scrollTop || 0;
function openReportView() { rpTop = consultaTop(); paintReport(); S = null; $('scrim').hidden = true; $('sheet').hidden = true; $('rpView').hidden = false; $('rpView').scrollTop = 0; $('rpBack').focus(); }
function closeReportView() { $('rpView').hidden = true; consultaSheet(rpTop); }
function consultaAction(a, v, btn) {
  if (a === 'duvAdd') return duvAdd(btn);
  if (a === 'editQ') { const top = consultaTop(); questionForm(st.questions.find(q => q.id === v), 'consulta'); S.top = top; return; }
  if (a === 'cMark') return duvMark(v);
  if (a === 'cRel') { if (!RP.on.delete(v)) RP.on.add(v); return drawConsulta(); }
  if (a === 'rpN') { RP.n = v === 'since' ? v : +v; return drawConsulta(); }
  if (a === 'rpPart') { RP.parts[v] = !RP.parts[v]; return drawConsulta(); }
  if (a === 'rpPdf') return printReport();
  if (a === 'rpView') return openReportView();
  if (a === 'rpCopy') return navigator.clipboard.writeText(reportPlain(reportArgs())).then(() => toast('Texto copiado'), () => toast('Não foi possível copiar'));
}

/* ---------- Rotina de [nome]: Marcos, e Relatório e dúvidas (item 75) ---------- */
// Marcos e dúvidas viviam na antiga aba do bebê; agora cada um abre numa folha, com o mesmo conteúdo.
// Anotar ou editar volta para a folha (S.back).
function milestonesSheet() {
  S = { mode: 'milestones' };
  const b = st.baby, ms = moments();
  let h = `<div class="grab"></div><div class="shead"><h3>Marcos<span class="ps">de ${esc(b.name)}</span></h3><button class="x" data-act="close" aria-label="Fechar">×</button></div>`;
  if (!st.growthOk) h += '<div class="soft">Não foi possível carregar o peso e os marcos. Confira a conexão e abra de novo.</div>';
  else {
    h += `<div class="card"><h3>Marcos motores</h3><p class="cap">Faixa de idade em que bebês saudáveis chegam a cada marco, pela OMS.</p>${motorChart(b.birth_date, ms)}
      <p class="foot">${b.birth_date ? '' : 'Anote o nascimento em Dados de ' + esc(b.name) + ' para ver a idade de hoje e os marcos de ' + esc(b.name) + ' nas faixas. '}Cada bebê tem seu tempo. Quem avalia o desenvolvimento é o pediatra.</p></div>`;
    h += ms.length
      ? `<div class="recs">${ms.slice().reverse().map(m => `<button class="rec" data-act="editMilestone" data-val="${esc(m.id)}"><span><b>${esc(m.title)}</b><small>${esc([fullDate(m.happened_on), ageOn(b.birth_date, m.happened_on), motorRange(m.title)].filter(Boolean).join(' · '))}</small>${m.note ? `<small class="nt">${esc(m.note)}</small>` : ''}</span></button>`).join('')}</div>`
      : `<div class="soft">Anote as primeiras vezes de ${esc(b.name)}, com o dia: o primeiro sorriso, o primeiro dente…</div>`;
    h += '<button class="ghost" data-act="newMilestone">+ Anotar marco</button>';
  }
  openPanel(h); $('sheet').scrollTop = 0;
}
function milestonesAction(a, v) {
  if (a === 'newMilestone') return logForm('milestone', null, 'marcos');
  if (a === 'editMilestone') return logForm('milestone', st.milestones.find(m => m.id === v), 'marcos');
}
// Depois de salvar ou apagar, volta para a folha de onde veio (ou fecha, se veio de outro lugar).
function leaveForm(back) {
  if (back === 'marcos') { render(); return milestonesSheet(); }
  if (back === 'mbcurves') { render(); return mbCurvesSheet(); }
  if (back === 'consulta') { const top = S?.top; render(); return consultaSheet(top); }
  closeSheet();
}

// Anotar ou editar uma medida (peso, comprimento ou os dois) ou um marco. back: a folha para onde voltar.
function logForm(kind, row, back) {
  const today = localDate(Date.now());
  S = { mode: kind, edit: row || null, back: back || null, date: row?.[LOG[kind].day] || today, note: row?.note || '', err: '',
        kg: row?.grams ? (row.grams / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 3 }) : '',
        cm: row?.cm != null ? n1(Number(row.cm)) : '', title: row?.title || '',
        hd: row?.head_cm != null ? n1(Number(row.head_cm)) : '' };
  drawLog(); $('sheet').scrollTop = 0;
}
function drawLog() {
  const w = S.mode === 'weight', b = st.baby, today = localDate(Date.now());
  let h = head(S.edit ? (w ? 'Editar medida' : 'Editar marco') : (w ? 'Anotar medida' : 'Anotar marco'));
  if (w) h += `<div class="two"><div><label class="lbl" for="lgKg">Peso</label><div class="ml"><input id="lgKg" inputmode="decimal" value="${esc(S.kg)}" placeholder="0,000" autocomplete="off"><em>kg</em></div></div>
    <div><label class="lbl" for="lgCm">Comprimento <small>(opcional)</small></label><div class="ml"><input id="lgCm" inputmode="decimal" value="${esc(S.cm)}" placeholder="0,0" autocomplete="off"><em>cm</em></div></div></div>
    <div><label class="lbl" for="lgHd">Cabeça <small>(opcional)</small></label><div class="ml"><input id="lgHd" inputmode="decimal" value="${esc(S.hd)}" placeholder="0,0" autocomplete="off"><em>cm</em></div></div>`;
  else {
    const sugs = MILESTONES.filter(t => t !== S.title && !st.milestones.some(m => m.title === t && m.id !== S.edit?.id));
    h += `<div><label class="lbl" for="lgTitle">O que aconteceu</label><input class="field" id="lgTitle" maxlength="60" placeholder="Ex.: Sorriu pela primeira vez" value="${esc(S.title)}">
      ${sugs.length ? `<div class="sugs">${sugs.map(t => `<button class="small" data-act="sug" data-val="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}</div>`;
  }
  h += `<div><label class="lbl" for="lgDate">${w ? 'Dia da medida' : 'Dia'}</label><input class="field" id="lgDate" type="date" value="${esc(S.date)}" max="${today}"${b.birth_date ? ` min="${esc(b.birth_date)}"` : ''}>
    <div class="hint" id="lgAge" style="margin:6px 0 0">${esc(ageOn(b.birth_date, S.date))}</div></div>`;
  h += w ? `<input class="field" id="lgNote" maxlength="100" placeholder="Onde mediu (opcional). Ex.: pediatra" value="${esc(S.note)}">`
         : `<input class="field" id="lgNote" maxlength="300" placeholder="Observação (opcional)" value="${esc(S.note)}">`;
  if (S.err) h += `<div class="err">${esc(S.err)}</div>`;
  h += '<button class="save sgo" data-act="saveLog"><span class="sgi">Salvar</span></button>';
  if (S.edit) h += `<button class="del" data-act="delLog">${w ? 'Apagar esta medida' : 'Apagar este marco'}</button>`;
  openPanel(h);
}
function logInput(el) {
  if (el.id === 'lgKg') S.kg = el.value;
  else if (el.id === 'lgCm') S.cm = el.value;
  else if (el.id === 'lgHd') S.hd = el.value;
  else if (el.id === 'lgTitle') S.title = el.value;
  else if (el.id === 'lgNote') S.note = el.value;
  else if (el.id === 'lgDate') { S.date = el.value; $('lgAge').textContent = ageOn(st.baby.birth_date, S.date); }
  if (S.err) { S.err = ''; $('sheetIn').querySelector('.err')?.remove(); }
}
async function saveLog(btn) {
  const kind = S.mode, L = LOG[kind], b = st.baby, today = localDate(Date.now());
  const fail = msg => { S.err = msg; drawLog(); };
  const row = { [L.day]: S.date, note: S.note.trim() || null };
  if (kind === 'weight') {
    const g = parseKg(S.kg), c = parseCm(S.cm);
    const hc = parseCm(S.hd);
    if (!S.kg.trim() && !S.cm.trim() && !S.hd.trim()) return fail('Escreva ao menos uma medida.');
    if (S.hd.trim() && (!hc || hc < 25 || hc > 60)) return fail('Confira a cabeça: de 25 a 60 cm. Ex.: 40,5');
    if (S.kg.trim() && (!g || g < 500 || g > 30000)) return fail('Confira o peso: de 0,5 a 30 kg. Ex.: 5,2');
    if (S.cm.trim() && (!c || c < 30 || c > 130)) return fail('Confira o comprimento: de 30 a 130 cm. Ex.: 62,5');
    row.grams = S.kg.trim() ? g : null;
    // O comprimento só vai quando há o que salvar: sem o 011, o peso continua salvando.
    if (S.cm.trim() || S.edit?.cm != null) row.cm = S.cm.trim() ? c : null;
    if (S.hd.trim() || S.edit?.head_cm != null) row.head_cm = S.hd.trim() ? hc : null;   // coluna nova (SQL a escrever, item 50)
  } else {
    if (!S.title.trim()) return fail('Escreva o que aconteceu.');
    row.title = S.title.trim().slice(0, 60);
  }
  const o = kind === 'weight' ? 'O dia da medida' : 'O dia';
  if (!S.date) return fail(kind === 'weight' ? 'Escolha o dia da medida.' : 'Escolha o dia.');
  if (S.date > today) return fail(o + ' não pode ser depois de hoje.');
  if (b.birth_date && S.date < b.birth_date) return fail(o + ' não pode ser antes do nascimento.');
  busy(btn, true); const conf = confirmSave(btn, CHECK);
  const q = S.edit ? sb.from(L.table).update(row).eq('id', S.edit.id)
                   : sb.from(L.table).insert({ family_id: st.family.id, baby_id: b.id, ...row });
  const { data, error } = await q.select().single();
  busy(btn, false);
  if (error) { conf?.cancel(); return fail('Não foi possível salvar. Confira a conexão e tente de novo.'); }
  await conf?.done;
  st[L.list] = L.sort([...st[L.list].filter(x => x.id !== data.id), data]);
  if (kind === 'weight') splitMeasures();
  leaveForm(S.back); toast('Salvo');
}
async function delLog(btn) {
  const L = LOG[S.mode], id = S.edit.id;
  busy(btn, true);
  const { error } = await sb.from(L.table).delete().eq('id', id);
  busy(btn, false);
  if (error) { S.err = 'Não foi possível apagar. Confira a conexão e tente de novo.'; return drawLog(); }
  st[L.list] = st[L.list].filter(x => x.id !== id);
  if (S.mode === 'weight') splitMeasures();
  leaveForm(S.back); toast('Apagado');
}
function growthAction(a, v, btn) {
  if (a === 'sug') { S.title = v; S.err = ''; return drawLog(); }
  if (a === 'saveLog') return saveLog(btn);
  if (a === 'delLog') {
    const e = S.edit, w = S.mode === 'weight';
    // "Peso de 5,4 kg, 12/10" ou "Firmou a cabeça, 23/10".
    const what = !w ? e.title : e.grams && e.cm ? 'Peso de ' + kg(e.grams) + ' e comprimento de ' + cmText(e.cm) : e.grams ? 'Peso de ' + kg(e.grams) : 'Comprimento de ' + cmText(e.cm);
    return askConfirm(w ? 'Apagar esta medida?' : 'Apagar este marco?', what + ', ' + ymdDdmm(e[LOG[S.mode].day]) + '. Não dá para desfazer.', 'Apagar', delLog);
  }
}

/* ---------- bebê e nome ---------- */
const CHECK_BOX = '<span class="box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5"/></svg></span>';
function babySheet(b) {
  S = { mode: 'baby', b, name: b?.name || '', birth: b?.birth_date || '', sex: b?.sex || '', bm: b?.bottle_milk || '',
    feed: b?.feeding || '', food: b?.eats_food == null ? '' : b.eats_food ? '1' : '0' };
  drawBaby();
}
// Só o criador apaga um bebê (é a regra do banco); a confirmação fica na própria tela.
function drawBaby() {
  const b = S.b, del = b && st.family.creator_id === st.user.id;
  let h = head(b ? 'Editar bebê' : 'Adicionar bebê') +
    `<div><div class="lbl">Nome do bebê</div><input class="field" id="bName" maxlength="40" value="${esc(S.name)}" placeholder="Marina"></div>
     <div><div class="lbl">Nascimento (opcional)</div><input class="field" id="bBirth" type="date" value="${esc(S.birth)}"></div>
     <div><div class="lbl" id="bSexLbl">Menina ou menino (opcional)</div>
       <div class="sexpick" role="radiogroup" aria-labelledby="bSexLbl">${[['F', 'Menina'], ['M', 'Menino']].map(([v, n]) => `<label><input type="radio" name="bSex" value="${v}"${S.sex === v ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div>
       <p class="hint" style="margin:6px 0 0">Para usar a curva certa da OMS no gráfico de peso e comprimento.${b ? ' Mudar aqui muda a curva.' : ''}</p></div>
     ${b ? `<div><div class="lbl" id="bFeedLbl">Como ${esc(oBebe(b))} mama hoje?</div>
       <div class="g2 g3 bmilk k-feed" style="background:none" role="radiogroup" aria-labelledby="bFeedLbl">${babyRadios('bFeed', S.feed, [['breast', 'No peito'], ['bottle', 'Na mamadeira'], ['both', 'Nos dois']])}</div></div>` : ''}
     <div id="bMilkWrap"${S.feed === 'breast' && !(b && (S.bm || usaMamadeira(b))) ? ' hidden' : ''}><div class="lbl" id="bMilkLbl">O que vai na mamadeira?</div>
       <div class="g2 g3 bmilk k-feed" style="background:none" role="radiogroup" aria-labelledby="bMilkLbl">${[['breast_milk', 'Leite materno'], ['formula', 'Fórmula'], ['both', 'Leite + Fórmula']].map(([v, n]) => `<label><input type="radio" name="bMilk" value="${v}"${S.bm === v ? ' checked' : ''}><span class="opt big">${n}</span></label>`).join('')}</div></div>
     ${b ? `<div><div class="lbl" id="bFoodLbl">${esc(cap1(oBebe(b)))} já come outros alimentos?</div>
       <div class="sexpick" role="radiogroup" aria-labelledby="bFoodLbl">${[['1', 'Já come'], ['0', 'Ainda não']].map(([v, n]) => `<label><input type="radio" name="bFood" value="${v}"${S.food === v ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div></div>` : ''}
     ${b ? '' : `<label class="chk"><input type="checkbox" id="bOk">${CHECK_BOX}<span>Sou pai, mãe ou responsável legal por este bebê e autorizo o Soneca a guardar os dados dele, inclusive de saúde e amamentação, para o uso da minha família.</span></label>`}
     <div class="err" id="bErr" hidden></div><button class="save" data-act="saveBaby">Salvar</button>`;
  if (del) h += '<button class="danger-btn" data-act="askDelBaby">Apagar bebê</button>';
  openPanel(h);
}
const babyRadios = (name, now, list) => list.map(([v, n]) => `<label><input type="radio" name="${name}" value="${v}"${now === v ? ' checked' : ''}><span class="opt big">${n}</span></label>`).join('');
// No peito não leva "O que vai na mamadeira?" (a regra do banco, 024).
$('sheetIn').addEventListener('change', e => { if (S?.mode === 'baby' && e.target.name === 'bFeed') $('bMilkWrap').hidden = e.target.value === 'breast'; });
const askDelBaby = () => askConfirm('Apagar ' + S.b.name + '?', S.b.name + ' e todos os seus registros serão apagados. Não dá para desfazer.', 'Apagar', delBaby);
async function delBaby(btn) {
  const id = S.b.id;
  busy(btn, true);
  // Sem permissão, o banco não dá erro: só não apaga nada. Por isso confere o que voltou.
  const { data, error } = await sb.from('babies').delete().eq('id', id).select('id');
  busy(btn, false);
  if (error || !data?.length) return err('bErr', error ? errMsg(error) : 'Só quem criou a família pode apagar um bebê.');
  st.babies = st.babies.filter(x => x.id !== id);
  if (st.baby?.id === id) {
    if (st.babies.length) await selectBaby(st.babies[0].id);
    else { st.baby = null; st.entries = new Map(); st.meds = []; st.routines = []; st.measures = st.weights = st.lengths = []; st.milestones = []; st.vaccines = []; st.questions = []; }
  }
  closeSheet(); toast('Apagado');
}
const bSex = () => document.querySelector('input[name="bSex"]:checked')?.value || null;
async function saveBaby(btn) {
  const name = $('bName').value.trim(), birth_date = $('bBirth').value || null, sex = bSex();
  if (!name) return err('bErr', 'Escreva o nome do bebê.');
  if (!S.b && !$('bOk').checked) return err('bErr', 'Para adicionar, marque a autorização dos dados do bebê.');
  busy(btn, true);
  // Menina ou menino só vai quando há o que salvar: sem o 011, o resto continua salvando.
  // Como mama e já come só vão quando mudam, como a mamadeira.
  const pick = n => document.querySelector(`input[name="${n}"]:checked`)?.value || null;
  const feed = pick('bFeed'), food = pick('bFood'), bm = feed === 'breast' && S.b?.feeding !== 'breast' ? null : pick('bMilk');
  const eats = food === null ? null : food === '1';
  const row = { name, birth_date, ...(sex || S.b?.sex ? { sex } : {}), ...(bm !== (S.b?.bottle_milk || null) ? { bottle_milk: bm } : {}),
    ...(feed && feed !== S.b?.feeding ? { feeding: feed } : {}), ...(eats !== null && eats !== S.b?.eats_food ? { eats_food: eats } : {}) };
  const q = S.b ? sb.from('babies').update(row).eq('id', S.b.id)
                : sb.from('babies').insert({ family_id: st.family.id, ...row, night: nightSave(null, NEW_NIGHT_START, NIGHT_END, Date.now()) });
  const { data, error } = await q.select('*').single();
  busy(btn, false);
  if (error) return err('bErr', errMsg(error));
  if (!S.b) await addConsent('baby', { family_id: st.family.id, baby_id: data.id });
  const i = st.babies.findIndex(x => x.id === data.id);
  if (i >= 0) st.babies[i] = data; else st.babies.push(data);
  if (!S.b || st.baby?.id === data.id) await selectBaby(data.id);
  closeSheet(); toast('Salvo');
}
async function selectBaby(id) {
  st.baby = st.babies.find(b => b.id === id); lsSet('cad-baby-' + st.family.id, id);
  st.trend.off = 0; st.trend.sel = st.trend.nsel = st.trend.ssel = st.trend.dsel = st.trend.asel = st.trend.lsel = st.trend.csel = st.trend.psel = st.trend.msel = st.trend.esel = st.trend.isel = st.trend.bsel = st.trend.fsel = null;
  // Outro bebê: nada do anterior pode aparecer com o nome deste.
  clearBabyData();
  await Promise.all([loadEntries(), loadMeds(), loadExtras()]); render();
}
// "Você é" no Perfil e em Família › Membros (item 75): o mesmo campo nos dois lugares, a lista completa à vista e
// o lado para os parentes. Cada pessoa grava só o próprio (regra do banco, 027). Textos aprovados em 17/11.
const myKin = () => [st.profile.caregiver || null, st.profile.family_side || null];
function kinEditor() {
  const [c, sd] = myKin(), ok = kinText(c, sd);
  let h = '<div class="kinbox"><div class="lbl">Você é</div><p class="dim">Pode pular. Muda depois.</p>'
    + `<div class="kins" role="group" aria-label="Você é">${kinBtns(KINS, c, 'kin').replace(/data-kin=/g, 'data-act="kin" data-val=')}</div>`;
  if (KIN_SIDED.has(c)) h += `<div class="lbl">De que lado da família?</div><div class="kins" role="group" aria-label="De que lado da família?">${kinBtns(SIDES, sd, 'side').replace(/data-side=/g, 'data-act="kinSide" data-val=')}</div>`;
  if (ok) h += `<p class="dim">Aparece para a família como: <b>${esc(ok)}</b></p>`;
  return h + '</div>';
}
// Grava parentesco e lado juntos: ao trocar para um parentesco sem lado, o lado vai vazio (senão o banco recusa).
async function saveKin(c, sd) {
  if (!KIN_SIDED.has(c)) sd = null;
  const before = myKin();
  st.profile.caregiver = c || null; st.profile.family_side = sd || null; st.kin[st.user.id] = [c || null, sd || null];
  render();
  const { error } = await sb.from('profiles').update({ caregiver: c || null, family_side: sd || null }).eq('id', st.user.id);
  if (!error) return;
  [st.profile.caregiver, st.profile.family_side] = before; st.kin[st.user.id] = before; render();
  toast('Não foi possível salvar. Confira a conexão e tente de novo.');
}
function renameSheet() {
  S = { mode: 'rename' };
  openPanel(head('Seu nome') + `<div><div class="lbl">Como você quer aparecer para a família?</div><input class="field" id="rName" maxlength="40" value="${esc(st.profile.display_name)}"></div>
    <div class="err" id="rErr" hidden></div><button class="save sgo" data-act="saveName"><span class="sgi">Salvar</span></button>`);
}
async function saveName(btn) {
  const display_name = $('rName').value.trim();
  if (!display_name) return err('rErr', 'Escreva como você quer aparecer.');
  busy(btn, true); const conf = confirmSave(btn, CHECK);
  const { error } = await sb.from('profiles').update({ display_name }).eq('id', st.user.id);
  busy(btn, false);
  if (error) { conf?.cancel(); return err('rErr', errMsg(error)); }
  await conf?.done;
  st.profile.display_name = display_name; st.names[st.user.id] = display_name;
  closeSheet(); toast('Salvo');
}

/* ---------- Família ---------- */
const FP = { invite: null, kin: false };   // o link de convite gerado
const NONE = 'Não informado';
/* Família (item 102; prévia v03 aprovada pelo Patrick em 27/11: https://claude.ai/artifact/UVrqXdXucV38oAd1Dpc7nh).
   Um assunto, um lugar: Sobre o bebê, as linhas Rotina de sono, Remédios e Tarefas (item 223), Consulta com o pediatra e Nosso time. */
const feedLines = b => [[{ breast: 'Peito', bottle: 'Mamadeira', both: 'Peito e mamadeira' }[b.feeding],
  { breast_milk: 'Leite materno', formula: 'Fórmula', both: 'Leite + Fórmula' }[b.bottle_milk]].filter(Boolean).join(' · '),
  b.eats_food == null ? '' : b.eats_food ? 'Já come' : 'Ainda não come'].filter(Boolean);
const oBebe = b => artigo(b, 'a ', 'o ', '') + b.name;
const fGo = t => `<span class="fgo">${t ? t + ' ' : ''}›</span>`;
const fBlock = (id, title, body, extra = '') => `<section class="fb" id="${id}"><div class="fbh"><h4>${esc(title)}</h4>${extra}</div><div class="arm">${body}</div></section>`;
const fRemind = () => medNotif ? '<div class="fc frow fremind"><span>Me ajude a lembrar disso</span><button class="fpill" data-act="goNotif">Notificações ›</button></div>' : '';
const fSwitch = (act, on, t) => `<button class="fc frow" role="switch" aria-checked="${on}" data-act="${act}"><span>${t}</span><span class="sw${on ? ' on' : ''}" aria-hidden="true"><i></i></span></button>`;
// Família (item 223): as três telas, cada uma numa linha, com o resumo à direita e o contador de atrasados.
const fLine = (act, name, sum, n = 0) => `<button class="fc frow fline" data-act="${act}"${n ? ` aria-label="${esc([name, sum].filter(Boolean).join(', ') + pendingText(n))}"` : ''}><span>${name}</span><span class="fval">${esc(sum || '')}</span>${badge(n)}${fGo('')}</button>`;
// O próximo horário de hoje que ainda não chegou nem foi marcado (o atrasado já está no contador).
const nextMed = () => { const d = todayDoses().filter(d => !d.e && d.state !== 'skip' && d.due >= Date.now()).sort((a, b) => a.due - b.due)[0]; return d && { name: d.m.name, hh: d.hhmm }; };
function nextTask() {
  const x = st.routines.filter(r => r.schedule === 'fixed').flatMap(r => taskSlots(r).map(s => ({ ...s, r })))
    .filter(s => !s.e && !isOff(s.id) && s.due >= Date.now()).sort((a, b) => a.due - b.due)[0];
  return x && { name: taskName(x.r), hh: x.hh || x.hhmm };
}
const qDay = q => q.asked_on || localDate(Date.parse(q.created_at));
const answered = () => st.questions.filter(q => q.answer || q.asked_on).sort((a, b) => qDay(a) < qDay(b) ? 1 : qDay(a) > qDay(b) ? -1 : byCreated(a, b));
const unanswered = () => openQuestions().filter(q => !q.answer);
function famBaby(b) {
  const meds = st.meds.filter(m => medEnd(m) > startOfDay(Date.now())), c = nightNow(b);
  let h = `<header class="hcard"><div class="baby">${babyIdent(b)}</div></header>`;
  h += fBlock('famSobre', 'Sobre ' + oBebe(b), `<button class="fc" data-act="editBaby" data-val="${esc(b.id)}"><span class="ftop"><span>${esc([b.birth_date ? 'Nasceu ' + fullDate(b.birth_date) : null, { F: 'Menina', M: 'Menino' }[b.sex]].filter(Boolean).join(' · ') || NONE)}</span>${fGo('Editar')}</span>${feedLines(b).map(t => `<small>${esc(t)}</small>`).join('')}</button>`);
  const nm = nextMed(), nt = nextTask();
  const nq = st.questionsOk ? unanswered().length : 0;
  h += `<section class="fb" id="famRotina"><div class="arm">`
    + fLine('openSono', 'Rotina de sono', nightText(c))
    + fLine('openMeds', 'Remédios', nm && `Próximo: ${nm.name}, ${nm.hh}`, lateMeds())
    + fLine('openTasks', 'Tarefas', nt && `Próxima: ${nt.name}, ${nt.hh}`, lateTasks())
    + fLine('openConsulta', 'Consulta com o pediatra', nq ? (nq === 1 ? '1 dúvida' : nq + ' dúvidas') : '')   // resumo em rascunho
    + '</div></section>';
  return h;
}
// "Nosso time": árvore genealógica. Quadrado é homem, círculo é mulher, nome embaixo. Lado da mãe à
// esquerda, lado do pai à direita. Babá, outro cuidador, primos e quem não disse o parentesco (ou o lado)
// ficam numa linha à parte.
const KIN_MALE = new Set(['pai', 'avo', 'tio', 'primo']);
// Na árvore vai só o primeiro nome; "Vó Lúcia" e "Tia Bia" ficam inteiros.
const treeName = n => { const w = String(n).trim().split(/\s+/); return w.slice(0, /^(v[óôo]|vov[óôo]|tia|tio|dona|seu)$/i.test(w[0]) ? 2 : 1).join(' '); };
function famTree(people, babies, current) {
  const par = k => people.filter(p => p.c === k);
  const parents = [...par('mae'), ...par('pai')].slice(0, 2);
  const side = (kinds, s) => people.filter(p => kinds.includes(p.c) && p.sd === s);
  const halves = ['mae', 'pai'].map(s => ({ s, gp: side(['avoa', 'avo'], s), unc: side(['tia', 'tio'], s) }));
  // Os pais: a mãe à esquerda e o pai à direita; duas mães ou dois pais ocupam os dois lugares.
  let L = par('mae')[0] || null, R = par('pai')[0] || null;
  if (parents.length === 2 && !L) [L, R] = parents;
  if (parents.length === 2 && !R) [L, R] = parents;
  // Quem tem avô ou tio de um lado sem o pai ou a mãe no app ganha um lugar vazio, sem nome.
  if (!L && (halves[0].gp.length || halves[0].unc.length)) L = { empty: true, male: false };
  if (!R && (halves[1].gp.length || halves[1].unc.length)) R = { empty: true, male: true };
  const used = new Set([L, R, ...halves.flatMap(h => [...h.gp, ...h.unc])]);
  const outside = people.filter(p => !used.has(p));
  const hasGp = halves.some(h => h.gp.length), PY = hasGp ? 96 : 0, BY = L || R ? PY + 96 : 0, H = BY + 64;
  const nodes = [], lines = [];
  const ln = (x1, y1, x2, y2) => lines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  const node = (p, x, y, w) => nodes.push({ p, x, y, w });
  const px = [];
  // A mesma largura dos dois lados, do centro para fora: os pais ficam à mesma distância do meio.
  const wide = Math.max(1, ...halves.map((h, i) => (i ? R : L) ? h.unc.length + 1 : 0));
  halves.forEach((h, i) => {
    const par1 = i ? R : L; if (!par1) return;
    const row = i ? [par1, ...h.unc] : [...h.unc, par1], slot = 50 / wide, x0 = i * 50;
    const only = !(L && R) && !h.unc.length && !h.gp.length;   // pai ou mãe sozinho no app: no centro
    const xs = row.map((_, k) => only ? 50 : i ? 50 + (k + .5) * slot : 50 - (row.length - k - .5) * slot);
    row.forEach((p, k) => node(p, xs[k], PY, Math.min(slot, 40)));
    px[i] = xs[row.indexOf(par1)];
    const gp = h.gp.slice().sort((a, b) => a.male - b.male);
    const mid = x0 + 25, gslot = 50 / Math.max(gp.length, 2);
    if (gp.length) {
      const gx = gp.map((_, k) => mid + (k - (gp.length - 1) / 2) * gslot);
      gp.forEach((p, k) => node(p, gx[k], 0, gslot));
      if (gp.length > 1) ln(gx[0], 20, gx.at(-1), 20);
      const bus = PY - 14;
      ln(mid, gp.length > 1 ? 20 : 62, mid, bus);
      ln(Math.min(mid, ...xs), bus, Math.max(mid, ...xs), bus);
      for (const x of xs) ln(x, bus, x, PY);
    } else if (h.unc.length) {   // irmãos sem avós no app: a linha comum fica em cima deles
      const bus = PY - 14;
      if (!hasGp) return;
      ln(xs[0], bus, xs.at(-1), bus); for (const x of xs) ln(x, bus, x, PY);
    }
  });
  // Tios sem avós no app: abre espaço em cima para a linha comum dos irmãos.
  const pad = !hasGp && halves.some(h => h.unc.length) ? 18 : 0;
  if (pad) halves.forEach((h, i) => {
    if (!h.unc.length) return;
    const xs = nodes.filter(n => n.y === PY && (n.x < 50) === !i).map(n => n.x);
    ln(Math.min(...xs), PY - 14, Math.max(...xs), PY - 14); for (const x of xs) ln(x, PY - 14, x, PY);
  });
  if (babies.length) {
    const xs0 = px.filter(x => x != null), cx = xs0.length ? xs0.reduce((a, b) => a + b, 0) / xs0.length : 50;
    const slot = Math.min(25, 100 / babies.length), span = slot * (babies.length - 1);
    const first = Math.max(slot / 2, Math.min(cx - span / 2, 100 - slot / 2 - span));
    const bx = babies.map((_, k) => first + k * slot);
    babies.forEach((b, k) => node({ baby: b }, bx[k], BY, slot));
    if (xs0.length) {
      const from = xs0.length > 1 ? PY + 20 : PY + 62, bus = BY - 14;
      if (xs0.length > 1) ln(xs0[0], PY + 20, xs0[1], PY + 20);
      ln(cx, from, cx, bus);
      ln(Math.min(cx, ...bx), bus, Math.max(cx, ...bx), bus);
      for (const x of bx) ln(x, bus, x, BY);
    }
  }
  const shape = (male, extra = '') => `<i class="fsh ${male == null ? 'nd' : male ? 'sq' : 'ci'}${extra}"></i>`;
  const html = n => {
    const at = `style="left:${n.x}%;top:${n.y + pad}px;width:${n.w}%"`, p = n.p;
    if (p.baby) {
      const on = p.baby.id === current;
      return `<button class="ftn${on ? ' me' : ''}" ${at} data-act="openBaby" data-val="${esc(p.baby.id)}"${on ? ' aria-current="true"' : ''}>${shape(p.baby.sex === 'M' ? true : p.baby.sex === 'F' ? false : null, on ? ' hl' : '')}<span>${esc(p.baby.name)}</span></button>`;
    }
    if (p.empty) return `<div class="ftn" ${at} aria-hidden="true">${shape(p.male, ' vz')}</div>`;
    return p.act ? `<button class="ftn" ${at} ${p.act}>${shape(p.male)}<span>${esc(treeName(p.name))}</span></button>` : `<div class="ftn" ${at}>${shape(p.male)}<span>${esc(treeName(p.name))}</span></div>`;
  };
  const tree = `<div class="ftree" style="height:${H + pad}px"><svg viewBox="0 0 100 ${H + pad}" preserveAspectRatio="none" aria-hidden="true"><g transform="translate(0 ${pad})">${lines.join('')}</g></svg>${nodes.map(html).join('')}</div>`;
  const rest = outside.length ? `<div class="fout">${outside.map(p => p.act ? `<button ${p.act}>${esc(treeName(p.name))}</button>` : `<span>${esc(treeName(p.name))}</span>`).join('')}</div>` : '';
  return tree + rest;
}
function famTeam(b) {
  const f = st.family, creator = f.creator_id === st.user.id;
  const people = st.members.map(m => {
    const [c, sd] = st.kin[m.user_id] || [], me = m.user_id === st.user.id;
    return { c, sd, male: KIN_MALE.has(c), name: me ? st.profile.display_name : st.names[m.user_id] || 'Alguém',
      act: me ? `data-act="kinOpen" aria-expanded="${!!FP.kin}"` : creator ? `data-act="rm" data-val="${esc(m.user_id)}"` : '' };
  });
  let h = `<div class="nicho">${famTree(people, st.babies, b?.id)}</div>`;
  if (FP.kin) h += `<div class="nicho">${kinEditor()}<button class="save" data-act="kinOpen">Pronto</button></div>`;
  h += FP.invite
    ? `<div class="nicho"><div class="invite">${esc(FP.invite)}</div><div class="row2"><button class="ghost" data-act="copyInv">Copiar link</button>${navigator.share ? '<button class="ghost" data-act="shareInv">Compartilhar</button>' : ''}</div><div class="lbl">O link serve para uma pessoa e vale 7 dias.</div></div>`
    : '<button class="ghost" data-act="invite">Convidar alguém</button>';
  h += `<div class="fc frow fbabies"><span>Bebês: ${st.babies.map(x => `<button data-act="openBaby" data-val="${esc(x.id)}"${st.babies.length > 1 && x.id === st.baby?.id ? ' class="on"' : ''}>${esc(x.name)}</button>`).join(', ')}</span><button class="fadd" data-act="addBaby">+ Adicionar bebê</button></div>`;
  return fBlock('famMembers', 'Nosso time', h, creator ? `<button class="fname" data-act="famName">${esc(f.name)} ›</button>` : `<span class="fname off">${esc(f.name)}</span>`);
}
function drawFamilyPane() {
  const f = st.family, creator = f.creator_id === st.user.id, b = st.baby;
  let h = b ? famBaby(b)
    : `<div class="ptitle"><h2>${esc(f.name)}</h2></div><div class="soft">Cadastre o bebê da família para anotar o peso, os remédios e os marcos.</div>`;
  h += famTeam(b);
  h += creator
    ? '<button class="danger-btn" data-act="delFam">Apagar família</button>'
    : '<button class="danger-btn" data-act="leave">Sair da família</button>';
  $('paneFamily').innerHTML = h;
}
// O (i) da Rotina de sono: uma janela no meio da tela. Textos aprovados pelo Patrick em 27/11.
function sonoInfoSheet() {
  const b = st.baby, c = nightNow(b), quem = oBebe(b);
  const fazer = b.sex === 'F' ? 'fazê-la' : b.sex === 'M' ? 'fazê-lo' : 'fazer o bebê';
  const item = (t, p) => `<h4>${t}</h4><p>${esc(p)}</p>`;
  $('ask').innerHTML = `<div class="cbox finfo" role="dialog" aria-modal="true" aria-labelledby="fiT"><h3 id="fiT">${esc('Rotina de sono ' + deName(b))}</h3>`
    + item('Noite do bebê', `É o horário que vocês escolheram para tentar fazer ${quem} dormir à noite: das ${c.start}h às ${c.end}h.`)
    + item('Janela de sono', `Mostra no Diário quando ${quem} deve sentir sono de novo. É uma boa hora para tentar ${fazer} dormir.`)
    + item('Rotina da noite', `Uma rotina antes de dormir pode ajudar ${quem} a entender o que é noite e o que é dia, e a dormir melhor no horário que vocês escolheram. A sugestão aparece no Diário 1 h antes das ${c.start}h.`)
    + '<button class="save" data-finfo>Entendi</button></div>';
  $('ask').hidden = false; $('ask').querySelector('.save').focus();
}
$('ask').addEventListener('click', e => { if (e.target.closest('[data-finfo]')) closeAsk(); });
// Anotar uma dúvida nova, no alto da tela da consulta.
async function duvAdd(btn) {
  const body = $('duvNew').value.trim();
  if (!body) return $('duvNew').focus();
  const s0 = S, conf = startConfirm(btn);
  const { data, error } = await sb.from('questions').insert({ family_id: st.family.id, baby_id: st.baby.id, body }).select().single();
  if (error) { stopConfirm(btn, conf); return toast('Não foi possível salvar. Confira a conexão.'); }
  await conf?.done;
  putQuestion(data); s0.nova = ''; render();
  if (S === s0) drawConsulta();
}

// Mudar o nome da família: só quem criou (é a regra do banco).
function famNameSheet() {
  S = { mode: 'famname' };
  openPanel(head('Nome da família') + `<div><label class="lbl" for="famName">Como a família aparece para todos os membros</label><input class="field" id="famName" maxlength="60" value="${esc(st.family.name)}"></div>
    <div class="err" id="fnErr" hidden></div><button class="save" data-act="saveFamName">Salvar</button>`);
}
async function saveFamName(btn) {
  const name = $('famName').value.trim();
  if (!name) return err('fnErr', 'Escreva o nome da família.');
  busy(btn, true);
  // Sem permissão, o banco não dá erro: só não muda nada. Por isso confere o que voltou.
  const { data, error } = await sb.from('families').update({ name }).eq('id', st.family.id).select('id');
  busy(btn, false);
  if (error || !data?.length) return err('fnErr', error ? errMsg(error) : 'Só quem criou a família muda o nome.');
  st.family.name = name;
  closeSheet(); toast('Salvo');
}

// O sono na tela de bloqueio (item 116): aparece sozinho no celular que está com o sono aberto no app. No
// Perfil, uma chave só, "Sono", liga e desliga isto e o aviso da janela de sono; vem ligada. Quem tinha só um
// dos dois ligado vê a chave ligada, e nada muda até tocar nela. O código nativo é o plugin "Sono".
const SONO_KEY = 'cad-sono-bloqueio';
const sonoOn = () => lsGet(SONO_KEY) !== '0';
const sonoPlugin = NATIVE ? window.Capacitor.registerPlugin('Sono') : null;
// O que o app sabe agora do sono do bebê aberto; null enquanto os registros dele não chegaram.
function sonoSnapshot() {
  const b = st.baby;
  if (!st.family || !b || st.entriesFor !== b.id) return null;
  const evs = sortedEntries(), open = liveOpen(sleepIntervals(evs).open, Date.now());
  const e = open === null ? null : evs.find(x => x.kind === 'sleep' && x.t === open);
  const n = openLull(evs, Date.now());
  return { on: sonoOn() && allOn(), user: st.user?.id, baby: b.id, family: st.family.id,
    sleep: e ? { id: e.id, start: e.t, ...('places' in e ? { place: e.places?.at(-1)?.p === 'berco' ? 'berco' : 'colo' } : {}) } : null,
    lull: n && ninarNotifOn() ? { id: n.id, start: n.t } : null, knows: id => st.entries.has(id),
    gone: s => !st.families.some(f => f.id === s.family) || (s.family === st.family.id && !st.babies.some(x => x.id === s.baby)),
    reload: async id => { if (st.baby?.id === id) { staleEntries(); await loadEntries(); render(); } },
    // Antes de mexer no cartão depois de um push. true = os registros estão em dia.
    refresh: async () => {
      if (navigator.onLine === false) return false;
      const before = st.entriesAt;
      await loadEntries();
      if (st.entriesAt === before) return false;
      render(); return true;
    } };
}
const sono = sonoPlugin ? sleepLock({ plugin: sonoPlugin, sb, url: SUPABASE_URL, apikey: SUPABASE_KEY, snapshot: sonoSnapshot, phone: PHONE, onPush: staleEntries }) : null;
const sleepNotifOn = () => winOn() || sonoOn();
async function setSleepKeys(on) {
  lsSet(SONO_KEY, on ? null : '0');
  await setWinAlert(on);
  sono?.later();
}
// A chave "Sono" do Perfil. No iPhone o cronômetro não depende das notificações: liga mesmo com elas bloqueadas.
async function setSleepNotif(on) {
  const ok = !on || (await notifPerm()).ok;
  if (!ok && ANDROID) return notifBlocked();
  await setSleepKeys(on);
  if (!ok) return notifBlocked();
  drawProfilePane();
}
// Android: a permissão de notificações é uma só, para o sono na tela de bloqueio e o aviso da janela de sono.
// No primeiro Dormiu sem ela, uma vez neste celular, o Soneca pede de novo; quando o Android não mostra mais
// o pedido dele ('denied'), a janela leva aos ajustes. Textos e prévia v04 aprovados em 29/11.
const SONO_ASK = { text: 'Para ver o sono na tela de bloqueio, permita as notificações.', go: 'Continuar',
  blocked: 'Permita as notificações para ver o sono na tela de bloqueio e receber o aviso da janela de sono.',
  settings: 'Abrir ajustes', no: 'Agora não' };
const SONO_ASKED = 'cad-sono-pedido';
// Permitiu: liga as duas coisas e marca o que estava esperando a permissão.
async function sonoAllow() {
  await setSleepKeys(true);
  medAlertsSync(); taskAlertsSync(); remLater(); badgeSync(); sono?.sync();
}
// Depois de salvar um registro. true = a janela apareceu.
async function sonoAsk(e) {
  if (!ANDROID || !medNotif || e?.kind !== 'sleep' || lsGet(SONO_ASKED) || !allOn() || !sleepNotifOn()) return false;
  // Só o "Dormiu" que deixa o bebê dormindo.
  if (liveOpen(sleepIntervals(sortedEntries()).open, Date.now()) !== e.t) return false;
  const perm = (await medNotif.checkPermissions().catch(() => null))?.display;
  if (!perm || perm === 'granted') return false;
  await new Promise(res => setTimeout(res, 1200));   // depois de o painel fechar
  if (!$('ask').hidden) return false;
  lsSet(SONO_ASKED, '1');
  const blocked = perm === 'denied';
  askConfirm(blocked ? SONO_ASK.blocked : SONO_ASK.text, '', blocked ? SONO_ASK.settings : SONO_ASK.go, async () => {
    if (!blocked) {
      if ((await medNotif.requestPermissions().catch(() => ({}))).display === 'granted') await sonoAllow();
      return;
    }
    // O aviso é marcado e o sono aparece quando a pessoa volta dos ajustes com as notificações ligadas.
    await sonoAllow();
    try { await mamadaPlugin.openSettings(); } catch { toast(NOTIF_DENIED); }
  }, 'save', SONO_ASK.no);
  $('ask').firstElementChild.classList.add('sonoperm');
  return true;
}

/* ---------- Perfil ---------- */
// O que é só da pessoa: o nome, a aparência neste celular, as famílias de que participa, indicar o
// Soneca, falar com quem cuida dele e desconectar.
const THEMES = [['light', 'Claro'], ['dark', 'Escuro'], ['', 'Do celular']];
// Notificações neste celular (item 63 no item 75; textos aprovados em 17/11): o botão central e um interruptor por
// aviso. Os avisos de remédios e de tarefas são guardados por bebê; aqui valem para todos os bebês da família.
const medAny = () => st.babies.some(b => lsGet(alertKey(b.id)) === '1');
const taskAny = () => st.babies.some(b => lsGet(taskAlertKey(b.id)) === '1');
function notifBlock() {
  const all = allOn(), off = !all;
  const row = (act, on, title, sub) => `<button class="li tg" role="switch" aria-checked="${on}" data-act="${act}"${act !== 'nAll' && off ? ' disabled' : ''}><span>${title}${sub ? `<small class="tsub">${sub}</small>` : ''}</span><span class="sw${on ? ' on' : ''}" aria-hidden="true"><i></i></span></button>`;
  return '<div class="sec" id="profNotif"><h4>Notificações neste celular</h4>'
    + row('nAll', all, 'Todas as notificações')
    + row('nSono', sleepNotifOn(), 'Sono', 'Tempo dormindo na tela de bloqueio e aviso da janela de sono.')
    + row('nMed', medAny(), 'Remédios') + row('nTask', taskAny(), 'Tarefas')
    + ninarLine() + '</div>';
}
// Se o iPhone ou o Android bloquear as notificações do Soneca, o toque leva aos ajustes do celular (item 63).
// TEXTO PROVISÓRIO, NÃO APROVADO: o título e o botão abaixo (o corpo é NOTIF_DENIED, que já existia). Trocar
// quando o Patrick aprovar. openSettings é um método novo do plugin nativo Mamada (iOS e Android).
const NOTIF_BLOCK = { title: 'Notificações bloqueadas', go: 'Abrir ajustes' };
function notifBlocked() {
  askConfirm(NOTIF_BLOCK.title, NOTIF_DENIED, NOTIF_BLOCK.go, async () => {
    try { await mamadaPlugin.openSettings(); } catch { toast(NOTIF_DENIED); }
  }, 'save');
  drawProfilePane();
}
async function cancelAllNotif() {
  try {
    const { notifications = [] } = await medNotif.getPending();
    if (notifications.length) await medNotif.cancel({ notifications: notifications.map(n => ({ id: +n.id })) });
  } catch {}
  for (const b of st.babies) lsSet('cad-janela-at-' + b.id, null);
  lsSet('cad-lembrete-at', null);
}
// Um interruptor de aviso: ligar pede a permissão se ainda não tem; bloqueada, mostra o caminho dos ajustes.
async function notifSwitch(a) {
  if (a === 'nSono') return setSleepNotif(!sleepNotifOn());
  const on = { nMed: !medAny(), nTask: !taskAny() }[a];
  if (on && !(await notifPerm()).ok) return notifBlocked();
  const key = a === 'nMed' ? alertKey : taskAlertKey;
  for (const b of st.babies) lsSet(key(b.id), on ? '1' : '0');
  drawProfilePane();
  return a === 'nMed' ? medAlertsSync() : taskAlertsSync();
}
// O botão central. Ligar de novo religa só a chave central: cada aviso volta como estava.
async function setAllNotif(on) {
  if (on && !(await notifPerm()).ok) {
    // No iPhone, o sono na tela de bloqueio não depende das notificações: a chave religa mesmo assim.
    if (!ANDROID) { lsSet(NOTIF_ALL, null); sono?.later(); }
    return notifBlocked();
  }
  lsSet(NOTIF_ALL, on ? null : '0');
  drawProfilePane();
  badgeSync();
  sono?.later();
  if (!on) { remLater(); return cancelAllNotif(); }
  winSync(); medAlertsSync(); taskAlertsSync(); remLater();
}
// "Você é" no Perfil: uma linha com a resposta; tocar abre a folha com a lista em duas colunas, e escolher fecha
// (parente com lado espera o lado). Em Família › Membros continua o kinEditor.
function kinRow() {
  const [c, sd] = myKin();
  return `<button class="li tg" data-act="pkinOpen" aria-haspopup="dialog"><span>Você é</span><span class="pv">${esc(kinText(c, sd))}<span class="go aschv" aria-hidden="true">›</span></span></button>`;
}
function kinTapSheet(a, v) {
  const [c, sd] = myKin();
  if (a === 'pside') { saveKin(c, sd === v ? null : v); return closeSheet(); }
  const same = c === v, fica = !same && KIN_SIDED.has(v) && !sd;
  saveKin(same ? null : v, same ? null : sd); return fica ? kinSheet() : closeSheet();
}
function kinSheet() {
  const [c, sd] = myKin();
  S = { mode: 'kin' };
  let h = head('Você é') + `<div class="kins kg" role="group" aria-label="Você é">${kinBtns(KINS, c, 'kin').replace(/data-kin=/g, 'data-act="pkin" data-val=')}</div>`;
  if (KIN_SIDED.has(c)) h += `<div class="lbl">De que lado da família?</div><div class="kins kg" role="group" aria-label="De que lado da família?">${kinBtns(SIDES, sd, 'side').replace(/data-side=/g, 'data-act="pside" data-val=')}</div>`;
  openPanel(h);
}
function drawProfilePane() {
  const theme = lsGet('cad-theme') || '';
  // Ordem (item 75, aprovada em 17/11): Sobre você · Notificações · Aparência · Minhas famílias · Ajuda ·
  // Privacidade · Conta. O bloco das notificações é reorganizado na etapa 5.
  // Prévia do Perfil (27/12): o nome é o título e se toca para mudar; "Você é" é uma linha que abre a lista; sem os
  // textos que explicam o óbvio. A assinatura fica na mesma estante, logo abaixo.
  let h = `<button class="ptitle" data-act="rename" aria-label="Mudar o nome"><h2>${esc(st.profile.display_name)}<span class="pen" aria-hidden="true">${ICON.edit}</span></h2></button>`;
  h += `<div class="sec">${kinRow()}`
    + (asSit() ? `<button class="li tg" id="profAssina" data-act="assina"><span>Assinatura<small class="tsub">${linhaPerfil(asSit(), acesso?.termina_em)}</small></span><span class="go aschv" aria-hidden="true">›</span></button>` : '')
    + '</div>';
  if (medNotif) h += notifBlock();
  h += `<div class="sec"><h4>Aparência</h4><div class="seg3" role="group" aria-label="Aparência">${THEMES.map(([v, t]) => `<button data-act="theme" data-val="${v}" aria-pressed="${theme === v}">${t}</button>`).join('')}</div></div>`;
  h += '<div class="sec"><h4>Minhas famílias</h4>' + st.families.map(x => x.id === st.family.id
      ? `<div class="li"><span>${esc(x.name)}${st.families.length > 1 ? ' <small>Aberta agora</small>' : ''}</span></div>`
      : `<div class="li"><span>${esc(x.name)}</span><button data-act="switchFam" data-val="${esc(x.id)}">Abrir</button></div>`).join('')
    + '<button class="ghost" data-act="newFam">Criar uma família nova</button></div>';
  h += '<div class="sec"><h4>Ajuda</h4><button class="li tg" data-act="feedback"><span>Sugestões e problemas</span><span class="go">Escrever</span></button>'
    // Item 23: a linha fica sempre aqui, só no app. O link abre a loja (o celular tira do app).
    + (NATIVE ? `<a class="li" href="${STORE_URL}"><span>Avaliar o Soneca na ${STORE_NAME}</span><span class="go">Avaliar</span></a>` : '')
    + '<div class="nicho"><div class="lbl">Indicar o Soneca</div>'
    + `<div class="invite">${esc(new URL(LINK_BASE).host)}</div>`
    + `<div class="row2">${navigator.share ? '<button class="ghost" data-act="shareApp">Compartilhar</button>' : ''}<button class="ghost" data-act="copyApp">Copiar texto</button></div>`
    + '</div></div>';
  const mail = subject => `mailto:${PRIVACY_EMAIL}?subject=${encodeURIComponent(subject)}`;
  const ok = st.consents.filter(c => c.kind === 'terms').pop();
  h += '<div class="sec"><h4>Privacidade</h4>' +
    '<a class="li" href="/privacidade" target="_blank" rel="noopener"><span>Política de Privacidade</span><span class="go">Ler</span></a>' +
    '<a class="li" href="/termos" target="_blank" rel="noopener"><span>Termos de Uso</span><span class="go">Ler</span></a>' +
    (createdFams().length ? statsCard('pStats', createdFams().some(f => statsOn(f.id))) : '') +
    `<a class="li" href="${mail('Cópia dos meus dados no Soneca')}"><span>Cópia dos seus dados</span><span class="go">Pedir</span></a>` +
    `<a class="li" href="${mail('Privacidade no Soneca')}"><span>Contatar administração</span><span class="go">Escrever</span></a>` +
    `<p class="dim">Pedidos sobre seus dados: ${esc(PRIVACY_EMAIL)}. Respondemos em até 15 dias.` +
    (ok ? ` Você aceitou a versão ${esc(ok.version)} em ${new Date(ok.created_at).toLocaleDateString('pt-BR')}.` : '') + '</p></div>';
  h += '<div class="sec"><h4>Conta</h4><button class="ghost" data-act="logout">Desconectar deste celular</button>';
  h += '<button class="danger-btn" data-act="delAccount">Apagar minha conta</button></div>';
  $('paneProfile').innerHTML = h;
  armarios($('paneProfile'));
}
// Item 214: o que vem embaixo de cada título do Perfil vai num armário. "Apagar minha conta" fica fora, na parede.
function armarios(pane) {
  for (const el of [...pane.querySelectorAll(':scope > .sec, :scope > .li')]) {
    const arm = document.createElement('div');
    arm.className = 'arm';
    if (el.matches('.li')) { el.before(arm); arm.append(el); continue; }
    const kids = [...el.children].filter(x => x.tagName !== 'H4');
    const cut = kids.findIndex(x => x.matches('.danger-btn'));
    const h4 = el.querySelector('h4'); if (h4) h4.after(arm); else el.prepend(arm);
    arm.append(...(cut < 0 ? kids : kids.slice(0, cut)));
  }
}
// "Do celular" apaga a escolha: o app volta a seguir o modo noturno do aparelho.
function setTheme(v) {
  if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme;
  lsSet('cad-theme', v || null); barsSync(v); render();
}
// Item 161: no Android, os ícones das barras do celular seguem o tema escolhido aqui, não o do aparelho.
function barsSync(v) { barsPlugin?.tema({ tema: v || '' }).catch(() => {}); }

/* ---------- apagar a conta ---------- */
// Mostra antes o que acontece com cada família. Quem criou uma família com outras pessoas passa a
// família para o membro mais antigo depois dela; o resto é a função delete_my_account (012).
async function accountSheet() {
  S = { mode: 'account', rows: null, err: '' }; drawAccount();
  const ids = st.families.map(f => f.id);
  const [{ data: mem, error: e1 }, { data: bab, error: e2 }] = await Promise.all([
    sb.from('family_members').select('family_id,user_id,joined_at').in('family_id', ids),
    sb.from('babies').select('family_id,name').in('family_id', ids).order('created_at')]);
  if (S?.mode !== 'account') return;
  if (e1 || e2) { S.err = 'Não foi possível carregar suas famílias. Confira a conexão e tente de novo.'; return drawAccount(); }
  const me = st.user.id, older = (a, b) => Date.parse(a.joined_at) - Date.parse(b.joined_at) || (a.user_id < b.user_id ? -1 : 1);
  const heirs = {};
  for (const f of st.families) if (f.creator_id === me) {
    const others = mem.filter(m => m.family_id === f.id && m.user_id !== me).sort(older);
    if (others.length) heirs[f.id] = others;
  }
  await loadNames(Object.values(heirs).map(o => o[0].user_id));
  if (S?.mode !== 'account') return;
  S.solo = st.families.filter(f => f.creator_id === me && !heirs[f.id]).map(f => f.id);
  S.rows = st.families.map(f => {
    if (f.creator_id !== me) return [f.name, 'Você entrou por convite. Você sai, e o que anotou fica, sem o seu nome.'];
    const o = heirs[f.id];
    if (!o) {
      const names = bab.filter(b => b.family_id === f.id).map(b => b.name);
      return [f.name, 'Só você está nela. É apagada, com ' + (names.length ? names.join(', ') + ' e ' : '') + 'todos os registros.'];
    }
    const heir = st.names[o[0].user_id] || 'outra pessoa';
    return [f.name, (o.length === 1 ? 'Você criou, e ' + heir + ' também está.' : 'Você criou, e mais ' + o.length + ' pessoas também estão.')
      + ' A família continua, e ' + heir + ' passa a cuidar dela.'];
  });
  drawAccount();
}
function drawAccount() {
  const mail = st.user.email ? ' (' + esc(st.user.email) + ')' : '';
  let h = head('Apagar sua conta') + `<p class="lead">Seu login${mail} e seu nome são apagados. Não dá para desfazer.</p>`;
  h += '<div class="sec"><h4>Suas famílias</h4>' + (S.rows
    ? S.rows.map(([n, t]) => `<div class="fate"><b>${esc(n)}</b><span>${esc(t)}</span></div>`).join('')
    : S.err ? '' : '<p class="dim">Carregando…</p>') + '</div>';
  h += '<p class="dim">As sugestões que você mandou também são apagadas.</p>';
  if (S.err) h += `<div class="err">${esc(S.err)}</div>`;
  if (S.rows) h += '<button class="danger-btn" data-act="accDel">Apagar minha conta</button>';
  openPanel(h);
}
function accountAction(a) {
  if (a === 'accDel') askConfirm('Apagar sua conta?', 'Seu login e seu nome são apagados. Não dá para desfazer.', 'Apagar conta', deleteAccount);
}
// As fotos ficam no Storage, que não apaga arquivos junto com o banco: antes de apagar a conta, o app apaga os arquivos
// das famílias que só a pessoa tem (as outras seguem com a família). Se algum não sair, a conta não é apagada.
async function removeFamilyFiles(fid) {
  const walk = async (dir, depth) => {
    const { data, error } = await photoStore().list(dir, { limit: 1000 });
    if (error) throw error;
    const files = [];
    for (const e of data || []) {
      if (e.id) files.push(dir + '/' + e.name);
      else if (depth < 3) files.push(...await walk(dir + '/' + e.name, depth + 1));
    }
    return files;
  };
  const files = await walk(fid, 0);
  for (let i = 0; i < files.length; i += 100) { const { error } = await photoStore().remove(files.slice(i, i + 100)); if (error) throw error; }
}
async function deleteAccount() {
  try { for (const fid of S.solo || []) await removeFamilyFiles(fid); }
  catch { S.err = 'Não foi possível apagar as fotos. Confira a conexão e tente de novo.'; return drawAccount(); }
  // Quem entrou com a Apple: cancela o acesso do Soneca na Apple antes de apagar (para os outros, não faz nada).
  await sb.functions.invoke('apple-login', { body: { action: 'revoke' } }).catch(() => {});
  const { error } = await sb.rpc('delete_my_account');
  if (error) { S.err = 'Não foi possível apagar a conta. Confira a conexão e tente de novo.'; return drawAccount(); }
  eventos.esquecer(); retroVideo.limpar();
  await sono?.clear();
  // O login já não existe no banco: basta esquecer a sessão neste celular.
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  lsSet('cad-family', null); lsSet('cad-invite', null);
  location.href = '/?conta=apagada';
}

/* ---------- sugestões e problemas ---------- */
// O rascunho sobrevive a fechar a tela sem querer. Pelo app, só dá para enviar: ninguém lê.
const FB = { type: '', text: '', sent: false, err: '' }, FB_MAX = 1000;
const FB_TYPES = [['idea', 'Sugestão'], ['bug', 'Algo deu errado']];
function feedbackSheet() { S = { mode: 'feedback' }; FB.sent = false; FB.err = ''; drawFeedback(); $('sheet').scrollTop = 0; }
function drawFeedback() {
  const h = head('Sugestões e problemas') + (FB.sent
    ? '<div class="thanks" role="status"><b>Recebido, obrigado!</b><span>Sua mensagem chegou para quem cuida do Soneca.</span></div><button class="ghost" data-act="fbAgain">Enviar outra</button>'
    : `<div><div class="lbl">Sobre o quê? <small>(opcional)</small></div><div class="seg">${FB_TYPES.map(([k, t]) => `<button class="opt${FB.type === k ? ' on' : ''}" data-act="fbType" data-val="${k}" aria-pressed="${FB.type === k}">${t}</button>`).join('')}</div></div>
       <div><label class="lbl" for="fbText">Sua mensagem</label><textarea class="field" id="fbText" maxlength="${FB_MAX}" placeholder="Ex.: queria ver as mamadas da madrugada separadas">${esc(FB.text)}</textarea>
       <div class="fbmeta"><span>Quem cuida do Soneca lê todas.</span><span id="fbCount">${FB.text.length} de ${FB_MAX}</span></div></div>
       ${FB.err ? `<div class="err" id="fbErr">${esc(FB.err)}</div>` : ''}
       <div class="lbl">Vai junto: seu nome, a família aberta e o tipo de celular.</div>
       <button class="save" data-act="fbSend">Enviar</button>`);
  const top = $('sheet').scrollTop; openPanel(h); $('sheet').scrollTop = top;
}
async function sendFeedback(btn) {
  const message = FB.text.trim();
  if (!message) { FB.err = 'Escreva sua mensagem antes de enviar.'; return drawFeedback(); }
  busy(btn, true);
  const { error } = await sb.from('feedback').insert({ family_id: st.family.id, kind: FB.type || null, message, device: deviceText() });
  if (error) FB.err = error.message?.includes('feedback_limit') ? 'Você já mandou muitas mensagens hoje. Tente de novo amanhã.'
                                                                 : 'Não foi possível enviar. Confira a conexão e tente de novo.';
  else Object.assign(FB, { type: '', text: '', sent: true, err: '' });
  // Se a tela foi fechada enquanto enviava, avisa pelo toast.
  if (S?.mode === 'feedback') drawFeedback(); else toast(error ? FB.err : 'Mensagem enviada. Obrigado!');
}
function feedbackAction(a, v, btn) {
  if (a === 'fbType') { FB.type = FB.type === v ? '' : v; return drawFeedback(); }
  if (a === 'fbSend') return sendFeedback(btn);
  if (a === 'fbAgain') { FB.sent = false; return drawFeedback(); }
}
// O tipo de celular que vai junto: aparelho, sistema, navegador e se é o app (iPhone ou Android) ou o site.
function deviceText() {
  const u = navigator.userAgent, ios = u.match(/OS (\d+)[_.](\d+)/), and = u.match(/Android (\d+(?:\.\d+)?)/);
  const dev = /iPad/.test(u) || (isIOS && !/iPhone|iPod/.test(u)) ? 'iPad' : isIOS ? 'iPhone'
    : /Android/.test(u) ? 'Android' + (and ? ' ' + and[1] : '') : 'Computador';
  const sys = /iPhone|iPad|iPod/.test(u) && ios ? 'iOS ' + ios[1] + '.' + ios[2] : '';
  const nav = /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Edg(A|iOS)?\//.test(u) ? 'Edge' : /CriOS|Chrome\//.test(u) ? 'Chrome'
    : /FxiOS|Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'outro navegador';
  return [dev, sys, nav, ANDROID ? 'app do Android' : NATIVE ? 'app do iPhone' : 'no navegador'].filter(Boolean).join(' · ');
}

async function afterLeavingFamily() {
  S = null; $('scrim').hidden = true; $('sheet').hidden = true;
  await loadFamilies();
  if (st.families.length) openFamily(st.families[0].id);
  else { show('scrLoading'); startApp(); }
}
// Os toques nas abas Família e Perfil.
async function paneAction(a, v, btn) {
  const f = st.family;
  if (a === 'assina') return asSheet();
  // Rotina
  if (a === 'openSono') return sonoSheet();
  if (a === 'openMeds') return medsSheet();
  if (a === 'openTasks') return tasksSheet();
  if (a === 'openMarcos') return milestonesSheet();   // sem entrada na Família desde o item 102; os marcos ganham lugar no item 89
  if (a === 'openConsulta') { S = null; duvLugar.clear(); return consultaSheet(); }
  if (a === 'sonoInfo') return sonoInfoSheet();
  if (a === 'goNotif') return goTab('profile', 'profNotif');
  if (a === 'allMeds') return medsSheet();
  if (a === 'newMed') return medForm(null, 'pane');
  if (a === 'editMed') return medForm(st.meds.find(m => m.id === v), 'pane');
  if (a === 'editBaby') return babySheet(st.babies.find(b => b.id === v));
  if (a === 'addBaby') return babySheet(null);
  if (a === 'delBabyAsk') { babySheet(st.babies.find(b => b.id === v)); return askDelBaby(); }
  // Família
  if (a === 'openBaby') { if (v !== st.baby?.id) await selectBaby(v); return window.scrollTo({ top: 0, behavior: smooth() }); }
  if (a === 'famName') return famNameSheet();
  if (a === 'invite') {
    busy(btn, true);
    const { data, error } = await sb.from('invites').insert({ family_id: f.id }).select('token').single();
    busy(btn, false);
    if (error) return toast('Não foi possível criar o convite.');
    FP.invite = LINK_BASE + '/?convite=' + data.token; return render();
  }
  if (a === 'copyInv') return navigator.clipboard.writeText(FP.invite).then(() => toast('Link copiado'), () => toast('Selecione o link e copie'));
  if (a === 'shareInv') return navigator.share({ title: 'Soneca', text: 'Entre na família ' + f.name + ' no Soneca:', url: FP.invite }).catch(() => {});
  if (a === 'rm') {
    const n = st.names[v] || 'Alguém';
    return askConfirm('Remover ' + n + ' da família?', n + ' deixa de ver a família. O que anotou fica na família, sem o nome.', 'Remover', async () => {
      const { error } = await sb.from('family_members').delete().eq('family_id', f.id).eq('user_id', v);
      if (error) return toast('Não foi possível remover.');
      st.members = st.members.filter(m => m.user_id !== v); render();
    });
  }
  if (a === 'delFam' || a === 'leave') {
    const [t, p, yes] = a === 'delFam'
      ? ['Apagar a família?', 'Apaga a família, os bebês e todos os registros, para todos os membros. Não dá para desfazer.', 'Apagar']
      : ['Sair da família?', 'O que você anotou fica na família, sem seu nome.', 'Sair'];
    return askConfirm(t, p, yes, async () => {
      const q = a === 'delFam' ? sb.from('families').delete().eq('id', f.id)
                               : sb.from('family_members').delete().eq('family_id', f.id).eq('user_id', st.user.id);
      const { error } = await q;
      if (error) return toast('Não foi possível concluir.');
      return afterLeavingFamily();
    });
  }
  // Perfil
  if (a === 'rename') return renameSheet();
  if (a === 'kin') { const [c, sd] = myKin(); return saveKin(c === v ? null : v, c === v ? null : sd); }
  if (a === 'kinSide') { const [c, sd] = myKin(); return saveKin(c, sd === v ? null : v); }
  if (a === 'kinOpen') { FP.kin = !FP.kin; return render(); }
  if (a === 'pkinOpen') return kinSheet();
  if (a === 'theme') return setTheme(v);
  if (a === 'ninarSw') { lsSet(NINAR_NOTIF_KEY, ninarNotifOn() ? '0' : null); sono?.later(); render(); return drawProfilePane(); }
  if (a === 'switchFam') return openFamily(v);
  if (a === 'newFam') return onbStart('profile');
  if (a === 'shareApp') return navigator.share({ title: 'Soneca', text: REFER_TEXT, url: LINK_BASE + '/' }).catch(() => {});
  if (a === 'copyApp') return navigator.clipboard.writeText(REFER_TEXT + ' ' + LINK_BASE + '/').then(() => toast('Texto copiado'), () => toast('Selecione o endereço e copie'));
  if (a === 'feedback') return feedbackSheet();
  if (a === 'nAll') return setAllNotif(!allOn());
  if (['nSono', 'nMed', 'nTask'].includes(a)) return notifSwitch(a);
  // Fora da conta, nenhum lembrete com o nome do bebê.
  if (a === 'logout') { busy(btn, true); retroVideo.limpar(); await sono?.clear(); await remCancel().catch(() => {}); if (medNotif && await notifGranted()) await appBadge?.set({ count: 0 }).catch(() => {}); await sb.auth.signOut(); location.href = '/'; }
  if (a === 'delAccount') return accountSheet();
}

/* ---------- Meu bebê (item 89; prévia, nome provisório) ---------- */
// Um álbum que a família preenche: nome e idade; Crescimento; "Esta fase"; o botão de registrar um momento; e a linha
// do tempo. Os momentos ficam em `milestones` (kind e key, SQL 038). A foto vem na etapa seguinte (item 89, PR das fotos).
const mbMoments = () => moments().sort((a, b) => a.happened_on < b.happened_on ? 1 : a.happened_on > b.happened_on ? -1 : a.created_at < b.created_at ? 1 : -1);
function drawMbPane() {
  const b = st.baby, el = $('paneMb');
  if (!b) { el.innerHTML = '<div class="ptitle"><h2>Meu bebê</h2></div><div class="soft">Cadastre o bebê da família para registrar os momentos.</div>'; return; }
  const today = localDate(Date.now());
  if (!b.birth_date) { el.innerHTML = headerHtml(b, babyPhotoUrl(b)) + vacinasCard(b, st.vaccines) + '<div class="soft">Anote o nascimento em Dados do bebê para ver a linha do tempo.</div>'; return; }
  const ph = phaseOf(daysOld(b.birth_date));
  el.innerHTML = headerHtml(b, babyPhotoUrl(b)) + vacinasCard(b, st.vaccines) + (retroAge(b.birth_date) ? '<button class="ghost rtbtn" data-act="mbRetro">Ver a retrospectiva</button>' : '') + growthCardHtml(growthHtml(true, true)) + phasesHtml(ph, st.milestones, b)
    + '<button class="save sgo" data-act="mbNew"><span class="sgi">Registrar um momento</span></button>'
    + timelineHtml(b, mbMoments(), st.measures, today, Object.fromEntries(st.milestones.map(m => [m.id, photosOf(m.id).map(p => PHOTO_URL.get(p.path)).filter(Boolean)])),
      PHOTO_URL.get(photosOf(birthMoment()?.id)[0]?.path) || '');
  const mt = el.querySelector('.mbt'); if (mt) mt.scrollLeft = mt.scrollWidth;
  bindCarousel(ph); layoutTimeline(); bindZoom(); retroInvite();
}
// Vacinas (item 28): o cartão em Meu bebê diz as próximas e abre o calendário em tela inteira, na idade do bebê.
// O que a família marcar (data e lote) fica em `vaccine_doses` (SQL 052). Sem aviso nem cobrança.
function vacinasSheet() {
  const b = st.baby;
  S = { mode: 'vacinas' };
  drawVacinas();
  const box = $('sheetIn').querySelector('.sbody'), aqui = box.querySelector('[data-aqui]');
  if (aqui) box.scrollTop = aqui.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
}
function drawVacinas() {
  const b = st.baby;
  rPanel(rHead('Vacinas', 'de ' + b.name), vacinasHtml(b, Date.now(), st.vaccines), vacinasPe());
  $('sheetIn').querySelector('.sbody').onclick = e => { const x = e.target.closest('[data-vac]'); if (x) vacForm(x.dataset.vac); };
}
// Anotar uma dose: janela pequena no meio da tela. A data já vem de hoje; o lote é opcional.
function vacForm(key) {
  const b = st.baby, g = VAC_GRUPOS.find(g => g.l.some(l => l.k === key)), l = g.l.find(l => l.k === key);
  const r = st.vaccines.find(v => v.dose_key === key), today = localDate(Date.now());
  const d = document.createElement('div'); d.className = 'tdlg vdlg';
  d.innerHTML = `<div class="tbox" role="dialog" aria-modal="true" aria-label="${esc(l.n)}"><h3>${esc(l.n)}<small>${esc([l.d, g.t.toLowerCase()].filter(Boolean).join(' · '))}</small></h3>
    <label class="lbl" for="vacDia">Data</label><input class="field" type="date" id="vacDia" value="${esc(r?.given_on || today)}" min="${esc(b.birth_date || '')}" max="${today}">
    <label class="lbl" for="vacLote">Lote</label><input class="field" id="vacLote" maxlength="40" autocomplete="off" autocapitalize="characters" value="${esc(r?.lot || '')}">
    <button class="save sgo" data-v="ok"><span class="sgi">Salvar</span></button>
    ${r ? '<button class="rlink" data-v="del">Desmarcar</button>' : ''}<button class="rlink" data-v="no">Cancelar</button></div>`;
  d.onclick = async e => {
    const btn = e.target.closest('[data-v]'), a = btn?.dataset.v;
    if (e.target === d || a === 'no') return d.remove();
    if (!a) return;
    const day = d.querySelector('#vacDia').value, lot = d.querySelector('#vacLote').value.trim() || null;
    if (a === 'ok' && (!day || day > today || day < (b.birth_date || ''))) return toast('Confira a data.');
    const conf = a === 'ok' ? confirmSave(btn, CHECK) : null; busy(btn, true);
    const t = sb.from('vaccine_doses');
    const { data, error } = a === 'del' ? await t.delete().eq('id', r.id)
      : await (r ? t.update({ given_on: day, lot }).eq('id', r.id)
        : t.insert({ family_id: st.family.id, baby_id: b.id, dose_key: key, given_on: day, lot })).select().single();
    if (error) { conf?.cancel(); busy(btn, false); return toast('Não foi possível salvar. Confira a conexão.'); }
    await conf?.done;
    st.vaccines = st.vaccines.filter(v => v.dose_key !== key).concat(a === 'del' ? [] : [data]);
    d.remove();
    if (S?.mode === 'vacinas') drawVacinas();
  };
  document.body.appendChild(d);
}
// Retrospectiva (item 150): o convite aparece uma vez por idade, ao abrir a aba.
function retroInvite() {
  const b = st.baby, m = retroAge(b.birth_date), k = 'cad-retro150-' + b.id;
  if (!m || st.tab !== 'mb' || !$('ask').hidden || lsGet(k) === String(m)) return;
  lsSet(k, String(m));
  askConfirm(retroTitle(b.name, m), 'Com o que vocês guardaram.', 'Ver', () => { startRetro(); }, 'save', 'Agora não');
  $('ask').querySelector('.cbox').classList.add('rtinv');
  $('ask').querySelector('h3').insertAdjacentHTML('beforebegin', CAPI);
}
// A retrospectiva em vídeo (item 150), modelo 2 aprovado em 15/12: a geração vive no app inteiro, não na tela da
// retrospectiva. Uma faixa no topo mostra o andamento em qualquer aba; ao terminar, um popup oferece o menu de
// compartilhar (só abre num toque). O vídeo fica salvo no app (um por bebê, até gerar outro) e sai ao sair da conta.
// Nada vai a servidor. No navegador não há onde guardar: o vídeo fica só na memória, até fechar a página.
const retroVideo = (() => {
  let fase = 'ocioso', pct = 0, abort = null, aberto = false, strip = null;
  const subs = new Set(), mem = {};
  // CACHE e não DATA: o Android só compartilha arquivo de pastas listadas em file_paths.xml (a DATA não estava; dava erro ao compartilhar).
  const DIR = 'CACHE', KEY = id => 'cad-retrovid-' + id, PATH = id => 'retro-' + id + '.mp4', PIECE = 768 * 1024;
  const salvo = () => !!(st.baby && (lsGet(KEY(st.baby.id)) || mem[st.baby.id]));
  const estado = () => ({ fase, pct, salvo: salvo() });
  const emit = () => {
    if (!strip && fase === 'fazendo') {
      strip = document.createElement('div'); strip.className = 'vstrip'; strip.hidden = true;
      strip.innerHTML = `<div class="pg" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i><span></span></div><button class="ghost">${VIDEO_TEXTO.cancelar}</button>`;
      strip.querySelector('button').onclick = () => cancelar();
      document.body.appendChild(strip);
    }
    if (strip) {
      strip.hidden = fase !== 'fazendo' || aberto;
      strip.querySelector('i').style.width = pct + '%'; strip.querySelector('.pg').setAttribute('aria-valuenow', pct);
      strip.querySelector('span').textContent = VIDEO_TEXTO.fazendo + ' ' + pct + ' %';
    }
    subs.forEach(f => f());
  };
  const b64 = part => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(part); });
  async function guardar(id, v, signal) {
    const blob = videoBlob(v);
    if (!NATIVE) { mem[id] = new File([blob], 'soneca-retrospectiva.mp4', { type: 'video/mp4' }); return; }
    lsSet(KEY(id), null);   // se o arquivo ficar pela metade, não conta como salvo
    const path = PATH(id), directory = DIR;
    await filePlugin.writeFile({ path, data: await b64(blob.slice(0, PIECE)), directory });
    for (let at = PIECE; at < blob.size; at += PIECE) {
      if (signal.aborted) throw new DOMException('cancelado', 'AbortError');
      await filePlugin.appendFile({ path, data: await b64(blob.slice(at, at + PIECE)), directory });
    }
    lsSet(KEY(id), '1');
  }
  async function iniciar(data) {
    if (fase === 'fazendo' || !st.baby) return;
    const id = st.baby.id; abort = new AbortController(); const signal = abort.signal;
    fase = 'fazendo'; pct = 0; emit();
    try {
      const v = await makeRetroVideo(data, { signal, onProgress: p => { if (!signal.aborted) { pct = Math.min(99, Math.floor(p * 100)); emit(); } } });
      await guardar(id, v, signal);
      fase = 'ocioso'; pct = 0; abort = null; emit();
      if (!aberto) avisar(0);
    } catch (e) {
      fase = 'ocioso'; pct = 0; abort = null; emit();
      if (e?.name !== 'AbortError') toast(VIDEO_TEXTO.erro);
    }
  }
  const cancelar = () => abort?.abort();
  async function compartilhar() {
    const id = st.baby?.id; if (!id) return;
    try {
      if (!NATIVE) return await navigator.share({ files: [mem[id]] });
      await filePlugin.stat({ path: PATH(id), directory: DIR });
      const { uri } = await filePlugin.getUri({ path: PATH(id), directory: DIR });
      await sharePlugin.share({ files: [uri] });
    } catch (e) {
      if (e?.name === 'AbortError' || /cancel/i.test(e?.message || '')) return;   // a pessoa fechou o menu
      lsSet(KEY(id), null); delete mem[id]; emit(); toast(VIDEO_TEXTO.erro);
    }
  }
  // O popup espera outra janela fechar (até ~1 min), para não atropelar nada.
  function avisar(n) {
    if (aberto || n > 24) return;
    if (!$('ask').hidden) return void setTimeout(() => avisar(n + 1), 2500);
    askConfirm(VIDEO_TEXTO.titulo, '', VIDEO_TEXTO.compartilhar, () => compartilhar(), 'save', VIDEO_TEXTO.agoraNao);
    $('ask').querySelector('.cbox').classList.add('rtinv');
  }
  return {
    pode: async () => (await canMakeVideo()) && (NATIVE || !!navigator.canShare?.({ files: [new File([''], 'a.mp4', { type: 'video/mp4' })] })),
    estado, iniciar, cancelar, compartilhar,
    assinar: f => { subs.add(f); return () => subs.delete(f); },
    aberto: v => { aberto = v; emit(); },
    // Sair da conta ou apagá-la: some o vídeo salvo deste celular.
    limpar() {
      for (const k of Object.keys(localStorage)) if (k.startsWith('cad-retrovid-')) {
        if (NATIVE) filePlugin.deleteFile({ path: PATH(k.slice(13)), directory: DIR }).catch(() => {});
        localStorage.removeItem(k);
      }
      for (const k of Object.keys(mem)) delete mem[k];
    },
  };
})();
let retroBusy = false;
async function startRetro() {
  if (retroBusy) return;
  retroBusy = true;
  const b = st.baby, months = retroAge(b.birth_date);
  // Retorno na hora: o aviso fica até a retrospectiva abrir.
  toast('Preparando a retrospectiva…'); clearTimeout(toast.t);
  try {
    const url = id => PHOTO_URL.get(photosOf(id)[0]?.path) || '';
    // As fotos já carregadas, para não aparecerem em branco no meio da animação (junto com a busca dos registros).
    const fotos = Promise.all([...new Set(st.milestones.flatMap(m => photosOf(m.id).map(p => PHOTO_URL.get(p.path))).filter(Boolean))].map(u => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = u; setTimeout(r, 3000); })));
    const [entries] = await Promise.all([allEntries(sb, b.id, new Date(b.birth_date + 'T00:00').toISOString()), fotos]);
    if (!entries) { toast('Não foi possível carregar os registros.'); return; }
    $('toast').hidden = true;
    openRetro(retroData({ baby: b, entries, moments: moments(), photoOf: m => photosOf(m.id).slice(0, 2).map(p => PHOTO_URL.get(p.path)).filter(Boolean), birthPhoto: url(birthMoment()?.id), measures: st.measures,
      members: st.members, creator: st.family.creator_id, names: st.names, months }), { test: !!window.testeRetro, video: retroVideo });
  } catch (e) { toast('Não foi possível abrir a retrospectiva. Tente de novo.'); }
  finally { retroBusy = false; }
}

// Carrossel das fases (item 154): abre na de hoje e, ao redesenhar a aba, volta para a que estava à vista.
// Os cartões têm todos a mesma altura, para o vizinho aparecer inteiro e se ver que é um carrossel.
let mbCar = null; // { bebê, índice }
function bindCarousel(ph) {
  const car = $('mbCar'); if (!car) return;
  const cards = [...car.children], x0 = () => cards[0].offsetLeft;
  const at = () => cards.reduce((m, c, i) => Math.abs(c.offsetLeft - x0() - car.scrollLeft) < Math.abs(cards[m].offsetLeft - x0() - car.scrollLeft) ? i : m, 0);
  const i0 = mbCar?.baby === st.baby.id ? mbCar.i : PHASES.findIndex(p => p.id === ph.id);
  car.scrollLeft = cards[i0].offsetLeft - x0();
  car.addEventListener('scroll', () => {
    if (!car.offsetWidth) return;
    mbCar = { baby: st.baby.id, i: at() };
  }, { passive: true });
}

// A linha do tempo: cada cartão fica na altura da sua data (3,2 px por dia, de cima para baixo), alternando
// esquerda e direita, e desce só o que precisa para não encostar no cartão de cima do mesmo lado. Cada marcador de
// mês é uma faixa na linha, entre os cartões de antes e de depois dele. Os pontos das medidas seguem as datas dos
// cartões e dos marcadores (interpolação entre eles).
const TL_PX = 3.2, TL_GAP = 8;
function layoutTimeline() {
  const root = $('mbTl'), box = $('tlBox'); if (!box || !root || !box.offsetWidth) return;
  const t0 = +root.dataset.today, tb = +root.dataset.birth, top = $('tlTop'), y0 = top.offsetHeight + 12;
  box.querySelectorAll('.tlm').forEach(x => x.remove());
  const items = [...box.querySelectorAll('.tlc')].map(el => ({ t: +el.dataset.t, el }));
  const bd = new Date(tb);
  for (let n = 1; ; n++) { const d = new Date(bd); d.setMonth(bd.getMonth() + n); if (+d > t0) break; items.push({ t: +d, mes: n }); }
  items.sort((a, b) => b.t - a.t || (b.mes ? 1 : 0) - (a.mes ? 1 : 0));
  const bottom = { l: y0 - 22, r: y0 - 22 }, anchors = [[t0, y0]], ideal = t => y0 + (t0 - t) / 864e5 * TL_PX;
  let lastTop = y0 - 22 - 44;
  for (const it of items) {
    if (it.mes) {
      const y = Math.max(ideal(it.t), bottom.l + 19, bottom.r + 19, lastTop + 40);
      box.insertAdjacentHTML('beforeend', `<span class="tlm" style="top:${y}px">${monthMark(it.mes)}</span>`);
      bottom.l = bottom.r = y + 19; lastTop = y - 22; anchors.push([it.t, y]); continue;
    }
    const c = it.el, side = c.classList.contains('l') ? 'l' : 'r';
    const y = Math.max(ideal(it.t) - 22, bottom[side] + TL_GAP, lastTop + 48);
    c.style.top = y + 'px'; lastTop = y; bottom[side] = y + c.offsetHeight; anchors.push([it.t, y + 23]);
  }
  const by = Math.max(bottom.l, bottom.r, lastTop + 48) + 24;
  anchors.push([tb, by + 6]);
  const yAt = t => { for (let i = 0; i < anchors.length - 1; i++) { const [ta, ya] = anchors[i], [tz, yz] = anchors[i + 1]; if (t <= ta && t >= tz) return ta === tz ? ya : ya + (ta - t) / (ta - tz) * (yz - ya); } return t > t0 ? y0 : by + 6; };
  box.querySelectorAll('.tld').forEach(d => { d.style.top = yAt(+d.dataset.t) + 'px'; });
  const bi = $('tlBirth'); bi.style.top = by + 'px';
  box.style.height = by + bi.offsetHeight + 8 + 'px'; const ln = box.querySelector('.tlline'); ln.style.top = y0 - 8 + 'px'; ln.style.height = by + 6 - (y0 - 8) + 'px'; ln.style.bottom = 'auto';
}
window.addEventListener('resize', () => { if (st.tab === 'mb') layoutTimeline(); });
document.fonts?.ready.then(() => { if (st.tab === 'mb') layoutTimeline(); });

// "Registrar" no cartão da fase: registra hoje, com o título da sugestão.
async function mbQuick(btn, title) {
  const b = st.baby, conf = confirmSave(btn, CHECK); busy(btn, true);
  const { data, error } = await sb.from('milestones').insert({ family_id: st.family.id, baby_id: b.id, happened_on: localDate(Date.now()), title, note: null, kind: 'primeira_vez', key: title }).select().single();
  if (error) { conf?.cancel(); busy(btn, false); return toast('Não foi possível salvar. Confira a conexão.'); }
  await conf?.done;
  st.milestones = sortMilestones([...st.milestones, data]);
  render();
}
function mbForm(edit) {
  const today = localDate(Date.now());
  S = { mode: 'mbnew', sfix: true, edit: edit || null, title: edit?.title || '', date: edit?.happened_on || today, note: edit?.note || '', new: [], gone: new Set(), err: '' };
  drawMbForm(); $('sheet').scrollTop = 0;
}
// As fotos do formulário: as que o momento já tem (menos as tiradas aqui) e as novas, ainda não enviadas.
const mbOld = () => S.edit ? photosOf(S.edit.id).filter(p => !S.gone.has(p.id)) : [];
const mbCount = () => mbOld().length + S.new.length;
const mbThumbs = () => mbOld().map(p => `<span class="mbx"><img src="${esc(PHOTO_URL.get(p.path) || '')}" alt=""><button data-act="mbRmOld" data-val="${esc(p.id)}" aria-label="Tirar foto">×</button><button class="lnk mbadj" data-act="mbAdjOld" data-val="${esc(p.id)}">Ajustar</button></span>`).join('')
  + S.new.map((x, i) => `<span class="mbx"><img src="${esc(x.url)}" alt=""><button data-act="mbRmNew" data-val="${i}" aria-label="Tirar foto">×</button><button class="lnk mbadj" data-act="mbAdjNew" data-val="${i}">Ajustar</button></span>`).join('');
function drawMbForm() {
  const b = st.baby, today = localDate(Date.now()), ph = phaseOf(daysOld(b.birth_date));
  const saved = new Set(st.milestones.filter(m => m.id !== S.edit?.id).map(m => m.title)), sugs = ph.sug.filter(t => !saved.has(t));
  const h = S.edit
    ? `<div class="grab"></div><div class="shead"><h3>${esc(S.edit.title)}</h3><div class="rt"><button class="tr" data-act="mbDel" aria-label="Apagar momento">${TRASH}</button><button class="x" data-act="close" aria-label="Fechar">×</button></div></div>`
    : head('Novo momento');
  if (S.birth) return openPanel(head('Nascimento') + `<div class="sbody"><div class="mbfotos">${mbThumbs()}${mbCount() < 1 ? `<button class="mbadd" data-act="mbAddF">${MB_ICON.cam}<span>Adicionar foto</span></button>` : ''}</div></div>
    <div class="sfoot">${S.err ? `<div class="err">${esc(S.err)}</div>` : ''}<button class="save sgo" data-act="mbSave"><span class="sgi">Salvar</span></button></div>`);
  openPanel(h + `<div class="sbody">
    ${!S.edit && sugs.length ? `<div><div class="lbl">Desta fase</div><div class="sugs mbchips">${sugs.map(t => `<button class="small${S.title === t ? ' on' : ''}" data-act="mbSug" data-val="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>` : ''}
    <div><label class="lbl" for="mbTitle">Escrever o meu</label><div class="g2"><input class="field rf span2" id="mbTitle" maxlength="60" placeholder="Ex.: primeira viagem" value="${esc(S.title)}" autocomplete="off"></div></div>
    <div><label class="lbl" for="mbDate">Data</label><div class="g2"><input class="field rf span2" id="mbDate" type="date" value="${esc(S.date)}" max="${today}" min="${esc(b.birth_date)}"></div></div>
    <div><div class="mbfotos">${mbThumbs()}${mbCount() < PHOTO_MAX ? `<button class="mbadd" data-act="mbAddF">${MB_ICON.cam}<span>Adicionar foto</span></button>` : ''}</div></div>
    <div><label class="lbl" for="mbNote">Nota</label><div class="g2"><input class="field rf span2" id="mbNote" maxlength="300" value="${esc(S.note)}" autocomplete="off"></div></div></div>
    <div class="sfoot">${S.err ? `<div class="err">${esc(S.err)}</div>` : ''}<button class="save sgo" data-act="mbSave"><span class="sgi">Salvar</span></button></div>`);
}
async function mbSave(btn) {
  if (S.birth) return mbBirthSave(btn);
  const b = st.baby, today = localDate(Date.now()), fail = msg => { S.err = msg; drawMbForm(); };
  if (!S.title.trim()) return fail('Escreva o que aconteceu.');
  if (!S.date) return fail('Escolha o dia.');
  if (S.date > today) return fail('O dia não pode ser depois de hoje.');
  if (S.date < b.birth_date) return fail('O dia não pode ser antes do nascimento.');
  const row = { happened_on: S.date, title: S.title.trim().slice(0, 60), note: S.note.trim() || null };
  const conf = startConfirm(btn);
  const q = S.edit ? sb.from('milestones').update(row).eq('id', S.edit.id) : sb.from('milestones').insert({ family_id: st.family.id, baby_id: b.id, kind: 'primeira_vez', key: null, ...row });
  const { data, error } = await q.select().single();
  if (error) { stopConfirm(btn, conf); return fail('Não foi possível salvar. Confira a conexão e tente de novo.'); }
  await conf?.done;
  st.milestones = sortMilestones([...st.milestones.filter(x => x.id !== data.id), data]);
  let falhou = false;
  for (const p of photosOf(data.id).filter(p => S.gone.has(p.id))) falhou = !(await removeMomentPhoto(p)) || falhou;
  for (const x of S.new) falhou = !(await uploadMomentPhoto(data, x.foto)) || falhou;
  S.new.forEach(x => URL.revokeObjectURL(x.url));
  const semFoto = !S.edit && !S.new.length;
  closeSheet(); toast(falhou ? 'Salvo, mas uma foto não foi enviada.' : 'Salvo');
  if (semFoto) mbAskPhoto(data);
}
// Depois de guardar um momento sem foto (texto aprovado em 09/12), como janela no meio da tela.
const mbAskPhoto = m => askConfirm('Que momento! Quer registrar uma foto?', '', 'Adicionar foto', async () => { await mbAddPhoto(m.id); }, 'save mbyes', 'Agora não');
async function mbAddPhoto(id) {
  const m = st.milestones.find(x => x.id === id); if (!m) return;
  await takePhoto('rect', async foto => { if (!(await uploadMomentPhoto(m, foto))) return sendFailed(); drawMbPane(); return true; });
}
async function mbBirthPhoto() {
  await takePhoto('rect', async foto => {
    let m = birthMoment();
    if (!m) {
      const b = st.baby, { data, error } = await sb.from('milestones').insert({ family_id: st.family.id, baby_id: b.id, happened_on: b.birth_date, title: 'Nascimento', note: null, kind: 'primeira_vez', key: BIRTH }).select().single();
      if (error) return sendFailed();
      st.milestones = sortMilestones([...st.milestones, data]); m = data;
    }
    if (!(await uploadMomentPhoto(m, foto))) { await dropBirthIfEmpty(m); return sendFailed(); }
    drawMbPane(); return true;
  });
}
// Sem foto, o momento escondido sai do banco: num celular com o app antigo ele apareceria como um momento vazio.
async function dropBirthIfEmpty(m) {
  if (photosOf(m.id).length || (await sb.from('milestones').delete().eq('id', m.id)).error) return;
  st.milestones = st.milestones.filter(x => x.id !== m.id);
}
// Envia a nova antes de apagar a antiga: se o envio falhar, a foto que estava continua lá.
async function mbBirthSave(btn) {
  const m = S.edit, conf = startConfirm(btn);
  let ok = true;
  for (const x of S.new) ok = ok && await uploadMomentPhoto(m, x.foto);
  if (ok) for (const p of photosOf(m.id).filter(p => S.gone.has(p.id))) ok = (await removeMomentPhoto(p)) && ok;
  if (!ok) { stopConfirm(btn, conf); S.err = 'Não foi possível salvar. Confira a conexão e tente de novo.'; return drawMbForm(); }
  await dropBirthIfEmpty(m); await conf?.done;
  S.new.forEach(x => URL.revokeObjectURL(x.url));
  closeSheet(); render(); toast('Salvo');
}
function mbBirthForm() {
  S = { mode: 'mbnew', sfix: true, edit: birthMoment(), birth: true, title: 'Nascimento', date: st.baby.birth_date, note: '', new: [], gone: new Set(), err: '' };
  drawMbForm(); $('sheet').scrollTop = 0;
}
const saveFace = async foto => { if (!(await setBabyPhoto(foto))) return sendFailed(); render(); return true; };
const mbBabyPhoto = () => takePhoto('round', saveFace);
const mbBabyAdjust = () => readjust(st.baby.photo_path, 'round', saveFace);
// No formulário do momento: a foto nova espera o Salvar do momento; a já salva é trocada na hora, no mesmo lugar.
const newItem = foto => ({ foto, url: URL.createObjectURL(foto.blob) });
function mbAdjustNew(i) {
  const x = S.new[i];
  return adjust(x.foto.orig, 'rect', x.foto.rect, async foto => { URL.revokeObjectURL(x.url); S.new[i] = newItem(foto); drawMbForm(); return true; });
}
function mbAdjustOld(id) {
  const p = st.photos.find(x => x.id === id), m = st.milestones.find(x => x.id === p?.milestone_id); if (!m) return;
  return readjust(p.path, 'rect', async foto => {
    if (!(await replaceMomentPhoto(m, p, foto))) return sendFailed();
    if (S?.mode === 'mbnew') drawMbForm();
    drawMbPane(); return true;
  });
}
function mbDel() {
  const e = S.edit;
  askConfirm('Apagar este momento?', '', 'Apagar', async () => {
    const paths = photosOf(e.id).map(p => p.path);
    const { error } = await sb.from('milestones').delete().eq('id', e.id);
    if (error) return toast('Não foi possível apagar. Confira a conexão.');
    if (paths.length) await dropPhotos(paths).catch(() => {});
    st.photos = st.photos.filter(p => p.milestone_id !== e.id); st.milestones = st.milestones.filter(x => x.id !== e.id); closeSheet(); toast('Apagado');
  }, 'go-del', 'Cancelar');
}
function mbCurvesSheet() {
  S = { mode: 'mbcurves', sfix: true };
  const b = st.baby, rows = st.measures.slice().reverse();
  openPanel(head('Crescimento') + `<div class="sbody"><section class="card trp">${growthHtml(true)}</section>
    <div class="recs">${rows.map(w => `<button class="rec mbrec" data-act="editWeight" data-val="${esc(w.id)}"><span><b>${esc(fullDate(w.measured_on))}</b><small>${esc([ageOn(b.birth_date, w.measured_on), w.note].filter(Boolean).join(' · '))}</small></span><span class="v">${esc([w.grams != null ? kg(w.grams) : '', w.cm != null ? cmText(w.cm) : '', w.head_cm != null ? cmText(w.head_cm) : ''].filter(Boolean).join(' · '))}</span></button>`).join('')}</div></div>
    <div class="sfoot"><button class="save" data-act="newWeight">Anotar medida</button></div>`);
  bindZoom();
}
async function mbAction(a, v, btn) {
  if (a === 'mbAddF') {
    return takePhoto('rect', async foto => { if (mbCount() < PHOTO_MAX) S.new.push(newItem(foto)); drawMbForm(); return true; });
  }
  if (a === 'mbAdjOld') return mbAdjustOld(v);
  if (a === 'mbAdjNew') return mbAdjustNew(+v);
  if (a === 'mbBabyAdjust') return mbBabyAdjust();
  if (a === 'mbRmOld') { S.gone.add(v); return drawMbForm(); }
  if (a === 'mbRmNew') { URL.revokeObjectURL(S.new[+v].url); S.new.splice(+v, 1); return drawMbForm(); }
  if (a === 'mbSug') { S.title = S.title === v ? '' : v; S.err = ''; return drawMbForm(); }
  if (a === 'mbSave') return mbSave(btn);
  if (a === 'mbDel') return mbDel();
  if (a === 'mbQuick') return mbQuick(btn, v);
  if (a === 'gKind') { G.kind = v; G.win = null; return mbCurvesSheet(); }
  if (a === 'gWin') { G.win = [0, +v]; return mbCurvesSheet(); }
  if (a === 'newWeight') return logForm('weight', null, 'mbcurves');
  if (a === 'editWeight') return logForm('weight', st.measures.find(w => w.id === v), 'mbcurves');
  if (a === 'editBaby') return babySheet(st.baby);
}
// Item 155: tocar na foto de um momento abre em tela cheia. Fecha no ×, num toque ou arrastando para baixo.
let viewer = null;
const closeViewer = () => { viewer?.remove(); viewer = null; };
function openViewer(photo) {
  closeViewer();
  const el = viewer = document.createElement('div'); el.className = 'viewer';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', photo.alt);
  el.innerHTML = `<img src="${esc(photo.src)}" alt="${esc(photo.alt)}"><button aria-label="Fechar">×</button>`;
  const img = el.querySelector('img');
  let y0 = null, dy = 0, dragged = false;
  el.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; dragged = false; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (y0 === null) return;
    dy = e.clientY - y0; if (Math.abs(dy) > 8) dragged = true;
    img.style.transform = `translateY(${Math.max(0, dy)}px)`;
  });
  const up = () => { y0 = null; img.style.transform = ''; if (dy > 80) closeViewer(); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', () => { y0 = null; img.style.transform = ''; });
  el.addEventListener('click', () => { if (!dragged) closeViewer(); });
  document.body.appendChild(el); el.querySelector('button').focus();
}
$('paneMb').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, v = b.dataset.val;
  if (a === 'mbNew') return mbForm();
  if (a === 'mbRetro') return startRetro();
  if (a === 'mbVac') return vacinasSheet();
  if (a === 'mbEdit') return mbForm(st.milestones.find(m => m.id === v));
  if (a === 'mbQuick') return mbQuick(b, v);
  if (a === 'gKind') { G.kind = v; G.win = null; return drawMbPane(); }
  if (a === 'gWin') { G.win = [0, +v]; return drawMbPane(); }
  if (a === 'mbCurves') return mbCurvesSheet();
  if (a === 'mbView') return openViewer(b);
  if (a === 'mbPhoto') return mbAddPhoto(v);
  if (a === 'mbBirthPhoto') return mbBirthPhoto();
  if (a === 'mbBirth') return mbBirthForm();
  if (a === 'mbBabyPhoto') return mbBabyPhoto();
  if (a === 'mbBabyAdjust') return mbBabyAdjust();
  if (a === 'newWeight') return logForm('weight', null, 'mb');
});

/* ---------- eventos ---------- */
$('sheetIn').addEventListener('input', e => {
  if (e.target.id === 'fbText') {
    FB.text = e.target.value; $('fbCount').textContent = FB.text.length + ' de ' + FB_MAX;
    if (FB.err) { FB.err = ''; $('fbErr')?.remove(); }
    return;
  }
  if (S?.mode === 'medform' || S?.mode === 'dose' || S?.mode === 'loose') return medInput(e.target);
  if (S?.mode === 'taskform') return taskInput(e.target);
  if (S?.mode === 'weight' || S?.mode === 'milestone') return logInput(e.target);
  if (S?.mode === 'mbnew') { const id = e.target.id; if (id === 'mbTitle') S.title = e.target.value; else if (id === 'mbNote') S.note = e.target.value; else if (id === 'mbDate') S.date = e.target.value; if (S.err) { S.err = ''; $('sheetIn').querySelector('.err')?.remove(); } return; }
  if (S?.mode === 'question') return questionInput(e.target);
  if (S?.mode === 'consulta') { if (e.target.id === 'duvNew') S.nova = e.target.value; return; }
  if (S?.mode !== 'entry') return;
  const id = e.target.id;
  if (id === 'noteIn') { S.note = e.target.value; if (S.err) { S.err = ''; $('sheetIn').querySelector('.err')?.remove(); } }
  if (id === 'timeIn') { S.time = e.target.value; $('daySeg')?.insertAdjacentHTML('afterend', daySeg()); $('daySeg')?.remove(); }
  if (id === 'dayIn' && e.target.value) { const [y, m, d] = e.target.value.split('-').map(Number); S.base = new Date(y, m - 1, d).getTime(); }
  if (id === 'tempIn') S.temp = e.target.value.replace(/[^\d,.]/g, '').slice(0, 4);
  if (id === 'durIn') S.dmin = e.target.value.replace(/\D/g, '').slice(0, 3);
  if ((id === 'tempIn' || id === 'durIn') && S.err) { S.err = ''; $('sheetIn').querySelector('.err')?.remove(); }
  if (id === 'mlIn') S.ml = e.target.value.replace(/\D/g, '').slice(0, 4);
  if (id === 'ml-l' || id === 'ml-r') {
    S[e.target.dataset.side + 'ml'] = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
    S.ml = sideSum(); $('mlTotal').textContent = mlTotalText();
    if (S.err) { S.err = ''; $('sheetIn').querySelector('.err')?.remove(); }
  }
  if (id === 'min-l' || id === 'min-r') {
    const key = id.slice(4); S[key + 'min'] = e.target.value.replace(/\D/g, '').slice(0, 3);
    if (S[key + 'min']) { S[key] = true; markSide(key); }
    $('total').textContent = S.edit ? totalText() || 'Total: –' : '';
  }
});
$('sheetIn').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || !S) return;
  const a = b.dataset.act, v = b.dataset.val;
  if (a === 'close') return leaveSheet();
  if (a === 'goNotif') { closeSheet(); return goTab('profile', 'profNotif'); }
  if (S.mode === 'sono') return sonoAction(a, v, b);
  if (a === 'saveBaby') return saveBaby(b);
  if (a === 'askDelBaby') return askDelBaby();
  if (a === 'saveName') return saveName(b);
  if (S.mode === 'kin') return a === 'pkin' || a === 'pside' ? kinTapSheet(a, v) : undefined;
  if (S.mode === 'assina' && a !== 'close') return assinaAction(a, v, b);
  if (S.mode === 'feedback') return feedbackAction(a, v, b);
  if (S.mode === 'account') return accountAction(a);
  if (S.mode === 'famname') { if (a === 'saveFamName') return saveFamName(b); return; }
  if (S.mode === 'night') return nightAction(a, b);
  if (S.mode === 'nov60') return novAction(a);
  if (S.mode === 'cal') return calAction(a, v);
  if (S.mode === 'meds' || S.mode === 'med' || S.mode === 'medform' || S.mode === 'dose' || S.mode === 'loose') return medAction(a, v, b);
  if (S.mode === 'tasks' || S.mode === 'nightr' || S.mode === 'taskpick' || S.mode === 'task' || S.mode === 'taskform') return taskAction(a, v, b);
  if (S.mode === 'mbnew' || S.mode === 'mbcurves') return mbAction(a, v, b);
  if (S.mode === 'milestones') return milestonesAction(a, v);
  if (S.mode === 'consulta') return consultaAction(a, v, b);
  if (S.mode === 'weight' || S.mode === 'milestone') return growthAction(a, v, b);
  if (S.mode === 'question') return questionAction(a, v, b);
  if (S.mode === 'hist' || S.mode === 'n82') return histAction(a, v);
  if (S.mode !== 'entry') return;
  if (a === 'src') S.src = v;
  else if (a === 'ml') S.ml = +v;
  else if (a === 'mlstep' && b.dataset.side) { const key = b.dataset.side + 'ml'; S[key] = Math.max(0, (+S[key] || 0) + (+v)) || ''; S.ml = sideSum(); }
  else if (a === 'mlstep') S.ml = Math.max(0, (+S.ml || 0) + (+v)) || '';
  else if (a === 'pick') {
    S[v] = !S[v]; if (!S[v]) S[v + 'min'] = '';
    // Desmarcou um peito na Ordenha: o campo único fica com o que era do outro.
    if (!S[v] && (S.lml || S.rml)) { S.ml = S[(v === 'l' ? 'r' : 'l') + 'ml'] || S.ml; S.lml = S.rml = ''; }
  }
  else if (a === 'minstep') { const [key, d] = v.split(':'); S[key + 'min'] = Math.min(180, Math.max(0, (+S[key + 'min'] || 0) + (+d))) || ''; if (S[key + 'min']) S[key] = true; }
  else if (a === 'sk') S.sk = v;
  else if (a === 'sym') { S.sym = v; if (v !== 'febre') S.temp = ''; if (!withDuration(v)) S.dmin = ''; }
  else if (a === 'ck') { S.ck = v; if (!CARE_MIN.includes(v)) S.dmin = ''; }
  else if (a === 'dchip') S.dmin = +S.dmin === +v ? '' : v;
  else if (a === 'bput' || a === 'bdone') S[a] = !S[a];
  else if (a === 'oint') { if (S.oint.has(v)) S.oint.delete(v); else S.oint.add(v); }
  // O aviso abre a tela da Pomada; a Fralda espera, com o que já foi marcado, e volta depois.
  else if (a === 'ointCfg') return taskScreen(null, 'diaper', 'ointment', S);
  else if (a === 'by') S.by = S.by === v ? null : v;
  else if (a === 'milk') S.milk = S.milk === v ? '' : v;
  else if (a === 'alone') { S.alone = !S.alone; if (S.alone) { S.dmin = ''; S.by = null; } }
  else if (a === 'pee' || a === 'poo') { S[a] = !S[a]; if (!S.poo) { S.psize = null; S.palert = false; } }
  else if (a === 'psize') S.psize = S.psize === v ? null : v;
  else if (a === 'palert') { S.palert = !S.palert; S.wig = S.palert; }
  else if (a === 'now') { S.base = startOfDay(Date.now()); S.time = hm(Date.now()); S.other = false; }
  else if (a === 'back') { const t = computeT() - (+v) * MIN; S.base = startOfDay(t); S.time = hm(t); }
  else if (a === 'day') {
    const t0 = startOfDay(Date.now());
    S.other = v === 'other';
    if (!S.other) S.base = v === 'today' ? t0 : addDays(t0, -1);
    else if (S.base >= addDays(t0, -1)) S.base = addDays(t0, -2);
  }
  else if (a === 'del') {
    const e = S.edit;
    return askConfirm('Apagar este registro?', label(e, sortedEntries(), st.baby.sex) + ', ' + askWhen(e.t) + '. Não dá para desfazer.', 'Apagar',
      async () => { if (await deleteEntry(e.id)) { closeSheet(); toast('Registro apagado'); } });
  }
  else if (a === 'ninar') return ninarStart(b);
  else if (a === 'save') return saveEntry(b);
  else if (a === 'openO') S.openO = !S.openO;
  else if (a === 'pw') { const e = editSleep(); S.pl = whole(v) ? (e.places?.length ? [] : null) : [{ t: e.t, p: v }]; }
  else if (a === 'padd') { const ps = editPlaces(); S.pl = [...ps, { t: Math.min(Date.now(), (ps.at(-1)?.t ?? editSleep().t) + 15 * MIN), p: ps.at(-1)?.p === 'berco' ? 'colo' : 'berco' }]; }
  else if (a === 'popen') { const t = editPlaces()[+v].t; S.tsnap = { time: S.time, base: S.base, dateSet: S.dateSet }; S.pk = +v; S.base = startOfDay(t); S.time = hm(t); S.openT = true; S.dm = 'h'; }
  else if (a === 'pdel') S.pl = editPlaces().filter((_, i) => i !== +v);
  else if (a === 'openT') { S.openT = true; S.tsnap = { time: S.time, base: S.base, dateSet: S.dateSet }; S.dm = 'h'; }
  else if (a === 'tok') { if (S.pk != null) { const t = computeT(); S.pl = editPlaces().map((x, i) => i === S.pk ? { ...x, t } : x); Object.assign(S, S.tsnap || {}); S.pk = null; } S.openT = false; }
  else if (a === 'tcancel') { Object.assign(S, S.tsnap || {}); S.openT = false; S.pk = null; }
  else if (a === 'dm') S.dm = v;
  else if (a === 'lapstep') { const n = Math.min(600, (+S.dmin || 0) + +v); S.dmin = n > 0 ? String(n) : ''; S.err = ''; }
  else if (a === 'ftTap' && S.compact && !ftGet()) { ftTap(v); return closeSheet(); }
  else if (a === 'ftTap') ftTap(v);
  else if (a === 'ftEnd') return ftFinish();
  else if (a === 'ftDrop') return ftDiscard();
  else if (a === 'ftManual') {
    // Os minutos digitados já vêm com o que o cronômetro contou, na hora em que começou.
    const t = ftPause(); S.manual = true;
    if (t) {
      const lm = ftMin(t.l), rm = ftMin(t.r);
      S.l = !!lm; S.r = !!rm; S.lmin = lm || ''; S.rmin = rm || '';
      S.base = startOfDay(t.start); S.time = hm(t.start); S.other = S.base < addDays(startOfDay(Date.now()), -1); S.fromTimer = true;
    }
  }
  S.err = ''; drawEntry();
});

document.querySelectorAll('[data-i]').forEach(el => el.outerHTML = ICON[el.dataset.i]);
let holdT = 0, held = false;
for (const box of [$('grid'), $('popIn')]) {
  box.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-k]'); held = false; clearTimeout(holdT);
    if (!b || btnEdit || !HIST[b.dataset.k]) return;
    holdT = setTimeout(() => { held = true; closePop(); histSheet(b.dataset.k); }, 500);
  });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) box.addEventListener(t, () => clearTimeout(holdT));
  box.addEventListener('contextmenu', e => { if (e.target.closest('[data-k]')) e.preventDefault(); });
  box.addEventListener('pointerdown', dragDown);
}
document.addEventListener('pointermove', dragMove);
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, dragUp);
// Um toque num botão de registro, na barra ou na caixa. Os da caixa crescem do próprio botão e voltam
// para o Outros.
function tapKey(b, home) {
  const k = b.dataset.k;
  if (k === 'food') { closePop(); return foodSoon(); }
  if (k === 'ninar' && !ninarOpen() && liveOpen(sleepIntervals(sortedEntries()).open, Date.now()) !== null) return ninarFromSleep(b);
  const from = fromBtn(b, home);
  closePop(); sheetFrom = from; openEntry(k); sheetFrom = null;
}
$('grid').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b || held) return;
  if (btnEdit) { if (b.dataset.k === 'more') closePop(); return; }
  if (!$('pop').hidden) return closePop();
  if (b.dataset.k === 'more') return openPop();
  tapKey(b, b.dataset.k);
});
$('popIn').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b || held) return;
  if (b.dataset.k === 'edit') return editTap(b);
  if (!btnEdit) tapKey(b, 'more');
});
$('popScrim').addEventListener('click', closePop);
// A faixa: Acordou salva na hora, como antes; na da mamada, Terminar salva e o resto abre o cronômetro.
$('strip').addEventListener('click', async e => {
  if (stripBusy) return;
  const a = e.target.closest('[data-strip]')?.dataset.strip; if (!a) return;
  if (a === 'end') return ftFinish();
  if (a === 'open') return openEntry('feed');
  if (a === 'slept' || a === 'stop') return ninarEnd(e.target.closest('[data-strip]'), a === 'slept');
  if (a === 'wake') return wakeStrip(e.target.closest('[data-strip]'));
  if (a === 'place') return placeStrip(e.target.closest('[data-strip]'));
});
// "Acordou" na faixa (item 129): no toque, sem esperar o banco, o botão confirma, o texto passa a "Acordou às"
// e a capivara se espreguiça; depois a faixa desce para dentro do botão. Se não salvar, volta como estava.
async function wakeStrip(btn) {
  const t = Date.now(), ext = btn.closest('.ext'), still = reduceMotion();
  let conf = null, move = [], held = null;
  stripBusy = true; btn.disabled = true;
  if (!still) {
    btn.innerHTML = `<span class="sgi">${btn.textContent}</span>`;
    conf = confirmSave(btn, CHECK); move = stretch(ext); held = wait(1800);
  }
  let row = null;
  try { row = await addEntry({ kind: 'wake', t }); if (row) await held; } finally { stripBusy = false; }
  if (!row) { conf?.cancel(); move.forEach(a => a.cancel()); $('strip').innerHTML = ''; return render(); }
  render();
  toast('Acordou às ' + hm(Date.parse(row.at)) + cheer({ kind: 'wake' }), () => deleteEntry(row.id));
}
// Espreguiça (a mesma da Dynamic Island): achata, estica e volta em 1,5 s, os z estouram e o olho abre.
function stretch(ext) {
  const q = s => ext.querySelector(s), tx = q('.tx');
  ext.classList.add('woke');
  tx.style.minWidth = tx.offsetWidth + 'px';
  tx.innerHTML = `<small>Acordou às</small><span class="t">${hm(Date.now())}</span>`;
  const pose = (offset, x, y, r = 0) => ({ offset, transform: `scale(${x}, ${y}) rotate(${r}deg)` });
  return [
    tx.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: M_EASE }),
    q('.bd').animate([pose(0, 1, 1), pose(.22, 1.05, .84), pose(.5, .95, 1.18), pose(.62, .95, 1.18, -2), pose(.82, 1.03, .95), pose(1, 1, 1)], { duration: 1500, easing: 'ease-in-out' }),
    ...[...ext.querySelectorAll('.z')].map((z, i) => { z.style.animation = 'none';
      return z.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 320, delay: 300 + 130 * i, easing: 'ease-out', fill: 'forwards' }); }),
    q('.ea').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 750, fill: 'forwards' }),
    q('.eo').animate([{ opacity: 0, transform: 'scaleY(.1)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 850, easing: M_EASE, fill: 'forwards' })
  ];
}
$('strip').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.strip === 'open') { e.preventDefault(); openEntry('feed'); } });
new ResizeObserver(dockSize).observe($('dock'));
window.addEventListener('resize', dockSize);
// "Ainda dormindo?": abre o Sono em "Acordou", já no dia do "Dormiu", ou apaga esse "Dormiu".
const oldSleep = () => { const { open } = sleepIntervals(sortedEntries()); return open === null ? null : sortedEntries().find(e => e.kind === 'sleep' && e.t === open); };
$('oldWake').onclick = () => {
  const e = oldSleep(); if (!e) return;
  openEntry('wake'); S.sk = 'wake'; S.base = startOfDay(e.t); S.time = hm(e.t);
  S.other = S.base < addDays(startOfDay(Date.now()), -1); drawEntry();
};
$('oldDel').onclick = async () => {
  const e = oldSleep(); if (!e) return;
  busy($('oldDel'), true);
  const apagou = await deleteEntry(e.id);
  busy($('oldDel'), false);
  if (!apagou) return;
  // Desfazer devolve o "Dormiu" inteiro: colo, sozinho e quem fez (só os que tinha, para salvar sem o 020/022).
  const back = { kind: 'sleep', t: e.t, note: e.note };
  for (const k of ['lap_min', 'places', 'self_settled', 'done_by']) if (e[k] != null) back[k] = e[k];
  toast('Registro apagado', () => addEntry(back));
};
$('meds').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'check') return markHome(b);
  if (b.dataset.act === 'skipDose') return markHome(b, true);
  if (b.dataset.act === 'dose') return doseSheet(b.dataset.val);
  if (b.dataset.act === 'allMeds') return medsSheet();
  if (b.dataset.act === 'missed') return openMissed();
});
$('tasks').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, v = b.dataset.val;
  if (a === 'tcheck') return markTaskHome(b);
  if (a === 'tskip') return markTaskHome(b, true);
  if (a === 'allTasks') return tasksSheet();
  if (a === 'topen') { const r = st.routines.find(x => x.id === v); if (r) taskScreen(r, 'home'); }
});
$('babyBtn').onclick = () => st.baby ? goTab('family') : babySheet(null);
$('babyTabs').addEventListener('click', e => { const b = e.target.closest('[data-baby]'); if (b) selectBaby(b.dataset.baby); });
$('tabbar').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) goTab(b.dataset.tab); });
// Tendências (tendencias.js): guias, visão, setas, toque numa barra e botão i. Redesenha só a aba e
// devolve o foco ao botão tocado.
function redrawTrends(sel) { drawTrendsPane(); if (sel) $('paneTrends').querySelector(sel)?.focus(); }
// Setas do período: -1 volta, 1 avança.
function trendNav(n) { const t = st.trend; t.off = Math.max(0, t.off - n); t.sel = t.nsel = t.ssel = t.dsel = t.asel = t.lsel = t.csel = t.psel = t.usel = t.msel = t.esel = t.isel = t.bsel = t.fsel = null; redrawTrends(); slideIn($('paneTrends').querySelectorAll('.trk'), -n); }
$('paneTrends').addEventListener('click', e => {
  const t = st.trend, g = s => e.target.closest(s); let x;
  if ((x = g('[data-baby]'))) return selectBaby(x.dataset.baby);
  if ((x = g('[data-tinfo]'))) { const k = x.dataset.tinfo; t.info = t.info === k ? null : k; return redrawTrends(`[data-tinfo="${k}"]`); }
  if ((x = g('[data-ttab]'))) { t.tab = x.dataset.ttab; t.info = null; window.scrollTo(0, 0); return redrawTrends(`[data-ttab="${t.tab}"]`); }
  if ((x = g('[data-tmode]'))) { if (t.mode !== x.dataset.tmode) { t.mode = x.dataset.tmode; t.off = 0; t.sel = t.nsel = t.ssel = t.dsel = t.asel = t.lsel = t.csel = t.psel = t.usel = t.msel = t.esel = t.isel = t.bsel = t.fsel = null; } return redrawTrends(`[data-tmode="${t.mode}"]`); }
  if ((x = g('[data-tnav]'))) { if (x.disabled) return; trendNav(+x.dataset.tnav); return $('paneTrends').querySelector(`[data-tnav="${x.dataset.tnav}"]`)?.focus(); }
  if ((x = g('[data-ti]'))) { t.sel = +x.dataset.ti; return redrawTrends(); }
  // Cartões do item 196: cada um guarda o seu dia (data-k) e tocar de novo desfaz. Não mexe no dia de Cocô e Alerta marrom (t.sel).
  if ((x = g('[data-tin]'))) { const i = +x.dataset.tin, k = x.dataset.k; t[k] = t[k] === i ? null : i; return redrawTrends(); }
});
for (const id of ['paneFamily', 'paneProfile']) $(id).addEventListener('click', e => {
  const c = e.target.closest('[data-baby]'); if (c) return selectBaby(c.dataset.baby);
  const b = e.target.closest('[data-act]'); if (b) paneAction(b.dataset.act, b.dataset.val, b);
});
// Zoom no painel da semana (30/10): dois toques seguidos aproximam as 6 horas em volta do toque, ou voltam ao
// dia inteiro. O toque simples (abrir o registro ou o dia) espera um instante para não brigar com o duplo.
const TAP2 = 300;
let tap1 = null;
function chartTap(e, single) {
  const svg = e.target.closest('svg[data-zchart]');
  if (tap1 && tap1.svg === svg && Date.now() - tap1.t < TAP2) { clearTimeout(tap1.timer); tap1 = null; return toggleZoom(svg, e); }
  if (tap1) clearTimeout(tap1.timer);
  tap1 = { svg, t: Date.now(), timer: setTimeout(() => { tap1 = null; single?.(); }, TAP2) };
}
function toggleZoom(svg, e) {
  if (st.zoom.week != null) st.zoom.week = null;
  else {
    const r = svg.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * +svg.dataset.w;
    const h = (vx - +svg.dataset.lw) / +svg.dataset.cw * 24;
    st.zoom.week = Math.min(24 - ZOOM_H, Math.max(0, Math.floor(h / ZOOM_H) * ZOOM_H));
  }
  render();
}
// Setas e "Dia inteiro", no alto do gráfico aproximado.
function zoomStep(a) {
  st.zoom.week = a === 'full' ? null : Math.min(24 - ZOOM_H, Math.max(0, st.zoom.week + (a === 'next' ? ZOOM_H : -ZOOM_H)));
  render();
}
// Um toque no gráfico do dia abre a legenda (item 130).
function dayLegendPop() {
  const html = dayLegend({ d0: st.viewDay, evs: sortedEntries(), now: Date.now(), on: isOn });
  askYes = null; document.activeElement?.blur();
  $('ask').innerHTML = `<div class="cbox finfo daylgd" role="dialog" aria-modal="true" aria-label="Legenda do gráfico">${html}<button class="save" data-ask="no">Entendi</button></div>`;
  $('ask').hidden = false;
}
$('summary').addEventListener('click', e => { if (e.target.closest('svg.chart')) dayLegendPop(); });
$('summary').addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('svg.chart')) { e.preventDefault(); dayLegendPop(); }
});
$('timeline').addEventListener('click', e => {
  const r = e.target.closest('.row'); if (!r) return;
  if (r.dataset.n82day) return n82Sheet(+r.dataset.n82day);
  const ev = st.entries.get(r.dataset.id); if (ev) openEntry(ev.kind, ev);
});
// Setas: um dia na linha do tempo, 7 dias no painel, um mês no resumo.
function step(n) {
  const y = window.scrollY, pane = $('paneHome');
  pane.style.minHeight = '';
  if (st.view === 'week') st.weekEnd = addDays(st.weekEnd, 7 * n);
  else if (st.view === 'month') st.month = clampMonth(monthStart(st.month || Date.now(), n));
  else st.viewDay = addDays(st.viewDay, n);
  render();
  if (st.view === 'day') { holdScroll(pane, y); slideIn(document.querySelectorAll('#dayView'), n); }
}
// Item 230: num dia mais curto o navegador puxava a tela para cima e a data e os 3 cartões desciam. Até o ponto em que
// os cartões grudam, a rolagem fica onde estava (com um vão embaixo, se faltar altura); passando dele, um dia curto
// começa logo abaixo dos cartões grudados.
function holdScroll(pane, y) {
  const row = $('lastRow'), cola = row.hidden ? 0 : row.parentElement.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(row).top);
  const max = document.documentElement.getBoundingClientRect().height - window.innerHeight;
  const alvo = Math.min(y, Math.max(max, Math.ceil(cola), 0));
  if (alvo > max) pane.style.minHeight = pane.offsetHeight + Math.ceil(alvo - max) + 'px';
  window.scrollTo({ top: alvo, behavior: 'instant' });
}
addEventListener('scroll', () => { if (window.scrollY <= 0) $('paneHome').style.minHeight = ''; }, { passive: true });
// Item 199 (sensação do LifeScore): ao trocar de dia ou de período, só o conteúdo entra pelo lado, o cabeçalho e as setas ficam parados.
function slideIn(els, n) {
  if (reduceMotion()) return;
  els.forEach(el => { el.classList.remove('in-r', 'in-l'); void el.offsetWidth; el.classList.add(n > 0 ? 'in-r' : 'in-l'); });
}
$('prevDay').onclick = () => step(-1);
$('nextDay').onclick = () => step(1);
$('dayTitle').onclick = calSheet;
// Tendência vizinha na ordem das guias (n: -1 anterior, 1 seguinte), com a mesma entrada lateral (item 199). Na
// primeira e na última não acontece nada. A guia escolhida vai para o meio da fileira, para não ficar escondida.
function trendSwipe(n) {
  const keys = [...$('paneTrends').querySelectorAll('[data-ttab]')].map(b => b.dataset.ttab), to = keys[keys.indexOf(st.trend.tab) + n];
  if (!to) return;
  st.trend.tab = to; st.trend.info = null; window.scrollTo(0, 0); redrawTrends();
  const row = $('paneTrends').querySelector('.trt'), sel = row.querySelector('[aria-selected="true"]').getBoundingClientRect(), box = row.getBoundingClientRect();
  row.scrollLeft += sel.left + sel.width / 2 - box.left - box.width / 2;
  slideIn($('paneTrends').querySelectorAll('.trs ~ *'), n);
}
// Nas telas de dia, arrastar para o lado (item 198): no Diário, na visão Dia, vale como as setas, com os
// mesmos limites; nas Tendências, no Dia a dia, troca o tipo (sono, mamadas...). Só toques na própria tela: botões de registro, abas e janelas ficam de fora.
const swipePane = () => st.tab === 'home' && st.view === 'day' ? '#paneHome' : st.tab === 'trends' && st.trend.mode === 'd' ? '#paneTrends' : '';
onSwipe(t => !!swipePane() && !$('scrMain').hidden && !S && $('pop').hidden
    && (t === document.body || t === document.documentElement || !!t.closest?.(swipePane())) && !t.closest('input,textarea,select'),
  n => {
    if (st.tab !== 'home') return trendSwipe(n);
    if (!$(n < 0 ? 'prevDay' : 'nextDay').disabled) step(n);
  });
// Hoje: volta para hoje, para os 7 dias que terminam hoje ou para o mês atual.
$('toToday').onclick = () => {
  const today = startOfDay(Date.now());
  if (st.view === 'week') st.weekEnd = today; else if (st.view === 'month') st.month = curMonth(); else st.viewDay = today;
  render();
};
// Trocar de aba mantém o dia escolhido se ele estiver nos 7 dias do painel; senão, alinha os dois.
const inWeek = d0 => d0 <= st.weekEnd && d0 > addDays(st.weekEnd, -7);
// O Mês abre no mês do dia escolhido; voltar do Mês mantém o dia e a semana de antes.
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => {
  const to = b.dataset.view; if (to === st.view) return;
  if (to === 'month') st.month = clampMonth(chosenDay());
  else if (st.view !== 'month' && !inWeek(st.viewDay)) { if (to === 'week') st.weekEnd = st.viewDay; else st.viewDay = st.weekEnd; }
  st.view = to; render();
});
// Compartilhar o resumo da semana ou do mês: pelo celular (WhatsApp, mensagem) ou copiando o texto.
function shareReport(how) {
  const text = st.shareText; if (!text) return;
  if (how === 'share') return navigator.share({ text }).catch(() => {});
  navigator.clipboard.writeText(text).then(() => toast('Texto copiado'), () => toast('Não foi possível copiar'));
}
$('monthView').addEventListener('click', e => {
  const sh = e.target.closest('[data-share]'); if (sh) return shareReport(sh.dataset.share);
  // As noites com mais despertares (noites.js): tocar abre o dia em que a noite começou.
  const o = e.target.closest('[data-open]'); if (o) openDay(+o.dataset.open);
});
// Painel da semana: filtro, métrica e tocar num dia para abrir a linha do tempo dele.
function openDay(d0) {
  st.viewDay = d0; st.view = 'day'; render();
  $('dayTitle').closest('.daynav').scrollIntoView({ block: 'start', behavior: smooth() });
}
$('weekView').addEventListener('click', e => {
  const sh = e.target.closest('[data-share]'); if (sh) return shareReport(sh.dataset.share);
  const f = e.target.closest('[data-flt]'); if (f) { st.show[f.dataset.flt] = st.show[f.dataset.flt] === false; return render(); }
  const m = e.target.closest('[data-met]'); if (m) { st.metric = m.dataset.met; return render(); }
  const z = e.target.closest('[data-zoom]'); if (z) return zoomStep(z.dataset.zoom);
  const r = e.target.closest('.dayrow');
  if (e.target.closest('svg[data-zchart]')) return chartTap(e, r ? () => openDay(+r.dataset.day) : null);
  const o = e.target.closest('[data-open]'); if (o) openDay(+o.dataset.open);
});
$('weekView').addEventListener('keydown', e => {
  const r = e.target.closest('.dayrow');
  if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDay(+r.dataset.day); }
});
$('scrim').onclick = leaveSheet;
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (viewer) closeViewer(); else if (!$('ask').hidden) closeAsk(); else if (!$('rpView').hidden) closeReportView(); else if (S) leaveSheet(); });
// Botão "voltar" do Android: fecha o relatório ou a janela aberta, depois volta para a aba Hoje; só então
// deixa o app (sem fechar, como os outros apps do Android).
if (ANDROID) window.Capacitor.registerPlugin('App').addListener('backButton', () => {
  if (viewer) closeViewer();
  else if (cropOpen()) closeCrop();
  else if (document.querySelector('.vdlg')) document.querySelector('.vdlg').remove();
  else if (!$('ask').hidden) closeAsk();
  else if (!$('rpView').hidden) closeReportView();
  else if (S?.mode === 'nightr' && S.from === 'sono') sonoSheet();
  else if (S) leaveSheet();
  else if (closePop()) return;
  else if (!$('scrMain').hidden && st.tab !== 'home') goTab('home');
  else window.Capacitor.registerPlugin('App').minimizeApp();
});
$('rpBack').onclick = closeReportView;
$('rpPrint').onclick = printReport;

// Ao voltar para o app depois de um tempo, recarrega os registros (a conexão ao vivo pode ter caído).
// Uma olhada rápida em outro app (menos de 1 minuto) não recarrega: o canal ao vivo segue valendo.
const RELOAD_AFTER = MIN;
let hiddenAt = 0;
// Item 216: depois de 4 horas ou mais fora, o app que ficou na memória volta ao Diário, no Dia de hoje, no
// alto. Fica onde está se a pessoa deixou algo aberto ou pela metade, ou se um aviso tocado a leva a outra tela.
const HOME_AFTER = 4 * HOUR;
const leftOpen = () => $('scrMain').hidden || S || viewer || cropOpen() || ftGet() || !$('ask').hidden || !$('rpView').hidden || !$('pop').hidden
  || [...document.querySelectorAll('input:not([type=checkbox], [type=radio]), textarea')].some(el => el.offsetParent && el.value !== el.defaultValue);
function backToToday() {
  if (linkAt >= hiddenAt || leftOpen()) return;
  st.view = 'day'; st.viewDay = st.weekEnd = startOfDay(Date.now()); st.month = 0;
  if (st.tab !== 'home') goTab('home'); else { window.scrollTo(0, 0); render(); }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); badgeLast = null; return; }
  logOpen();
  umaVezPorDia('sessao', { logado: !!st.user });   // o app ficou aberto na memória e virou o dia
  ftSync();
  // O que já estava buscando antes de sair não vale para esta volta. O sono e o recarregamento abaixo
  // pedem os registros e usam a mesma carga.
  staleEntries();
  sono?.resume();
  if (hiddenAt && Date.now() - hiddenAt >= HOME_AFTER) backToToday();
  if (Date.now() - hiddenAt < RELOAD_AFTER) return render();
  extras.stale(); extrasDue = true;
  if (st.family) loadAcesso(st.family.id).then(render);   // o corte ou a assinatura podem ter mudado
  if (st.baby && !$('scrMain').hidden && !S && $('rpView').hidden) {
    // Medidas, momentos e dúvidas: só na tela que os mostra. Fora dela, só depois de horas sem buscar (o peso
    // no alto da tela Hoje) ou com o link de uma foto perto de vencer.
    if (Date.now() - extrasAt > PHOTO_FRESH || photosOld()) { extrasDue = false; refreshExtras(true); } else checkExtras();
    Promise.all([loadEntries(), loadMeds()]).then(render);
  }
});
// Gorro de dezembro (item 107): confere a data ao abrir, ao voltar para o app e a cada 30 segundos.
// Os testes (testes/cenarios.js, ?data=) mudam a data por window.testeHoje.
const natal = () => document.documentElement.classList.toggle('natal', isNatal(window.testeHoje ?? Date.now()));
// As capivaras escritas no index.html ganham o mesmo desenho (com o gorro guardado).
for (const el of document.querySelectorAll('.screen svg.capi')) el.innerHTML = CAPI.replace(/^<svg[^>]*>|<\/svg>$/g, '');
natal(); setInterval(natal, 30000); document.addEventListener('visibilitychange', natal);

// A cada 30 segundos, a tela Hoje atualiza o "há quanto tempo" e as doses. As outras abas não: redesenhar
// outra aba no meio de um arrasto no gráfico de peso cortava o gesto.
setInterval(() => { if (st.tab === 'home') refresh(); badgeLater(); }, 30000);

// Puxar para atualizar (Patrick, 07/11): no alto da aba Hoje, puxar para baixo e soltar depois de 80 px.
// A tela desce com o dedo e, enquanto busca, fica 76 px abaixo; no vão, a capivara (só as bordas) se
// desenha conforme puxa e, ao soltar, um traço corre pela borda dela até terminar.
const PULL = 80, HOLD = 76, PULL_MAX = 8000;   // PULL_MAX: o máximo que a capivara espera a busca
const CAPI_DESENHO = CAPI.replace(/^<svg[^>]*>|<\/svg>$/g, '');
$('ptr').innerHTML = '<svg viewBox="0 0 120 70">' + ['bg', 'fg'].map(c => `<g class="${c}">${CAPI_DESENHO.replace(/<path /g, '<path pathLength="100" ')}</g>`).join('') + '</svg>';
let pull = null, pulling = false, pullStop = null, pullN = 0;   // pullN: quantas vezes foi desenhada
const canPull = () => st.tab === 'home' && st.baby && !$('scrMain').hidden && !S && $('rpView').hidden && $('pop').hidden && window.scrollY <= 0;
function pullShow(d) {
  const p = $('ptr'), r = document.documentElement.style;
  pullN++; p.hidden = false; r.setProperty('--pk', Math.min(1, d / PULL)); r.setProperty('--pd', Math.min(d, 130) + 'px');
  document.body.classList.add('pulling');
}
async function pullHide() {
  const r = document.documentElement.style, n = pullN;
  document.body.classList.add('pull-back'); r.setProperty('--pd', '0px'); r.setProperty('--pk', 0);
  await wait(250);
  if (n !== pullN) return;   // outro puxão começou enquanto esta recolhia
  document.body.classList.remove('pulling', 'pull-back'); $('ptr').classList.remove('spin'); $('ptr').hidden = true;
}
// A capivara sempre some (item 233). O toque é ouvido no próprio elemento tocado: se a tela for redesenhada
// com o dedo nela, o elemento sai da página e os eventos dele não chegam mais ao window.
addEventListener('touchstart', e => {
  if (pulling) return;
  if (e.touches.length !== 1 || !canPull() || e.target.closest('#dock,#pop,#tabbar,.sheet,#crop')) return pullOff();
  pullOff();
  const el = e.target, me = pull = { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0 };
  const move = e => {
    if (pull !== me) return;
    if (e.touches.length !== 1) return pullOff();
    const dx = e.touches[0].clientX - me.x, dy = e.touches[0].clientY - me.y;
    // Puxou para o lado (gráfico ampliado), voltou para cima ou a tela já rolou: não é atualizar.
    if (me.d === 0 && (Math.abs(dx) > Math.abs(dy) || dy < 0 || window.scrollY > 0)) return pullOff();
    me.d = Math.max(0, dy * .65); if (me.d > 4) { document.body.classList.remove('pull-back'); pullShow(me.d); }
  };
  const end = e => {
    el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end);
    if (pull !== me) return;
    if (e.type === 'touchcancel' || me.d < PULL) return pullOff();
    pull = null; pullRefresh();
  };
  el.addEventListener('touchmove', move, { passive: true });
  el.addEventListener('touchend', end, { passive: true });
  el.addEventListener('touchcancel', end, { passive: true });
}, { passive: true });
async function pullRefresh() {
  pulling = true; document.body.classList.add('pull-back'); $('ptr').classList.add('spin'); pullShow(HOLD);
  document.documentElement.style.setProperty('--pk', 1);
  const t0 = Date.now(), off = new Promise(r => { pullStop = r; });
  staleEntries(); extras.stale();
  // A busca que demorar termina por trás e atualiza a tela quando chegar.
  const load = Promise.all([loadEntries(), loadMeds(), refreshExtras(true)]).then(refresh).catch(() => {})
    .then(() => wait(Math.max(0, 2400 - (Date.now() - t0))));   // o bastante para ver a capivara dar uma volta
  try { await Promise.race([load, off, wait(PULL_MAX)]); }
  finally { pullStop = null; await pullHide(); pulling = false; }
}
// Larga o gesto ou a espera e recolhe a capivara (dedo a mais, outra aba, folha aberta, app em segundo plano).
function pullOff() {
  pull = null;
  if (pullStop) pullStop();
  else if (!$('ptr').hidden) pullHide();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pullOff(); });

// Aparência escolhida em Perfil (claro ou escuro); sem escolha, segue o celular.
const savedTheme = lsGet('cad-theme'); if (savedTheme) document.documentElement.dataset.theme = savedTheme;
barsSync(savedTheme);

startApp();

// iPhone ou iPad (o iPad se apresenta como Mac): vai junto das sugestões.
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

document.addEventListener('change', e => { if (e.target.id !== 'dayNative' || !e.target.value) return; const [y, m, d] = e.target.value.split('-').map(Number); S.base = new Date(y, m - 1, d).getTime(); S.dateSet = true; if (S.mode === 'loose') drawLoose(); else if (S.mode === 'dose') drawDose(); else drawEntry(); });
