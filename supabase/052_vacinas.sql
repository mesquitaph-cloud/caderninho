-- Soneca — vacinas marcadas pela família (item 28), 28/12/2026. Rascunho para revisar e rodar à mão no SQL
-- Editor, ANTES de publicar o app novo. Nada aqui foi rodado.
--
-- Uma linha por dose marcada: a data e, se a família quiser, o lote. Só acrescenta uma tabela; o app que já
-- está nas lojas não muda. Apagar o bebê, a família ou a conta apaga as linhas junto (on delete cascade).
-- É dado de saúde de criança: conferir a Política de Privacidade antes de publicar.

begin;

create table public.vaccine_doses (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null,
  baby_id    uuid not null,
  dose_key   text not null check (char_length(dose_key) between 1 and 40),
  given_on   date not null,
  lot        text check (char_length(lot) <= 40),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (baby_id, dose_key),
  foreign key (baby_id, family_id) references public.babies(id, family_id) on delete cascade
);
create index vaccine_doses_family_idx on public.vaccine_doses(family_id);

-- Quem anotou e as datas vêm do banco; ao editar, bebê e família não mudam (função do 007).
create trigger vaccine_doses_guard before insert or update on public.vaccine_doses
  for each row execute function public.baby_log_guard();

alter table public.vaccine_doses enable row level security;
create policy "membros veem vacinas" on public.vaccine_doses
  for select to authenticated using (public.is_member(family_id));
create policy "membros anotam vacinas" on public.vaccine_doses
  for insert to authenticated with check (public.is_member(family_id));
create policy "membros editam vacinas" on public.vaccine_doses
  for update to authenticated using (public.is_member(family_id)) with check (public.is_member(family_id));
create policy "membros apagam vacinas" on public.vaccine_doses
  for delete to authenticated using (public.is_member(family_id));

revoke all on public.vaccine_doses from anon, authenticated;
grant select, delete on public.vaccine_doses to authenticated;
grant insert (family_id, baby_id, dose_key, given_on, lot) on public.vaccine_doses to authenticated;
grant update (given_on, lot) on public.vaccine_doses to authenticated;

commit;

-- Para conferir depois de rodar (só leitura):
--   select count(*) from public.vaccine_doses;
--   select policyname from pg_policies where tablename = 'vaccine_doses';
