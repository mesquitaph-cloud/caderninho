-- Soneca — "Acordou" pela tela de bloqueio, com o app fechado (item 116, 29/11/2026).
-- Rodar uma vez no SQL Editor, de preferência ANTES de publicar o app novo. O app antigo continua
-- funcionando. Sem este arquivo, o app novo mostra o sono na tela de bloqueio, mas o "Acordou" tocado lá
-- só é enviado quando o Soneca for aberto.
--
-- Por que existe: o botão da tela de bloqueio é código do celular (Swift e Java) e não tem o login da
-- pessoa, que fica só no app. Em vez de copiar o login para fora do app, cada sono ganha uma chave que
-- só serve para uma coisa: anotar o "Acordou" daquele "Dormiu".
--
-- O que muda:
--   - tabela nova wake_keys: só o resumo (sha256) da chave, o sono, quem criou e quando. Ninguém lê nem
--     escreve nela direto; só as duas funções abaixo.
--   - create_wake_key(sleep): quem está logado e é da família do sono recebe uma chave nova.
--   - wake_with_key(k, woke_at): sem login. Com uma chave válida, grava o "Acordou" no nome de quem a
--     criou. Responde 'ok', 'already' (o sono já tinha "Acordou": nada é gravado em dobro) ou 'invalid'.
-- A chave vale por 48 horas, só enquanto a pessoa for da família, e só aceita um horário depois do
-- "Dormiu", até 14 horas depois e nunca no futuro (5 minutos de folga para o relógio do celular).
-- Regras de acesso dos registros: as mesmas de antes.

begin;

create table public.wake_keys (
  key_hash   text primary key,
  entry_id   uuid not null references public.entries(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index wake_keys_user_idx on public.wake_keys(user_id);
create index wake_keys_entry_idx on public.wake_keys(entry_id);
alter table public.wake_keys enable row level security;   -- sem nenhuma regra: ninguém acessa direto
revoke all on public.wake_keys from public, anon, authenticated;

create function public.create_wake_key(sleep uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  fam uuid;
  k text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  select family_id into fam from public.entries where id = sleep and kind = 'sleep';
  if fam is null or not public.is_member(fam) then raise exception 'sono não encontrado'; end if;
  delete from public.wake_keys where user_id = auth.uid() and created_at < now() - interval '48 hours';
  insert into public.wake_keys (key_hash, entry_id, user_id)
    values (encode(sha256(convert_to(k, 'UTF8')), 'hex'), sleep, auth.uid());
  return k;
end $$;
revoke execute on function public.create_wake_key(uuid) from public, anon;
grant execute on function public.create_wake_key(uuid) to authenticated;

create function public.wake_with_key(k text, woke_at timestamptz) returns text
language plpgsql security definer set search_path = '' as $$
declare
  w public.wake_keys%rowtype;
  s public.entries%rowtype;
  before text := current_setting('request.jwt.claim.sub', true);
begin
  select * into w from public.wake_keys
   where key_hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex')
     and created_at > now() - interval '48 hours';
  if not found then return 'invalid'; end if;
  -- "for update": dois toques ao mesmo tempo entram em fila, e o segundo vê o "Acordou" do primeiro.
  select * into s from public.entries where id = w.entry_id and kind = 'sleep' for update;
  if not found or not exists (select 1 from public.family_members where family_id = s.family_id and user_id = w.user_id)
    then return 'invalid'; end if;
  if woke_at is null or woke_at <= s.at or woke_at > s.at + interval '14 hours' or woke_at > now() + interval '5 minutes'
    then return 'invalid'; end if;
  if exists (select 1 from public.entries where baby_id = s.baby_id and kind = 'wake' and at > s.at)
    then return 'already'; end if;
  -- A trava dos registros (entries_guard) põe como autor quem está logado. Aqui não há login: vale quem
  -- criou a chave, só durante esta gravação.
  perform set_config('request.jwt.claim.sub', w.user_id::text, true);
  insert into public.entries (family_id, baby_id, kind, at) values (s.family_id, s.baby_id, 'wake', woke_at);
  perform set_config('request.jwt.claim.sub', coalesce(before, ''), true);
  return 'ok';
end $$;
revoke execute on function public.wake_with_key(text, timestamptz) from public;
grant execute on function public.wake_with_key(text, timestamptz) to anon, authenticated;

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select proname from pg_proc where proname in ('create_wake_key', 'wake_with_key');   -- as duas
--   select relrowsecurity from pg_class where oid = 'public.wake_keys'::regclass;        -- true
--   select public.wake_with_key('chave-que-nao-existe', now());                          -- invalid
