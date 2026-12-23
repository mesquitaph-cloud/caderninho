# Assinatura: o que configurar (item 169)

Projeto do Supabase: `vrhgirpklyklhvzwdfiq`. Nenhum segredo entra no repositório.

## 1. Banco (já pode)

SQL Editor → New query → colar `supabase/050_assinatura_avisos.sql` inteiro → Run. A consulta do fim deve
mostrar `false, false, true, false`, data de corte vazia e 0 famílias de teste.

## 2. Função que recebe os avisos

1. Edge Functions → Deploy a new function → Via Editor. Nome: `revenuecat`. Dois arquivos, `index.ts` e
   `aviso.js`, copiados de `supabase/functions/revenuecat/`.
2. Na função criada, desligar **Verify JWT**.
3. Edge Functions → Secrets → `RC_WEBHOOK_AUTH`: um texto longo e aleatório (32 caracteres ou mais), gerado
   no gerenciador de senhas. Não mandar em conversa.

## 3. RevenueCat

1. Integrations → Webhooks → Add. URL: `https://vrhgirpklyklhvzwdfiq.supabase.co/functions/v1/revenuecat`.
   **Authorization header value**: o mesmo texto do `RC_WEBHOOK_AUTH`. Ambiente: produção e sandbox.
2. **Send test event**: deve responder 200.
3. Project settings → General → "Handling multiple app user IDs": deixar **Transfer to new App User ID**
   (o padrão). É o que faz "Restaurar compra" levar a assinatura para a família atual.
4. Apps → **Public API Key** de cada app: entram em `config.js` (`RC_GOOGLE_KEY`, começa com `goog_`;
   `RC_APPLE_KEY`, começa com `appl_`). São públicas. Nunca a chave `sk_`.
5. Oferta `default` com os dois produtos, e os dois ligados ao acesso `full_access`.

## 4. Testar sem ninguém mais ver

Com a compilação no teste interno e a sua família de teste em `assinatura_config.familias_teste` (comando no
fim do `050`): as telas aparecem só para ela, e as compras de teste (sandbox) só valem para ela. Criar a
família de teste com uma conta de teste, não a da casa. A conta de demonstração da revisão da Apple também
precisa estar na lista para quem revisa ver a compra.

## Limites conhecidos

- Cancelou a janela da loja, compra pendente (boleto, aprovação dos pais) ou erro: a tela fica como está,
  sem mensagem do Soneca. "Restaurar compra" sem compra também não diz nada (falta texto aprovado).
- Duas pessoas da mesma família comprando no mesmo segundo pagariam duas vezes; uma delas pede reembolso na loja.
- Apagar a conta ainda não apaga o registro na RevenueCat, e a Política (seção 6) diz que pedimos isso:
  fazer à mão no painel (Customers → número da família) até virar automático.
- Os formulários de privacidade das duas lojas precisam declarar "compras".
