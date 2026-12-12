-- A imagem sobe sozinha, antes de a contribuição ou o post existirem.
--
-- O PO levou 413 (Content Too Large) ao pôr quatro fotos num post, em 13 de
-- dezembro de 2026. A plataforma onde o Hub roda corta a requisição em 4,5 MB,
-- e todas as fotos viajavam juntas no envio — dez fotos num post, três numa
-- contribuição. O limite por foto é 4 MB, então duas já estouravam.
--
-- Cada foto passa a subir na hora em que é escolhida, numa requisição só dela.
-- Esta tabela é o recibo: ela guarda o caminho no depósito e diz de quem é.
--
-- **O navegador nunca manda um caminho.** Ele manda o id desta linha, e o
-- servidor resolve o caminho para o dono dela — é a mesma impossibilidade que
-- o documento do post já tinha com o índice do arquivo. Aceitar o caminho
-- vindo do formulário deixaria qualquer pessoa apontar para a foto de outra.
CREATE TABLE media_uploads (
  -- Sem default: nenhum default do Prisma existe no banco, e todo INSERT em
  -- SQL cru precisa escrever o id. Aqui quem escreve é o cliente Prisma.
  id uuid PRIMARY KEY,
  profile_id uuid NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  -- O caminho no depósito privado, nunca um endereço.
  path text NOT NULL,
  width integer,
  height integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- A consulta é sempre "estes ids, e são meus?".
CREATE INDEX media_uploads_profile_idx ON media_uploads (profile_id, created_at);

-- O navegador não alcança esta tabela: `anon` e `authenticated` não têm
-- privilégio nenhum nela, como em toda tabela do Hub desde a migration
-- 20261124120000. O RLS fica ligado como segunda barreira.
ALTER TABLE media_uploads ENABLE ROW LEVEL SECURITY;
