-- Soneca — autorização da divulgação anônima dos dados (Política 1.7, seção 4).
-- Rodar uma vez no SQL Editor, depois do 041 e ANTES de publicar o app novo. Sem ele, marcar a
-- caixinha falha ("Não foi possível registrar"); o resto do app funciona.
--
-- Dois tipos novos em consents, que continua só acrescentando (a retirada fica registrada):
--   stats      quem criou a família autorizou, naquela família
--   stats_off  quem criou a família retirou a autorização
-- Vale o último dos dois, por família. Só quem criou a família consegue gravá-los.
--
-- Quem um dia calcular as estatísticas usa só famílias que existem, cujo último registro do
-- creator_id é 'stats'. Nada é calculado por este arquivo.

begin;

alter table public.consents drop constraint consents_kind_check;
alter table public.consents add constraint consents_kind_check
  check (kind in ('terms', 'baby', 'invite', 'stats', 'stats_off'));

drop policy "registrar o próprio aceite" on public.consents;
create policy "registrar o próprio aceite" on public.consents
  for insert to authenticated with check (
    user_id = auth.uid()
    and (kind not in ('stats', 'stats_off')
         or exists (select 1 from public.families f where f.id = family_id and f.creator_id = auth.uid()))
  );

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'consents_kind_check';
--   select with_check from pg_policies where tablename = 'consents' and cmd = 'INSERT';
