# Versões da Política de Privacidade e dos Termos de Uso

A Política e os Termos andam juntos: uma versão vale para os dois, e é o `TERMS_VERSION` do `app.js`
(com a data em `TERMS_SINCE`). O aceite de cada pessoa fica em `consents`, com a versão.

| Versão | Em vigor | Revisão do advogado | Aceite de novo? |
|---|---|---|---|
| 1.9 | desde 29/12/2026 | pendente | Sim, pela tela "mudaram" |
| 1.8 | não chegou a vigorar | 21/12/2026, texto aprovado | Sim, pela tela "mudaram" |
| 1.7 | 15/12/2026 a 28/12/2026 | pendente | Sim, pela tela "mudaram" |
| 1.6 | 09/12/2026 a 14/12/2026 | pendente | Sim, pela tela "mudaram" |
| 1.5 | só em 09/12/2026 | pendente | Sim, pela tela "mudaram" |
| 1.4 | 02/12/2026 a 08/12/2026 | pendente | Sim, pela tela "mudaram" |
| 1.3 | 13/10/2026 a 01/12/2026 | pendente | Sim, pela tela "mudaram" |
| 1.2 | 10/10/2026 a 12/10/2026 | pendente | Sim, pela tela "mudaram" |
| 1.1 | só em 10/10/2026 | pendente | Sim, pela tela "mudaram" |
| 1.0 | 06/10/2026 a 09/10/2026 | 07/10/2026, sem mudanças | Primeira versão |

## 1.9 (29/12/2026): vacinas

Arquivos: `termos/index.html` e `privacidade/index.html`. A 1.8 ficou em `termos/1.8.html` e `privacidade/1.8.html`.
Os Termos só mudam de número, para andar junto com a Política. Item 28.

- **Política, seção 3 (tabela):** linha nova para as vacinas marcadas (dado sensível; consentimento específico e em
  destaque, art. 11, I, e art. 14, § 1º).
- **Política, seção 4:** "vacinas" entra na lista do que fica fora da divulgação anônima.
- **Política, seção 10 (tabela):** "Um registro, vacina marcada, peso, marco ou dúvida".
- **Texto:** aprovado pelo Patrick em 28/12; advogado ainda não revisou.
- **Prazo:** precisa estar no ar antes de a 1.0.8 chegar às lojas.
- **App:** `TERMS_VERSION` 1.9; a tela "mudaram" pede o aceite.
- **Assinatura (item 169):** ao preencher `termos_novos_versao`, usar 1.8, não 1.9: quem aceitou a 1.8 já viu as
  regras novas e não é pioneira por isso. Conferido em 28/12: o campo está vazio.

## 1.8 (03/01/2027): assinatura e PHM GP

Arquivos: `termos/index.html` e `privacidade/index.html`. A 1.7 ficou em `termos/1.7.html` e
`privacidade/1.7.html`. Rascunho e perguntas ao advogado: `Termos da assinatura - proposta.md` (vault,
`02 Areas/Soneca/`). Item 169. Texto aprovado pelo Patrick e pelo advogado em 21/12/2026. Publicado antes da data: uma versão anterior entrou pelo PR #300 em 21/12, e o texto aprovado, em 22/12, por
decisão do Patrick. A seção 10 da Política promete cópias diárias por 7 dias: depende do Supabase Pro ligado.

- **Responsável:** PHM GP Serviços Médicos Ltda, CNPJ 30.550.881/0001-85, no lugar do Patrick pessoa física
  (Termos 1; Política 1). O Patrick segue como encarregado. Atendimento e privacidade: `patrick@soneca.app.br`.
- **Termos, seção 6:** 30 dias grátis com tudo; depois ficam mamada, sono, fralda, ordenha, o que já foi
  anotado, a aba Família (membros e dúvidas) e o Perfil; fecha o resto, inclusive o lembrete de remédio, e na
  aba Família ficam travados remédios, cuidados e relatório; R$ 14,90/mês ou R$ 99,90/ano por família; renovação, cancelamento e
  arrependimento. A "Data de corte" é 03/01/2027. Pioneira: família criada **até 02/01/2027**, grátis
  sem prazo para acabar, enquanto o Soneca existir. Saem os 7 dias, o "só ver", o aviso de 30 dias antes de cobrar e a exclusão em 6 meses.
- **Aviso às famílias atuais:** só um cartão no app, sem e-mail, sem falar da troca de responsável (Patrick,
  21/12). A compra abre depois, quando a assinatura chegar ao app.
- **Política, seção 3:** linha da assinatura (RevenueCat, data de criação da família) e eventos da tela de assinatura.
- **Política, seções 6, 9 e 10:** assinatura e o que a RevenueCat recebe (EUA, AWS); RevenueCat na lista de
  empresas; cópias diárias guardadas 7 dias (Supabase Pro); sai a regra de apagar 6 meses depois do fim da assinatura.
- **Política, seções 7 e 12:** o relatório em PDF passa a ser do acesso completo; a cópia dos dados por e-mail
  vale para todos.
- **Seção 9 da Política:** a frase das cláusulas-padrão deixa de dizer "da ANPD" (a RevenueCat oferece as da
  União Europeia; pergunta 4 ao advogado).
- **Prazo:** abaixo dos 30 dias de aviso da seção 9 dos Termos 1.7; pergunta 1 ao advogado.
- **App:** `TERMS_VERSION` 1.8 (`TERMS_SINCE` 03/01/2027); a tela "mudaram" pede o aceite.

## 1.7 (15/12/2026): divulgação anônima dos dados

Arquivos: `termos/index.html` e `privacidade/index.html`. A 1.6 ficou em `termos/1.6.html` e
`privacidade/1.6.html`.

- **Política, seção 3 (tabela):** linha nova para sono, fraldas e mamadeira, só com autorização (art. 11, I, e
  art. 14, § 1º).
- **Política, seções 4, 8, 10 e 12:** o que se calcula, o mínimo de 50 bebês, o que fica de fora, o que
  acontece ao retirar, e a retirada desmarcando a caixinha em Perfil → Privacidade.
- **Termos, seção 5:** parágrafo "Divulgação anônima dos dados".
- **App:** caixinha separada e desmarcada em "Quase pronto", na tela "mudaram" e no Perfil, só para quem criou
  a família. O app funciona igual sem ela.
- **Banco:** `supabase/042_divulgacao_anonima.sql` (tipos `stats` e `stats_off` em `consents`).
- **Prazo:** decisão do Patrick (10/12): vale em 15/12. Fica abaixo dos 30 dias de aviso prometidos na seção 9
  dos Termos, e o advogado ainda não revisou.
- **Nada é calculado nem publicado** por esta versão.
- **Acréscimo de 14/12, antes de entrar em vigor (itens 172 e 148):** na linha "Dias em que você abriu o app"
  da seção 3, a plataforma (iPhone ou Android) e se os avisos estão permitidos e ligados, para saber quantas
  famílias os recebem (legítimo interesse). Sem versão nova nem aceite de novo; quem aceitou a 1.7 antes do
  acréscimo não é perguntado outra vez.

- **Acréscimo de 14/12, antes de entrar em vigor (item 173):** linha nova na seção 3 para os passos no app
  (eventos de uso, desde a primeira abertura, com número aleatório do aparelho; legítimo interesse) e, na seção 10,
  o apagamento junto com a conta e depois de 12 meses. Sem versão nova nem aceite de novo. Texto aprovado pelo
  Patrick em 14/12; advogado ainda não revisou. Banco: `supabase/046_eventos_de_uso.sql`.

## 1.6 (09/12/2026): todos os membros convidam (item 05)

Arquivos: `termos/index.html` e `privacidade/index.html`. A 1.5 ficou em `termos/1.5.html` e
`privacidade/1.5.html`.

- **Termos, seção 4:** "Todo membro pode convidar. Só quem cria a família remove membros, apaga bebê e apaga a
  família"; no item "Convite", "Guardamos quem convidou e mostramos o nome a quem recebe."
- **Política, seção 5:** a mesma regra, e "Guardamos quem convidou, e o nome aparece para quem recebe."
- **Política, seção 3 (tabela):** "e quem convidou cada pessoa" na linha de família, membros e convites.
- **Banco:** `supabase/040_todos_convidam.sql` (coluna `invites.invited_by`).
- **Aceite:** tela "mudaram" no app. Frases aprovadas pelo Patrick em 09/12.

## 1.5 (09/12/2026): fotos da aba Meu bebê

Arquivos: `termos/index.html` e `privacidade/index.html`. A 1.4 ficou em `termos/1.4.html` e
`privacidade/1.4.html`.

- **Política, seção 3 (dados):** linha nova para fotos do bebê e dos momentos, com consentimento específico de
  um dos pais ou responsável (art. 14, § 1º); "perímetro cefálico" entra na linha de saúde.
- **Política, seções 4, 5 e 8:** fotos são sempre opcionais; ficam num espaço privado, sem o local onde foram
  tiradas, e só os membros da família as veem; não são usadas para análise, anúncio nem inteligência artificial,
  nem compartilhadas.
- **Política, seção 10:** apagar um momento ou uma foto, e apagar a conta (apaga as fotos das famílias que só a
  pessoa tem). Fotos somem na hora e não ficam em cópia de segurança: o Supabase diz que arquivo apagado pela API
  é removido para sempre e que as cópias do banco não incluem os arquivos do Storage (docs "Delete Objects" e
  "Database Backups"). A frase "Não guardamos cópias de segurança" segue verdadeira no plano Free; no Pro o banco
  passa a ter cópias de 7 dias (as fotos continuam fora delas), e a seção 10 muda nessa hora.
- **Termos, seção 5:** "enviar foto de criança pela qual você não é responsável" entra nas proibições.
- **Aceite:** tela "mudaram" no app, por dado novo de menor. Frases aprovadas pelo Patrick em 09/12.

## 1.4 (02/12/2026): tela de bloqueio, dias de abertura e Resend

Arquivos: `termos/index.html` e `privacidade/index.html`. A 1.3 ficou em `termos/1.3.html` e
`privacidade/1.3.html`.

- **Política, seção 3 (dados):** sexo, tipo de leite, hora de dormir, alimentação, tarefas, pomadas e
  comprimento; linhas novas para parentesco (opcional), dias em que o app foi aberto e endereço de
  notificação; frase nova sobre o que fica no celular.
- **Política, seções 5 e 10:** o sono na tela de bloqueio e quando os dados novos são apagados.
- **Política, seção 9 (empresas):** saem Google Fonts/jsDelivr e o envio do código pelo Gmail; entram
  Resend, Apple/Google Firebase (notificações) e Gmail (mensagens recebidas).
- **Termos, seção 2:** janela de sono e hora de dormir são estimativas; lembretes e tela de bloqueio podem
  falhar.
- **Termos, seção 9:** e-mail de vez em quando com pergunta sobre o uso, que dá para pedir para não receber.
- **Aceite:** decisão do Patrick (02/12): publicar as páginas já, sem esperar os 30 dias nem o advogado; o
  novo aceite chega aos celulares com a 1.0.6 (no navegador, assim que o site for publicado).

## 1.3 (13/10/2026): entrar com a Apple

Arquivos: `termos/index.html` e `privacidade/index.html`. A 1.2 ficou em `termos/1.2.html` e
`privacidade/1.2.html`. Os Termos só mudam de número, para andar junto com a Política.

- **Política, seção 3 (dados):** "se entrar com o Google, nome e foto da conta Google" passa a "se entrar
  com o Google ou com a Apple, o nome da conta (e a foto, no Google)"; a finalidade "entrar com código"
  passa a "entrar".
- **Política, seção 9 (empresas):** a linha "Google (se entrar com o Google)" passa a "Apple e Google (se
  entrar com eles)", com o cancelamento do acesso do Soneca na Apple quando a pessoa apaga a conta.
- **Política, seção 13:** o endereço das versões passa a ser `soneca.app.br/privacidade` (era
  `caderninho-bay.vercel.app`, com a promessa de levar ao domínio próprio, que agora existe).
- **Por quê:** o app do iPhone ganhou "Continuar com a Apple" (12/10). Mesmo tipo de parceiro de login que
  o Google, já na 1.0. Aprovado pelo Patrick em 13/10; falta mostrar ao advogado.

## 1.2 (10/10/2026): sem idade mínima, para a App Store dar 4+

Arquivos: `termos/index.html` e `privacidade/index.html`. A 1.1 ficou em `termos/1.1.html` e
`privacidade/1.1.html`. Só amplia quem pode usar, por isso vale já.

- **Por quê:** a Apple pede que a classificação etária combine com a idade mínima dos termos. Com
  "18 anos ou mais", o app teria de ser 18+. Decidido em 10/10: 4+ na loja e termos sem idade mínima.
- **Quem pode usar (Termos, seção 3; Política, seção 2):** quem cuida de um bebê (pais, responsáveis
  legais e quem eles convidam). Quem tem menos de 18 anos, como mãe ou pai adolescente, usa com
  autorização dos próprios pais ou responsável legal, que respondem pelo uso junto com a pessoa.
- **Dados de quem tem menos de 18 anos:** tratados no melhor interesse dela (art. 14 da LGPD), com a
  mesma proteção dos dados do bebê.
- **Caixinhas do aceite no app:** saiu "Tenho 18 anos ou mais". Primeiro acesso: "Li a Política de
  Privacidade e os Termos de Uso do Soneca. Se tenho menos de 18 anos, uso com autorização do meu
  responsável." Tela "mudaram": "Li os dois. Se tenho menos de 18 anos, uso com autorização do meu
  responsável."
- **Pontos em aberto, mantidos como estão (decisão de 10/10):** se a autorização basta para quem tem
  menos de 16 anos (que, pelo Código Civil, precisa ser representado, não só assistido) e o que o ECA
  Digital (Lei 15.211/2025) pede de um app que admite adolescentes. Nada a mais no app por enquanto.

## 1.1 (10/10/2026): grátis agora, assinatura depois

Arquivos: `termos/1.1.html` e `privacidade/1.1.html`. Só amplia direitos, por isso vale já, sem os
30 dias de aviso (Termos, seção 9).

- **Pagamento no futuro.** O Soneca é grátis hoje, sem assinatura nem cartão. A assinatura pelas lojas vem
  depois (Termos, seção 6, agora "Grátis agora, assinatura depois").
- **Aviso de 30 dias** no app e por e-mail antes de começar a cobrar, com o preço e as regras.
- **Famílias pioneiras grátis para sempre:** a família criada antes do início da cobrança continua grátis,
  sem prazo, com todos os membros, inclusive quem entrar depois por convite.
- **Preço fora do texto:** os R$ 9,90 saíram e passam a aparecer só no aviso e na loja.
- **Regras da assinatura só para famílias novas:** teste de 7 dias, renovação, cancelamento, arrependimento,
  mudança de preço e o modo só leitura depois dos 7 dias, como na 1.0.
- **Política:** a seção 6 diz que hoje é grátis e remete aos Termos; na seção 10, apagar 6 meses depois do
  fim da assinatura vale só para quem tiver assinatura.
- **Termos, seção 8:** "Se houver assinatura, apagar a conta não a cancela na loja".

## 1.0 (06/10/2026): primeira versão

Arquivos: `termos/1.0.html` e `privacidade/1.0.html` (texto guardado sem mudanças).

- Controlador e encarregado: Patrick, pessoa física.
- Dados do bebê e de saúde com consentimento específico, em destaque.
- Apagar a conta, a família passar para o membro mais antigo e sair da família sem deixar o nome.
- Guarda: registros de acesso por 6 meses, dados da assinatura por 5 anos, provas de aceite por até 5 anos.
- Assinatura de R$ 9,90 por mês para a família toda, com 7 dias grátis e modo só leitura depois.
- Sem cópias de segurança (Supabase Free).

## Para fazer uma versão nova

1. Copiar `termos/index.html` e `privacidade/index.html` para `<pasta>/<versão atual>.html`. Na cópia,
   trocar a linha da versão por "em vigor de X a Y. Substituída pela versão atual" e pôr no rodapé o link
   para a atual.
2. Mudar o texto, a versão e a data no topo de cada página e no `<meta name="description">`. Listar a
   versão antiga no rodapé.
3. Subir `TERMS_VERSION` e `TERMS_SINCE` no `app.js`.
4. Acrescentar a versão nesta tabela e uma seção com o que ela tem de específico.
5. Se a mudança tirar direitos, avisar 30 dias antes (Termos, seção 9) e pedir o aceite. Se só
   acrescentar direitos, pode valer já.
6. Mandar ao advogado e anotar a data da revisão aqui.

## Onde o aceite é registrado (onboarding v02, 18/11)

- **Termos (`terms`):** a frase do login, "Ao continuar, você aceita a Política de Privacidade e os Termos de
  Uso.", vale como o aceite. O toque em qualquer botão de entrar grava a marca `cad-login-aceite` no aparelho
  e, depois do login, o app grava `consents` (`terms`, versão `TERMS_VERSION`). Quem já tem conta e abre o app
  numa versão nova dos Termos continua vendo a tela de aceite ("A Política e os Termos mudaram").
- **Dados do bebê (`baby`):** a caixa de "Quase pronto" (ou do convite), como antes.
- As Boas-vindas não pedem mais o aceite. **Ao mudar a versão**, a frase do login não muda; só sobe `TERMS_VERSION`.
