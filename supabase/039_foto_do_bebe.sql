-- REGISTRO: este arquivo já foi rodado à mão no SQL Editor em 09/12/2026 (a coluna photo_path já existe no banco). Ele só faltou no main; está aqui para o histórico.
-- O trecho abaixo "Nada foi rodado" é do rascunho original, de antes de rodar.
-- Soneca — foto do bebê no lugar da inicial (item 38) e fotos da aba Meu bebê (item 89), 09/12/2026.
-- Rascunho para rodar à mão no SQL Editor, DEPOIS do 038 (o bucket privado "momentos" nasce lá). Nada foi rodado.
--
-- babies.photo_path: o caminho da foto do bebê no bucket "momentos" (<family_id>/bebe/<arquivo>.jpg). Vazio = sem foto,
-- e o app mostra a inicial. Quem pode ver, enviar e apagar o arquivo é a regra por família do 038.
--
-- Apagar a conta: o Storage não apaga arquivos por cascata do banco e o Supabase barra o delete direto na tabela
-- storage.objects. Por isso o app apaga os arquivos das famílias que só a pessoa tem (pela API) ANTES de chamar
-- delete_my_account; se algum arquivo não puder ser apagado, a conta não é apagada e o app avisa. Nenhuma mudança
-- na função delete_my_account.

begin;

alter table public.babies add column photo_path text check (char_length(photo_path) <= 200);
grant update (photo_path) on public.babies to authenticated;

commit;

-- Conferir depois de rodar (só leitura):
--   select column_name from information_schema.columns where table_name = 'babies' and column_name = 'photo_path';
