-- Soneca — retorno no dia 7 (item 174). Só leitura e só contagens. Mesma lógica de retorno_24h.sql.
-- Coorte: aparelhos novos de verdade (`abriu` com detalhes->>'logado' = 'false'). Dia 0 = dia do primeiro
-- `abriu` em America/Sao_Paulo. "Voltou no dia 7" = tem `sessao` no dia do calendário dia0 + 7 (é o dia 7
-- exato, não "em até 7 dias"). Só entram aparelhos com dia 0 até 7 dias atrás: o dia 7 de quem chegou há
-- exatamente 7 dias é o dia de hoje, ainda incompleto.

-- 1. Voltou no dia 7 × não voltou, e o que cada grupo fez no dia 0
with dia as (select e.*, (e.em at time zone 'America/Sao_Paulo')::date as d from public.eventos e),
coorte as (
  select aparelho, min(d) as dia0 from dia
  where nome = 'abriu' and detalhes->>'logado' = 'false'
  group by aparelho
  having min(d) <= (now() at time zone 'America/Sao_Paulo')::date - 7),
quadro as (
  select c.aparelho,
         exists (select 1 from dia s where s.aparelho = c.aparelho and s.nome = 'sessao' and s.d = c.dia0 + 7) as voltou,
         exists (select 1 from dia x where x.aparelho = c.aparelho and x.d = c.dia0 and x.nome = 'login') as entrou_dia0,
         exists (select 1 from dia x where x.aparelho = c.aparelho and x.d = c.dia0 and x.nome = 'familia_criada') as familia_dia0,
         exists (select 1 from dia x where x.aparelho = c.aparelho and x.d = c.dia0
                 and x.nome = 'primeiro_registro' and x.detalhes->>'origem' = 'app') as registrou_dia0
  from coorte c)
select case when voltou then 'voltou no dia 7' else 'não voltou' end as grupo,
       count(*) as aparelhos,
       count(*) filter (where entrou_dia0)    as entraram_no_dia0,
       count(*) filter (where familia_dia0)   as criaram_familia_no_dia0,
       count(*) filter (where registrou_dia0) as registraram_no_dia0
from quadro group by voltou order by voltou desc;

-- 2. Retorno no dia 7 por dia de chegada
with dia as (select e.*, (e.em at time zone 'America/Sao_Paulo')::date as d from public.eventos e),
coorte as (
  select aparelho, min(d) as dia0 from dia
  where nome = 'abriu' and detalhes->>'logado' = 'false'
  group by aparelho
  having min(d) <= (now() at time zone 'America/Sao_Paulo')::date - 7)
select c.dia0, count(*) as aparelhos,
       count(*) filter (where exists (select 1 from dia s where s.aparelho = c.aparelho and s.nome = 'sessao' and s.d = c.dia0 + 7)) as voltaram_no_dia_7
from coorte c group by c.dia0 order by c.dia0 desc;
