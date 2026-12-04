-- O ciclo passa a virar a cada 4 horas (RN09, reescrita pelo PO em 3 de
-- dezembro de 2026).
--
-- Era um ciclo por dia, virado à meia-noite. Agora são seis por dia, nas
-- horas cheias do fuso do ciclo: 00h, 04h, 08h, 12h, 16h e 20h. O destaque
-- continua sendo o tópico com mais **pessoas diferentes** contribuindo no
-- ciclo anterior, e a RN10 continua valendo — só que agora ela fala de
-- ciclo, não de dia.
--
-- ## O que esta migration NÃO toca, e por que isso é o ponto mais
-- ## importante dela
--
-- `hub_cycle_date()` **fica exatamente como está.** Ela não é só o relógio
-- da eleição: é o relógio dos **limites diários** do Hub.
--
--   * `topics.cycle_date`, preenchido por gatilho, sustenta o índice único
--     `topics_one_per_author_per_day` — a RN07, 10 tópicos por pessoa por
--     dia em cada comunidade;
--   * `cabin_invites.cycle_date`, pelo mesmo caminho, sustenta a RN21, 10
--     convites por dia.
--
-- Trocar `hub_cycle_date()` para janelas de 4 horas transformaria as duas
-- regras em "10 por 4 horas" — ou seja, **60 tópicos e 60 convites por
-- dia** — sem derrubar um único teste, porque nenhum deles afirma a
-- duração da janela: eles afirmam "o décimo primeiro é recusado", e isso
-- continuaria verdade dentro de cada janela.
--
-- Por isso o ciclo de 4 horas ganha funções próprias, e as duas noções
-- passam a conviver com nomes diferentes: `hub_cycle_date()` é **o dia**, e
-- `hub_ciclo_atual()` é **a janela**.
--
-- O segundo motivo para ela sobreviver: `hub_ciclo_pendente()` dispara
-- `hub_avisar_topicos_seguidos(dia)`, que é o aviso **diário** dos tópicos
-- seguidos (RN34, no singular, "aviso diário"). Preso à janela, ele sairia
-- seis vezes por dia, que é o oposto do que a regra pede.

SET search_path TO public, extensions;

-- --------------------------------------------------- o relógio da janela

/*
 * Quanto dura um ciclo. Função, e não número escrito em cada consulta,
 * pelo mesmo motivo que o fuso é função: trocar de 4 para 6 horas um dia
 * tem de ser uma edição, não uma caçada.
 */
CREATE OR REPLACE FUNCTION hub_ciclo_duracao() RETURNS interval
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
  AS $$ SELECT interval '4 hours' $$;

COMMENT ON FUNCTION hub_ciclo_duracao() IS
  'RN09: quanto dura um ciclo. Quatro horas desde 3 de dezembro de 2026.';

/*
 * O início da janela de 4 horas a que um instante pertence.
 *
 * A conta é feita **no fuso do ciclo**, e não em UTC, para as bordas
 * caírem em 00h, 04h, 08h… na hora de quem usa o Hub. Em UTC elas cairiam
 * em 21h, 01h, 05h… no horário de Brasília, e "o ciclo das 4" deixaria de
 * querer dizer alguma coisa para quem olha o relógio.
 *
 * `at AT TIME ZONE tz` devolve um timestamp sem fuso (a hora local); o
 * segundo `AT TIME ZONE tz` traz de volta para timestamptz. Os dois usos
 * do mesmo operador parecem redundantes e não são — ele muda de direção
 * conforme o tipo que recebe.
 */
CREATE OR REPLACE FUNCTION hub_ciclo_atual(at timestamptz) RETURNS timestamptz
  LANGUAGE sql STABLE PARALLEL SAFE
  AS $$
    SELECT (
      date_trunc('day', at AT TIME ZONE hub_cycle_timezone())
        + make_interval(
            hours => (
              extract(hour FROM at AT TIME ZONE hub_cycle_timezone())::int
                / extract(hour FROM hub_ciclo_duracao())::int
            ) * extract(hour FROM hub_ciclo_duracao())::int
          )
    ) AT TIME ZONE hub_cycle_timezone()
  $$;

COMMENT ON FUNCTION hub_ciclo_atual(timestamptz) IS
  'RN09: o início da janela de ciclo a que um instante pertence, no fuso de hub_cycle_timezone(). Não confundir com hub_cycle_date(), que é o DIA e sustenta os limites diários da RN07 e da RN21.';

/* A janela de trás: a que acabou de fechar. */
CREATE OR REPLACE FUNCTION hub_ciclo_anterior(at timestamptz) RETURNS timestamptz
  LANGUAGE sql STABLE PARALLEL SAFE
  AS $$ SELECT hub_ciclo_atual(at) - hub_ciclo_duracao() $$;

COMMENT ON FUNCTION hub_ciclo_anterior(timestamptz) IS
  'RN09: o início da janela anterior à de um instante. É a janela que a eleição conta.';

-- E o comentário de hub_cycle_date deixa de ser só "o dia do ciclo": ele
-- passa a dizer o que ela sustenta, porque foi essa ambiguidade que quase
-- fez o ciclo de 4 horas quebrar a RN07 e a RN21 em silêncio.
COMMENT ON FUNCTION hub_cycle_date(timestamptz) IS
  'O DIA a que um instante pertence, no fuso do ciclo. Relógio dos limites diários: topics.cycle_date (RN07) e cabin_invites.cycle_date (RN21), e do aviso diário da RN34. NÃO é a janela de eleição — essa é hub_ciclo_atual().';

-- --------------------------------------------- hot_topics troca de chave

/*
 * `cycle_date date` vira `cycle_start timestamptz`.
 *
 * As linhas que existem guardavam o **dia em que o destaque valia**, e
 * passam a guardar a meia-noite desse dia no fuso do ciclo — que é
 * exatamente a primeira janela do dia. Nenhum destaque se perde e nenhum
 * muda de lugar.
 */
-- `TIMESTAMPTZ(6)`, e não `timestamptz` solto: é a precisão que o
-- `@db.Timestamptz(6)` do schema declara, e é a de todas as outras colunas
-- de data do Hub. Sem ela a coluna nasce com precisão padrão, o schema do
-- Prisma passa a descrever um banco que não existe, e a divergência só
-- aparece na próxima vez que alguém comparar os dois.
ALTER TABLE hot_topics ADD COLUMN IF NOT EXISTS cycle_start TIMESTAMPTZ(6);

UPDATE hot_topics
   SET cycle_start = (cycle_date::timestamp) AT TIME ZONE hub_cycle_timezone()
 WHERE cycle_start IS NULL;

ALTER TABLE hot_topics ALTER COLUMN cycle_start SET NOT NULL;

ALTER TABLE hot_topics DROP CONSTRAINT hot_topics_pkey;
ALTER TABLE hot_topics ADD CONSTRAINT hot_topics_pkey
  PRIMARY KEY (community_id, cycle_start);

ALTER TABLE hot_topics DROP COLUMN cycle_date;

COMMENT ON COLUMN hot_topics.cycle_start IS
  'RN09: a janela de 4 horas em que este destaque é exibido. A eleição contou a janela anterior a ela.';

-- ------------------------------------------------------------- a eleição

/*
 * A assinatura muda de `date` para `timestamptz`, e a antiga **tem de
 * morrer**.
 *
 * Deixar as duas conviveria mal: `hub_virar_ciclo(hub_cycle_date(now()) -
 * 1)` continuaria resolvendo para a versão de `date`, que fala de uma
 * coluna que esta migration acabou de apagar. O erro só apareceria quando
 * alguém rodasse o ciclo à mão.
 */
DROP FUNCTION IF EXISTS hub_virar_ciclo(date);

CREATE OR REPLACE FUNCTION hub_virar_ciclo(inicio timestamptz) RETURNS integer
  LANGUAGE plpgsql
  SET search_path = public, extensions
  AS $$
  DECLARE
    eleitos integer;
    fim timestamptz := inicio + hub_ciclo_duracao();
  BEGIN
    WITH disputa AS (
      SELECT
        t.community_id,
        t.id AS topic_id,
        t.author_id,
        count(DISTINCT a.author_id) AS pessoas,
        t.created_at
      FROM topics t
      /*
       * A janela virou **predicado de faixa**, e isso não é cosmético.
       *
       * Antes era `hub_cycle_date(a.created_at) = dia`: função sobre
       * coluna, que nenhum índice de `answers` consegue servir. A eleição
       * varria as contribuições para descobrir as do dia.
       *
       * `created_at >= inicio AND < fim` usa índice, e a janela ainda é
       * seis vezes menor. A eleição a cada 4 horas custa menos do que a de
       * uma vez por dia custava.
       */
      JOIN answers a
        ON a.topic_id = t.id
       AND a.deleted_at IS NULL
       AND a.created_at >= inicio
       AND a.created_at < fim
      JOIN communities c ON c.id = t.community_id AND c.deleted_at IS NULL
      WHERE t.deleted_at IS NULL
        -- RN10: o vencedor do ciclo anterior fica de fora desta disputa.
        -- Antes isso olhava o dia; agora olha a janela de trás, que é a
        -- mesma frase um nível abaixo.
        AND NOT EXISTS (
          SELECT 1 FROM hot_topics h
           WHERE h.community_id = t.community_id
             AND h.cycle_start = inicio
             AND h.topic_id = t.id
        )
      GROUP BY t.community_id, t.id, t.author_id, t.created_at
    ),
    vencedores AS (
      SELECT DISTINCT ON (community_id)
        community_id, topic_id, author_id, pessoas
      FROM disputa
      ORDER BY community_id, pessoas DESC, created_at ASC
    ),
    gravados AS (
      INSERT INTO hot_topics (community_id, cycle_start, topic_id, distinct_respondents)
      SELECT community_id, fim, topic_id, pessoas FROM vencedores
      -- Rodar de novo na mesma janela não muda nada: é o que torna a
      -- recuperação de uma janela perdida segura.
      ON CONFLICT (community_id, cycle_start) DO NOTHING
      RETURNING community_id, topic_id
    )
    SELECT count(*) INTO eleitos FROM gravados;

    /*
     * O aviso "seu tópico está em destaque" (F15), com um teto novo.
     *
     * **No máximo um por pessoa por dia** (decisão do PO, 3 de dezembro de
     * 2026). Com seis eleições por dia, o aviso de antes — um por vitória —
     * mandaria até seis mensagens pelo mesmo tópico para a mesma pessoa, e o
     * destaque deixaria de ser notícia para virar barulho.
     *
     * O teto é por **dia**, e é por isso que `hub_cycle_date()` aparece
     * aqui: a janela mede a disputa, o dia mede a paciência de quem recebe.
     *
     * `DISTINCT ON (t.author_id)` não é zelo: vencer em duas comunidades na
     * mesma janela são duas linhas, e o `NOT EXISTS` não vê o que o próprio
     * comando está inserindo. Sem ele, o teto de um por dia viraria dois.
     */
    INSERT INTO notifications (id, profile_id, kind, payload)
    SELECT DISTINCT ON (t.author_id)
           gen_random_uuid(), t.author_id, 'topic_became_hot',
           jsonb_build_object(
             'communityId', h.community_id,
             'topicId', h.topic_id,
             'cycleStart', h.cycle_start
           )
      FROM hot_topics h
      JOIN topics t ON t.id = h.topic_id
      -- RN34: respeita o interruptor na hora de criar, nunca na de ler.
      -- Guardar o aviso que alguém desligou e filtrar depois seria guardar
      -- o que ninguém pediu — e bastaria uma consulta esquecer o filtro.
      JOIN profiles p ON p.id = t.author_id
                     AND p.deleted_at IS NULL
                     AND p.notify_topic_became_hot
     WHERE h.cycle_start = fim
       AND t.author_id IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM notifications n
          WHERE n.profile_id = t.author_id
            AND n.kind = 'topic_became_hot'
            AND hub_cycle_date(n.created_at) = hub_cycle_date(now())
       )
     ORDER BY t.author_id, h.created_at;

    RETURN eleitos;
  END;
  $$;

COMMENT ON FUNCTION hub_virar_ciclo(timestamptz) IS
  'RN09/RN10: elege o destaque de cada comunidade a partir das contribuições da janela de 4 horas que começa no instante informado, e o exibe na janela seguinte. Idempotente. RN34: avisa quem deixou o aviso ligado, no máximo uma vez por dia por pessoa.';

-- ---------------------------------------------------------- o agendamento

/*
 * O `pg_cron` continua de hora em hora, e isso é de propósito.
 *
 * As bordas das janelas caem em horas cheias, e o fuso de São Paulo é um
 * deslocamento de horas inteiras, então a hora cheia em UTC é hora cheia
 * aqui também: o agendamento de hora em hora acerta todas as seis bordas.
 *
 * E ele erra para o lado seguro. Um agendamento de 4 em 4 horas que
 * perdesse uma execução deixaria a comunidade **sem destaque por quatro
 * horas**; de hora em hora, o atraso máximo é de uma hora. É a mesma razão
 * que está escrita no CLAUDE.md desde o ciclo diário, e ela só ficou mais
 * forte com seis eleições por dia em vez de uma.
 *
 * Janela passada não se recupera: o destaque de uma janela que já fechou
 * não é exibido em lugar nenhum, então não há o que salvar. O que importa é
 * que a janela **atual** seja eleita, e é isso que esta função garante.
 */
CREATE OR REPLACE FUNCTION hub_ciclo_pendente() RETURNS integer
  LANGUAGE plpgsql
  SET search_path = public, extensions
  AS $$
  DECLARE
    atual timestamptz := hub_ciclo_atual(now());
  BEGIN
    /*
     * O aviso diário continua **diário**, e continua antes do retorno
     * antecipado.
     *
     * Ele não depende de ter havido destaque: quem segue um tópico que
     * recebeu contribuições merece saber, mesmo que nenhuma comunidade
     * tenha elegido alguém. E ele é idempotente por dia, então as seis
     * chamadas de hoje gravam um aviso só.
     */
    PERFORM hub_avisar_topicos_seguidos(hub_cycle_date(now()) - 1);

    IF EXISTS (SELECT 1 FROM hot_topics WHERE cycle_start = atual) THEN
      RETURN 0;
    END IF;

    RETURN hub_virar_ciclo(atual - hub_ciclo_duracao());
  END;
  $$;

COMMENT ON FUNCTION hub_ciclo_pendente() IS
  'F10/F15: manda o aviso diário dos tópicos seguidos e elege o destaque da janela atual, se ainda não foi eleito. É o que o pg_cron chama, de hora em hora.';
