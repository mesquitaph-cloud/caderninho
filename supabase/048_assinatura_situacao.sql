-- Soneca — a situação real da assinatura assim que houver data de corte (item 169, escrito em 22/12/2026).
-- Rodar uma vez no SQL Editor, depois do 047. Não muda nada do que o app faz hoje: sem data de corte, a
-- função continua respondendo 'cobranca_desligada', e nenhum dado é alterado.
--
-- O que muda em relação ao 047: ele respondia 'cobranca_desligada' para todos até compra_abre_em (02/02),
-- então não dava para separar pioneira, assinante e quem está nos 30 dias. Agora:
--   motivo           sem data de corte: 'cobranca_desligada'
--                    com data de corte: 'pioneira' | 'assinante' | 'periodo_gratis' | 'sem_assinatura'
--   acesso_completo  igual ao 047: continua verdadeiro para todos até compra_abre_em (a trava)
--   termina_em       fim da assinatura ou dos 30 dias; vazio para pioneira e sem corte
--   corte_chegou     novo: a data de corte está gravada e já chegou (o app usa para o cartão das famílias
--                    de antes; o app não lê a configuração)
-- Ordem: sem corte, pioneira, assinante, 30 dias, sem assinatura. A regra de quem é pioneira é a mesma do 047.
--
-- A função precisa ser apagada e criada de novo (ganhou uma coluna); tudo numa transação só.

begin;

drop function public.acesso_da_familia(uuid);

create function public.acesso_da_familia(p_family uuid)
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
begin
  if auth.uid() is null or not public.is_member(p_family) then
    raise exception 'not_member';
  end if;

  select * into cfg from public.assinatura_config;
  select * into fam from public.families where id = p_family;

  if cfg.corte_em is null then
    return query select true, 'cobranca_desligada', null::timestamptz, false;
    return;
  end if;

  fim := fam.created_at + make_interval(days => cfg.dias_gratis);
  select a.valida_ate into ass from public.assinaturas a
   where a.family_id = p_family and a.valida_ate > now();

  ligada := cfg.compra_abre_em is not null and now() >= cfg.compra_abre_em;
  chegou := now() >= cfg.corte_em;

  pion := fam.created_at < cfg.corte_em
    or (cfg.termos_novos_versao is not null and exists (
          select 1 from public.consents c
           where c.family_id = p_family and c.kind = 'baby'
             and c.created_at <= fam.created_at + interval '3 days'
             and string_to_array(c.version, '.')::int[] < string_to_array(cfg.termos_novos_versao, '.')::int[]));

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
revoke all on function public.acesso_da_familia(uuid) from public, anon;
grant execute on function public.acesso_da_familia(uuid) to authenticated;

commit;

-- ============ Conferir depois de rodar (não mostra dados de ninguém) ============
select has_function_privilege('authenticated', 'public.acesso_da_familia(uuid)', 'EXECUTE') as logado_executa,   -- true
       has_function_privilege('anon', 'public.acesso_da_familia(uuid)', 'EXECUTE') as anonimo_executa,           -- false
       (select corte_em from public.assinatura_config) as corte_em,                                              -- vazio
       (select compra_abre_em from public.assinatura_config) as compra_abre_em;                                  -- vazio

-- ============ Para gravar o corte (só em 03/01, quando a versão sair; NÃO rodar agora) ============
--   update public.assinatura_config
--      set corte_em = timestamptz '2027-01-03 00:00-03',
--          compra_abre_em = timestamptz '2027-02-02 00:00-03';   -- termos_novos_versao fica vazio
