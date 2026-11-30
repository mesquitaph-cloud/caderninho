-- Soneca — Cada família monta a sua rotina da noite (item 122, 29/11/2026).
-- Rodar uma vez no SQL Editor, DEPOIS do 023 e ANTES de publicar o app novo; ainda NÃO foi rodado.
-- O app antigo continua funcionando: não conhece a coluna. O app novo, sem este arquivo, abre e mostra o
-- cartão só com o passo fixo; ligar "Incluir na rotina da noite" não salva (o resto das tarefas salva).
--
-- O que muda (só acrescenta; nenhum registro existente muda):
--   - routines.night: a tarefa faz parte da rotina da noite do bebê. Começa desligada em todas. A família
--     liga e desliga na tela da tarefa; o passo fixo de ambiente não é uma tarefa e não fica aqui.
-- Regras de acesso: as mesmas das tarefas (023). A mudança chega na hora aos outros celulares.
-- LGPD: nada de dado pessoal novo (é uma escolha sobre a rotina da casa).

begin;

alter table public.routines add column night boolean not null default false;

-- O 023 dá permissão coluna por coluna: a nova entra aqui.
grant insert (night) on public.routines to authenticated;
grant update (night) on public.routines to authenticated;

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select count(*) from public.routines where night;   -- 0
