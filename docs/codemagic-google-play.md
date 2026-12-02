# Android: envio automático para o Google Play

Depois deste passo a passo, cada compilação do workflow **Soneca Android (Play Store)** vai sozinha para a
faixa de **teste interno** do Google Play, já liberada (não como rascunho). Você atualiza o Soneca pela
loja no celular, sem baixar o `.aab`. O workflow continua começando só quando você clica em **Start new
build** no Codemagic.

A chave que você vai criar dá acesso ao seu app na Play. Ela vai **só** para o Codemagic: não colar em
conversa, no GitHub nem em e-mail.

Os nomes dos menus do Google Cloud, do Play Console e do Codemagic abaixo vêm de memória (os sites mudam;
não foram abertos para escrever este guia). Os nomes do app e do Codemagic são exatos.

| O quê | Nome exato |
|---|---|
| Pacote do app | `br.app.soneca` |
| Workflow | Soneca Android (Play Store) |
| Grupo de variáveis no Codemagic | `google_play` |
| Variável (secreta) | `GCLOUD_SERVICE_ACCOUNT_CREDENTIALS` |
| Faixa | teste interno |

## 1. Ligar a API no Google Cloud

1. Abra https://console.cloud.google.com e escolha o projeto do Firebase **soneca** no seletor do topo (pode
   ser outro projeto, qualquer um serve; o do Firebase já existe e evita mais um).
2. Menu **APIs e serviços → Biblioteca**, procure **Google Play Android Developer API** e clique em **Ativar**.

## 2. Criar a conta de serviço e baixar a chave

1. No mesmo projeto: **IAM e administrador → Contas de serviço → Criar conta de serviço**.
2. Nome: `codemagic-play`. Clique em **Criar e continuar**; **não** precisa dar papel nenhum aqui. **Concluído**.
3. Na lista, copie o **e-mail** da conta (termina em `.iam.gserviceaccount.com`); você usa no passo 3.
4. Clique na conta → aba **Chaves → Adicionar chave → Criar nova chave → JSON → Criar**. O arquivo `.json`
   baixa no computador. Se o Google disser que a criação de chaves está bloqueada pela política da
   organização, me avise antes de seguir.

## 3. Convidar a conta no Play Console

1. Abra https://play.google.com/console → **Usuários e permissões → Convidar novos usuários**.
2. Em e-mail, cole o e-mail da conta de serviço (passo 2.3).
3. Aba **Permissões do app → Adicionar app** → escolha o **Soneca**. Marque:
   - **Lançar versões em faixas de teste** (teste interno e fechado);
   - **Gerenciar versões de teste** (ou o nome parecido que a Play mostrar para versões em faixas de teste).
4. **Convidar usuário** e confirme. A permissão pode levar algumas horas para valer.

## 4. Colar a chave no Codemagic

1. No Codemagic: o app **caderninho** → **Environment variables** (ou, na conta pessoal, **Global variables
   and secrets**).
2. Crie um grupo com o nome exato `google_play`.
3. Dentro dele, adicione a variável de nome exato `GCLOUD_SERVICE_ACCOUNT_CREDENTIALS`. No valor, abra o
   arquivo `.json` baixado no bloco de notas, copie **tudo** e cole. Marque **Secure**. **Add**.
4. Apague o `.json` do computador (a cópia que vale agora está no Codemagic).

## 5. Testar

1. Clique em **Start new build** no workflow **Soneca Android (Play Store)**, no ramo `main`.
2. No fim, a etapa **Publishing → Google Play** deve ficar verde. Na Play Console, **Teste → Teste interno**
   mostra a versão nova liberada; no celular, atualize o Soneca pela loja.

## Se der erro

- **"The caller does not have permission" ou 403:** a conta ainda não tem permissão no app (passo 3) ou a
  permissão ainda não propagou; espere e tente de novo.
- **"Version code already used":** o número da versão já existe na Play. O workflow pega o último da Play e soma
  um; se a consulta falhar, ele usa o número da compilação do Codemagic, que pode estar abaixo. Me avise.
- **Grupo não encontrado:** o nome do grupo ou da variável está diferente do exato acima.
- **Testadores:** quem atualiza pela loja precisa estar na lista de testadores da faixa de teste interno (Play
  Console → Teste → Teste interno → Testadores) e ter aceito o convite.
