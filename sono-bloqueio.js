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

import { lullMinutes } from './util.js';

export function sleepLock({ plugin, sb, url, apikey, snapshot }) {
  const parse = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
  const put = state => plugin.update({ state: state ? JSON.stringify(state) : null });

  // Um "Acordou" tocado na tela de bloqueio que o celular não conseguiu enviar: grava com o login do app,
  // a não ser que o sono já tenha um "Acordou" (o botão, outra pessoa ou a própria tela). true = resolvido.
  async function sendPending(s) {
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

  async function run() {
    // snapshot(): o que o app sabe agora; null enquanto os registros do bebê não chegaram (aí não mexe em nada).
    if (!snapshot()) return;
    const r = await plugin.get();
    let cur = parse(r?.state);
    if (cur?.woke) {
      // O botão ainda está enviando (o plugin avisa quando termina): não grava ao mesmo tempo que ele.
      if (cur.key && !cur.sent && !cur.failed && Date.now() - cur.woke < 15000) return;
      if (!cur.sent && !await sendPending(cur)) return;   // sem internet: tenta de novo depois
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
    await put({ sleep: sleep.id, baby: now.baby, family: now.family, start: sleep.start, key, url, apikey, ...(lull ? { lull: true } : {}), ...(same && cur.from ? { from: cur.from } : {}) });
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
  const clear = async () => { clearTimeout(timer); try { await busy; await put(null); } catch {} };
  plugin.addListener('changed', sync);
  return { sync, later, clear };
}
