// O que a sono-push decide, sem rede nem segredos (testes: testes/push126.mjs).

const MIN = 60000, HOUR = 60 * MIN;
// As mesmas regras do app (util.js): "Dormiu" sem "Acordou" por mais de 14 h e ninada sem fim por mais de
// 3 h são tratados como esquecidos.
export const LONG_SLEEP = 14 * HOUR;
export const LONG_LULL = 3 * HOUR;

// O que o cartão de um bebê deve mostrar agora: o sono em andamento; sem ele, a ninada; senão, nada.
// rows: os registros "sleep", "wake" e "ninar" do bebê, em ordem de horário.
export function sleepState(rows, now) {
  const evs = rows.map(r => ({ ...r, t: Date.parse(r.at) }));
  let open = null;
  for (const e of evs) {
    if (e.kind === 'sleep') { if (!open || e.t - open.t > LONG_SLEEP) open = e; }
    else if (e.kind === 'wake') open = null;
  }
  if (open && now - open.t <= LONG_SLEEP) return { sleep: open.id, start: open.t, lull: false, ...('places' in open ? { place: open.places?.at(-1)?.p === 'berco' ? 'berco' : 'colo' } : {}) };
  for (let i = evs.length - 1; i >= 0; i--) {
    const e = evs[i];
    if (e.kind !== 'ninar' || e.duration_min != null) continue;
    if (evs.some(x => x.kind === 'sleep' && x.t >= e.t && x.t - e.t <= LONG_LULL)) continue;
    if (now - e.t <= LONG_LULL) return { sleep: e.id, start: e.t, lull: true };
  }
  return null;
}

// A mesma assinatura que o app informa em "shown" (sono-bloqueio.js).
export const signature = (baby, s) => `${baby}:${s.sleep}:${s.start}${s.place === 'berco' ? ':b' : ''}`;
const shownStart = shown => Number(shown.split(':')[2]) || 0;

// O que fazer com um aparelho. "own": é quem fez a ação, e o próprio celular já cuida do cartão dele.
export function plan(device, baby, state, origin) {
  const mine = !!device.shown && device.shown.startsWith(baby + ':');
  const want = state ? signature(baby, state) : null;
  if (device.id === origin) {
    if (want) return { do: 'own', shown: want };
    return mine ? { do: 'own', shown: null } : { do: 'skip' };
  }
  if (state) {
    if (device.shown === want) return { do: 'skip' };
    return { do: 'show', shown: want };
  }
  // Sem sono: só fecha o cartão que é deste bebê (um cartão por aparelho; gêmeos não se atropelam).
  return mine ? { do: 'end', shown: null, start: shownStart(device.shown) } : { do: 'skip' };
}

/* ---------- iPhone (APNs, Live Activity) ---------- */
// As datas do content-state são lidas pelo iPhone como segundos desde 1º/1/2001, não desde 1970.
export const APPLE_EPOCH = 978307200;
const appleDate = ms => ms / 1000 - APPLE_EPOCH;
const limit = lull => (lull ? LONG_LULL : LONG_SLEEP);

// event: 'start' (cartão novo, iOS 17.2+), 'update' ou 'end'. info: o que os botões do cartão precisam.
export function apnsPayload(event, { state, start, info, now }) {
  const aps = { timestamp: Math.floor(now / 1000), event };
  if (event === 'end') {
    aps['content-state'] = { start: appleDate(start || now), woke: appleDate(now), sent: true };
    aps['dismissal-date'] = Math.floor(now / 1000) - 1;   // some na hora, como no próprio celular
    return { aps };
  }
  aps['content-state'] = { start: appleDate(state.start), sent: false, lull: state.lull, info };
  aps['stale-date'] = Math.floor((state.start + limit(state.lull)) / 1000);
  if (event === 'start') {
    aps['attributes-type'] = 'SonoAttributes';
    aps.attributes = {};
    // A Apple exige um aviso ao abrir a Atividade por push. Sem som; só palavras que o cartão já usa.
    aps.alert = { title: 'Soneca', body: state.lull ? 'Ninando' : 'Dormindo' };
  }
  return { aps };
}

/* ---------- Android (FCM, mensagem só de dados) ---------- */
// No FCM, todo valor de "data" é texto. "ttl": um cartão que já venceu não precisa mais chegar.
export function fcmMessage(token, { state, info, baby, now }) {
  const data = state
    ? { type: 'sono', state: JSON.stringify({ ...info, start: state.start, ...(state.lull ? { lull: true } : {}) }) }
    : { type: 'sono', end: baby };
  const ttl = state ? Math.max(60, Math.round((state.start + limit(state.lull) - now) / 1000)) : Math.round(LONG_SLEEP / 1000);
  return { message: { token, data, android: { priority: 'HIGH', ttl: ttl + 's', collapse_key: 'sono-' + baby } } };
}
