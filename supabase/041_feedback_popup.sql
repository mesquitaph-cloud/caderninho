-- Soneca — respostas do popup do criador (item 105, 09/12/2026).
-- Rodar uma vez no SQL Editor, ANTES de publicar o app novo: sem ele, o Enviar do popup dá erro.
--
-- As respostas vão para a mesma tabela feedback (005), com kind = 'popup':
--   - window_answer: a resposta sobre a janela de sono ('quase_sempre', 'as_vezes', 'raramente') ou vazio;
--   - message: o que a pessoa escreveu; passa a ser opcional, mas uma das duas precisa vir.
-- Pelo app continua só dando para enviar; o limite de 10 por dia vale também aqui.

begin;

alter table public.feedback add column window_answer text
  check (window_answer in ('quase_sempre','as_vezes','raramente'));

alter table public.feedback alter column message drop not null;
alter table public.feedback add constraint feedback_tem_resposta
  check (message is not null or window_answer is not null);

alter table public.feedback drop constraint feedback_kind_check;
alter table public.feedback add constraint feedback_kind_check check (kind in ('idea','bug','popup'));

grant insert (window_answer) on public.feedback to authenticated;

commit;

-- Para ler (SQL Editor → New query), contando as respostas da janela:
--
--   select window_answer, count(*) from public.feedback where kind = 'popup' group by 1;
--
-- E as mensagens: a consulta no fim do 005, acrescentando f.window_answer.
