-- Soneca — Dose avulsa com nome digitado (29/11/2026).
-- Rodar uma vez no SQL Editor, DEPOIS do 031 e ANTES de publicar o app novo. O app antigo continua
-- funcionando; o novo, sem este arquivo, só não salva dose avulsa de remédio digitado (a dose avulsa de
-- remédio já cadastrado e o resto funcionam).
-- Prévia: https://claude.ai/artifact/453mJZ8RsnMHVT5Gsb4A42
--
-- O que muda:
--   - entries: o registro de remédio (kind 'med') pode ficar sem medicine_id, quando a pessoa digita o
--     nome. O nome continua obrigatório (entries_med_name, do 006), e outro tipo de registro continua
--     sem poder apontar para um remédio.
--   - Dose pulada continua exigindo horário programado (entries_skip_dose, do 006).
-- Nenhum dado é alterado e as regras de acesso ficam como estão.

begin;

alter table public.entries drop constraint entries_med_kind;
alter table public.entries
  add constraint entries_med_kind check (kind = 'med' or medicine_id is null);

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'entries_med_kind';
--   -- esperado: CHECK (((kind = 'med'::text) OR (medicine_id IS NULL)))
