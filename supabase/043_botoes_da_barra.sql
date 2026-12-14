-- Soneca — botões da barra inicial, por pessoa (item 127).
-- Rodar uma vez no SQL Editor, antes de publicar a versão do app que traz o botão "Editar".
-- Pode rodar de novo sem problema.
--
-- Guarda os quatro botões que a pessoa escolheu, na ordem da barra. Vazio = padrão do app.
-- É da conta (profiles), não da família: segue a pessoa em qualquer celular.

alter table public.profiles add column if not exists home_buttons text[];

alter table public.profiles drop constraint if exists profiles_home_buttons;
alter table public.profiles add constraint profiles_home_buttons check (
  home_buttons is null or (
    cardinality(home_buttons) = 4
    and home_buttons <@ array['feed','sleep','diaper','pump','food','ninar','med','symptom','care','other']
  )
);

-- O 003 só deixa o app mudar as colunas listadas; a regra de acesso continua: cada um muda só o próprio perfil.
grant update (home_buttons) on public.profiles to authenticated;
