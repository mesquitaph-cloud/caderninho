-- Soneca — Ninar (item 121, 29/11/2026). Precisa do 033 já rodado.
-- Rodar uma vez no SQL Editor ANTES de publicar o app novo: sem este arquivo o banco recusa o registro
-- "ninar" e o app mostra "Não foi possível salvar". O app antigo continua gravando como antes.
--
-- O que muda:
--   - entries: kind aceita 'ninar'; duration_min vale também para ele (vazio = ninada em andamento).
--     As regras de acesso são as mesmas dos outros registros.
--   - create_lull_key(lull): como a create_wake_key, para os botões "Dormiu" e "Parar" da tela de bloqueio.
--     Usa a mesma tabela wake_keys (só o resumo da chave; ninguém lê nem escreve nela direto).
--   - lull_with_key(k, tapped_at, slept): sem login. Com uma chave válida, encerra aquela ninada e, no
--     "Dormiu" (slept), grava o sono no nome de quem criou a chave e devolve uma chave nova para o
--     "Acordou" desse sono. Responde {"status": "ok" | "already" | "invalid"}.
-- A chave vale por 48 horas, só enquanto a pessoa for da família, e só aceita um horário depois do começo
-- da ninada, até 3 horas depois e nunca no futuro (5 minutos de folga para o relógio do celular).

begin;

alter table public.entries drop constraint entries_kind_check;
alter table public.entries add constraint entries_kind_check
  check (kind in ('feed','sleep','wake','diaper','vomit','other','pump','med','symptom',
                  'massage','bath','nasal','tummy','sunbath','care','burp','ointment','ninar'));

alter table public.entries drop constraint entries_symptom_dur;
alter table public.entries add constraint entries_symptom_dur
  check (duration_min is null or (symptom in ('colica','choro')) is true or kind in ('tummy','sunbath','ninar'));

create function public.create_lull_key(lull uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  fam uuid;
  k text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  select family_id into fam from public.entries where id = lull and kind = 'ninar';
  if fam is null or not public.is_member(fam) then raise exception 'ninada não encontrada'; end if;
  delete from public.wake_keys where user_id = auth.uid() and created_at < now() - interval '48 hours';
  insert into public.wake_keys (key_hash, entry_id, user_id)
    values (encode(sha256(convert_to(k, 'UTF8')), 'hex'), lull, auth.uid());
  return k;
end $$;
revoke execute on function public.create_lull_key(uuid) from public, anon;
grant execute on function public.create_lull_key(uuid) to authenticated;

create function public.lull_with_key(k text, tapped_at timestamptz, slept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  w public.wake_keys%rowtype;
  n public.entries%rowtype;
  sleep_id uuid;
  nk text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  before text := current_setting('request.jwt.claim.sub', true);
begin
  select * into w from public.wake_keys
   where key_hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex')
     and created_at > now() - interval '48 hours';
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  -- "for update": dois toques ao mesmo tempo entram em fila, e o segundo vê a ninada já encerrada.
  select * into n from public.entries where id = w.entry_id and kind = 'ninar' for update;
  if not found or not exists (select 1 from public.family_members where family_id = n.family_id and user_id = w.user_id)
    then return jsonb_build_object('status', 'invalid'); end if;
  if tapped_at is null or slept is null or tapped_at < n.at or tapped_at > n.at + interval '3 hours'
     or tapped_at > now() + interval '5 minutes'
    then return jsonb_build_object('status', 'invalid'); end if;

  if n.duration_min is not null
     or exists (select 1 from public.entries where baby_id = n.baby_id and kind = 'sleep' and at >= n.at) then
    -- O mesmo toque enviado de novo (a resposta se perdeu na rede): devolve o sono que ele gravou.
    if slept then
      select id into sleep_id from public.entries
       where baby_id = n.baby_id and kind = 'sleep' and at = tapped_at and author_id = w.user_id limit 1;
    end if;
    if sleep_id is null then return jsonb_build_object('status', 'already'); end if;
  else
    -- A trava dos registros (entries_guard) põe como autor quem está logado. Aqui não há login: vale quem
    -- criou a chave, só durante esta gravação.
    perform set_config('request.jwt.claim.sub', w.user_id::text, true);
    update public.entries
       set duration_min = least(600, greatest(1, round(extract(epoch from (tapped_at - n.at)) / 60)))::integer
     where id = n.id;
    if slept then
      insert into public.entries (family_id, baby_id, kind, at) values (n.family_id, n.baby_id, 'sleep', tapped_at)
        returning id into sleep_id;
    end if;
    perform set_config('request.jwt.claim.sub', coalesce(before, ''), true);
  end if;

  if sleep_id is null then return jsonb_build_object('status', 'ok'); end if;
  insert into public.wake_keys (key_hash, entry_id, user_id)
    values (encode(sha256(convert_to(nk, 'UTF8')), 'hex'), sleep_id, w.user_id);
  return jsonb_build_object('status', 'ok', 'sleep', sleep_id, 'key', nk);
end $$;
revoke execute on function public.lull_with_key(text, timestamptz, boolean) from public;
grant execute on function public.lull_with_key(text, timestamptz, boolean) to anon, authenticated;

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select proname from pg_proc where proname in ('create_lull_key', 'lull_with_key');         -- as duas
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'entries_kind_check';  -- com 'ninar'
--   select public.lull_with_key('chave-que-nao-existe', now(), false);                         -- {"status": "invalid"}
