-- Soneca — eventos de uso próprios (item 173: saber onde as famílias param, sem PostHog nem outro
-- fornecedor). Escrito em 14/12/2026. Rodar uma vez no SQL Editor, depois do 045 e ANTES de publicar o
-- app que grava os eventos. Sem ele, o app guarda os eventos no celular (até 200) e nada quebra.
--
-- O que vai em cada linha: um número aleatório do aparelho (criado pelo app, sem ligação com o celular
-- nem com o endereço de notificação), a conta (se já entrou), o nome do evento, um detalhe curto em
-- JSON (só o passo, o jeito de entrar e afins), a plataforma, a versão do app e a hora.
-- Nunca vai nome, e-mail, texto digitado nem dado do bebê. A lista dos eventos está em eventos.js.
--
--   - Ninguém lê nem escreve a tabela direto (RLS ligada, sem política): o app só grava, inclusive
--     antes do login, pela função registrar_eventos. A leitura é só pelo SQL Editor (ou pelo conector,
--     em consulta agregada).
--   - A conta gravada é a da sessão (auth.uid()), nunca o que o app disser.
--   - Tamanhos limitados; um item inválido é descartado sem derrubar o lote; no máximo 300 eventos por
--     aparelho por dia (um defeito no app não enche o banco).
--   - Eventos com mais de 12 meses são apagados na próxima gravação.
--   - Apagar a conta apaga os eventos dela e os de antes do login no mesmo aparelho.

begin;

create table public.eventos (
  id          uuid primary key,   -- criado no aparelho: reenviar o mesmo evento não duplica
  aparelho    uuid not null,
  user_id     uuid references auth.users(id) on delete cascade,
  nome        text not null check (nome ~ '^[a-z0-9_]{1,40}$'),
  detalhes    jsonb not null default '{}'::jsonb
              check (jsonb_typeof(detalhes) = 'object' and octet_length(detalhes::text) <= 200),
  plataforma  text check (plataforma in ('ios', 'android', 'web')),
  versao      text check (char_length(versao) <= 20),
  em          timestamptz not null,               -- hora no celular (o evento pode ser enviado depois)
  recebido_em timestamptz not null default now()
);
create index eventos_aparelho_idx on public.eventos(aparelho, recebido_em);
create index eventos_user_idx     on public.eventos(user_id);
create index eventos_recebido_idx on public.eventos(recebido_em);

alter table public.eventos enable row level security;
revoke all on public.eventos from anon, authenticated;

create function public.registrar_eventos(p_aparelho uuid, p_lote jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare e jsonb; quando timestamptz;
begin
  if p_aparelho is null or jsonb_typeof(p_lote) is distinct from 'array' then return; end if;
  if jsonb_array_length(p_lote) > 50 then return; end if;

  delete from public.eventos where recebido_em < now() - interval '12 months';

  if (select count(*) from public.eventos
      where aparelho = p_aparelho and recebido_em > now() - interval '1 day') >= 300 then return; end if;

  for e in select * from jsonb_array_elements(p_lote) loop
    begin
      quando := (e->>'em')::timestamptz;
      -- Relógio do celular errado: vale a hora do banco.
      if quando is null or quando > now() + interval '1 hour' or quando < now() - interval '60 days' then
        quando := now();
      end if;
      insert into public.eventos (id, aparelho, user_id, nome, detalhes, plataforma, versao, em)
      values ((e->>'id')::uuid, p_aparelho, auth.uid(), e->>'nome', coalesce(e->'detalhes', '{}'::jsonb),
              e->>'plataforma', e->>'versao', quando)
      on conflict (id) do nothing;
    exception when data_exception or integrity_constraint_violation then
      null;   -- um item ruim não derruba o lote (senão a fila do celular ficaria presa nele)
    end;
  end loop;
end $$;
revoke all on function public.registrar_eventos(uuid, jsonb) from public;
grant execute on function public.registrar_eventos(uuid, jsonb) to anon, authenticated;

-- Apagar a conta (pelo app, pelo roteiro 019 ou pelo painel): além das linhas da conta (cascade), saem as
-- de antes do login nos aparelhos em que ela entrou. Por gatilho, sem mexer na delete_my_account.
create function public.eventos_apaga_conta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.eventos
  where user_id = old.id
     or (user_id is null and aparelho in (select aparelho from public.eventos where user_id = old.id));
  return old;
end $$;
revoke all on function public.eventos_apaga_conta() from public, anon, authenticated;

create trigger eventos_apaga_conta before delete on auth.users
  for each row execute function public.eventos_apaga_conta();

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select count(*) from public.eventos;
--   select proname from pg_proc where proname in ('registrar_eventos', 'eventos_apaga_conta');
-- A consulta do funil "onde param" está em supabase/consultas/funil_onde_param.sql.
