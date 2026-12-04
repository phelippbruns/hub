-- A fila do Início (F25): o feed deixa de ser "o que aconteceu" e passa a ser
-- uma fila que a pessoa consome.
--
-- Decidido pelo PO em 3 e 4 de dezembro de 2026. O cartão sai do Início
-- quando a pessoa abre o destino dele, e volta quando há atividade nova de
-- **outra** pessoa.

SET search_path TO public, extensions;

/*
 * A marca de "já li este item", por pessoa e por objeto.
 *
 * **Tabela própria, e não uma coluna em cada lugar.** Os três tipos de item
 * do feed vivem em tabelas diferentes — `topics`, `events` e `posts` — e a
 * marca é da relação entre a pessoa e o item, não do item. Uma coluna em cada
 * uma seria a mesma regra escrita três vezes, e a quarta nasceria errada.
 *
 * `lido_em` é o instante, não um booleano: é ele que decide se o item volta.
 * A regra é "voltou se há atividade de outra pessoa **depois** da marca", e
 * isso é uma comparação de datas — com booleano seria preciso apagar a linha
 * a cada atividade nova, e aí o histórico de que a pessoa leu desapareceria.
 *
 * Sem chave estrangeira para o objeto, de propósito: `objeto_id` aponta para
 * três tabelas conforme o `tipo`, e uma FK só poderia apontar para uma. O
 * preço é que apagar um tópico deixa a marca órfã — e isso não custa nada,
 * porque a leitura sempre parte do item para a marca, nunca o contrário.
 */
CREATE TABLE IF NOT EXISTS feed_lidos (
  profile_id uuid        NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  tipo       text        NOT NULL,
  objeto_id  uuid        NOT NULL,
  lido_em    timestamptz(6) NOT NULL DEFAULT now(),

  CONSTRAINT feed_lidos_pkey PRIMARY KEY (profile_id, tipo, objeto_id),
  CONSTRAINT feed_lidos_tipo_check CHECK (tipo IN ('topico', 'evento', 'post'))
);

COMMENT ON TABLE feed_lidos IS
  'RN19/F25: o que cada pessoa já leu no feed do Início. O item volta quando há atividade de outra pessoa depois de lido_em.';

/*
 * O índice da leitura: o feed pergunta "o que **eu** já li", sempre com o
 * profile_id na mão. A chave primária já serve a isso — ela começa por
 * profile_id —, então não há índice extra. Está escrito para a próxima pessoa
 * não acrescentar um por via das dúvidas.
 */
