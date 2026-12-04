/**
 * O ciclo do destaque (RN09, RN10, RN11).
 *
 * A eleição mora no banco, em `hub_virar_ciclo()`: é uma consulta, e o
 * resultado precisa existir mesmo sem ninguém acessando o site na hora da
 * virada. Aqui ficam as leituras e o gatilho manual.
 *
 * **O ciclo vira a cada 4 horas** desde 3 de dezembro de 2026, quando o PO
 * reescreveu a RN09 — eram 24 horas, viradas à meia-noite. As bordas caem
 * em 00h, 04h, 08h, 12h, 16h e 20h no fuso de `hub_cycle_timezone()`.
 *
 * Duas noções de tempo convivem no banco e **não podem ser confundidas**:
 *
 * - `hub_ciclo_atual(now())` é **a janela**, e é o que a eleição mede;
 * - `hub_cycle_date(now())` é **o dia**, e é o que sustenta os limites
 *   diários da RN07 (10 tópicos) e da RN21 (10 convites), mais o aviso
 *   diário da RN34.
 *
 * Trocar a segunda pela primeira transformaria os dois limites em "10 por
 * 4 horas" sem derrubar nenhum teste. Está escrito na migration também.
 */
import { prisma } from "./prisma";
import { enderecosDeMidia } from "@/lib/midia/deposito";
import { viewerProfileId, type Viewer } from "./viewer";

export type Destaque = {
  id: string;
  slug: string;
  name: string;
  description: string;
  autor: { id: string; name: string; handle: string } | null;
  /** Quantas pessoas diferentes o elegeram, na janela anterior. */
  pessoasQueElegeram: number;
  /** Como está agora: estes números continuam correndo. */
  pessoas: number;
  respostas: number;
  /**
   * A última contribuição do tópico, para o cartão mostrar **o que está
   * sendo dito agora**.
   *
   * O protótipo v6 põe isso dentro do cartão escuro, e é o que faz alguém
   * entrar: um título e dois números dizem que há movimento, mas não dizem
   * qual. Nulo no tópico que ainda só tem a abertura.
   */
  ultima: {
    texto: string;
    autorNome: string;
    autorHandle: string;
    autorAvatarUrl: string | null;
    quando: Date;
  } | null;
  /** As primeiras caras de quem participou, para o rodapé do cartão. */
  primeirosRostos: { nome: string; avatarUrl: string | null }[];
  /**
   * **Preenchido quando o destaque é a conversa de um encontro** (RN38).
   *
   * É o que decide o endereço do cartão: `enderecoDeConversa` leva ao evento
   * em vez de `?t=<slug>`, porque o slug `evento:<id>` não abre painel
   * nenhum. Sem este campo o destaque seria um cartão que não vai a
   * lugar nenhum — e foi por isso que a exibição ficou filtrada até a área
   * de comentários existir.
   */
  eventoId: string | null;
};

/**
 * O destaque desta janela de 4 horas, ou nada.
 *
 * Comunidade sem contribuições na janela anterior **não ganha destaque** — e
 * a página mostra os tópicos na ordem normal, em vez de inventar um
 * primeiro lugar que ninguém disputou.
 */
export async function destaqueDaJanela(communityId: string): Promise<Destaque | null> {
  const linhas = await prisma.$queryRaw<
    {
      id: string;
      slug: string;
      name: string;
      description: string;
      evento_id: string | null;
      autor_id: string | null;
      autor_nome: string | null;
      autor_handle: string | null;
      elegeram: number;
      pessoas: string;
      respostas: string;
      ultima_texto: string | null;
      ultima_nome: string | null;
      ultima_handle: string | null;
      ultima_avatar: string | null;
      ultima_quando: Date | null;
    }[]
  >`
    SELECT t.id, t.slug, t.name, t.description, t.event_id AS evento_id,
           p.id AS autor_id, p.name AS autor_nome, p.handle AS autor_handle,
           h.distinct_respondents AS elegeram,
           (SELECT count(DISTINCT a.author_id) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS pessoas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS respostas,
           u.text AS ultima_texto,
           u.name AS ultima_nome,
           u.handle AS ultima_handle,
           u.avatar_url AS ultima_avatar,
           u.created_at AS ultima_quando
      FROM hot_topics h
      -- conversa-de-evento: **nem a eleição nem a exibição filtram, agora.**
      --
      -- A conversa de um encontro concorre ao destaque como qualquer tópico:
      -- encontro que gera conversa é movimento, e movimento é o que o ciclo
      -- mede (decisão do PO). Quem escolhe o vencedor é hub_virar_ciclo, no
      -- banco, e ela nunca filtrou.
      --
      -- A exibição filtrou até 26 de novembro de 2026, e por um motivo
      -- concreto: o cartão levava a /c/<com>?t=<slug>, e o slug da conversa é
      -- evento:<id>, um painel que não abre. Agora event_id vem junto e
      -- enderecoDeConversa manda o cartão para o encontro.
      JOIN topics t ON t.id = h.topic_id AND t.deleted_at IS NULL
      LEFT JOIN profiles p ON p.id = t.author_id
      -- A última contribuição, pelo mesmo LATERAL da lista de tópicos: é
      -- o que permite ao banco usar o índice (topic_id, created_at).
      -- Sem backtick no comentário: ele fecharia este template.
      LEFT JOIN LATERAL (
        SELECT a.text, a.created_at, ap.name, ap.handle, ap.avatar_url
          FROM answers a
          LEFT JOIN profiles ap ON ap.id = a.author_id
         WHERE a.topic_id = t.id AND a.deleted_at IS NULL
         ORDER BY a.created_at DESC
         LIMIT 1
      ) u ON true
     WHERE h.community_id = ${communityId}::uuid
       AND h.cycle_start = hub_ciclo_atual(now())
     LIMIT 1
  `;

  const linha = linhas[0];
  if (!linha) return null;

  /*
   * As caras de quem participou, para o rodapé do cartão.
   *
   * Consulta separada, e não um `array_agg` na de cima: ela traz até seis
   * linhas e a de cima traz uma, e juntá-las faria o Postgres repetir o
   * tópico seis vezes para montar o mesmo resultado.
   */
  const rostos = await prisma.$queryRaw<{ nome: string; avatar: string | null }[]>`
    SELECT DISTINCT ON (ap.id) ap.name AS nome, ap.avatar_url AS avatar
      FROM answers a
      JOIN profiles ap ON ap.id = a.author_id
     WHERE a.topic_id = ${linha.id}::uuid AND a.deleted_at IS NULL
     LIMIT 6
  `;

  // Os endereços das fotos são assinados numa chamada só, a última
  // contribuição junto com os rostos.
  const assinados = await enderecosDeMidia([
    linha.ultima_avatar,
    ...rostos.map((rosto) => rosto.avatar),
  ]);

  return {
    id: linha.id,
    slug: linha.slug,
    name: linha.name,
    description: linha.description,
    autor:
      linha.autor_id && linha.autor_nome && linha.autor_handle
        ? { id: linha.autor_id, name: linha.autor_nome, handle: linha.autor_handle }
        : null,
    pessoasQueElegeram: linha.elegeram,
    pessoas: Number(linha.pessoas),
    respostas: Number(linha.respostas),
    ultima:
      linha.ultima_nome && linha.ultima_handle && linha.ultima_quando
        ? {
            texto: linha.ultima_texto ?? "",
            autorNome: linha.ultima_nome,
            autorHandle: linha.ultima_handle,
            autorAvatarUrl: assinados.at(0) ?? null,
            quando: linha.ultima_quando,
          }
        : null,
    primeirosRostos: rostos.map((rosto, i) => ({
      nome: rosto.nome,
      avatarUrl: assinados.at(i + 1) ?? null,
    })),
    eventoId: linha.evento_id,
  };
}

export type MinhaPosicao = {
  topicId: string;
  slug: string;
  name: string;
  posicao: number;
  pessoas: number;
};

/**
 * Onde o tópico da pessoa está na disputa **em andamento**.
 *
 * É o que sustenta a linha "Seu tópico está em 2º no ciclo". Fora do pódio
 * não aparece: a linha serve para dizer "está perto", não para informar que
 * você é o décimo quarto.
 *
 * A disputa de agora é a **janela de 4 horas** em curso, que fecha na
 * próxima borda — por isso os números mudam ao longo do dia, e por isso
 * zeram seis vezes. Antes de 3 de dezembro de 2026 a janela era o dia.
 */
export async function posicaoDoMeuTopico(
  viewer: Viewer,
  communityId: string,
  ateAPosicao = 3,
): Promise<MinhaPosicao | null> {
  const me = viewerProfileId(viewer);
  if (!me) return null;

  const linhas = await prisma.$queryRaw<
    { topic_id: string; slug: string; name: string; posicao: string; pessoas: string }[]
  >`
    WITH disputa AS (
      SELECT t.id AS topic_id, t.slug, t.name, t.author_id, t.created_at,
             count(DISTINCT a.author_id) AS pessoas
        FROM topics t
        JOIN answers a ON a.topic_id = t.id
                      AND a.deleted_at IS NULL
                      -- A janela em curso, como faixa: o índice de
                      -- answers(created_at) serve, e a função sobre coluna
                      -- que estava aqui antes nunca serviu.
                      AND a.created_at >= hub_ciclo_atual(now())
       WHERE t.community_id = ${communityId}::uuid AND t.deleted_at IS NULL
       -- RN38: a conversa de um evento não aparece em tela de tópico.
         AND t.event_id IS NULL
       GROUP BY t.id, t.slug, t.name, t.author_id, t.created_at
    )
    /*
     * A classificação é calculada numa etapa e filtrada na seguinte.
     *
     * Filtrar o autor na mesma consulta da janela daria errado: o WHERE roda
     * antes da janela, então a classificação sairia sobre o meu tópico
     * sozinho e eu estaria sempre em primeiro.
     */
    , classificados AS (
      SELECT topic_id, slug, name, author_id, pessoas,
             rank() OVER (ORDER BY pessoas DESC, created_at ASC) AS posicao
        FROM disputa
    )
    SELECT topic_id, slug, name, pessoas, posicao
      FROM classificados
     WHERE author_id = ${me}::uuid
     LIMIT 1
  `;

  const linha = linhas[0];
  if (!linha) return null;

  const posicao = Number(linha.posicao);
  if (posicao > ateAPosicao) return null;

  return {
    topicId: linha.topic_id,
    slug: linha.slug,
    name: linha.name,
    posicao,
    pessoas: Number(linha.pessoas),
  };
}

/**
 * Vira o ciclo à mão.
 *
 * Existe para os testes e para a hora em que o agendamento não rodar.
 *
 * O argumento é o **início da janela a contar**, não a janela em que o
 * destaque aparece: `hub_virar_ciclo` conta a janela que recebe e grava o
 * resultado na seguinte. Sem argumento, conta a janela que acabou de
 * fechar.
 *
 * Ele era um `Date` tratado como dia (`toISOString().slice(0, 10)`), e
 * passar um instante ali **jogava a hora no lixo em silêncio** — era o que
 * tornava o ciclo de 4 horas impossível de testar sem mexer aqui.
 *
 * Devolve quantas comunidades ganharam destaque. Rodar duas vezes na mesma
 * janela devolve zero na segunda, e isso é o esperado.
 */
export async function virarCiclo(inicioDaJanela?: Date): Promise<number> {
  const linhas = inicioDaJanela
    ? await prisma.$queryRaw<{ eleitos: number }[]>`
        SELECT hub_virar_ciclo(${inicioDaJanela}::timestamptz) AS eleitos
      `
    : await prisma.$queryRaw<{ eleitos: number }[]>`
        SELECT hub_virar_ciclo(hub_ciclo_anterior(now())) AS eleitos
      `;

  return linhas[0]?.eleitos ?? 0;
}

/** O que o agendamento faz: elege a janela atual, se ainda não elegeu. */
export async function virarCicloPendente(): Promise<number> {
  const linhas = await prisma.$queryRaw<{ eleitos: number }[]>`
    SELECT hub_ciclo_pendente() AS eleitos
  `;
  return linhas[0]?.eleitos ?? 0;
}
