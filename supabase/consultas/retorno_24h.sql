-- Soneca — retorno em 24 horas (item 174), para o painel Funil do Soneca. Só leitura e só contagens.
-- Precisa do supabase/046 e do app que grava o evento `sessao` (um por dia por aparelho).
--
-- Coorte: aparelhos novos, isto é, cujo primeiro `abriu` veio DEPOIS do primeiro `sessao` registrado no banco
-- (quem já usava o app e só atualizou grava `abriu` antes disso e ficaria de fora; sem esse corte pareceria
-- que ninguém volta). Dia 0 = dia do primeiro `abriu`, no horário de São Paulo. "Voltou em 24h" = tem
-- `sessao` no dia seguinte (dia 1 do calendário). Só entram aparelhos com dia 0 até ontem: quem abriu hoje
-- ainda não teve o dia 1.
-- Conta o aparelho, não a pessoa: a mesma pessoa em dois celulares conta duas vezes.

-- 1. Voltou em 24h × não voltou, e o que cada grupo fez no dia 0
with inicio as (select min(em) as t from public.eventos where nome = 'sessao'),
dia as (select e.*, (e.em at time zone 'America/Sao_Paulo')::date as d from public.eventos e),
coorte as (
  select aparelho, min(d) as dia0 from dia
  where nome = 'abriu' and em >= (select t from inicio)
  group by aparelho
  having min(d) <= (now() at time zone 'America/Sao_Paulo')::date - 1),
quadro as (
  select c.aparelho,
         exists (select 1 from dia s where s.aparelho = c.aparelho and s.nome = 'sessao' and s.d = c.dia0 + 1) as voltou,
         exists (select 1 from dia x where x.aparelho = c.aparelho and x.d = c.dia0 and x.nome = 'login') as entrou_dia0,
         exists (select 1 from dia x where x.aparelho = c.aparelho and x.d = c.dia0 and x.nome = 'familia_criada') as familia_dia0,
         exists (select 1 from dia x where x.aparelho = c.aparelho and x.d = c.dia0
                 and x.nome = 'primeiro_registro' and x.detalhes->>'origem' = 'app') as registrou_dia0
  from coorte c)
select case when voltou then 'voltou em 24h' else 'não voltou' end as grupo,
       count(*) as aparelhos,
       count(*) filter (where entrou_dia0)    as entraram_no_dia0,
       count(*) filter (where familia_dia0)   as criaram_familia_no_dia0,
       count(*) filter (where registrou_dia0) as registraram_no_dia0
from quadro group by voltou order by voltou desc;

-- 2. Retorno por dia de chegada (para ver a tendência)
with inicio as (select min(em) as t from public.eventos where nome = 'sessao'),
dia as (select e.*, (e.em at time zone 'America/Sao_Paulo')::date as d from public.eventos e),
coorte as (
  select aparelho, min(d) as dia0 from dia
  where nome = 'abriu' and em >= (select t from inicio)
  group by aparelho
  having min(d) <= (now() at time zone 'America/Sao_Paulo')::date - 1)
select c.dia0, count(*) as aparelhos,
       count(*) filter (where exists (select 1 from dia s where s.aparelho = c.aparelho and s.nome = 'sessao' and s.d = c.dia0 + 1)) as voltaram_em_24h
from coorte c group by c.dia0 order by c.dia0 desc;
