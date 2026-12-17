-- Soneca — retorno ao longo do tempo e o que cada grupo fez no dia 0 (itens 173 e 174), para avaliar o
-- efeito de cada atualização. Só leitura e só contagens: nada de e-mail, nome ou dado do bebê.
--
-- Coorte: aparelhos novos de verdade (`abriu` com detalhes->>'logado' = 'false'). Dia 0 = dia do primeiro
-- `abriu` em America/Sao_Paulo. "Abriu no dia 1" = tem `sessao` em dia0 + 1; "abriu no dia 7" = em dia0 + 7.
-- Quem ainda não chegou a esse dia fica de fora da conta daquele dia (só entra se dia0 <= hoje − 1, ou − 7);
-- o último dia de cada janela está incompleto. Conta o aparelho, não a pessoa.
--
-- Os indicadores dependem do app que grava cada evento: `registro`, `abertura`, `tela` do app,
-- `notificacao_permitida`, `convite_enviado`, `rotina_cadastrada` só existem a partir da 1.0.7. Antes disso
-- o indicador sai 0% por falta de evento, não porque ninguém fez: compare períodos da mesma versão ou
-- depois dela. `login`, `familia_criada` e `primeiro_registro` existem desde a 1.0.6.

-- 1. Retorno por dia e por semana de chegada (semana começa na segunda)
with dia as (select e.aparelho, e.nome, e.detalhes, (e.em at time zone 'America/Sao_Paulo')::date as d from public.eventos e),
hoje as (select (now() at time zone 'America/Sao_Paulo')::date as h),
coorte as (
  select aparelho, min(d) as dia0 from dia
  where nome = 'abriu' and detalhes->>'logado' = 'false'
  group by aparelho),
base as (
  select c.dia0,
         c.dia0 <= (select h from hoje) - 1 as maduro1,
         c.dia0 <= (select h from hoje) - 7 as maduro7,
         exists (select 1 from dia s where s.aparelho = c.aparelho and s.nome = 'sessao' and s.d = c.dia0 + 1) as voltou1,
         exists (select 1 from dia s where s.aparelho = c.aparelho and s.nome = 'sessao' and s.d = c.dia0 + 7) as voltou7
  from coorte c)
select g.tipo as periodo_tipo,
       case g.tipo when 'dia' then b.dia0 else date_trunc('week', b.dia0)::date end as periodo,
       count(*) as chegaram,
       count(*) filter (where b.maduro1) as com_dia1, count(*) filter (where b.maduro1 and b.voltou1) as abriram_dia1,
       round(100.0 * count(*) filter (where b.maduro1 and b.voltou1) / nullif(count(*) filter (where b.maduro1), 0), 1) as pct_dia1,
       count(*) filter (where b.maduro7) as com_dia7, count(*) filter (where b.maduro7 and b.voltou7) as abriram_dia7,
       round(100.0 * count(*) filter (where b.maduro7 and b.voltou7) / nullif(count(*) filter (where b.maduro7), 0), 1) as pct_dia7
from base b cross join (values ('dia'), ('semana')) g(tipo)
group by 1, 2 order by 1, 2 desc;

-- 2. O que cada grupo fez no dia 0, por dia e por semana de chegada
--    janela: retorno medido no dia 1 ou no dia 7.   grupo: abriu no dia da janela × não abriu.
--    universo: 'todos os novos' e 'só quem fez o primeiro registro no dia 0' (a comparação principal).
--    pct = % dos aparelhos do grupo que fizeram o indicador no dia 0.
with dia as (select e.aparelho, e.nome, e.detalhes, (e.em at time zone 'America/Sao_Paulo')::date as d from public.eventos e),
hoje as (select (now() at time zone 'America/Sao_Paulo')::date as h),
coorte as (
  select aparelho, min(d) as dia0 from dia
  where nome = 'abriu' and detalhes->>'logado' = 'false'
  group by aparelho),
base as (
  select c.dia0,
         c.dia0 <= (select h from hoje) - 1 as maduro1,
         c.dia0 <= (select h from hoje) - 7 as maduro7,
         exists (select 1 from dia s where s.aparelho = c.aparelho and s.nome = 'sessao' and s.d = c.dia0 + 1) as voltou1,
         exists (select 1 from dia s where s.aparelho = c.aparelho and s.nome = 'sessao' and s.d = c.dia0 + 7) as voltou7,
         f.*
  from coorte c
  cross join lateral (
    select
      bool_or(x.nome = 'primeiro_registro' and x.detalhes->>'origem' = 'app') as primeiro_registro,
      bool_or(x.nome = 'login')                      as entrou,
      bool_or(x.nome = 'familia_criada')             as familia_criada,
      bool_or(x.nome = 'registro')                   as registrou,
      count(*) filter (where x.nome = 'registro') >= 3 as registrou_3_ou_mais,
      count(*) filter (where x.nome = 'abertura') >= 2 as abriu_2_ou_mais_vezes,
      bool_or(x.nome = 'tela' and x.detalhes->>'passo' = 'app_tendencias')   as viu_tendencias,
      bool_or(x.nome = 'tela' and x.detalhes->>'passo' = 'app_janela_sono')  as viu_janela_sono,
      bool_or(x.nome = 'notificacao_permitida')      as permitiu_notificacao,
      bool_or(x.nome = 'abriu_por_notificacao')      as abriu_por_notificacao,
      bool_or(x.nome = 'convite_enviado')            as enviou_convite,
      bool_or(x.nome = 'rotina_cadastrada')          as cadastrou_rotina,
      bool_or(x.nome = 'registro_falhou')            as registro_falhou
    from dia x where x.aparelho = c.aparelho and x.d = c.dia0) f),
linhas as (
  select b.dia0, j.janela,
         case j.janela when 'dia 1' then b.voltou1 else b.voltou7 end as voltou,
         u.universo, i.indicador, i.fez
  from base b
  cross join (values ('dia 1'), ('dia 7')) j(janela)
  cross join lateral (values ('todos os novos', true), ('só quem fez o primeiro registro', coalesce(b.primeiro_registro, false))) u(universo, entra)
  cross join lateral (values
    ('primeiro registro', b.primeiro_registro), ('entrou com conta', b.entrou), ('criou família', b.familia_criada),
    ('registro (qualquer)', b.registrou), ('3 registros ou mais', b.registrou_3_ou_mais),
    ('abriu 2 vezes ou mais', b.abriu_2_ou_mais_vezes),
    ('viu Tendências', b.viu_tendencias), ('viu a janela de sono', b.viu_janela_sono),
    ('permitiu notificação', b.permitiu_notificacao), ('abriu por notificação', b.abriu_por_notificacao),
    ('enviou convite', b.enviou_convite), ('cadastrou remédio ou tarefa', b.cadastrou_rotina),
    ('registro falhou', b.registro_falhou)) i(indicador, fez)
  where u.entra and case j.janela when 'dia 1' then b.maduro1 else b.maduro7 end)
select g.tipo as periodo_tipo,
       case g.tipo when 'dia' then l.dia0 else date_trunc('week', l.dia0)::date end as periodo,
       l.janela, l.universo,
       case when l.voltou then 'abriu' else 'não abriu' end as grupo,
       l.indicador,
       count(*) as aparelhos_no_grupo,
       count(*) filter (where coalesce(l.fez, false)) as fizeram,
       round(100.0 * count(*) filter (where coalesce(l.fez, false)) / count(*), 1) as pct
from linhas l cross join (values ('dia'), ('semana')) g(tipo)
group by 1, 2, 3, 4, 5, 6
order by 1, 2 desc, 3, 4, 6, 5;
