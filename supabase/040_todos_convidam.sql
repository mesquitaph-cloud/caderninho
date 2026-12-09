-- Soneca, item 05: qualquer membro da família convida, e fica guardado quem convidou cada pessoa.
-- Rodar uma vez no SQL Editor, depois do 039.
--
-- O que muda:
--   - invites.invited_by: quem gerou o convite (o banco preenche sozinho com quem está logado; o app não
--     manda esse campo). Convites antigos ficam sem ele, e a tela do convite usa quem criou a família.
--   - Qualquer membro cria convite. Cada membro vê e cancela os que gerou; quem criou a família vê e cancela todos.
--   - invite_info passa a devolver o nome de quem convidou. A coluna continua se chamando creator_name
--     (não quebra o app que já está nos celulares).
-- Continua só de quem criou a família: remover membro, apagar bebê, apagar família (regras de acesso intactas).
-- LGPD: "quem convidou" é dado novo; entra na Política e nos Termos 1.6.

begin;

alter table public.invites
  add column invited_by uuid default auth.uid() references public.profiles(id) on delete set null;

drop policy "criador vê convites"   on public.invites;
drop policy "criador cria convites" on public.invites;
drop policy "criador cancela convites" on public.invites;

create policy "membros veem convites" on public.invites
  for select to authenticated using (public.is_creator(family_id) or (public.is_member(family_id) and invited_by = auth.uid()));
create policy "membros criam convites" on public.invites
  for insert to authenticated with check (public.is_member(family_id));
create policy "membros cancelam convites" on public.invites
  for delete to authenticated using (public.is_creator(family_id) or (public.is_member(family_id) and invited_by = auth.uid()));

-- invited_by não entra nos grants de coluna do 003: o app não escreve nele, só o valor padrão (auth.uid()).

create or replace function public.invite_info(tok text)
returns table (family_name text, creator_name text, is_valid boolean)
language sql stable security definer set search_path = '' as $$
  select f.name, p.display_name, (i.used_at is null and i.expires_at > now())
  from public.invites i
  join public.families f on f.id = i.family_id
  join public.profiles p on p.id = coalesce(i.invited_by, f.creator_id)
  where i.token = tok;
$$;

commit;

-- Conferir depois de rodar (não mostra dados de ninguém):
--   select column_name from information_schema.columns
--    where table_schema = 'public' and table_name = 'invites' and column_name = 'invited_by';   -- 1 linha
--   select policyname from pg_policies where tablename = 'invites' order by 1;                   -- as 3 "membros ..."
