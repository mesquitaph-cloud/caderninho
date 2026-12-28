# Soneca

Antes chamado Soneca. Aplicativo para famílias registrarem a rotina dos seus bebês — mamadas, sono, fraldas, vômitos,
remédios — e reverem o dia numa linha do tempo compartilhada. Serve à organização da própria família; não
interpreta os registros nem sugere condutas.

## Pessoas e grupos

**Família**:
O grupo de pessoas que cuida de um ou mais bebês e compartilha os mesmos registros.
_Evite_: perfil, conta, grupo, casa

**Criador**:
O membro que criou a família. É o único que remove membros e apaga a família (qualquer membro convida); se o
criador sai, a família deixa de existir.
_Evite_: dono, administrador, admin

**Membro**:
Uma pessoa que pertence a uma família. Todo membro vê e edita todos os registros da família. Uma
pessoa pode ser membro de várias famílias.
_Evite_: usuário, participante, cuidador

**Nome de exibição**:
Como a pessoa aparece para as famílias de que participa, escolhido por ela no primeiro acesso.
_Evite_: apelido, username, e-mail

**Você é** (13/11; ampliado no item 75, 17/11):
O parentesco da pessoa com o bebê e a família, escolhido uma vez e guardado em `profiles.caregiver`: mãe,
pai, avó, avô, tia, tio, prima, primo, babá ou outro cuidador. Nas boas-vindas, ao lado do nome, aparecem
Pai · Mãe · Avó · Outros ("Outros" abre o resto); no Perfil, a lista completa fica à vista. Para avó, avô,
tia, tio, prima e primo vem "De que lado da família?" (Lado da mãe ou Lado do pai), guardado à parte em
`profiles.family_side`; o lado vale por pessoa, não por bebê. Opcional ("Pode pular. Muda depois.") e de
cada pessoa (quem entra por convite responde por si), não da família. É o mesmo campo no Perfil › Sobre você
e em Time & Tarefas › Nossa família › Membros (toque em "Você"); nessa lista os outros membros aparecem com o
parentesco ("Avó, lado da mãe") e só cada um muda o próprio. Ao trocar para um parentesco sem lado, o app
manda o lado vazio junto (o banco recusa a combinação errada).
_Evite_: papel, tipo de usuário, relação

**Onboarding** (13/11; v02 em 18/11, itens 78 a 80):
As telas de quem acabou de entrar, uma pergunta por tela: Boas-vindas ("Começar", "Tenho um convite", "Já tenho conta" ou "Pular"), sobre o
bebê, como mama, o que vai na mamadeira, outros alimentos, **Quem fez o Soneca**, o gancho do sono, "acordada
ou dormindo agora?", a janela de sono (ou "está dormindo"), o **login** e **Quase pronto** (nome, "Você é",
nome da família e o aceite dos dados do bebê). O login vem no fim: até "Criar família" nada é gravado no
banco e não existe conta anônima. A idade só decide quais perguntas aparecem, nunca o que a família deve fazer.
_Evite_: cadastro, tutorial, configuração inicial

**Pular** (27/12, item 234):
"Pular" nas Boas-vindas leva direto ao login, sem as perguntas. Quem entra sem família vai a "Quase pronto"
(sem bebê, cadastrado depois no app), com "Tenho um convite" no alto. É diferente do "Pular" das telas de
sono, que só deixa a pergunta do sono sem resposta.

**Respostas guardadas** (18/11):
As respostas do onboarding antes de "Criar família": ficam só no aparelho (chave `cad-onb`), por etapa, e
sobrevivem a fechar o app e ao login do Google/Apple, que sai da página. Quem já tem família as descarta.
_Evite_: rascunho, cadastro parcial

**Quem fez o Soneca** (18/11):
Tela do onboarding, só para quem começa por "Começar": o Dr. Patrick Harris (médico de família, CRM-SP 192.379 ·
RQE 92.300) e como a janela de sono é calculada (a idade; depois, o próprio bebê). Não aparece para convite
nem para "Já tenho conta".
_Evite_: sobre nós, apresentação

**Convite**:
Link que o criador gera para uma única pessoa entrar na família; vale 7 dias ou até ser usado.
_Evite_: compartilhamento, acesso

**Indicação**:
Mensagem com o link do Soneca que qualquer membro manda para outra família começar a sua. Não
dá acesso a nenhuma família: quem abre cria a própria.
_Evite_: convite (convite é para entrar numa família), compartilhamento

**Bebê**:
Uma criança acompanhada por uma família. Uma família pode ter mais de um bebê; cada registro é de
um único bebê.
_Evite_: filho, criança, paciente

**Jeito de alimentar** (13/11):
Do bebê, respondido no onboarding: como mama (no peito, na mamadeira ou nos dois), o que vai na mamadeira
(leite materno, fórmula ou os dois) e, com 6 meses ou mais, se já come outros alimentos. Muda os botões da
tela inicial (na mamadeira, sem Ordenha; "Já come", com Comida) e como a Mamada abre. Nenhum registro some.
_Evite_: tipo de aleitamento, dieta, perfil alimentar

**Aceite**:
A confirmação, guardada no banco com a data e a versão, de que a pessoa leu a Política de Privacidade
e os Termos de Uso; de que é pai, mãe ou responsável pelo bebê (quem cria a família ou adiciona um
bebê); ou de que vai usar os dados só para cuidar do bebê (quem entra por convite).
_Evite_: consentimento (no texto que a pessoa vê, é "autorizo"), concordância, termo

## Registros

**Registro**:
Uma anotação de algo que aconteceu com um bebê num horário: uma mamada, uma ordenha, um dormiu,
um acordou, uma troca de fralda, um vômito, um sintoma, um cuidado (massagem, banho, lavagem nasal,
tummy time, banho de sol ou outro),
um remédio dado ou outro fato anotado à mão.
_Evite_: evento, entrada, log, anotação

**Autor**:
O membro que anotou o registro. Quando ele sai da família, é removido ou apaga a conta, o registro fica
na família sem autor.
_Evite_: responsável, criador (criador é da família, não do registro)

**Quem fez**:
O membro que fez o que foi anotado, quando não é o autor ("por Carol, anotado por Pedro"). Opcional e
sem ninguém marcado de saída; vazio, conta o autor. Só na mamadeira, no dormiu, na fralda, nos cuidados
e no remédio (no remédio, "Quem deu"). Não têm: peito e ordenha (só quem amamenta faz), o acordou, o
dormiu marcado como "pegou no sono sozinha", sintomas, vômito e Outro. Só membros da família; quem sai
deixa de aparecer, como o autor.
_Evite_: responsável, executor

**Mamada**:
Registro de alimentação, feita no peito ou na mamadeira; na mamadeira, com a quantidade em ml. No
peito, pode dizer qual peito e quantos minutos em cada um; nada disso é obrigatório. Os atalhos de ml da
mamadeira vão de 30 em 30, a partir de um valor que sobe com o mês de vida.
_Evite_: refeição, alimentação, "comeu"

**Peito**:
Qual peito, na mamada no peito e na ordenha: o esquerdo, o direito ou os dois.
_Evite_: lado, mama, seio

**Ordenha**:
Registro do leite tirado do peito, com bomba ou à mão: a quantidade em ml e, se quiser, qual peito.
Não é mamada: conta o leite que saiu, não o que o bebê tomou.
_Evite_: extração, bombeamento, coleta

**Dormiu / Acordou**:
Os dois registros que marcam o início e o fim de um sono. O sono em si não é registrado: é o
intervalo entre um dormiu e o acordou seguinte.
_Evite_: soneca (como registro), cochilo

**Pegou no sono sozinha**:
Marca opcional no dormiu: o bebê adormeceu sem colo, sem ninar e sem peito ("sozinho" para menino;
"por conta própria" sem menina ou menino no cadastro). Esse sono não tem quem fez nem tempo no colo,
nem no acordou que o fecha. No resumo, conta quantas vezes foi marcado, sem "de tantos sonos": um sono
sem a marca pode ter sido sozinho também.
_Evite_: dormiu sozinha (parece onde dormiu), autoacalmar, treinamento do sono

**Ninar** (29/11, item 121):
O tempo do começo da ninada até o bebê dormir (**Dormiu**) ou até a família desistir (**Parar**). Não entra
no total de sono. Com o bebê dormindo, começar a ninar grava o **Acordou**.
_Evite_: embalar, pôr para dormir (como nome do registro)

**Fralda**:
Registro de uma troca de fralda, com xixi, cocô ou os dois. Com cocô, pode dizer o tamanho (pequeno,
médio, grande, Cocolossal) e marcar o alerta marrom.
_Evite_: troca, evacuação, diurese

**Alerta marrom**:
Na fralda com cocô, a marca de que vazou da fralda. É um dos poucos toques de humor do Soneca,
com a mensagem de salvo do Cocolossal e os títulos da divisão de tarefas; não avalia o bebê.
_Evite_: vazamento, acidente

**Vômito**:
Registro de um vômito. Anota-se pelo botão Sintomas, mas continua sendo o registro de vômito.
_Evite_: golfada, regurgitação

**Sintoma**:
Registro do botão Sintomas: febre (com a temperatura, se quiser), cólica ou choro inconsolável (com
quanto tempo durou, se quiser), diarreia, muco nas fezes, tosse, assadura, urticária, reação à vacina,
incômodo dos dentes ou outro, com o
que aconteceu escrito. O Soneca só anota; não avalia nem orienta. Fica fora do resumo para mandar.
_Evite_: doença, diagnóstico, mal-estar, intercorrência

**Tarefa** (antes "cuidado", até 08/11):
O que a família escolhe no botão Tarefas: massagem, banho, lavagem nasal, tummy time, banho de sol,
arroto, pomada ou outra tarefa. Anotada avulsa ("Anotar uma tarefa avulsa") tem o horário e uma
observação, se quiser. A avulsa é um registro à parte: não dá baixa em horário da rotina nem conta nas
"vezes por dia". Tummy time e banho de sol podem ter quantos minutos duraram; no arroto, marca-se
"Pôs para arrotar", "Arrotou" ou os dois, sem tempo; na pomada, quais foram passadas; na outra tarefa, o
que foi feito é escrito à mão e é obrigatório.
_Evite_: cuidado (nome antigo), atividade, procedimento, atalho

**Rotina** (09/11):
As tarefas que a família programa para o bebê, cada uma com o seu "quando": todo dia (com horário, ou tantas
vezes por dia), quando precisar ou, só na pomada, na troca de fralda. A de horário fixo aparece em "Hora da tarefa", no alto do Diário,
na hora marcada. "Tirar da rotina" não apaga o que já foi anotado.
_Evite_: agenda, lembrete (o lembrete é outra coisa: o aviso para anotar)

**Pomada para assadura**:
A tarefa das pomadas que a família usa (cada uma pelo nome, como o remédio). Marcada na Fralda, fica ligada
àquela troca e aparece no histórico logo abaixo dela, com o mesmo horário.
_Evite_: creme, medicamento

**Tummy time**:
O tempo do bebê de bruços, acordado. Fica com o nome em inglês, como as famílias falam.
_Evite_: barriguinha, bruços (como nome do registro)

**Últimos 3 dias**:
O que aparece ao tocar na listinha no alto de um botão de registro: hoje, ontem e anteontem daquele
registro, do mais recente para o mais antigo. Tocar no resto do botão anota.
_Evite_: histórico completo, relatório

**Outros**:
Registro de texto livre para o que não cabe nas demais categorias.
_Evite_: nota, observação (observação é o comentário opcional dentro de qualquer registro)

**Comida** (13/11):
O botão para bebês que já comem outros alimentos (papinha, frutas, refeições). Por enquanto só abre o aviso
"Em construção"; o registro vem numa próxima versão.
_Evite_: papinha (como nome do botão), refeição, introdução alimentar

**Janela de sono** (13/11):
Com o bebê acordado, no cartão do bebê: há quanto tempo está acordado e, até 12 meses, a faixa de tempo
acordado da idade (Cleveland Clinic), em duração e nunca em hora no relógio. As frases dizem que o bebê
"pode estar" com sono; não mandam pôr para dormir. De 12 meses em diante e sem nascimento, só o contador.
Some com o bebê dormindo. Perto da noite, no lugar da faixa vai a frase de que uma soneca agora pode
atrapalhar o sono da noite (sempre que faltam 2h ou menos; só antes de a noite começar); dormindo perto da noite, a frase vai na faixa
"Dormindo há". **Aviso da janela**: um por soneca no celular de quem pediu, 15 min antes do
começo da faixa, só entre 6h e 18h. Só aparece com **Acompanhar o sono** ligado na família.
**A janela vale a semana** (29/11, item 119): é revista no dia da semana em que o bebê nasceu; a primeira
do próprio bebê entra no dia seguinte ao 5º dia anotado. **Aviso de janela nova**: popup quando ela muda,
sem chave própria. **Soneca da manhã mais longa** (item 163): frase no mesmo popup, uma vez por bebê em cada
celular; não muda a janela.
_Evite_: hora de dormir, hora ideal, previsão, sono atrasado, passou do ponto

**Noite do bebê** (13/11, item 65):
O período que a família escolhe como noite de cada bebê: começo (16h a 23h) e fim (4h a 9h), de hora em
hora; padrão **18h às 6h**. Do começo em diante, todo sono é sono da noite; um sono que começa antes e
passa do começo conta inteiro como noite. Os outros, entre o fim de uma noite e o começo da outra, são
**sonecas**. Muda nas abas Bebê (seção Noite) e Família (seção Sono), "Noite de Marina"; sem nome, "Noite
do bebê". Vale para todos da família, **a partir do dia em que muda**: os dias de antes ficam como
estavam, e os dias de antes do item 65 seguem a regra antiga (18h às 6h, com a hora de dormir no primeiro
sono de mais de 3 h). Recalcular o histórico fica para depois. O relatório do pediatra ainda usa a regra
fixa, e o aviso da janela de sono continua só entre 6h e 18h.
_Evite_: hora ideal de dormir, horário certo, rotina recomendada

**Acompanhar o sono** (13/11, item 65):
O interruptor da família toda (aba Time & Tarefas, Nossa família › Sono; no onboarding v02 não há mais pergunta
própria: fica ligado). Liga e desliga só a **janela de sono**: a faixa no cartão do bebê e o aviso no
celular (que também depende do Sim de cada pessoa). Desligado, a noite do bebê continua à vista, editável
e usada em Tendências e nos resumos. Ligado por padrão.
_Evite_: ajuda com o sono, otimizar o sono, treinar o sono

**Botões da tela inicial**:
Os botões de registro, três por linha, no Diário. Mamada, Sono e Fralda aparecem sempre, e Outros
também. Os outros (Remédio, Sintomas, Ordenha, Massagem, Banho, Lavagem nasal) a família antes ligava ou
desliga: desde 07/11 todos os registros aparecem para todas as famílias, e não há mais o que configurar.
_Evite_: atalhos, menu, configurações

**Linha do tempo**:
Os registros de um bebê num dia, do mais recente para o mais antigo.
_Evite_: histórico, feed

**Como foi o dia**:
No alto da linha do tempo, o dia aberto numa linha só, de 0h a 24h, com as mesmas marcas do painel da
semana e um losango para os sintomas. O cartão tem só o gráfico, sem esse título na tela; um toque abre
a legenda. Os totais de hoje (ml da mamadeira, sono e xixi e cocô das fraldas) ficam na faixa do alto.
_Evite_: resumo (resumo é o do mês e o para mandar), gráfico do dia

## Remédios

**Remédio**:
O que a família programa para dar a um bebê: o nome, quanto dar (se quiser) e quando — em horários
fixos, de tantas em tantas horas ou só quando precisar — por alguns dias ou sem data para acabar. O
Soneca só lembra o que a família programou; não sugere remédio, dose nem horário. Parar um
remédio tira ele da lista e das doses, mas não apaga os registros.
_Evite_: medicamento, medicação, receita, prescrição

**Dose**:
Cada horário em que um remédio programado deve ser dado. Uma hora antes, a dose aparece na tela
inicial com a caixinha e o botão Pular, e fica em destaque até alguém marcar que deu ou pular;
marcada ou pulada, sai da tela inicial. "Marcar agora", na lista, marca a dose atrasada ou adianta a
próxima. Cada dose só pode ser marcada uma vez: quem marca depois vê quem marcou antes.
_Evite_: tomada, aplicação

**Dose avulsa**:
Um remédio dado fora do programado, anotado por "Anotar dose avulsa": de um remédio cadastrado ou de um nome
digitado. Não marca nem gasta nenhuma dose programada.
_Evite_: dose extra, dose manual

**Intervalo**:
No remédio de só quando precisar, o tempo entre uma vez e outra que a família programou (por
exemplo, de 6 em 6 horas). O app mostra a partir de que horas pode dar de novo e pede confirmação
antes disso.
_Evite_: intervalo mínimo, limite, dose máxima

**Registro de remédio**:
O registro de que uma dose foi dada ou pulada, ou de que um remédio de só quando precisar foi dado,
com quem marcou e a que horas. Guarda o nome e a quantidade daquele momento.
_Evite_: administração, aplicação

**Remédios e horários**:
A tela onde a família programa os remédios de um bebê e vê as doses de hoje, cada uma com caixinha.
Abre pelo botão Remédio, por "Ver todas", no cartão de remédios da tela inicial (que mostra só as
doses a uma hora do horário ou atrasadas sem marcar), e pela linha Remédios, em Time & Tarefas › Rotina.
_Evite_: farmácia, receituário

## Abas

**Barra de baixo**:
As quatro abas do app, sempre à mostra, nesta ordem: Tendências, Diário, Família e Perfil (desde o item 75,
17/11, não há mais a aba do bebê). O app abre no Diário.
_Evite_: menu, navegação, rodapé

**Diário** (antes "Hoje", até 13/11):
A aba dos registros do dia a dia, no centro da barra de baixo e a que abre com o app: os botões da
tela inicial, o cartão de remédios, a linha do tempo, o painel da semana e o resumo do mês (Dia | Semana
| Mês). No alto, o nome e a idade do bebê levam à aba Time & Tarefas.
_Evite_: home, início, painel, Hoje (nome antigo; "Hoje" continua sendo o dia de hoje)

**Tendências** (13/11):
A 1ª aba da barra de baixo, com o ícone de barras: como cada registro muda de um período para outro.
Dia | Semana | Mês, no Diário, mostram um período fechado; Tendências põe os períodos lado a lado, **dia
a dia** (14 dias) ou **semana a semana** (12 semanas, cada uma com os 7 dias que terminam ontem, como
no painel da semana), com as setas para voltar no tempo. Hoje não entra na conta. Na guia Sono, nesta
ordem: o sono por dia (barras empilhadas, a noite embaixo e o dia em cima), os despertares à noite, a
noite (da hora de dormir até a de acordar), o maior sono seguido e as sonecas. Noite e sonecas seguem a
**noite do bebê** escolhida pela família (item 65). A **barra mais clara** é
um dia com poucos registros ou uma semana com menos de 4 dias anotados; nos cartões da noite, uma noite
que não foi anotada do começo ao fim. Um número baixo nunca deixa a barra clara. O cartão dos despertares
não tem barra clara (19/12): só a noite de hoje fica fora da média dele, e mostra também o **tempo
acordado** (do acordou ao próximo dormiu). Só junta o que foi
anotado; não compara com outros bebês nem diz o que é normal. "Estatísticas" também serve.
_Evite_: normal, meta, desempenho, evolução do bebê, gráfico de crescimento (esse é o da guia Peso)

**Guias**:
Os botões no alto de Tendências que separam um assunto do outro: Sono, Mamadas, Fraldas, Ordenha (só
com o botão Ordenha ligado) e Peso. A tela abre em Sono. Por enquanto, só Sono e Peso têm conteúdo; as
outras mostram "Em construção", com a capivara de capacete de obra.
_Evite_: abas (aba é a da barra de baixo), filtros, categorias

**Guia Peso** (item 75, etapa 3; em Tendências):
O peso e o comprimento do bebê: o gráfico (Peso ou Comprimento) com os pontos que a família anotou, sobre as
curvas da OMS (percentis 3, 15, 50, 85 e 97) quando há nascimento e menina ou menino, com zoom; o botão
Anotar peso (a folha de anotar, com peso, comprimento ou os dois) e a lista Pesos anotados, onde tocar numa
linha edita ou apaga. As curvas só mostram a linha e o ponto: o app não diz se o bebê está acima ou abaixo
de nada.
_Evite_: normal, abaixo ou acima da curva, aba Peso (aba é a da barra de baixo)

**Aba Time & Tarefas** (item 75, 17/11; chamava-se Família até o item 235; antes eram duas abas, a do bebê e a Família):
Tudo o que é do bebê e da família aberta, numa aba só, nesta ordem. No alto, o nome e a idade do bebê (com
dois bebês, a escolha fica aqui), os três números (último peso, remédios, marcos) e a fileira de atalhos
que fica presa enquanto a tela rola: Rotina, Dados do bebê, Família. **Rotina de [nome]**: as linhas
Remédios, Tarefas, Marcos e Relatório e dúvidas, cada uma abrindo a sua tela (Tarefas é a mesma de
programar e tirar da rotina). **Dados de [nome]**: nome, nascimento, menina ou menino e a noite do bebê.
**Nossa família**: o nome da família (só o criador muda), os membros (cada um com o parentesco; "Você" abre o editor) e o convite, os bebês, adicionar bebê
e o interruptor Acompanhar o sono. No fim, sair da família ou apagá-la. O peso e o comprimento não ficam
aqui (etapa 3 do item 75): moram em Tendências › Peso, e o número "último peso" do alto leva até lá. Só
guarda o que a família anota; não avalia o bebê nem o compara com a idade de outros bebês. Tocar no nome ou na foto do bebê no Diário leva até
aqui.
_Evite_: configurações, grupo, perfil do bebê, ficha, prontuário, tela do bebê, aba do bebê (não existe mais)

**Perfil**:
A aba do que é só da pessoa (item 75, etapa 4), nesta ordem: **Sobre você** (o nome e o "Você é" com a
lista completa e o lado; a linha "Aparece para a família como: Avó, lado da mãe"), **Notificações neste
celular** (ver abaixo), **Aparência**, **Minhas famílias** (abrir outra ou criar
uma nova), **Ajuda** (sugestões e problemas, avaliar, indicar o Soneca), **Privacidade** (Política,
Termos, cópia dos dados e "Contatar administração") e **Conta** (desconectar deste celular, apagar minha
conta).
_Evite_: conta (como nome da aba), configurações, você

**Notificações neste celular** (item 63 no item 75, 17/11):
O bloco do Perfil, só no app, que decide quais avisos chegam **neste celular**. Um botão central, "Todas as
notificações", e um interruptor por aviso: Janela de sono, Remédios, Tarefas e "Me lembrar de registrar" (o
aviso de 3 horas sem registro). Tudo vale só para quem usa o celular; os outros membros não mudam. Com o
central desligado nenhum aviso chega, e ao ligar de novo cada aviso volta como estava (o central tem a sua
chave, `cad-avisos`, e não mexe nas dos avisos). Remédios e Tarefas, que são guardados por bebê, aqui valem
para todos os bebês da família. Se o iPhone ou o Android bloquear as notificações do Soneca, o toque leva
aos ajustes do celular. O **número no ícone** do app (as doses e tarefas de hoje que passaram da hora) não tem
interruptor próprio: segue "Todas as notificações" e a permissão, e quem o esconde é o celular. O aviso de remédio ou de tarefa é oferecido numa pergunta ao salvar um item
com horário com o aviso desligado.
_Evite_: configurações, alertas (no texto da tela: avisos), push

**Aparência**:
Claro, escuro ou do celular, em Perfil. "Do celular" segue o modo noturno do aparelho. Vale só no
celular onde foi escolhida.
_Evite_: tema, modo noturno (como nome da escolha)

## Peso, comprimento e marcos

**Medida**:
O peso, o comprimento ou os dois, anotados pela família num dia (da consulta, da farmácia, da balança
de casa), com uma observação opcional de onde mediu. O dia pode ser outro que não hoje. O último peso
vai no alto da tela. Não é registro: não entra na linha do tempo nem no painel da semana.
_Evite_: pesagem (como nome do dado), antropometria

**Curvas da OMS**:
As linhas dos percentis 3, 15, 50, 85 e 97 de peso e de comprimento para a idade, dos padrões da OMS
adotados pela SBP na Caderneta da Criança. O gráfico mostra as medidas sobre elas quando o bebê tem
nascimento e menina ou menino anotados. O Soneca não diz se o bebê está acima ou abaixo de nada; quem
avalia o crescimento é o pediatra.
_Evite_: normal, abaixo do esperado, atraso, ideal

**Menina ou menino**:
Opcional no cadastro do bebê; serve só para escolher a curva da OMS, que é diferente para cada um.
_Evite_: gênero, sexo (na tela)

**Marco**:
Uma primeira vez do bebê, com o dia em que aconteceu: sorriu, rolou, primeiro dente. O nome é livre;
o app sugere alguns, sem idade esperada, e mostra a idade do bebê naquele dia.
_Evite_: marco esperado, atraso, desenvolvimento normal

## Consulta com o pediatra

**Relatório para pediatra**:
A folha que a família leva à consulta, emitida pelo botão "Emitir relatório para pediatra", em Time & Tarefas ›
Rotina › Relatório e dúvidas. Junta o peso (em gráfico) e os marcos desde o nascimento e, do período escolhido (7, 14 ou 30
dias, ou desde o último peso de consulta), a média por dia da rotina, os dias lado a lado, os
sintomas e vômitos, as doses de remédio e as dúvidas que faltam perguntar. Sai em PDF pelo imprimir
do celular ou em texto para copiar. É sempre clara, mesmo com o app no escuro. Só junta o que foi
registrado; não avalia o bebê nem compara com outros bebês.
_Evite_: laudo, prontuário, ficha, exame (e "relatório" para o painel da semana e os resumos)

**Dúvida**:
O que a família quer perguntar na próxima consulta, anotado em Time & Tarefas › Rotina › Relatório e dúvidas quando lembra. Não mostra
quem anotou. Enquanto ninguém marca que perguntou, vai no relatório para pediatra.
_Evite_: pergunta médica, consulta online, orientação

**Perguntei**:
A marca, no círculo da dúvida, de que ela foi perguntada na consulta, com o dia. Tira a dúvida da
lista e do relatório; dá para desmarcar.
_Evite_: respondida, resolvida

**Respostas do pediatra**:
As dúvidas já perguntadas, da mais recente para a mais antiga, para consultar depois. Cada uma pode
guardar, se a família quiser, o que o pediatra disse, com as palavras da família. O Soneca só
guarda; não confere nem sugere resposta.
_Evite_: orientação médica, recomendação, conduta

## Ver os registros

**Painel da semana**:
Os 7 dias que terminam no dia escolhido, lado a lado: como foram os dias de 0h a 24h, a média por
dia, uma barra por dia e os maiores intervalos. Só junta o que foi registrado; não avalia nem compara
com outros bebês.
_Evite_: relatório, análise, desempenho

**Média por dia**:
O total de um tipo de registro dividido pelos dias que já terminaram e têm algum registro. Hoje não
entra, e dia sem nada anotado também não: dia sem registro não é dia sem mamada.
_Evite_: normal, esperado, meta

**Maior intervalo entre cocôs**:
O maior tempo entre duas fraldas com cocô, contado no dia da fralda que o encerrou. Só junta o que foi
registrado: fralda que não foi anotada não conta.
_Evite_: prisão de ventre, intestino preso, constipação

**Maior sono seguido**:
O sono mais longo entre um dormiu e o acordou seguinte, contado no dia em que começou. Sono de dia e
de noite contam juntos.
_Evite_: noite inteira, soneca

**Os maiores sonos e o que veio antes**:
Os 3 sonos mais longos dos 7 dias do painel, cada um com a última mamada e o último cocô registrados
antes de dormir. Só põe lado a lado; não diz o que fez o bebê dormir mais.
_Evite_: causa, relação, correlação, análise do sono

**Como foram as noites**:
O cartão no fim da aba Mês que compara as noites com 6 h seguidas ou mais com as de menos, contando em
quantas noites algo aconteceu antes de dormir, e resume os despertares do mês (tempo médio até voltar a
dormir, em quantos mamou, em quantos teve sintoma anotado e qual, em quantas noites houve despertar e a
média só nessas noites). No fim, **as noites com mais despertares e o que veio antes**: as 3 do mês, com
a hora de dormir, a última mamada e o último cocô, como em "Os maiores sonos e o que veio antes". Cortes fixos; só põe lado a lado. **Hora de dormir**: o primeiro sono da **noite do bebê**; nos dias de antes
do item 65, o primeiro sono de mais de 3 h que começa entre 18h e 6h (o cochilo do começo da noite não
conta). **Despertar**: acordou e voltou a dormir durante a noite do bebê, depois do primeiro sono (antes do
item 65, entre a hora de dormir e as 6h).
_Evite_: causa, o que ajuda a dormir, padrão, análise do sono

**Resumo do mês**:
A aba Mês: os totais do mês atual (até agora) ou de um mês anterior, inteiro, até o mês do nascimento
(sem a data anotada, até o mês do cadastro do bebê). Mamadas, leite na mamadeira,
tempo no peito, sono, fraldas e cocôs, ordenha, doses de remédio dadas, peso e marcos. Só soma o que
foi registrado. **Sono de dia**: a média por dia das sonecas (fora da **noite do bebê**; antes do item
65, os sonos que começam entre 6h e 18h), nos mesmos dias da média de sono por dia.
_Evite_: relatório, balanço, desempenho

**Resumo para mandar**:
O texto com os totais da semana (no fim do painel da semana) ou do mês, que um membro compartilha
pelo WhatsApp ou copia. Segue os botões da família: sem Ordenha ligada, não fala de ordenha; os
cuidados ligados entram. Sintomas e vômito ficam de fora. Antes do fim, a divisão de tarefas, só com quem
ganhou. Termina com um parabéns a quem cuida do
bebê, sem avaliar o bebê. Só sai do Soneca quando alguém compartilha.
_Evite_: relatório, mensagem (mensagem é o que vai para quem cuida do Soneca)

**Divisão de tarefas**:
O cartão "Como foi a divisão de tarefas", no resumo do mês e no fim do painel da semana. No alto, o
Chef Favorito: as mamadas no peito do período, sem nome. Depois, três títulos de brincadeira para quem
mais fez cada cuidado: Campeão do Cocô (fraldas), Hipnotizador de Bebê (dormiu) e Garçom de Leite
(mamadeiras), cada um com o 2º lugar, só o nome. Empate divide o título. Conta quem fez; sem quem fez,
o autor (desde 02/11; antes, contava sempre o autor). O dormiu que pegou no sono sozinho não conta para
ninguém. Cada título precisa de pelo menos 3 registros, e o cartão some quando uma pessoa só fez tudo. Só
cuidados: sintomas, vômito e remédio ficam de fora, sem brincadeira. No resumo para mandar, vai só
quem ganhou.
_Evite_: ranking, placar, competição, quem mais cuidou

**Calendário**:
O mês que abre ao tocar na data, para escolher um dia dos últimos 60. No painel da semana, o dia
escolhido é o último dos 7; no resumo do mês, escolhe o mês, desde o do nascimento.
_Evite_: agenda

## Conversa com quem cuida do app

**Mensagem**:
O que um membro manda por "Sugestões e problemas", no Perfil: uma sugestão, algo que deu errado
ou só o texto. Vai junto o nome de quem mandou, a família aberta e o tipo de celular. Pelo app, só dá
para enviar: ninguém lê, nem quem mandou.
_Evite_: feedback (na tela), ticket, chamado, reclamação

**Quem cuida do Soneca**:
Quem mantém o app e lê as mensagens, pelo painel do Supabase.
_Evite_: suporte, equipe, administrador, admin
