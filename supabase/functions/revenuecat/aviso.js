// O pedido da RevenueCat, sem o Deno e sem o banco: testado em testes/revenuecat.mjs.
// gravar(evento) devolve { data, error } (a chamada da função aplicar_aviso_revenuecat do supabase/050).

// Compara sem revelar, pelo tempo de resposta, quanto do segredo está certo: compara os resumos SHA-256.
export async function segredoConfere(recebido, segredo) {
  if (!segredo || !recebido) return false;
  const resumo = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  const [a, b] = await Promise.all([resumo(recebido), resumo(segredo)]);
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a[i] ^ b[i];
  return dif === 0;
}

const responde = (status, corpo) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

// A RevenueCat só considera entregue com 200; qualquer outra resposta, ela tenta de novo (até 5 vezes).
export async function tratar(req, { segredo, gravar }) {
  if (req.method !== 'POST') return responde(405, { error: 'method' });
  // Sem segredo configurado, ninguém entra.
  if (!segredo || segredo.length < 32) return responde(500, { error: 'config' });
  if (!await segredoConfere(req.headers.get('authorization'), segredo)) return responde(401, { error: 'auth' });
  const evento = (await req.json().catch(() => null))?.event;
  if (!evento || typeof evento.id !== 'string' || typeof evento.type !== 'string' || !Number.isFinite(evento.event_timestamp_ms)) {
    return responde(400, { error: 'event' });
  }
  const { data, error } = await gravar(evento);
  // No registro de execução, só o tipo e o código do erro: nunca o conteúdo do aviso.
  if (error) { console.error('revenuecat', evento.type, error.code); return responde(500, { error: 'write' }); }
  console.log('revenuecat', evento.type, data);
  return responde(200, { ok: true, resultado: data });
}
