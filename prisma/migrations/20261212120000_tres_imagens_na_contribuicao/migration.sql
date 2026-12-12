-- RN13: a contribuição passa de 1 imagem para até 3.
--
-- Decisão do PO em 12 de dezembro de 2026, item 8 do PDF "Correções global":
-- "imagens deve carregar em thumb, é permitido enviar até 3 imagens, similar
-- ao post no perfil".
--
-- ## Por que uma tabela, e por que `media_kind` fica
--
-- Três jogos de colunas na mesma linha seriam a mesma divergência que o Hub
-- já pagou em outros lugares: toda leitura passaria a escolher entre três
-- caminhos, e a quarta imagem exigiria uma migration de novo.
--
-- Mas `media_kind` **não** desce para a tabela filha: ele é da contribuição,
-- não de cada arquivo. GIF e imagem continuam excludentes (RN13), então a
-- contribuição tem um tipo só — e é isso que permite o CHECK continuar sendo
-- um CHECK. Com o tipo na filha, "tem mídia?" viraria um EXISTS, que não cabe
-- numa restrição de coluna, e a garantia contra cartão em branco viraria
-- gatilho.
--
-- GIF continua sendo um só: a tela não oferece mais, e o `posicao <= 2` vale
-- para os dois tipos.

CREATE TABLE "answer_media" (
  -- Sem default no banco, como todo id do Hub: quem preenche é o cliente
  -- Prisma. Em SQL cru (seed, gatilho, migration) sai de gen_random_uuid().
  "id"         uuid NOT NULL,
  "answer_id"  uuid NOT NULL,
  -- 0, 1, 2 — a ordem em que a pessoa escolheu, que é a ordem em que a
  -- grade desenha.
  "posicao"    integer NOT NULL,
  -- Caminho no depósito, para imagem; endereço do GIPHY, para GIF.
  "url"        text NOT NULL,
  -- As medidas da imagem **já reduzida**, gravadas no envio. Sem elas a
  -- lista pula quando o arquivo chega.
  "width"      integer,
  "height"     integer,
  -- Só GIF: o primeiro quadro, para ele ficar parado até o hover.
  "still_url"  text,

  CONSTRAINT "answer_media_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "answer_media_answer_id_fkey"
    FOREIGN KEY ("answer_id") REFERENCES "answers"("id") ON DELETE CASCADE,
  CONSTRAINT "answer_media_posicao_valida" CHECK ("posicao" >= 0 AND "posicao" <= 2)
);

-- Uma imagem por posição: é o que impede duas linhas disputarem o mesmo
-- lugar na grade, e o que dá a ordem sem depender da ordem física.
CREATE UNIQUE INDEX "answer_media_answer_id_posicao_key"
  ON "answer_media" ("answer_id", "posicao");

-- A leitura é sempre "as mídias desta contribuição, em ordem".
CREATE INDEX "answer_media_answer_id_posicao_idx"
  ON "answer_media" ("answer_id", "posicao");

-- Transporta o que existe. Toda contribuição com mídia hoje tem exatamente
-- uma, e ela vira a posição 0.
INSERT INTO "answer_media" ("id", "answer_id", "posicao", "url", "width", "height", "still_url")
SELECT gen_random_uuid(), a."id", 0, a."media_url", a."media_width", a."media_height",
       a."media_still_url"
  FROM "answers" a
 WHERE a."media_url" IS NOT NULL;

-- O CHECK passa a olhar o tipo, que continua na contribuição. A ordem
-- importa: trocar antes de largar a coluna, senão a restrição some junto.
ALTER TABLE "answers" DROP CONSTRAINT "answers_texto_ou_midia";
ALTER TABLE "answers"
  ADD CONSTRAINT "answers_texto_ou_midia"
  CHECK (length(btrim("text")) > 0 OR "media_kind" IS NOT NULL);

ALTER TABLE "answers"
  DROP COLUMN "media_url",
  DROP COLUMN "media_width",
  DROP COLUMN "media_height",
  DROP COLUMN "media_still_url";
