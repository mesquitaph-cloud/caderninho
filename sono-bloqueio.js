// O sono na tela de bloqueio (item 116): a Atividade ao Vivo do iPhone e a notificação fixa do Android,
// com há quanto tempo o bebê dorme e o botão "Acordou". Aqui fica só a conversa com o plugin nativo
// "Sono": o que mostrar, e o que fazer com um "Acordou" tocado lá que ainda não chegou ao banco.
//
// O estado guardado no celular é {sleep, baby, family, start, key, url, apikey} (horários em ms). O botão
// acrescenta {woke, sent, failed}. "key" é a chave de uso restrito do supabase/033: com ela o próprio celular grava
// o "Acordou" com o app fechado. Sem ela (033 não rodado), o app grava quando for aberto.
//
// Ninar (item 121): o mesmo cartão com os botões "Dormiu" e "Parar". O estado leva lull: true e, em "sleep",
// o id do registro "ninar"; o toque acrescenta {woke (a hora do toque), act: 'slept' | 'stop'}. A chave é a do
// supabase/034. No "Dormiu" enviado, o próprio celular troca o estado pelo do sono novo, com "from" (a ninada
// de onde veio) e a chave do "Acordou".

// Push (item 126): o cartão aparece e muda nos outros celulares da família. O app cadastra o aparelho
// (supabase/036) com o endereço de push que o plugin entrega e o que o cartão mostra ("shown"); a função
// sono-push envia as mudanças. Chave Sono desligada: o aparelho sai da lista.

// Voltar a ninar (item 212): o botão que aparece por 10 segundos depois do "Acordou". Se o celular não
// conseguiu gravar, o estado chega com "relull" (a hora do toque) e o app grava a ninada.

import { lullMinutes } from './util.js';

// A identidade desta instalação: "id" vai no cabeçalho das gravações (para o aparelho que fez a ação não
// receber push) e "secret" deixa o código do celular atualizar o endereço sem o login da pessoa.
export function phoneKeys(storage) {
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
  try {
    const old = JSON.parse(storage.getItem('cad-aparelho'));
    if (old?.id && old?.secret) return old;
  } catch {}
  const h = hex(16);
  const keys = { id: `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20)}`, secret: hex(32) };
  try { storage.setItem('cad-aparelho', JSON.stringify(keys)); } catch { return null; }   // sem onde guardar: sem push
  return keys;
}
// Cada gravação no banco leva qual aparelho a fez. Só no endereço dos dados: o login e as funções recusam
// cabeçalhos que não conhecem.
export const phoneFetch = (keys, base = (...a) => fetch(...a)) => (input, init = {}) => {
  if (!keys || !String(input?.url || input).includes('/rest/v1/')) return base(input, init);
  const headers = new Headers(init.headers || input?.headers);
  headers.set('x-soneca-device', keys.id);
  return base(input, { ...init, headers });
};
// De quanto em quanto tempo o cadastro é refeito mesmo sem mudança (o servidor pode ter mexido nele: o
// que o cartão mostra, um endereço que deixou de valer). Item 184: era a cada 10 minutos.
const REGISTER_AGAIN = 24 * 60 * 60 * 1000;
// O último cadastro fica no celular, só como resumo (sha256): sem o endereço de push nem a chave.
const REGISTERED_KEY = 'cad-push-cadastro';
async function digest(text) {
  try { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), b => b.toString(16).padStart(2, '0')).join(''); }
  catch { return null; }
}

export function sleepLock({ plugin, sb, url, apikey, snapshot, phone, onPush, storage = globalThis.localStorage }) {
  const parse = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
  const put = state => plugin.update({ state: state ? JSON.stringify(state) : null });

  // Um "Acordou" tocado na tela de bloqueio que o celular não conseguiu enviar: grava com o login do app,
  // a não ser que o sono já tenha um "Acordou" (o botão, outra pessoa ou a própria tela). true = resolvido.
  async function sendPending(s) {
    if (s.moves?.length && !await sendMoves(s)) return false;
    if (!s.woke) return true;
    if (s.lull) return sendLull(s);
    // Com a chave, vai pela mesma função do botão: ela enfileira os envios e não grava em dobro.
    if (s.key) {
      const { data } = await sb.rpc('wake_with_key', { k: s.key, woke_at: new Date(s.woke).toISOString() });
      if (data === 'ok' || data === 'already') return true;
    }
    const at = new Date(s.woke).toISOString(), start = new Date(s.start).toISOString();
    const { data: sleep, error: e1 } = await sb.from('entries').select('id').eq('id', s.sleep).limit(1);
    if (e1) return false;
    if (!sleep?.length) return true;   // o "Dormiu" foi apagado (ou a pessoa saiu da família)
    const { data: done, error: e2 } = await sb.from('entries').select('id').eq('baby_id', s.baby).eq('kind', 'wake').gt('at', start).limit(1);
    if (e2) return false;
    if (done?.length) return true;
    const { error } = await sb.from('entries').insert({ family_id: s.family, baby_id: s.baby, kind: 'wake', at });
    return !error;
  }

  // "Coloquei no berço" e "Voltou para o colo" que o celular não conseguiu enviar (item 146): soma os toques
  // aos que o sono já tem, sem repetir.
  async function sendMoves(s) {
    const { data, error } = await sb.from('entries').select('places').eq('id', s.sleep).limit(1);
    if (error) return false;
    if (!data?.length) return true;
    const places = data[0].places || [];
    const extra = s.moves.filter(m => !places.some(x => x.t === m.t));
    if (!extra.length) return true;
    const r = await sb.from('entries').update({ places: [...places, ...extra].sort((a, b) => a.t - b.t) }).eq('id', s.sleep);
    return !r.error;
  }

  // "Voltar a ninar" que o celular não conseguiu enviar: começa a ninada com o login do app, a não ser que já
  // exista uma ninada ou um sono depois do "Acordou".
  async function sendAgain(s) {
    const at = new Date(s.relull).toISOString();
    if (s.key) {
      const { data } = await sb.rpc('relull_with_key', { k: s.key, tapped_at: at });
      if (data?.status === 'ok' || data?.status === 'already') return true;
    }
    const { data: done, error: e } = await sb.from('entries').select('id').eq('baby_id', s.baby).in('kind', ['ninar', 'sleep']).gte('at', new Date(s.woke).toISOString()).limit(1);
    if (e) return false;
    if (done?.length) return true;
    const { error } = await sb.from('entries').insert({ family_id: s.family, baby_id: s.baby, kind: 'ninar', at });
    return !error;
  }

  // "Dormiu" ou "Parar" que o celular não conseguiu enviar: grava com o login do app, a não ser que a
  // ninada já tenha sido encerrada.
  async function sendLull(s) {
    const slept = s.act === 'slept', at = new Date(s.woke).toISOString();
    if (s.key) {
      const { data } = await sb.rpc('lull_with_key', { k: s.key, tapped_at: at, slept });
      if (data?.status === 'ok' || data?.status === 'already') return true;
    }
    const { data: lull, error: e1 } = await sb.from('entries').select('id, duration_min').eq('id', s.sleep).limit(1);
    if (e1) return false;
    if (!lull?.length || lull[0].duration_min != null) return true;
    const { data: done, error: e2 } = await sb.from('entries').select('id').eq('baby_id', s.baby).eq('kind', 'sleep').gte('at', new Date(s.start).toISOString()).limit(1);
    if (e2) return false;
    if (done?.length) return true;
    // O sono primeiro: se o resto falhar, a ninada já aparece encerrada por ele.
    if (slept) {
      const { error } = await sb.from('entries').insert({ family_id: s.family, baby_id: s.baby, kind: 'sleep', at });
      if (error) return false;
    }
    const { error } = await sb.from('entries').update({ duration_min: lullMinutes(s.start, s.woke) }).eq('id', s.sleep).is('duration_min', null);
    return slept || !error;
  }

  // Chegou um push (ou o app voltou para a tela): os registros que o app tem podem estar velhos, e mexer no
  // cartão com eles desfaria o que o push mostrou. Primeiro recarrega.
  let stale = false, pushing = false, registered = null;
  try { registered = JSON.parse(storage.getItem(REGISTERED_KEY)); } catch {}
  // h: o resumo, ou 'off' fora da lista. Sem onde guardar, vale só enquanto o app está aberto.
  const remember = (h, save = true) => {
    registered = h ? { h, at: Date.now() } : null;
    try { if (h && save) storage.setItem(REGISTERED_KEY, JSON.stringify(registered)); else storage.removeItem(REGISTERED_KEY); } catch {}
  };

  // Cadastra, atualiza ou tira este aparelho da lista de push. O plugin antigo não tem "push": nada acontece.
  async function register() {
    const now = snapshot();
    if (!now || !phone || !plugin.push) return;
    const r = await plugin.push({ device: phone.id, secret: phone.secret, url, apikey, on: now.on }).catch(() => null);
    if (!r?.platform) return;
    pushing = now.on;
    if (!now.on) return unregister();
    const cur = parse((await plugin.get())?.state);
    const shown = cur && !cur.woke ? `${cur.baby}:${cur.sleep}:${cur.start}${cur.place === 'berco' ? ':b' : ''}` : null;
    const args = { p_device: phone.id, p_family: now.family, p_platform: r.platform, p_secret: phone.secret,
      p_token: r.token || null, p_activity: r.activity || null, p_shown: shown };
    // Com quem está logado: outra conta no mesmo celular cadastra de novo.
    const text = JSON.stringify([now.user, args]), sum = await digest(text), sig = sum || text;
    const age = Date.now() - registered?.at;
    if (registered?.h === sig && age >= 0 && age < REGISTER_AGAIN) return;
    const { error } = await sb.rpc('register_push_device', args);
    if (!error) remember(sig, !!sum);
  }
  async function unregister() {
    if (!phone || !plugin.push || registered?.h === 'off') return;
    const { error } = await sb.rpc('unregister_push_device', { p_device: phone.id, p_secret: phone.secret });
    if (!error) remember('off'); else remember(null);
  }

  async function run() {
    // snapshot(): o que o app sabe agora; null enquanto os registros do bebê não chegaram (aí não mexe em nada).
    if (!snapshot()) return;
    if (stale) {
      // Baixa a marca antes: um push que chegue durante a carga levanta de novo e pede outra.
      stale = false;
      let ok = false;
      try { ok = await snapshot().refresh?.(); } catch {}
      if (!ok) { stale = true; return; }   // sem internet: o cartão fica como está
      if (!snapshot()) return;
    }
    await show();
    // O cadastro do push não pode atrapalhar o cartão.
    try { await register(); } catch {}
  }

  async function show() {
    const r = await plugin.get();
    let cur = parse(r?.state);
    if (cur?.moves?.length && !cur.woke) {
      // O botão ainda pode estar enviando.
      if (Date.now() - cur.moves.at(-1).t < 15000) return;
      if (!await sendMoves(cur)) return;
      await snapshot()?.reload(cur.baby);
      delete cur.moves;
      await put(cur);
    }
    if (cur?.woke) {
      // O botão ainda está enviando (o plugin avisa quando termina): não grava ao mesmo tempo que ele.
      if (cur.key && !cur.sent && !cur.failed && Date.now() - cur.woke < 15000) return;
      if (!cur.sent && !await sendPending(cur)) return;   // sem internet: tenta de novo depois
      // "Voltar a ninar": o botão ainda pode estar enviando.
      if (cur.relull && !cur.failed && Date.now() - cur.relull < 15000) return;
      if (cur.relull && !await sendAgain(cur)) return;
      await snapshot()?.reload(cur.baby);
      await put(null); cur = null;
    }
    // "Dormiu" já enviado pela tela de bloqueio: o app ainda pode não ter recebido o sono novo.
    if (cur?.from && !snapshot()?.knows(cur.sleep)) await snapshot()?.reload(cur.baby);
    const now = snapshot(); if (!now) return;
    if (!now.on) { if (cur) await put(null); return; }
    // O sono em andamento vem antes; sem ele, a ninada em andamento.
    const sleep = now.sleep || now.lull, lull = !now.sleep && !!now.lull;
    if (!sleep) {
      // Só fecha o que é deste bebê: com outro bebê aberto na tela, o sono do primeiro continua lá.
      if (cur && (cur.baby === now.baby || now.gone(cur))) await put(null);
      return;
    }
    const same = cur && cur.sleep === sleep.id && cur.start === sleep.start;
    let key = same ? cur.key : null;
    if (!key) {
      const { data, error } = lull ? await sb.rpc('create_lull_key', { lull: sleep.id }) : await sb.rpc('create_wake_key', { sleep: sleep.id });
      key = !error && typeof data === 'string' ? data : null;
    }
    // Sempre reenvia: se a pessoa fechou a Atividade ou a notificação, ela volta ao abrir o app.
    await put({ sleep: sleep.id, baby: now.baby, family: now.family, start: sleep.start, key, url, apikey, ...(!lull && sleep.place ? { place: sleep.place } : {}), ...(lull ? { lull: true } : {}), ...(same && cur.from ? { from: cur.from } : {}) });
  }

  // Uma conversa por vez; um pedido durante outra roda mais uma no fim.
  let busy = null, again = false;
  function sync() {
    if (busy) { again = true; return busy; }
    busy = (async () => {
      do { again = false; try { await run(); } catch {} } while (again);
      busy = null;
    })();
    return busy;
  }
  let timer = 0;
  const later = () => { clearTimeout(timer); timer = setTimeout(sync, 400); };
  // Ao desconectar ou apagar a conta: nada da família continua na tela de bloqueio.
  const clear = async () => {
    clearTimeout(timer);
    try { await busy; await put(null); } catch {}
    try { await plugin.push?.({ on: false }); await unregister(); } catch {}
    remember(null);
  };
  // De volta à tela: com o push ligado, os registros são relidos antes de mexer no cartão.
  const resume = () => { if (pushing) stale = true; return sync(); };
  plugin.addListener('changed', e => { if (e?.push) { stale = true; onPush?.(); } sync(); });
  return { sync, later, clear, resume };
}
