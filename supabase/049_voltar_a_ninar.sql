-- Soneca — "Voltar a ninar" pela tela de bloqueio (item 212, 22/12/2026). Precisa do 033 e do 034 já rodados.
-- Rodar uma vez no SQL Editor, de preferência ANTES de publicar o app novo. O app antigo continua
-- funcionando. Sem este arquivo, o botão aparece, mas a ninada só é gravada quando o Soneca for aberto.
--
-- O que muda (nenhuma tabela nem regra de acesso muda):
--   - relull_with_key(k, tapped_at): sem login. Com a chave do "Acordou" daquele sono, e só depois de o
--     "Acordou" estar gravado, começa uma ninada no nome de quem criou a chave e devolve uma chave nova
--     para o "Dormiu" e o "Parar" dela. Responde {"status": "ok" | "already" | "invalid"}.
-- O toque só vale até 2 minutos depois do "Acordou" (o botão fica 10 segundos; a folga é para o envio
-- atrasado) e nunca no futuro (5 minutos de folga para o relógio do celular). A chave vale por 48 horas,
-- só enquanto a pessoa for da família.

begin;

create function public.relull_with_key(k text, tapped_at timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  w public.wake_keys%rowtype;
  s public.entries%rowtype;
  woke timestamptz;
  lull_id uuid;
  other boolean;
  nk text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  before text := current_setting('request.jwt.claim.sub', true);
begin
  select * into w from public.wake_keys
   where key_hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex')
     and created_at > now() - interval '48 hours';
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  -- "for update": dois toques ao mesmo tempo entram em fila, e o segundo vê a ninada do primeiro.
  select * into s from public.entries where id = w.entry_id and kind = 'sleep' for update;
  if not found or not exists (select 1 from public.family_members where family_id = s.family_id and user_id = w.user_id)
    then return jsonb_build_object('status', 'invalid'); end if;
  select min(at) into woke from public.entries where baby_id = s.baby_id and kind = 'wake' and at > s.at;
  if woke is null or tapped_at is null or tapped_at <= woke or tapped_at > woke + interval '2 minutes'
     or tapped_at > now() + interval '5 minutes'
    then return jsonb_build_object('status', 'invalid'); end if;

  -- O mesmo toque enviado de novo (a resposta se perdeu na rede): devolve a ninada que ele gravou.
  select id into lull_id from public.entries
   where baby_id = s.baby_id and kind = 'ninar' and at = tapped_at and author_id = w.user_id limit 1;
  if lull_id is null then
    -- Alguém já começou uma ninada ou um sono depois do "Acordou": não grava em dobro.
    select exists (select 1 from public.entries
                    where baby_id = s.baby_id and kind in ('ninar', 'sleep') and at >= woke) into other;
    if other then return jsonb_build_object('status', 'already'); end if;
    -- A trava dos registros (entries_guard) põe como autor quem está logado. Aqui não há login: vale quem
    -- criou a chave, só durante esta gravação.
    perform set_config('request.jwt.claim.sub', w.user_id::text, true);
    insert into public.entries (family_id, baby_id, kind, at) values (s.family_id, s.baby_id, 'ninar', tapped_at)
      returning id into lull_id;
    perform set_config('request.jwt.claim.sub', coalesce(before, ''), true);
  end if;

  insert into public.wake_keys (key_hash, entry_id, user_id)
    values (encode(sha256(convert_to(nk, 'UTF8')), 'hex'), lull_id, w.user_id);
  return jsonb_build_object('status', 'ok', 'lull', lull_id, 'key', nk);
end $$;
revoke execute on function public.relull_with_key(text, timestamptz) from public;
grant execute on function public.relull_with_key(text, timestamptz) to anon, authenticated;

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select proname from pg_proc where proname = 'relull_with_key';        -- uma linha
--   select public.relull_with_key('chave-que-nao-existe', now());         -- {"status": "invalid"}
