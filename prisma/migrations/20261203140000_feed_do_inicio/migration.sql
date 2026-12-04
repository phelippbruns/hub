-- O feed do Início (RN19 reescrita): a última visita e os índices que ele
-- precisa para não varrer o banco.
--
-- O Início era quatro seções com teto, cada uma partindo de `follows` ou das
-- minhas respostas. Virou um feed cronológico com cinco fontes, e duas
-- perguntas novas aparecem:
--
--   1. "desde quando?", para o divisor "Mais cedo nesta semana";
--   2. "o que aconteceu neste intervalo?", em `answers`, `posts` e
--      `event_attendances` — e nenhuma das três tinha índice por data.

SET search_path TO public, extensions;

-- --------------------------------------------------- a última visita

/*
 * Onde fica a última visita ao Início, decidido pelo PO em 3 de dezembro de
 * 2026 entre três opções: coluna no perfil, cookie, ou janela fixa.
 *
 * Coluna, e não cookie, porque a marca precisa atravessar aparelhos: abrir o
 * Hub no celular e depois no computador tem de continuar a mesma leitura, e
 * um cookie zera o divisor em cada navegador e desaparece com os dados do
 * site.
 *
 * **Ela é lida antes de ser escrita**, e isso é regra, não detalhe: o painel
 * do tópico já aprendeu isso com `follows.last_seen_at` — gravar primeiro
 * devolve "agora" na leitura seguinte, e o divisor nunca aparece.
 *
 * Nula em quem nunca abriu o Início. Aí a janela é o piso de 7 dias, que é o
 * mesmo que a pessoa veria no primeiro acesso.
 */
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS inicio_visto_em TIMESTAMPTZ(6);

COMMENT ON COLUMN profiles.inicio_visto_em IS
  'RN19: quando a pessoa abriu o Início pela última vez. Base do divisor "Mais cedo nesta semana". Não confundir com follows.last_seen_at, que é por tópico seguido.';

-- ------------------------------------------------------- os três índices

/*
 * `answers(created_at)` parcial.
 *
 * Três das cinco fontes do feed perguntam "contribuições deste intervalo", e
 * até agora **nenhuma consulta do Hub fazia essa pergunta sem um topic_id**:
 * o índice que existe é `(topic_id, created_at)`, e ele serve para "as
 * contribuições deste tópico". Sem este, cada abertura do Início varreria
 * `answers` inteira.
 *
 * Parcial em `deleted_at IS NULL` porque toda leitura do produto filtra
 * contribuição apagada, e as apagadas não encolhem — elas ficam para a
 * moderação. O índice fica do tamanho do que se lê.
 *
 * Ele serve também à eleição do ciclo de 4 horas, que passou a usar faixa de
 * datas na migration anterior.
 */
CREATE INDEX IF NOT EXISTS answers_created_at_idx
  ON answers (created_at DESC)
  WHERE deleted_at IS NULL;

/*
 * `event_attendances(confirmed_at)`.
 *
 * A tabela tinha chave primária `(event_id, profile_id)` e um índice em
 * `(profile_id)` — as duas perguntas antigas eram "quem vai a este evento" e
 * "a que eventos esta pessoa vai". A pergunta do feed é outra: "quem que eu
 * sigo confirmou presença, e quando" (RN38), e ela ordena por data.
 */
CREATE INDEX IF NOT EXISTS event_attendances_confirmed_at_idx
  ON event_attendances (confirmed_at DESC);

/*
 * `posts(created_at)` parcial.
 *
 * `posts` só tinha índices por `author_id`, porque o blog sempre foi lido de
 * dentro de um perfil (RN39). O feed lê por data, entre os autores que a
 * pessoa segue.
 *
 * `created_at` é a data de publicação: não existe rascunho nem publicação
 * agendada no Hub, então todo post nasce publicado.
 */
CREATE INDEX IF NOT EXISTS posts_created_at_idx
  ON posts (created_at DESC)
  WHERE deleted_at IS NULL;
