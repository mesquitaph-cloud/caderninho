-- Soneca — aba Meu bebê (item 89), 09/12/2026. Rascunho para revisar e rodar à mão no SQL Editor, ANTES de
-- publicar o app novo. Nada aqui foi rodado: o conector do Supabase só consulta.
--
-- O que muda (só acrescenta; o app que já está nas lojas continua funcionando):
--   1. milestones: coluna kind ('desenvolvimento' | 'primeira_vez', padrão primeira_vez) e key (o item da lista
--      do app, quando o momento veio de uma sugestão; vazio quando a família escreveu o seu).
--   2. weights (as medidas): coluna head_cm, o perímetro cefálico em cm (item 50). A medida passa a valer com
--      peso, comprimento ou cabeça, qualquer um dos três.
--   3. milestone_photos: as fotos de cada momento (até 3), com o caminho no armazenamento privado.
--   4. Bucket privado "momentos" no Storage: só membros da família veem, enviam e apagam as fotos dela.
--      Caminho do arquivo: <family_id>/<milestone_id>/<nome>. O app mostra a foto por link temporário.
--
-- Atenção, apagar conta: apagar a linha no banco NÃO apaga o arquivo do Storage. O fluxo apagar-conta
-- (delete_my_account, 012 e 014) precisa apagar também os arquivos de <family_id>/ antes de apagar a família;
-- fica para o item 89 junto com a Política 1.5. Sem isso, não publicar a foto.

begin;

-- 1. Momentos
alter table public.milestones add column kind text not null default 'primeira_vez'
  check (kind in ('desenvolvimento', 'primeira_vez'));
alter table public.milestones add column key text check (char_length(key) <= 60);
grant insert (kind, key) on public.milestones to authenticated;
grant update (kind, key) on public.milestones to authenticated;

-- 2. Perímetro cefálico (cm). Faixa larga de propósito: de recém-nascido pequeno até 5 anos.
alter table public.weights add column head_cm numeric(4,1) check (head_cm between 25 and 60);
alter table public.weights drop constraint weights_some_measure;
alter table public.weights add constraint weights_some_measure
  check (grams is not null or cm is not null or head_cm is not null);
grant insert (head_cm) on public.weights to authenticated;
grant update (head_cm) on public.weights to authenticated;

-- 3. Fotos dos momentos: no máximo 3 por momento (a trava abaixo), só membros da família.
create table public.milestone_photos (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null,
  milestone_id uuid not null references public.milestones(id) on delete cascade,
  path         text not null check (char_length(path) between 1 and 200),
  position     smallint not null default 0 check (position between 0 and 2),
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (milestone_id, position)
);
create index milestone_photos_milestone_idx on public.milestone_photos(milestone_id);
create index milestone_photos_family_idx on public.milestone_photos(family_id);

-- A família da foto é a do momento; quem enviou e a data vêm do banco; o caminho tem de começar pela família.
create function public.milestone_photo_guard() returns trigger
language plpgsql set search_path = '' as $$
declare fam uuid;
begin
  select family_id into fam from public.milestones where id = new.milestone_id;
  if fam is null then raise exception 'momento não encontrado'; end if;
  if tg_op = 'INSERT' then
    new.family_id := fam;
    new.created_by := auth.uid();
    new.created_at := now();
    if split_part(new.path, '/', 1) <> fam::text then raise exception 'caminho de outra família'; end if;
  else
    new.family_id := old.family_id;
    new.milestone_id := old.milestone_id;
    new.path := old.path;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
create trigger milestone_photos_guard before insert or update on public.milestone_photos
  for each row execute function public.milestone_photo_guard();

alter table public.milestone_photos enable row level security;
create policy "membros veem fotos dos momentos" on public.milestone_photos
  for select to authenticated using (public.is_member(family_id));
create policy "membros anotam fotos dos momentos" on public.milestone_photos
  for insert to authenticated with check (public.is_member(family_id));
create policy "membros editam fotos dos momentos" on public.milestone_photos
  for update to authenticated using (public.is_member(family_id)) with check (public.is_member(family_id));
create policy "membros apagam fotos dos momentos" on public.milestone_photos
  for delete to authenticated using (public.is_member(family_id));

revoke all on public.milestone_photos from anon, authenticated;
grant select, delete on public.milestone_photos to authenticated;
grant insert (family_id, milestone_id, path, position) on public.milestone_photos to authenticated;
grant update (position) on public.milestone_photos to authenticated;
revoke execute on function public.milestone_photo_guard() from public, anon, authenticated;

-- 4. Bucket privado: só imagens, até 1 MB por arquivo (o app reduz a foto para ~1.280 px antes de enviar).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('momentos', 'momentos', false, 1048576, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- A primeira pasta do caminho é a família: só os membros dela leem, enviam e apagam.
create policy "membros veem fotos da familia" on storage.objects
  for select to authenticated
  using (bucket_id = 'momentos' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "membros enviam fotos da familia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'momentos' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "membros apagam fotos da familia" on storage.objects
  for delete to authenticated
  using (bucket_id = 'momentos' and public.is_member(((storage.foldername(name))[1])::uuid));

commit;

-- Para conferir depois de rodar (só leitura):
--   select column_name from information_schema.columns where table_name = 'milestones' and column_name in ('kind','key');
--   select column_name from information_schema.columns where table_name = 'weights' and column_name = 'head_cm';
--   select id, public from storage.buckets where id = 'momentos';   -- public tem de ser false
