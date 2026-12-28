-- Soneca — funil "onde param" (item 173), para o painel Funil do Soneca. Só leitura e só contagens.
-- Precisa do supabase/046. Coorte: aparelhos que abriram o app pela primeira vez SEM conta nos últimos
-- 30 dias (troque o intervalo à vontade). Só entra quem instalou ou atualizou para a versão com eventos.
--
-- Fora deste funil, contados à parte na consulta 2: quem veio por convite e quem tocou em "Já tenho
-- conta", "Tenho um convite" ou "Pular" (fazem outro caminho). Revisores das lojas e celulares de teste entram na conta.
--
-- chegaram: aparelhos que foram pelo menos até o passo (quem pulou uma tela opcional conta nela);
-- pararam_aqui: aparelhos cujo passo mais adiantado é este (no último, "registrou", são os que anotaram).
-- "registrou" é o primeiro registro feito no app; o sono respondido nas perguntas não conta.

-- 1. Onde param
with passos (ord, passo) as (values
  (1, 'abriu'), (2, 'boas_vindas'), (3, 'bebe'), (4, 'mama'), (5, 'quem'), (6, 'gancho'), (7, 'agora'),
  (8, 'sono'), (9, 'janela'), (10, 'login'), (11, 'entrou'), (12, 'quase'), (13, 'familia'), (14, 'registrou')),
coorte as (
  select aparelho from public.eventos
  where nome = 'abriu' and detalhes->>'logado' = 'false' and em >= now() - interval '30 days'),
outro_caminho as (
  select aparelho from public.eventos
  where nome = 'convite_aberto' or (nome = 'tela' and detalhes->>'passo' in ('ja_tenho_conta', 'tenho_convite', 'pular'))),
marcos as (
  select e.aparelho,
         case when e.nome = 'abriu' then 'abriu'
              when e.nome = 'tela' then e.detalhes->>'passo'
              when e.nome = 'login' then 'entrou'
              when e.nome = 'familia_criada' then 'familia'
              when e.nome = 'primeiro_registro' and e.detalhes->>'origem' = 'app' then 'registrou'
         end as passo
  from public.eventos e
  where e.aparelho in (select aparelho from coorte)
    and e.aparelho not in (select aparelho from outro_caminho)),
mais_longe as (
  select m.aparelho, max(p.ord) as ord from marcos m join passos p using (passo) group by m.aparelho)
select p.ord, p.passo,
       count(*) filter (where l.ord >= p.ord) as chegaram,
       count(*) filter (where l.ord = p.ord)  as pararam_aqui
from passos p left join mais_longe l on true
group by p.ord, p.passo
order by p.ord;

-- 2. Quem ficou fora do funil acima, e quantos deles anotaram
with coorte as (
  select aparelho from public.eventos
  where nome = 'abriu' and detalhes->>'logado' = 'false' and em >= now() - interval '30 days'),
caminho as (
  select e.aparelho,
         bool_or(e.nome = 'convite_aberto' or (e.nome = 'tela' and e.detalhes->>'passo' = 'tenho_convite')) as convite,
         bool_or(e.nome = 'tela' and e.detalhes->>'passo' = 'pular') as pulou,
         bool_or(e.nome = 'tela' and e.detalhes->>'passo' = 'ja_tenho_conta') as ja_tem,
         bool_or(e.nome = 'login') as entrou,
         bool_or(e.nome = 'primeiro_registro' and e.detalhes->>'origem' = 'app') as registrou
  from public.eventos e join coorte c using (aparelho)
  group by e.aparelho)
select case when convite then 'convite' when pulou then 'pulou' else 'já tenho conta' end as caminho,
       count(*) as aparelhos,
       count(*) filter (where entrou) as entraram,
       count(*) filter (where registrou) as registraram
from caminho where convite or ja_tem or pulou
group by 1 order by 1;

-- 3. Quem chegou ao login e não entrou: o que tentou
with coorte as (
  select aparelho from public.eventos
  where nome = 'abriu' and detalhes->>'logado' = 'false' and em >= now() - interval '30 days'),
pessoa as (
  select e.aparelho,
         bool_or(e.nome = 'tela' and e.detalhes->>'passo' = 'login') as viu,
         bool_or(e.nome = 'login') as entrou,
         bool_or(e.nome = 'entrar_toque') as tocou,
         bool_or(e.nome = 'codigo_enviado') as recebeu_codigo,
         bool_or(e.nome = 'entrar_falhou') as teve_erro
  from public.eventos e join coorte c using (aparelho)
  group by e.aparelho)
select count(*) as viram_e_nao_entraram,
       count(*) filter (where not tocou) as nao_tocaram_em_nada,
       count(*) filter (where recebeu_codigo) as pediram_codigo,
       count(*) filter (where teve_erro) as viram_erro
from pessoa where viu and not entrou;
