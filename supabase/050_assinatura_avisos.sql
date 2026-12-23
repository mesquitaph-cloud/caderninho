-- Soneca — os avisos da RevenueCat gravam a assinatura (item 169, escrito em 23/12/2026).
-- Rodar uma vez no SQL Editor, depois do 048. Não muda nada do que o app faz hoje: sem data de corte e sem
-- família de teste, a função de acesso continua respondendo 'cobranca_desligada' para todos.
--
-- 1. aplicar_aviso_revenuecat(aviso): a única porta de gravação da assinatura. Só o servidor chama (a função
--    supabase/functions/revenuecat, depois de conferir o segredo). O app não consegue chamar.
--    Aguenta aviso repetido (guarda o número de cada um) e fora de ordem (compara a hora do aviso).
-- 2. assinatura_avisos: o número, o tipo e o que foi feito com cada aviso. Sem família, pessoa nem valor.
-- 3. Teste não se mistura com o real: cada assinatura é marcada 'producao' ou 'teste' (sandbox), e a de teste
--    só existe e só vale para as famílias listadas em assinatura_config.familias_teste.
-- 4. familias_teste também liga as telas de assinatura só para essas famílias, mesmo sem data de corte: é como
--    testar a compra no celular sem ninguém mais ver nada. Ninguém é fechado.
-- 5. Família apagada com assinatura ainda valendo: fica só um resumo embaralhado (SHA-256) do número dela,
--    para a assinatura poder passar à família nova quando a pessoa tocar em "Restaurar compra".

begin;

alter table public.assinaturas
  add column ambiente text not null default 'producao' check (ambiente in ('producao', 'teste')),
  add column familia_apagada_rc text;

alter table public.assinatura_config
  add column familias_teste uuid[] not null default '{}';

create table public.assinatura_avisos (
  id          text primary key check (char_length(id) between 1 and 100),
  tipo        text not null,
  resultado   text,
  recebido_em timestamptz not null default now()
);
alter table public.assinatura_avisos enable row level security;
revoke all on public.assinatura_avisos from anon, authenticated;
grant all on public.assinatura_avisos to service_role;

create or replace function public.assinaturas_familia_apagada() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.assinaturas
     set family_id = null, quem_assinou = null, familia_apagada_em = now(),
         familia_apagada_rc = case when valida_ate > now() then encode(sha256(convert_to(old.id::text, 'UTF8')), 'hex') end
   where family_id = old.id;
  return old;
end $$;

-- O texto é o número de uma família que existe? Devolve o número, ou vazio.
create function public.familia_do_aviso(t text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if t is null or t !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return null; end if;
  return (select f.id from public.families f where f.id = t::uuid);
end $$;
revoke all on function public.familia_do_aviso(text) from public, anon, authenticated;

-- Tira a assinatura de uma família sem apagar o registro (os 5 anos da Política).
create function public.assinatura_solta(p_id bigint) returns void
language sql security definer set search_path = '' as $$
  update public.assinaturas set family_id = null, quem_assinou = null, familia_apagada_em = now() where id = p_id;
$$;
revoke all on function public.assinatura_solta(bigint) from public, anon, authenticated;

create function public.aplicar_aviso_revenuecat(aviso jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id     text := aviso->>'id';
  v_tipo   text := aviso->>'type';
  v_em     timestamptz := to_timestamp((aviso->>'event_timestamp_ms')::numeric / 1000);
  v_amb    text := case aviso->>'environment' when 'PRODUCTION' then 'producao' when 'SANDBOX' then 'teste' end;
  v_loja   text := case aviso->>'store' when 'APP_STORE' then 'apple' when 'PLAY_STORE' then 'google' end;
  v_plano  text := case when aviso->>'product_id' ~ '[._:]anual(:|$)' then 'anual'
                        when aviso->>'product_id' ~ '[._:]mensal(:|$)' then 'mensal' end;
  v_compra text := left(coalesce(aviso->>'original_transaction_id', aviso->>'transaction_id'), 200);
  v_fim    timestamptz := to_timestamp((aviso->>'expiration_at_ms')::numeric / 1000);
  v_carencia timestamptz := to_timestamp((aviso->>'grace_period_expiration_at_ms')::numeric / 1000);
  v_quem   text := aviso->'subscriber_attributes'->'quem'->>'value';
  v_pessoa uuid;
  v_fam    uuid;
  cfg      public.assinatura_config;
  da_compra public.assinaturas;
  da_familia public.assinaturas;
  v_sit    text;
  v_ate    timestamptz;
  v_de     text[];
  v_res    text;
begin
  if v_id is null or v_tipo is null or v_em is null then raise exception 'aviso_incompleto'; end if;
  -- Um aviso por vez: são poucos, e assim dois ao mesmo tempo não se atropelam.
  perform pg_advisory_xact_lock(hashtext('aviso_revenuecat'));
  -- Se algo falhar adiante, a transação desfaz esta linha e a RevenueCat pode mandar de novo.
  insert into public.assinatura_avisos (id, tipo) values (v_id, v_tipo) on conflict (id) do nothing;
  if not found then return 'repetido'; end if;
  select * into cfg from public.assinatura_config;

  <<feito>>
  begin
    -- Transferência: a mesma assinatura passa de uma família para outra ("Restaurar compra" em outra).
    if v_tipo = 'TRANSFER' then
      select public.familia_do_aviso(t) into v_fam
        from jsonb_array_elements_text(aviso->'transferred_to') t where public.familia_do_aviso(t) is not null limit 1;
      if v_fam is null then v_res := 'sem_familia'; exit feito; end if;
      select array_agg(t) into v_de from jsonb_array_elements_text(aviso->'transferred_from') t;
      select * into da_compra from public.assinaturas a
       where (a.family_id::text = any (v_de)
              or a.familia_apagada_rc in (select encode(sha256(convert_to(t, 'UTF8')), 'hex') from unnest(v_de) t))
         and (v_amb is null or a.ambiente = v_amb)
       order by a.valida_ate desc limit 1;
      if da_compra.id is null then v_res := 'sem_origem'; exit feito; end if;
      if da_compra.aviso_em > v_em then v_res := 'antigo'; exit feito; end if;
      select * into da_familia from public.assinaturas where family_id = v_fam;
      if da_familia.id is not null and da_familia.id <> da_compra.id then
        -- A família de destino já tem outra valendo por mais tempo: fica com ela; a de origem só perde a que saiu.
        if da_familia.valida_ate >= da_compra.valida_ate then
          perform public.assinatura_solta(da_compra.id); v_res := 'aplicado'; exit feito;
        end if;
        perform public.assinatura_solta(da_familia.id);
      end if;
      update public.assinaturas
         set family_id = v_fam, familia_apagada_em = null, familia_apagada_rc = null, aviso_em = v_em
       where id = da_compra.id;
      v_res := 'aplicado'; exit feito;
    end if;

    -- Os outros tipos (TEST, PRODUCT_CHANGE, pausa, concessão temporária...) não mudam nada: a mudança de
    -- plano e o fim chegam em RENEWAL e EXPIRATION.
    if v_tipo not in ('INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'SUBSCRIPTION_EXTENDED', 'REFUND_REVERSED',
                      'CANCELLATION', 'BILLING_ISSUE', 'EXPIRATION')
       or v_amb is null or v_loja is null or v_plano is null or v_compra is null or v_fim is null then
      v_res := 'ignorado'; exit feito;
    end if;

    v_fam := coalesce(public.familia_do_aviso(aviso->>'app_user_id'), public.familia_do_aviso(aviso->>'original_app_user_id'));
    if v_amb = 'teste' and (v_fam is null or not v_fam = any (cfg.familias_teste)) then
      v_res := 'teste_ignorado'; exit feito;
    end if;

    select * into da_compra from public.assinaturas
     where id_da_compra = v_compra and loja = v_loja and ambiente = v_amb order by atualizada_em desc limit 1;

    if da_compra.id is not null and da_compra.aviso_em > v_em then
      -- Aviso velho. A única coisa que ainda vale dele: o prazo de carência de uma cobrança que falhou.
      if v_tipo = 'BILLING_ISSUE' and da_compra.situacao = 'em_atraso' and v_carencia > da_compra.valida_ate then
        update public.assinaturas set valida_ate = v_carencia where id = da_compra.id;
        v_res := 'aplicado'; exit feito;
      end if;
      v_res := 'antigo'; exit feito;
    end if;

    v_sit := case v_tipo
      when 'EXPIRATION' then 'expirada'
      when 'BILLING_ISSUE' then 'em_atraso'
      when 'CANCELLATION' then case aviso->>'cancel_reason'
        when 'CUSTOMER_SUPPORT' then 'expirada' when 'BILLING_ERROR' then 'em_atraso' else 'cancelada' end
      else 'ativa' end;
    v_ate := case
      -- Fim e reembolso: nunca passa da hora do aviso.
      when v_sit = 'expirada' then least(v_fim, v_em, now())
      -- Cobrança que falhou: a carência não é encurtada pelo aviso de cancelamento que vem junto.
      when v_sit = 'em_atraso' then greatest(v_fim, v_carencia, case when da_compra.situacao = 'em_atraso' then da_compra.valida_ate end)
      else v_fim end;

    if v_quem ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
      select m.user_id into v_pessoa from public.family_members m
       where m.user_id = v_quem::uuid and m.family_id = coalesce(v_fam, da_compra.family_id);
    end if;

    if v_fam is not null then select * into da_familia from public.assinaturas where family_id = v_fam; end if;

    if da_compra.id is null then
      if v_fam is null then v_res := 'sem_familia'; exit feito; end if;
      if da_familia.id is null then
        insert into public.assinaturas (family_id, loja, plano, situacao, valida_ate, quem_assinou, id_da_compra, aviso_em, ambiente)
        values (v_fam, v_loja, v_plano, v_sit, v_ate, v_pessoa, v_compra, v_em, v_amb);
      else
        -- Outra compra para uma família que já tem uma: a real passa por cima da de teste; a de teste nunca
        -- passa por cima da real; no mais, só a que vale por mais tempo.
        if not ((da_familia.ambiente = 'teste' and v_amb = 'producao')
                or (not (v_amb = 'teste' and da_familia.ambiente = 'producao') and v_ate > da_familia.valida_ate)) then
          v_res := 'outra_compra'; exit feito;
        end if;
        update public.assinaturas
           set loja = v_loja, plano = v_plano, situacao = v_sit, valida_ate = v_ate, quem_assinou = v_pessoa,
               id_da_compra = v_compra, aviso_em = v_em, ambiente = v_amb
         where id = da_familia.id;
      end if;
    else
      -- A compra mudou de família (ou a família tinha sido apagada) e o aviso de transferência não veio antes.
      if v_fam is not null and da_compra.family_id is distinct from v_fam and da_familia.id is not null then
        if da_familia.valida_ate >= v_ate then v_res := 'outra_compra'; exit feito; end if;
        perform public.assinatura_solta(da_familia.id);
      end if;
      update public.assinaturas
         set family_id = coalesce(v_fam, family_id),
             familia_apagada_em = case when v_fam is null then familia_apagada_em end,
             familia_apagada_rc = case when v_fam is null then familia_apagada_rc end,
             plano = v_plano, situacao = v_sit, valida_ate = v_ate, aviso_em = v_em,
             -- Compra nova: vale quem comprou agora. Nos demais avisos, quem já estava.
             quem_assinou = case when v_tipo = 'INITIAL_PURCHASE' then coalesce(v_pessoa, quem_assinou)
                                 else coalesce(quem_assinou, v_pessoa) end
       where id = da_compra.id;
    end if;
    v_res := 'aplicado';
  end feito;

  update public.assinatura_avisos set resultado = v_res where id = v_id;
  return v_res;
end $$;
revoke all on function public.aplicar_aviso_revenuecat(jsonb) from public, anon, authenticated;
grant execute on function public.aplicar_aviso_revenuecat(jsonb) to service_role;

-- A mesma pergunta do 048, com duas diferenças: assinatura de teste só conta para família de teste, e a
-- família de teste vê as telas como uma família nova (nem pioneira, nem fechada), com ou sem data de corte.
create or replace function public.acesso_da_familia(p_family uuid)
returns table (acesso_completo boolean, motivo text, termina_em timestamptz, corte_chegou boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  cfg    public.assinatura_config;
  fam    public.families;
  fim    timestamptz;   -- fim dos dias grátis
  ass    timestamptz;   -- fim da assinatura, se ainda vale
  pion   boolean;
  ligada boolean;       -- a trava já vale
  chegou boolean;
  teste  boolean;
begin
  if auth.uid() is null or not public.is_member(p_family) then
    raise exception 'not_member';
  end if;

  select * into cfg from public.assinatura_config;
  select * into fam from public.families where id = p_family;
  teste := p_family = any (cfg.familias_teste);

  if cfg.corte_em is null and not teste then
    return query select true, 'cobranca_desligada', null::timestamptz, false;
    return;
  end if;

  fim := fam.created_at + make_interval(days => cfg.dias_gratis);
  select a.valida_ate into ass from public.assinaturas a
   where a.family_id = p_family and a.valida_ate > now() and (a.ambiente = 'producao' or teste);

  ligada := not teste and cfg.compra_abre_em is not null and now() >= cfg.compra_abre_em;
  chegou := coalesce(now() >= cfg.corte_em, false);

  pion := not teste and (fam.created_at < cfg.corte_em
    or (cfg.termos_novos_versao is not null and exists (
          select 1 from public.consents c
           where c.family_id = p_family and c.kind = 'baby'
             and c.created_at <= fam.created_at + interval '3 days'
             and string_to_array(c.version, '.')::int[] < string_to_array(cfg.termos_novos_versao, '.')::int[])));

  if pion then
    return query select true, 'pioneira', null::timestamptz, chegou;
  elsif ass is not null then
    return query select true, 'assinante', ass, chegou;
  elsif now() < fim then
    return query select true, 'periodo_gratis', fim, chegou;
  else
    return query select not ligada, 'sem_assinatura', fim, chegou;
  end if;
end $$;

commit;

-- ============ Conferir depois de rodar (não mostra dados de ninguém) ============
select has_function_privilege('authenticated', 'public.aplicar_aviso_revenuecat(jsonb)', 'EXECUTE') as app_grava_aviso,   -- false
       has_function_privilege('anon', 'public.aplicar_aviso_revenuecat(jsonb)', 'EXECUTE') as anonimo_grava_aviso,       -- false
       has_function_privilege('service_role', 'public.aplicar_aviso_revenuecat(jsonb)', 'EXECUTE') as servidor_grava,    -- true
       has_table_privilege('authenticated', 'public.assinatura_avisos', 'SELECT, INSERT, UPDATE, DELETE') as app_le_avisos, -- false
       (select corte_em from public.assinatura_config) as corte_em,                                                      -- vazio
       (select cardinality(familias_teste) from public.assinatura_config) as familias_de_teste;                          -- 0

-- ============ Para testar a compra (quando houver o que testar) ============
--   -- Ligar as telas e aceitar compra de teste só na sua família de teste (o número dela está em families.id):
--   update public.assinatura_config set familias_teste = array['NUMERO-DA-FAMILIA']::uuid[];
--   -- Desligar:
--   update public.assinatura_config set familias_teste = '{}';
