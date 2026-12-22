-- Soneca — base da assinatura no banco (item 169, escrito em 21/12/2026). Rodar uma vez no SQL Editor,
-- depois do 046. Não muda nada do que o app faz hoje: sem data de corte, toda família tem acesso completo,
-- e nenhuma regra de gravação de registros (entries etc.) é tocada, porque as versões antigas do app
-- continuam anotando. A trava nas telas e a compra nas lojas vêm depois, em cima desta base.
--
-- Regras (Patrick, 21/12): 30 dias com tudo, contados da criação da família, sem cartão. Do dia 31 em
-- diante, sem assinatura, só Diário (mamada, sono, fralda, ordenha) e Perfil. Uma assinatura vale para a
-- família toda. Família "pioneira" fica com tudo grátis para sempre.
--
-- 1. assinatura_config: uma linha só, com a data de corte, a data em que a compra abre e a versão nova
--    dos Termos. Tudo vazio por padrão = cobrança desligada. Ninguém lê nem grava pelo app.
-- 2. assinaturas: a assinatura de cada família. Membros só leem; quem grava é o servidor (service role),
--    a partir do aviso da RevenueCat. Ninguém grava pelo app.
-- 3. acesso_da_familia(família): a pergunta que o app faz ao abrir. Responde só a membro.
-- 4. families.created_at fica fixo para quem está no app (gatilho, além das permissões por coluna do 003).
-- 5. Apagar a família guarda plano e datas da assinatura, sem ligar a família nem a pessoa (Política:
--    até 5 anos, separado dos registros).
--
-- Quem é pioneira (a regra mais simples e segura que o `consents` permite):
--   a) a família foi criada ANTES da data de corte; ou
--   b) existe, para a família, um aceite do tipo 'baby' (o app grava um na hora de criar a família, ao
--      cadastrar o bebê) de uma versão dos Termos ANTERIOR à versão nova, gravado até 3 dias depois da
--      criação. É o caso de quem baixou a versão antiga do app e criou a família depois do corte: aceitou
--      os Termos antigos, então vale o que prometemos a ela.
--   Por que o aceite 'baby' e não o 'terms': 'terms' é da pessoa, sem família (valeria para uma família
--   nova de quem aceitou há meses). 'baby' tem family_id. E por que não "o criador da família": o criador
--   muda quando ele apaga a conta (012), e a família não pode perder o direito por isso.
--   Limite conhecido: o aceite é gravado pelo próprio celular (policy do 015), então quem soubesse mexer na
--   API poderia gravar um aceite antigo falso logo ao criar a família. A janela de 3 dias impede que isso
--   seja feito semanas depois; contra quem se prepara antes, não há defesa só no banco. O custo é uma
--   família que não paga R$ 9,90; não vale endurecer mais.

begin;

-- ============ 1. Configuração ============

create table public.assinatura_config (
  id                  boolean primary key default true check (id),   -- só pode existir uma linha
  corte_em            timestamptz,          -- vazio = cobrança desligada, todas as famílias com tudo
  compra_abre_em      timestamptz,          -- vazio = ninguém é fechado
  termos_novos_versao text check (termos_novos_versao ~ '^[0-9]+\.[0-9]+$'),   -- ex.: '2.0'
  dias_gratis         integer not null default 30 check (dias_gratis between 1 and 365),
  -- A compra não abre antes de os dias grátis prometidos nos Termos passarem do corte, nem sem corte.
  check (compra_abre_em is null
         or (corte_em is not null and compra_abre_em >= corte_em + make_interval(days => dias_gratis)))
);
insert into public.assinatura_config default values;

alter table public.assinatura_config enable row level security;
revoke all on public.assinatura_config from anon, authenticated;   -- sem política: só o servidor e o SQL Editor
grant all on public.assinatura_config to service_role;

-- Nunca duas linhas, nunca apagar a linha (a função de acesso depende dela).
create function public.assinatura_config_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'assinatura_config tem uma linha só; use update';
end $$;
create trigger assinatura_config_sem_apagar before delete on public.assinatura_config
  for each row execute function public.assinatura_config_guard();
revoke execute on function public.assinatura_config_guard() from public, anon, authenticated;

-- ============ 2. Assinatura de cada família ============

-- Sem ligação (foreign key) com families: quando a família é apagada, a linha fica, sem a família e sem a
-- pessoa, para cumprir os 5 anos da Política (veja o gatilho mais abaixo).
create table public.assinaturas (
  id                 bigint generated always as identity primary key,
  family_id          uuid unique,                     -- vira nulo quando a família é apagada
  loja               text not null check (loja in ('apple', 'google')),
  plano              text not null check (plano in ('mensal', 'anual')),
  situacao           text not null check (situacao in ('ativa', 'cancelada', 'em_atraso', 'expirada')),
  valida_ate         timestamptz not null,            -- vale quando é depois de agora, qualquer que seja a situação
  quem_assinou       uuid references auth.users(id) on delete set null,
  id_da_compra       text not null check (char_length(id_da_compra) between 1 and 200),
  aviso_em           timestamptz,                     -- hora do último aviso da RevenueCat aplicado (avisos chegam fora de ordem)
  familia_apagada_em timestamptz,                     -- os 5 anos contam daqui
  criada_em          timestamptz not null default now(),
  atualizada_em      timestamptz not null default now()
);

alter table public.assinaturas enable row level security;
create policy "membros veem a assinatura da família" on public.assinaturas
  for select to authenticated using (family_id is not null and public.is_member(family_id));
revoke all on public.assinaturas from anon, authenticated;
grant select on public.assinaturas to authenticated;    -- só leitura; nenhuma coluna é gravável pelo app
grant all on public.assinaturas to service_role;
grant usage, select on sequence public.assinaturas_id_seq to service_role;

create function public.assinaturas_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizada_em := now();
  return new;
end $$;
create trigger assinaturas_guard before insert or update on public.assinaturas
  for each row execute function public.assinaturas_guard();
revoke execute on function public.assinaturas_guard() from public, anon, authenticated;

-- Família apagada (pelo criador, ou junto com a conta de quem a tinha sozinha): a assinatura fica com
-- plano, loja, situação, datas e o identificador da compra, e perde a ligação com a família e com a pessoa.
create function public.assinaturas_familia_apagada() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.assinaturas
     set family_id = null, quem_assinou = null, familia_apagada_em = now()
   where family_id = old.id;
  return old;
end $$;
create trigger assinaturas_familia_apagada before delete on public.families
  for each row execute function public.assinaturas_familia_apagada();
revoke execute on function public.assinaturas_familia_apagada() from public, anon, authenticated;

-- ============ 4. A data de criação da família não muda pelo app ============

-- Já não muda: o 003 só deixa o app gravar a coluna "name" e a família nasce pela create_family. Este
-- gatilho é a segunda trava. Pelo SQL Editor (sem conta logada) continua possível corrigir.
create function public.families_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null then
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
create trigger families_guard before update on public.families
  for each row execute function public.families_guard();
revoke execute on function public.families_guard() from public, anon, authenticated;

-- ============ 3. A pergunta do app: esta família tem acesso completo? ============

-- Devolve uma linha:
--   acesso_completo  true ou false
--   motivo           'cobranca_desligada' | 'pioneira' | 'assinante' | 'periodo_gratis' | 'sem_assinatura'
--   termina_em       até quando vale o acesso completo; vazio quando não termina (pioneira) ou já terminou
--                    sem assinatura (veja abaixo)
--
-- Ordem: cobrança desligada, pioneira, assinante, 30 dias, sem assinatura.
--   - Cobrança desligada = sem data de corte, ou a compra ainda não abriu. Nessa fase o acesso é completo
--     para todos, mas termina_em já traz o fim dos 30 dias (ou da assinatura) para quem não é pioneira,
--     para o app poder mostrar o cartão do dia 23 antes da compra abrir.
--   - Pioneira: termina_em vazio.
--   - Assinante: valida_ate no futuro (a situação não importa: o aviso da RevenueCat já ajusta a data,
--     inclusive para reembolso e para o período de tolerância).
--   - sem_assinatura: acesso_completo = false e termina_em = o fim dos 30 dias, que já passou.
-- "Dia 31" é contado em instantes: criada_em + 30 dias. O app mostra a data no fuso do celular.
create function public.acesso_da_familia(p_family uuid)
returns table (acesso_completo boolean, motivo text, termina_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  cfg   public.assinatura_config;
  fam   public.families;
  fim   timestamptz;   -- fim dos dias grátis
  ass   timestamptz;   -- fim da assinatura, se ainda vale
  pion  boolean;
  ligada boolean;
begin
  if auth.uid() is null or not public.is_member(p_family) then
    raise exception 'not_member';
  end if;

  select * into cfg from public.assinatura_config;
  select * into fam from public.families where id = p_family;

  fim := fam.created_at + make_interval(days => cfg.dias_gratis);
  select a.valida_ate into ass from public.assinaturas a
   where a.family_id = p_family and a.valida_ate > now();

  ligada := cfg.corte_em is not null and cfg.compra_abre_em is not null and now() >= cfg.compra_abre_em;

  pion := cfg.corte_em is not null and (
    fam.created_at < cfg.corte_em
    or (cfg.termos_novos_versao is not null and exists (
          select 1 from public.consents c
           where c.family_id = p_family and c.kind = 'baby'
             and c.created_at <= fam.created_at + interval '3 days'
             and string_to_array(c.version, '.')::int[] < string_to_array(cfg.termos_novos_versao, '.')::int[]))
  );

  if pion then
    return query select true, case when ligada then 'pioneira' else 'cobranca_desligada' end, null::timestamptz;
  elsif ass is not null then
    return query select true, case when ligada then 'assinante' else 'cobranca_desligada' end, ass;
  elsif cfg.corte_em is null then
    return query select true, 'cobranca_desligada', null::timestamptz;
  elsif not ligada then
    return query select true, 'cobranca_desligada', fim;
  elsif now() < fim then
    return query select true, 'periodo_gratis', fim;
  else
    return query select false, 'sem_assinatura', fim;
  end if;
end $$;
revoke all on function public.acesso_da_familia(uuid) from public, anon;
grant execute on function public.acesso_da_familia(uuid) to authenticated;

commit;

-- ============ Conferir depois de rodar (não mostra dados de ninguém) ============
--   -- 1. A configuração existe, vazia (cobrança desligada):
--   select * from public.assinatura_config;
--   -- 2. O app não escreve na assinatura, na configuração nem na data de criação da família. Tudo deve dar false:
--   select has_table_privilege('authenticated', 'public.assinaturas', 'INSERT, UPDATE, DELETE') as app_grava_assinatura,
--          has_table_privilege('authenticated', 'public.assinatura_config', 'SELECT, INSERT, UPDATE, DELETE') as app_mexe_na_config,
--          has_column_privilege('authenticated', 'public.families', 'created_at', 'UPDATE') as app_muda_criacao,
--          has_table_privilege('anon', 'public.assinaturas', 'SELECT') as anonimo_le;
--   -- 3. A função existe e só o app logado executa (deve dar 'authenticated' e nada de anon):
--   select has_function_privilege('authenticated', 'public.acesso_da_familia(uuid)', 'EXECUTE') as logado_executa,
--          has_function_privilege('anon', 'public.acesso_da_familia(uuid)', 'EXECUTE') as anonimo_executa;
--
-- ============ Para ligar a cobrança (Patrick, quando for a hora; as duas datas juntas, em um comando só) ============
--   update public.assinatura_config
--      set corte_em = timestamptz '2027-01-03 00:00-03',
--          compra_abre_em = timestamptz '2027-02-02 00:00-03',
--          termos_novos_versao = '2.0';          -- a versão dos Termos que sair em 03/01 (TERMS_VERSION do app)
--   -- Se adiar, mude as duas datas no mesmo comando: compra_abre_em tem que ser pelo menos 30 dias depois do corte.
--   -- Para desligar tudo de novo: update public.assinatura_config set compra_abre_em = null, corte_em = null;
--
-- ============ Assinaturas de famílias já apagadas: guardar 5 anos, depois apagar ============
--   Rodar uma vez por ano (ou quando o Patrick lembrar):
--   delete from public.assinaturas where familia_apagada_em < now() - interval '5 years';
--   Linhas de família que ainda existe ficam enquanto ela existir.
