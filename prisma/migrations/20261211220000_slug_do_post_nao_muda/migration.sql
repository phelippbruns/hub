-- **O endereço de um post não muda quando o título muda.**
--
-- Medido em 11 de dezembro de 2026, com o modal de post aberto: corrigir o
-- título e publicar fazia o gatilho regerar o slug, e aí o `?post=<slug>`
-- que estava na barra de endereço deixava de apontar para post nenhum. O
-- servidor revalidava o perfil **antes** de o navegador navegar, então o
-- modal — e o editor dentro dele — desmontava no meio do caminho: a pessoa
-- publicava a correção e o post **desaparecia da tela**, sem erro nenhum.
--
-- E o estrago maior era fora da tela: `/<handle>/<post>` é o endereço
-- canônico, o que se cola numa conversa e o que carrega a prévia do link.
-- Um acerto de vírgula no título derrubava todos os links já compartilhados
-- daquele post. É a mesma regra que o Hub já cumpre em @ e em tópico:
-- endereço que já existiu nunca vira 404.
--
-- A partir daqui o slug é escrito **uma vez**, no INSERT. O UPDATE só o
-- preenche se por algum motivo ele estiver vazio.
CREATE OR REPLACE FUNCTION posts_set_slug() RETURNS trigger
  LANGUAGE plpgsql
  SET search_path = public, extensions
  AS $$
  DECLARE
    base text;
    tentativa text;
    sufixo int := 1;
  BEGIN
    IF TG_OP = 'UPDATE' AND NEW.slug <> '' THEN
      RETURN NEW;
    END IF;

    base := public.hub_slug(NEW.title);
    -- Título só de símbolos ainda precisa de endereço.
    IF base = '' THEN
      base := 'post';
    END IF;

    tentativa := base;
    WHILE EXISTS (
      SELECT 1 FROM posts p
       WHERE p.author_id IS NOT DISTINCT FROM NEW.author_id
         AND p.slug = tentativa
         AND p.id <> NEW.id
    )
    LOOP
      sufixo := sufixo + 1;
      tentativa := base || '-' || sufixo;
    END LOOP;

    NEW.slug := tentativa;
    RETURN NEW;
  END;
  $$;
