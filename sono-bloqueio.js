// O sono na tela de bloqueio (item 116): a Atividade ao Vivo do iPhone e a notificação fixa do Android,
// com há quanto tempo o bebê dorme e o botão "Acordou". Aqui fica só a conversa com o plugin nativo
// "Sono": o que mostrar, e o que fazer com um "Acordou" tocado lá que ainda não chegou ao banco.
//
// O estado guardado no celular é {sleep, baby, family, start, key, url, apikey} (horários em ms). O botão
// acrescenta {woke, sent, failed}. "key" é a chave de uso restrito do supabase/033: com ela o próprio celular grava
// o "Acordou" com o app fechado. Sem ela (033 não rodado), o app grava quando for aberto.

export function sleepLock({ plugin, sb, url, apikey, snapshot }) {
  const parse = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
  const put = state => plugin.update({ state: state ? JSON.stringify(state) : null });

  // Um "Acordou" tocado na tela de bloqueio que o celular não conseguiu enviar: grava com o login do app,
  // a não ser que o sono já tenha um "Acordou" (o botão, outra pessoa ou a própria tela). true = resolvido.
  async function sendPending(s) {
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
    const now = snapshot(); if (!now) return;
    if (!now.on) { if (cur) await put(null); return; }
    const sleep = now.sleep;
    if (!sleep) {
      // Só fecha o que é deste bebê: com outro bebê aberto na tela, o sono do primeiro continua lá.
      if (cur && (cur.baby === now.baby || now.gone(cur))) await put(null);
      return;
    }
    const same = cur && cur.sleep === sleep.id && cur.start === sleep.start;
    let key = same ? cur.key : null;
    if (!key) {
      const { data, error } = await sb.rpc('create_wake_key', { sleep: sleep.id });
      key = !error && typeof data === 'string' ? data : null;
    }
    // Sempre reenvia: se a pessoa fechou a Atividade ou a notificação, ela volta ao abrir o app.
    await put({ sleep: sleep.id, baby: now.baby, family: now.family, start: sleep.start, key, url, apikey });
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
