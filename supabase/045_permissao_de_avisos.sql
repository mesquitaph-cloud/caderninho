-- Soneca — quem permite notificações (item 172) e em que plataforma (item 148). Escrito em 14/12/2026.
-- Rodar uma vez no SQL Editor, depois do 028 e antes de publicar o app. Sem ele, o app grava só o dia.
--
-- Cada linha de app_opens (uma por pessoa e por dia) passa a levar:
--   - platform: 'ios' ou 'android' (vazio no site);
--   - notif: a permissão de notificação do celular: 'granted' (permitida), 'denied' (negada) ou 'prompt'
--     (nunca pedida). No Android 12 ou anterior não existe "nunca pedida": vem permitida ou negada;
--   - all_on: a chave "Todas as notificações" do app.
-- Vale o último estado do dia. Quem usa dois celulares fica com o do último que mudou. App antigo chama
-- log_open sem dados e continua gravando o dia, sem apagar o que outro aparelho já gravou.

begin;

alter table public.app_opens
  add column platform text check (platform in ('ios', 'android')),
  add column notif    text check (notif in ('granted', 'denied', 'prompt')),
  add column all_on   boolean;

-- Troca a função sem parâmetros por uma com parâmetros opcionais (as duas juntas deixariam a chamada ambígua).
drop function public.log_open();

create function public.log_open(p_platform text default null, p_notif text default null, p_all_on boolean default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.app_opens as o (user_id, day, platform, notif, all_on)
  select auth.uid(), (now() at time zone 'America/Sao_Paulo')::date, p_platform, p_notif, p_all_on
  where auth.uid() is not null
  on conflict (user_id, day) do update set
    platform = coalesce(excluded.platform, o.platform),
    notif    = coalesce(excluded.notif, o.notif),
    all_on   = coalesce(excluded.all_on, o.all_on);
$$;
revoke all on function public.log_open(text, text, boolean) from public, anon;
grant execute on function public.log_open(text, text, boolean) to authenticated;

commit;

-- Consulta agregada (só números): famílias que abriram o app nos últimos 30 dias, por plataforma, e quantas
-- recebem os avisos (alguém da família com a permissão dada e a chave ligada). Vale o último dado de cada
-- pessoa. Só entra quem já atualizou o app. Família com iPhone e Android aparece nas duas linhas.
--   with ultimo as (
--     select distinct on (user_id) user_id, platform, notif, all_on from public.app_opens
--     where notif is not null and day >= (now() at time zone 'America/Sao_Paulo')::date - 30
--     order by user_id, day desc),
--   fam as (
--     select m.family_id, u.platform,
--            bool_or(u.notif = 'granted' and u.all_on) as recebe,
--            bool_or(u.notif = 'granted') as permitiu,
--            bool_or(u.notif = 'prompt') as nunca_pedida
--     from ultimo u join public.family_members m on m.user_id = u.user_id
--     group by m.family_id, u.platform)
--   select platform, count(*) as familias,
--          count(*) filter (where recebe) as recebem,
--          count(*) filter (where permitiu and not recebe) as permitiram_mas_desligaram,
--          count(*) filter (where not permitiu and nunca_pedida) as nunca_pedida,
--          count(*) filter (where not permitiu and not nunca_pedida) as negada
--   from fam group by platform order by platform;
