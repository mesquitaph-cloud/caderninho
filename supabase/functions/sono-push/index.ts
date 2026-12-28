// Soneca — função sono-push (Supabase Edge Function), item 126: o cartão do sono na tela de bloqueio em
// todos os celulares da família. Quem chama é o banco (gatilho do supabase/036), com { job }. O pedido só
// vale uma vez e é um número impossível de adivinhar, por isso a função é publicada sem exigir login
// ("Verify JWT" desligado). Ela relê o estado do bebê no banco, então a ordem das chamadas não importa.
// Segredos (Edge Functions → Secrets): APNS_KEY_P8 (o .p8 inteiro), APNS_KEY_ID, APNS_TEAM_ID e
// FCM_SERVICE_ACCOUNT (o JSON inteiro da conta de serviço). Sem os de um sistema, só ele fica sem push.
// Nunca devolve nem escreve no registro de execução dados da família, endereços de push ou chaves.
import { createClient } from 'npm:@supabase/supabase-js@2.117.1';
import { LONG_SLEEP, sleepState, plan, apnsPayload, fcmMessage } from './estado.js';

const BUNDLE_ID = 'br.app.soneca';
const APNS_HOST = 'https://api.push.apple.com';   // TestFlight e App Store

type Device = { id: string; user_id: string; platform: string; token: string | null; activity_token: string | null; shown: string | null };
type State = { sleep: string; start: number; lull: boolean; place?: string } | null;

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlText = (s: string) => b64url(new TextEncoder().encode(s));
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');

async function jwt(head: Record<string, unknown>, body: Record<string, unknown>, pem: string, rsa: boolean) {
  const der = Uint8Array.from(atob(pem.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der,
    rsa ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const text = b64urlText(JSON.stringify(head)) + '.' + b64urlText(JSON.stringify(body));
  const sig = await crypto.subtle.sign(rsa ? { name: 'RSASSA-PKCS1-v1_5' } : { name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(text));
  return text + '.' + b64url(new Uint8Array(sig));
}

// A Apple pede o mesmo "crachá" por um tempo (de 20 a 60 minutos); renová-lo a cada envio é recusado.
let apnsAuth: { value: string; at: number } | null = null;
async function apnsToken() {
  const pem = Deno.env.get('APNS_KEY_P8'), kid = Deno.env.get('APNS_KEY_ID'), iss = Deno.env.get('APNS_TEAM_ID');
  if (!pem || !kid || !iss) return null;
  if (!apnsAuth || Date.now() - apnsAuth.at > 40 * 60000) {
    apnsAuth = { value: await jwt({ alg: 'ES256', kid }, { iss, iat: Math.floor(Date.now() / 1000) }, pem, false), at: Date.now() };
  }
  return apnsAuth.value;
}

// 'ok', 'gone' (o endereço não vale mais) ou 'error'.
async function apns(token: string, payload: unknown) {
  const auth = await apnsToken();
  if (!auth) return 'error';
  const r = await fetch(`${APNS_HOST}/3/device/${token}`, {
    method: 'POST',
    headers: {
      authorization: 'bearer ' + auth,
      'apns-topic': BUNDLE_ID + '.push-type.liveactivity',
      'apns-push-type': 'liveactivity',
      'apns-priority': '10',
      'apns-expiration': String(Math.floor(Date.now() / 1000) + 3600),
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (r.ok) { await r.body?.cancel(); return 'ok'; }
  const reason = (await r.json().catch(() => ({}))).reason || '';
  console.error('apns', r.status, reason);
  return r.status === 410 || reason === 'BadDeviceToken' || reason === 'ExpiredToken' ? 'gone' : 'error';
}

let googleAuth: { value: string; project: string; until: number } | null = null;
async function google() {
  if (googleAuth && Date.now() < googleAuth.until) return googleAuth;
  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT');
  if (!raw) return null;
  const sa = JSON.parse(raw), now = Math.floor(Date.now() / 1000);
  const assertion = await jwt({ alg: 'RS256', typ: 'JWT' }, {
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }, sa.private_key, true);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) { console.error('fcm auth', r.status); return null; }
  googleAuth = { value: t.access_token, project: sa.project_id, until: Date.now() + 50 * 60000 };
  return googleAuth;
}

async function fcm(message: unknown) {
  const auth = await google();
  if (!auth) return 'error';
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${auth.project}/messages:send`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + auth.value, 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
  });
  if (r.ok) { await r.body?.cancel(); return 'ok'; }
  const body = await r.text().catch(() => '');
  console.error('fcm', r.status);
  return r.status === 404 || body.includes('UNREGISTERED') ? 'gone' : 'error';
}

Deno.serve(async req => {
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  const { job } = await req.json().catch(() => ({}));
  if (typeof job !== 'string' || !/^[0-9a-f-]{36}$/i.test(job)) return reply(400, { error: 'job' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  // Apagar e devolver numa tacada só: cada pedido é atendido uma vez.
  const { data: asked } = await db.from('push_jobs').delete().eq('id', job).select('family_id, baby_id, origin').maybeSingle();
  if (!asked) return reply(200, { ok: true, sent: 0 });
  const { family_id: family, baby_id: baby, origin } = asked;

  const now = Date.now();
  // Dois "Dormiu" esquecidos em sequência ainda cabem em três dias.
  // "*": a coluna places (supabase/051) vem quando existe.
  const { data: rows, error: e1 } = await db.from('entries').select('*').eq('baby_id', baby)
    .in('kind', ['sleep', 'wake', 'ninar']).gte('at', new Date(now - 5 * LONG_SLEEP).toISOString())
    .order('at', { ascending: false }).limit(300);
  const [{ data: devices, error: e2 }, { data: members, error: e3 }] = await Promise.all([
    db.from('push_devices').select('id, user_id, platform, token, activity_token, shown').eq('family_id', family),
    db.from('family_members').select('user_id').eq('family_id', family),
  ]);
  if (e1 || e2 || e3) return reply(500, { error: 'read' });
  const state: State = sleepState(rows!.reverse(), now);
  const inFamily = new Set(members!.map(m => m.user_id));

  // Troca "shown" só se ninguém trocou antes: dois pedidos ao mesmo tempo não enviam em dobro.
  async function claim(d: Device, shown: string | null) {
    let q = db.from('push_devices').update({ shown }).eq('id', d.id);
    q = d.shown === null ? q.is('shown', null) : q.eq('shown', d.shown);
    const { data } = await q.select('id');
    return !!data?.length;
  }

  // A chave do "Acordou" (ou do "Dormiu" e "Parar") de quem recebe, como no supabase/033 e 034: o botão do
  // cartão grava com o app fechado, no nome dessa pessoa.
  async function wakeKey(user: string, entry: string) {
    const key = hex(crypto.getRandomValues(new Uint8Array(32)));
    const hash = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))));
    const { error } = await db.from('wake_keys').insert({ key_hash: hash, entry_id: entry, user_id: user });
    return error ? null : key;
  }

  async function iphone(d: Device, what: { do: string; start?: number }) {
    const clearActivity = async () => { await db.from('push_devices').update({ activity_token: null }).eq('id', d.id); };
    if (what.do === 'end') {
      if (!d.activity_token) return false;
      const r = await apns(d.activity_token, apnsPayload('end', { state: null, start: what.start, info: null, now }));
      if (r !== 'error') await clearActivity();
      return r !== 'error';
    }
    if (!d.activity_token && !d.token) return false;
    const info = { sleep: state!.sleep, baby, family, place: state!.place, key: await wakeKey(d.user_id, state!.sleep) };
    if (d.activity_token) {
      const r = await apns(d.activity_token, apnsPayload('update', { state, start: 0, info, now }));
      if (r !== 'gone') return r === 'ok';
      await clearActivity();   // o iPhone já tinha encerrado a Atividade: abre outra
    }
    if (!d.token) return false;
    const r = await apns(d.token, apnsPayload('start', { state, start: 0, info, now }));
    if (r === 'gone') await db.from('push_devices').update({ token: null }).eq('id', d.id);
    return r === 'ok';
  }

  async function android(d: Device) {
    if (!d.token) return false;
    const info = state ? { sleep: state.sleep, baby, family, place: state.place, key: await wakeKey(d.user_id, state.sleep) } : null;
    const r = await fcm(fcmMessage(d.token, { state, info, baby, now }));
    if (r === 'gone') await db.from('push_devices').delete().eq('id', d.id);   // app desinstalado
    return r === 'ok';
  }

  let sent = 0;
  await Promise.all((devices as Device[]).filter(d => inFamily.has(d.user_id)).map(async d => {
    try {
      const what = plan(d, baby, state, origin);
      if (what.do === 'skip') return;
      if (what.do === 'own') {
        await db.from('push_devices').update({ shown: what.shown, ...(what.shown ? {} : { activity_token: null }) }).eq('id', d.id);
        return;
      }
      if (!await claim(d, what.shown!)) return;
      if (await (d.platform === 'ios' ? iphone(d, what) : android(d))) sent++;
      // Não saiu: volta ao que era, para a próxima mudança tentar de novo.
      else await db.from('push_devices').update({ shown: d.shown }).eq('id', d.id);
    } catch (e) {
      console.error('push', d.platform, (e as Error).name);
    }
  }));
  return reply(200, { ok: true, sent });
});
