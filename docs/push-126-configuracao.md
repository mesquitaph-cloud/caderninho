# Push do sono (item 126): o que configurar

O código já está pronto. Falta a parte que só o dono das contas faz: duas chaves (Apple e Google), o banco e a
função no Supabase. As chaves vão **só** para os segredos do Supabase: não colar em conversa nem no GitHub.

Os nomes dos menus da Apple, do Firebase e do Supabase abaixo vêm de memória (os sites mudam; não foram
abertos para escrever este guia). Os nomes do código (pacote, segredos, arquivos) são exatos.

| O quê | Nome exato |
|---|---|
| App do Android (pacote) | `br.app.soneca` |
| App do iPhone (Bundle ID) | `br.app.soneca` |
| Extensão da tela de bloqueio | `br.app.soneca.mamada` (não muda nada nela) |
| Endereço da Apple (apns-topic) | `br.app.soneca.push-type.liveactivity` |
| Projeto do Supabase | `vrhgirpklyklhvzwdfiq` |
| Função | `sono-push` (`supabase/functions/sono-push/`: `index.ts` e `estado.js`) |
| SQL | `supabase/036_push_sono_na_tela_de_bloqueio.sql` |
| Segredos | `APNS_KEY_P8`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `FCM_SERVICE_ACCOUNT` |
| Arquivo do Firebase | `android/app/google-services.json` |

## 1. Apple Developer (fazer ANTES de juntar o PR ao `main`)

**Atenção:** o app do iPhone agora pede a permissão de push (`aps-environment` = `production`, em
`ios/App/App/App.entitlements`). Sem os passos 1 e 3 daqui, a compilação do iPhone no Codemagic **falha na
assinatura**, mesmo para publicar outra coisa.

1. developer.apple.com → Certificates, Identifiers & Profiles → **Identifiers** → `br.app.soneca` → marcar
   **Push Notifications** → Save. Não precisa criar certificado. Na extensão `br.app.soneca.mamada`, nada.
2. **Keys** → **+** → nome "Soneca Push" → marcar **Apple Push Notifications service (APNs)**. Se pedir o
   ambiente, **Production** (ou Sandbox & Production). Baixar o arquivo `.p8` (**só dá para baixar uma vez**;
   guardar em `_privado/`). Anotar o **Key ID** da chave e o **Team ID** da conta (em Membership; é o mesmo
   do segredo `APPLE_TEAM_ID` já cadastrado).
3. Mudar um identificador invalida o perfil de assinatura: **Profiles** → "Soneca App Store" → Edit → Save.
   Depois, no Codemagic (Code signing identities → iOS provisioning profiles → Fetch profiles), buscar de
   novo e guardar como `soneca_app_store`. O perfil da extensão (`soneca_mamada_app_store`) não muda.

## 2. Firebase (Android)

1. console.firebase.google.com → criar o projeto (pode ser dentro do projeto "soneca" que já existe no
   Google Cloud). O Google Analytics **não** é necessário: deixar desligado.
2. No projeto, **Adicionar app → Android**, com o pacote `br.app.soneca`. Não precisa de SHA-1 para o push.
3. Baixar o `google-services.json` e colocar em `android/app/google-services.json`, no `main` (pelo GitHub:
   abrir a pasta `android/app` → Add file → Upload files). Esse arquivo **não é segredo** (vai dentro do app);
   não confundir com o do passo 4.
4. Configurações do projeto → **Contas de serviço** → **Gerar nova chave privada**. Baixa um outro `.json`,
   esse sim **secreto**: guardar em `_privado/` e usar só no passo 4.2.
5. Conferir que a **Firebase Cloud Messaging API (V1)** está ativada (Configurações do projeto → Cloud
   Messaging).

## 3. Banco (Supabase)

SQL Editor → colar todo o `supabase/036_push_sono_na_tela_de_bloqueio.sql` → Run. Ele ativa a extensão
`pg_net`, cria as tabelas `push_devices` e `push_jobs`, três funções e o gatilho em `entries`. No fim do
arquivo estão as consultas para conferir.

## 4. Função e segredos (Supabase)

1. **Publicar a função** `sono-push`, com **Verify JWT desligado** (quem chama é o banco, sem login; cada
   chamada leva um número de uso único). Pelo painel: Edge Functions → Deploy a new function → Via Editor →
   nome `sono-push` → colar o `index.ts`, criar o segundo arquivo `estado.js` e colar → desligar "Verify JWT
   with legacy secret" → Deploy. Ou, com a ferramenta do Supabase:

   ```powershell
   npx supabase functions deploy sono-push --no-verify-jwt --project-ref vrhgirpklyklhvzwdfiq
   ```

2. Edge Functions → **Secrets**:

   | Nome | Valor |
   |---|---|
   | `APNS_KEY_P8` | o arquivo `.p8` inteiro, com as linhas BEGIN e END |
   | `APNS_KEY_ID` | o Key ID da chave "Soneca Push" |
   | `APNS_TEAM_ID` | o Team ID da conta da Apple |
   | `FCM_SERVICE_ACCOUNT` | o `.json` da conta de serviço (passo 2.4) inteiro |

   `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` o Supabase já entrega sozinho. Sem os segredos de um
   sistema, só aquele fica sem push.

## 5. Codemagic

- Não há arquivo nem variável nova no Codemagic, e o `codemagic.yaml` não mudou.
- **iPhone:** só o perfil buscado de novo (passo 1.3). O entitlement já está no código.
- **Android:** o `google-services.json` vem do repositório (passo 2.3). **Sem ele, o app compila
  normalmente, mas o Android não recebe push** e nada avisa disso.

Ordem sugerida: 1 → 2 → 3 → 4 → juntar o PR → compilar os dois apps.

## 6. Antes de publicar nas lojas

O endereço de push do aparelho é um dado novo guardado no servidor. Revisar a Política de Privacidade, a
"App Privacy" da Apple e a "Segurança dos dados" do Google (identificador do aparelho, para o funcionamento
do app). Nenhum texto foi mudado neste PR: texto precisa de aprovação.

## 7. Teste em dois celulares da mesma família

Nos dois: instalar a compilação nova, abrir o Soneca uma vez, chave **Sono** ligada no Perfil (no Android,
com as notificações permitidas).

1. No celular A, **Começar a ninar**. No B, com o Soneca fechado, o cartão "Ninando" aparece.
2. No A, **Dormiu**. No B, o cartão passa para "Dormindo", sem duplicar.
3. No B, tocar **Acordou** no cartão (que chegou por push). No A, o cartão some.
4. Repetir invertendo A e B, e com um iPhone e um Android se houver.
5. Desligar a chave **Sono** no B: nada mais chega nele. Religar: volta.
6. Desconectar no B: nada mais chega.

Se nada chegar: no SQL Editor, as duas contagens do fim do `036` (aparelhos com endereço; respostas 200 ao
banco); depois, Edge Functions → `sono-push` → Logs (aparecem só o código e o motivo da recusa).

## Limites conhecidos

- **Nada disto foi compilado nem testado em aparelho** (Swift, Java, SQL e a função no Supabase).
- O push só chega a quem abriu o app novo ao menos uma vez, e vai para a família que está aberta naquele
  celular (quem está em duas famílias recebe a da última aberta). Um cartão por vez, como antes.
- iPhone: abrir o cartão de longe pede **iOS 17.2** ou mais novo. Entre 17.0 e 17.1, só muda ou fecha um
  cartão que o próprio app abriu.
- A Apple exige um aviso quando o cartão é aberto por push: vai sem som, "Soneca" e "Dormindo" ou "Ninando".
- Depois de abrir um cartão por push, o iPhone acorda o app por alguns segundos para informar o endereço dele.
  Se isso falhar (app encerrado à força, sem rede), a mudança seguinte pode abrir um segundo cartão, ou o
  "Acordou" de outro celular não fechar o primeiro; abrir o Soneca acerta.
- O iPhone limita quantos cartões podem ser abertos por push em pouco tempo e encerra cada um depois de
  8 horas.
- Android com economia de bateria agressiva ou app com "Forçar parada" pode atrasar ou não receber.
