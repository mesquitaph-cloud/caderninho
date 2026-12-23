// Soneca — função revenuecat (Supabase Edge Function), item 169: recebe os avisos da RevenueCat (compra,
// renovação, cancelamento, falha de cobrança, fim, reembolso, transferência) e grava a assinatura da família
// pela função aplicar_aviso_revenuecat do supabase/050. É o único caminho de gravação.
// Publicar sem exigir login ("Verify JWT" desligado): quem protege é o segredo do cabeçalho Authorization.
// Segredo (Edge Functions → Secrets): RC_WEBHOOK_AUTH, o mesmo texto posto em "Authorization header value" no
// webhook da RevenueCat, com pelo menos 32 caracteres. Nunca no repositório.
import { createClient } from 'npm:@supabase/supabase-js@2.117.1';
import { tratar } from './aviso.js';

Deno.serve(req => tratar(req, {
  segredo: Deno.env.get('RC_WEBHOOK_AUTH'),
  gravar: async (aviso: unknown) => {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    return await db.rpc('aplicar_aviso_revenuecat', { aviso });
  },
}));
