-- Soneca — quanto saiu de cada peito na Ordenha (item 112).
-- Rodar uma vez no SQL Editor, ANTES de publicar o app novo: sem as colunas, a ordenha com os dois
-- campos preenchidos não é salva. O resto continua salvando. Pode rodar de novo sem problema.
--
-- Só acrescenta: nenhum registro existente muda. O total continua em "ml"; estas colunas guardam as
-- duas partes dele. O app só as mostra quando o lado é "os dois" e a soma confere com o total (um app
-- antigo que mude o total ou o peito não as apaga, por isso a regra não exige a soma aqui).

begin;

alter table public.entries
  add column if not exists left_ml  integer,
  add column if not exists right_ml integer;

alter table public.entries drop constraint if exists entries_side_ml;
alter table public.entries add constraint entries_side_ml check (
  (left_ml is null and right_ml is null)
  or (kind = 'pump' and left_ml between 1 and 1000 and right_ml between 1 and 1000) is true
);

grant insert (left_ml, right_ml) on public.entries to authenticated;
grant update (left_ml, right_ml) on public.entries to authenticated;

commit;
