-- Soneca — Tarefa avulsa não dá baixa na rotina (02/12/2026).
-- Rodar uma vez no SQL Editor, ANTES de publicar o app novo. O app antigo continua funcionando; o novo,
-- sem este arquivo, não salva tarefa avulsa.
--
-- O que muda:
--   - entries ganha a coluna loose: verdadeira na tarefa anotada por "Anotar tarefa avulsa"; vazia no resto.
-- Nenhum dado é alterado (os registros antigos continuam contando) e as regras de acesso ficam como estão.

begin;

alter table public.entries add column loose boolean check (loose);

grant insert (loose) on public.entries to authenticated;
grant update (loose) on public.entries to authenticated;

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select column_name from information_schema.columns where table_name = 'entries' and column_name = 'loose';
