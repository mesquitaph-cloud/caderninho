-- Soneca — o sono na tela de bloqueio em todos os celulares da família, por push (item 126, 01/12/2026).
-- Precisa do 033 e do 034 já rodados. Rodar uma vez no SQL Editor, de preferência ANTES de publicar o app
-- novo; ainda NÃO foi rodado. O app antigo continua funcionando. Sem este arquivo, o app novo mostra o sono
-- na tela de bloqueio só no próprio celular, como antes. Passo a passo: docs/push-126-configuracao.md.
--
-- O que muda (só acrescenta; nenhum registro existente muda):
--   - extensão pg_net: deixa o banco chamar a função sono-push (Edge Function) depois de gravar.
--   - tabela push_devices: um aparelho por linha (quem está logado nele, a família aberta, iPhone ou
--     Android, os endereços de push e o que o cartão dele mostra). Ninguém lê nem escreve nela direto: o app
--     usa as três funções abaixo, e a função sono-push usa a chave de serviço.
--   - tabela push_jobs: um pedido de envio por mudança, apagado pela sono-push ao ser atendido. Só leva
--     identificadores.
--   - gatilho em entries: a cada Ninou, Dormiu ou Acordou (anotado, mudado ou apagado), cria o pedido e
--     chama a sono-push. Se algo falhar aqui, o registro é salvo do mesmo jeito.
-- Regras de acesso dos registros: as mesmas de antes.
-- LGPD: dado novo é o endereço de push do aparelho (token do Firebase ou da Apple). É apagado ao desligar a
-- chave Sono, ao desconectar e ao apagar a conta.

begin;

create extension if not exists pg_net;

create table public.push_devices (
  id             uuid primary key,                 -- criado pelo app, um por instalação
  user_id        uuid not null references public.profiles(id) on delete cascade,
  family_id      uuid not null references public.families(id) on delete cascade,
  platform       text not null check (platform in ('ios', 'android')),
  token          text check (char_length(token) <= 4096),           -- FCM (Android) ou push-to-start (iPhone)
  activity_token text check (char_length(activity_token) <= 4096),  -- da Atividade ao Vivo aberta (iPhone)
  shown          text check (char_length(shown) <= 120),            -- "bebê:registro:início" do cartão, ou vazio
  key_hash       text not null,                    -- resumo (sha256) da chave do aparelho
  updated_at     timestamptz not null default now()
);
create index push_devices_family_idx on public.push_devices(family_id);
create index push_devices_user_idx on public.push_devices(user_id);
alter table public.push_devices enable row level security;   -- sem nenhuma regra: ninguém acessa direto
revoke all on public.push_devices from public, anon, authenticated;
grant select, update, delete on public.push_devices to service_role;

-- Sem ligações com outras tabelas de propósito: apagar uma família ou um bebê dispara o gatilho no meio da
-- exclusão, e o pedido não pode atrapalhar.
create table public.push_jobs (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null,
  baby_id    uuid not null,
  origin     uuid,                                 -- o aparelho que fez a ação: não recebe push
  tx         bigint not null default txid_current(),
  created_at timestamptz not null default now(),
  unique (baby_id, tx)                             -- uma gravação com várias linhas gera um pedido só
);
alter table public.push_jobs enable row level security;
revoke all on public.push_jobs from public, anon, authenticated;
grant select, delete on public.push_jobs to service_role;

-- A sono-push cria a chave do "Acordou" (033/034) de quem vai receber o cartão.
grant select, insert on public.wake_keys to service_role;

-- O app (com login) cadastra o aparelho na família aberta. A "secret" é uma chave só dele: com ela o código
-- do celular atualiza os endereços com o app fechado, sem o login da pessoa.
create function public.register_push_device(p_device uuid, p_family uuid, p_platform text, p_secret text,
                                            p_token text default null, p_activity text default null,
                                            p_shown text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare h text := encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex');
begin
  if auth.uid() is null or not public.is_member(p_family) then raise exception 'família não encontrada'; end if;
  if char_length(coalesce(p_secret, '')) < 32 then raise exception 'chave curta'; end if;
  -- O mesmo endereço em outra linha é uma instalação antiga deste aparelho.
  delete from public.push_devices where token = p_token and id <> p_device;
  insert into public.push_devices as d (id, user_id, family_id, platform, token, activity_token, shown, key_hash)
    values (p_device, auth.uid(), p_family, p_platform, p_token,
            case when p_shown is null then null else p_activity end, p_shown, h)
  on conflict (id) do update
    set user_id = excluded.user_id, family_id = excluded.family_id, platform = excluded.platform,
        token = coalesce(excluded.token, d.token),
        -- Sem cartão na tela, o endereço da Atividade antiga não vale mais.
        activity_token = case when excluded.shown is null then null else coalesce(excluded.activity_token, d.activity_token) end,
        shown = excluded.shown, key_hash = excluded.key_hash, updated_at = now()
    where d.key_hash = excluded.key_hash or d.user_id = excluded.user_id;
end $$;
revoke execute on function public.register_push_device(uuid, uuid, text, text, text, text, text) from public, anon;
grant execute on function public.register_push_device(uuid, uuid, text, text, text, text, text) to authenticated;

-- Endereço novo avisado pelo sistema com o app fechado. Sem login; só com a chave do aparelho.
create function public.push_device_tokens(p_device uuid, p_secret text, p_token text default null,
                                          p_activity text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.push_devices
     set token = coalesce(p_token, token), activity_token = coalesce(p_activity, activity_token), updated_at = now()
   where id = p_device and key_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex');
  return found;
end $$;
revoke execute on function public.push_device_tokens(uuid, text, text, text) from public;
grant execute on function public.push_device_tokens(uuid, text, text, text) to anon, authenticated;

-- Chave Sono desligada ou conta desconectada: o aparelho sai da lista.
create function public.unregister_push_device(p_device uuid, p_secret text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_devices
   where id = p_device and key_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex');
$$;
revoke execute on function public.unregister_push_device(uuid, text) from public;
grant execute on function public.unregister_push_device(uuid, text) to anon, authenticated;

-- A cada mudança no sono de um bebê. O app manda no cabeçalho "x-soneca-device" qual aparelho fez a ação.
create function public.push_sleep_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  fam uuid;
  babies uuid[];
  b uuid;
  who uuid;
  job uuid;
begin
  begin
    if tg_op = 'DELETE' then
      fam := old.family_id; babies := array[old.baby_id];
    else
      fam := new.family_id; babies := array[new.baby_id];
      if tg_op = 'UPDATE' and old.baby_id <> new.baby_id then babies := babies || old.baby_id; end if;
    end if;
    if not exists (select 1 from public.push_devices where family_id = fam) then return null; end if;
    begin
      who := (current_setting('request.headers', true)::json ->> 'x-soneca-device')::uuid;
    exception when others then who := null;
    end;
    delete from public.push_jobs where created_at < now() - interval '1 day';
    foreach b in array babies loop
      job := null;
      insert into public.push_jobs (family_id, baby_id, origin) values (fam, b, who)
        on conflict (baby_id, tx) do nothing returning id into job;
      if job is not null then
        -- Sai só depois que a gravação termina.
        perform net.http_post(
          url := 'https://vrhgirpklyklhvzwdfiq.supabase.co/functions/v1/sono-push',
          body := jsonb_build_object('job', job),
          headers := '{"Content-Type": "application/json"}'::jsonb,
          timeout_milliseconds := 10000);
      end if;
    end loop;
  exception when others then
    raise warning 'push_sleep_change: %', sqlerrm;   -- o push nunca impede de salvar o registro
  end;
  return null;
end $$;
revoke execute on function public.push_sleep_change() from public, anon, authenticated;

create trigger entries_push_insert after insert on public.entries
  for each row when (new.kind in ('sleep', 'wake', 'ninar'))
  execute function public.push_sleep_change();
create trigger entries_push_update after update on public.entries
  for each row when ((old.kind in ('sleep', 'wake', 'ninar') or new.kind in ('sleep', 'wake', 'ninar'))
                     and (old.kind, old.at, old.duration_min, old.baby_id)
                         is distinct from (new.kind, new.at, new.duration_min, new.baby_id))
  execute function public.push_sleep_change();
create trigger entries_push_delete after delete on public.entries
  for each row when (old.kind in ('sleep', 'wake', 'ninar'))
  execute function public.push_sleep_change();

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select tgname from pg_trigger where tgname like 'entries_push_%';                      -- as três
--   select relrowsecurity from pg_class where oid in ('public.push_devices'::regclass, 'public.push_jobs'::regclass);  -- true, true
--   select public.push_device_tokens('00000000-0000-0000-0000-000000000000', 'x');          -- false
-- Depois de usar o app em dois celulares (só contagens):
--   select platform, count(*), count(token) as com_endereco from public.push_devices group by 1;
--   select status_code, count(*) from net._http_response group by 1;                        -- 200
