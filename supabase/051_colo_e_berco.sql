-- Soneca — colo e berço (item 146, 28/12/2026). Precisa do 020, do 022 e do 033 já rodados; o 036 é opcional.
-- Rodar uma vez no SQL Editor, de preferência ANTES de publicar o app novo. O app antigo continua
-- funcionando. Sem este arquivo, o app novo não mostra o botão "Coloquei no berço".
--
-- O que muda (nenhum registro existente muda; nenhuma regra de acesso muda):
--   - entries: coluna nova places, só no "Dormiu": os toques "Coloquei no berço" e "Voltou para o colo",
--     como [{"t": hora em milissegundos, "p": "colo" | "berco"}].
--   - quando o "Acordou" é gravado, o banco soma o tempo no colo daquele sono e guarda em lap_min (os
--     minutos que o relatório do pediatra já usa).
--   - place_with_key(k, tapped_at, p): sem login. O botão da tela de bloqueio, com a chave do "Acordou"
--     (033), anota o lugar. Responde 'ok' ou 'invalid'.
--   - se o 036 já foi rodado: mudar o lugar também avisa os outros celulares da família.

begin;

alter table public.entries add column places jsonb
  check (places is null or (kind = 'sleep' and jsonb_typeof(places) = 'array' and jsonb_array_length(places) <= 60));
grant insert (places) on public.entries to authenticated;
grant update (places) on public.entries to authenticated;

-- Os milissegundos no colo entre o "Dormiu" e o "Acordou". Antes do primeiro toque, o bebê estava no outro
-- lugar; um toque no primeiro minuto vale para o sono todo (mesmas regras do util.js).
create function public.lap_ms(places jsonb, a numeric, z numeric) returns numeric
language plpgsql immutable set search_path = '' as $$
declare
  x record;
  cur text;
  since numeric := a;
  t numeric;
  total numeric := 0;
begin
  for x in select (j->>'t')::numeric as t, j->>'p' as p from jsonb_array_elements(places) j order by 1 loop
    if cur is null then
      cur := case when x.t <= a + 60000 then x.p when x.p = 'berco' then 'colo' else 'berco' end;
    end if;
    t := least(z, greatest(a, x.t));
    if cur = 'colo' and t > since then total := total + t - since; end if;
    cur := x.p;
    since := greatest(since, t);
  end loop;
  if cur = 'colo' and z > since then total := total + z - since; end if;
  return total;
end $$;

-- O "Dormiu" daquele "Acordou": o primeiro depois do "Acordou" anterior.
create function public.lap_from_places(baby uuid, woke timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.entries%rowtype;
  min_lap integer;
begin
  select * into s from public.entries e
   where e.baby_id = baby and e.kind = 'sleep' and e.at < woke and e.at > woke - interval '14 hours'
     and not exists (select 1 from public.entries w where w.baby_id = baby and w.kind = 'wake' and w.at > e.at and w.at < woke)
   order by e.at limit 1;
  if not found or s.places is null or jsonb_array_length(s.places) = 0 or s.self_settled then return; end if;
  min_lap := round(public.lap_ms(s.places, extract(epoch from s.at) * 1000, extract(epoch from woke) * 1000) / 60000);
  update public.entries set lap_min = case when min_lap < 1 then null else least(min_lap, 600) end where id = s.id;
end $$;
revoke execute on function public.lap_from_places(uuid, timestamptz) from public, anon, authenticated;

create function public.entries_lap() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- A soma não pode impedir o "Acordou" de ser gravado.
  begin
    perform public.lap_from_places(new.baby_id, new.at);
  exception when others then null;
  end;
  return null;
end $$;
revoke execute on function public.entries_lap() from public, anon, authenticated;
create trigger entries_lap after insert or update of at on public.entries
  for each row when (new.kind = 'wake') execute function public.entries_lap();

create function public.place_with_key(k text, tapped_at timestamptz, p text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  w public.wake_keys%rowtype;
  s public.entries%rowtype;
  woke timestamptz;
  ms bigint;
  before text := current_setting('request.jwt.claim.sub', true);
begin
  select * into w from public.wake_keys
   where key_hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex')
     and created_at > now() - interval '48 hours';
  if not found then return 'invalid'; end if;
  -- "for update": dois toques ao mesmo tempo entram em fila.
  select * into s from public.entries where id = w.entry_id and kind = 'sleep' for update;
  if not found or not exists (select 1 from public.family_members where family_id = s.family_id and user_id = w.user_id)
    then return 'invalid'; end if;
  if p is null or p not in ('colo', 'berco') or tapped_at is null or tapped_at < s.at
     or tapped_at > s.at + interval '14 hours' or tapped_at > now() + interval '5 minutes'
    then return 'invalid'; end if;
  -- Um toque atrasado (celular sem internet) ainda vale se foi antes do "Acordou".
  select min(at) into woke from public.entries where baby_id = s.baby_id and kind = 'wake' and at > s.at;
  if woke is not null and tapped_at > woke then return 'invalid'; end if;
  ms := round(extract(epoch from tapped_at) * 1000);
  -- O mesmo toque enviado de novo (a resposta se perdeu na rede) não entra em dobro.
  if exists (select 1 from jsonb_array_elements(coalesce(s.places, '[]'::jsonb)) j where (j->>'t')::numeric = ms)
    then return 'ok'; end if;
  perform set_config('request.jwt.claim.sub', w.user_id::text, true);
  update public.entries set places = coalesce(places, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('t', ms, 'p', p))
   where id = s.id;
  if woke is not null then perform public.lap_from_places(s.baby_id, woke); end if;
  perform set_config('request.jwt.claim.sub', coalesce(before, ''), true);
  return 'ok';
end $$;
revoke execute on function public.place_with_key(text, timestamptz, text) from public;
grant execute on function public.place_with_key(text, timestamptz, text) to anon, authenticated;

-- O aviso aos outros celulares (036): o lugar também conta como mudança.
do $$
begin
  if to_regprocedure('public.push_sleep_change()') is null then return; end if;
  drop trigger if exists entries_push_update on public.entries;
  create trigger entries_push_update after update on public.entries
    for each row when ((old.kind in ('sleep', 'wake', 'ninar') or new.kind in ('sleep', 'wake', 'ninar'))
                       and (old.kind, old.at, old.duration_min, old.baby_id, old.places)
                           is distinct from (new.kind, new.at, new.duration_min, new.baby_id, new.places))
    execute function public.push_sleep_change();
end $$;

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select proname from pg_proc where proname in ('lap_ms', 'place_with_key');   -- as duas
--   select public.lap_ms('[{"t": 600000, "p": "berco"}]', 0, 3600000);           -- 600000
--   select public.place_with_key('chave-que-nao-existe', now(), 'berco');        -- invalid
