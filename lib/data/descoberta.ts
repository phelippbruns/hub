/**
 * Descoberta: Explorar, busca e Universos (F06).
 *
 * RN05: comunidade com menos de 20 membros **não aparece** em Explorar nem no
 * Universo — só na busca. É o que impede o Hub de parecer um cemitério de
 * comunidades vazias, sem esconder nada de quem procura pelo nome.
 */
import { prisma } from "./prisma";
import { NotFoundError } from "./errors";
import { viewerProfileId, type Viewer } from "./viewer";
import { EXPLORE_MIN_MEMBERS } from "./communities";
import { comAvatares, enderecoDeMidia } from "@/lib/midia/deposito";
import type { DestaqueDoInicio } from "./inicio";

/** Linha de comunidade, como as telas 9, 10 e 11 mostram. */
export type ComunidadeNaLista = {
  id: string;
  /** O endereço em /c/<slug>. */
  slug: string;
  name: string;
  intro: string;
  coverUrl: string | null;
  membersCount: number;
  universo: { id: string; name: string; slug: string };
  /** Se quem está olhando já é membro — define o estado do botão #. */
  souMembro: boolean;
  /** Respostas de hoje, no fuso do ciclo. Só a página do Universo mostra. */
  respostasHoje?: number;
};

type LinhaCrua = {
  id: string;
  slug: string;
  name: string;
  intro: string;
  cover_url: string | null;
  members_count: number;
  universe_id: string;
  universe_name: string;
  universe_slug: string;
  sou_membro: boolean;
  respostas_hoje: string | null;
};

function montar(linha: LinhaCrua): ComunidadeNaLista {
  return {
    id: linha.id,
    slug: linha.slug,
    name: linha.name,
    intro: linha.intro,
    // Preenchido depois por `comCapas`: assinar é assíncrono.
    coverUrl: linha.cover_url,
    membersCount: linha.members_count,
    universo: { id: linha.universe_id, name: linha.universe_name, slug: linha.universe_slug },
    souMembro: linha.sou_membro,
    ...(linha.respostas_hoje === null ? {} : { respostasHoje: Number(linha.respostas_hoje) }),
  };
}

/**
 * Explorar: os Universos e a lista "Para você".
 *
 * A regra do "Para você" é simples e dá para explicar numa frase:
 * **comunidades dos Universos onde você já está, nas quais ainda não entrou,
 * as maiores primeiro.** Sem nenhuma, as maiores do Hub.
 *
 * Recomendação de verdade é outra feature. Uma regra que cabe numa frase é
 * melhor do que uma caixa-preta agora — dá para explicar a quem pergunta por
 * que viu aquilo.
 */
export async function paraVoce(
  viewer: Viewer,
  limite = 10,
  minimoDeMembros = EXPLORE_MIN_MEMBERS,
): Promise<ComunidadeNaLista[]> {
  const me = viewerProfileId(viewer);

  const linhas = await prisma.$queryRaw<LinhaCrua[]>`
    WITH meus_universos AS (
      SELECT DISTINCT c.universe_id
        FROM memberships m
        JOIN communities c ON c.id = m.community_id
       WHERE m.profile_id = ${me}::uuid AND m.banned_at IS NULL
    )
    SELECT c.id, c.slug, c.name, c.intro, c.cover_url, c.members_count,
           u.id AS universe_id, u.name AS universe_name, u.slug AS universe_slug,
           false AS sou_membro, NULL AS respostas_hoje
      FROM communities c
      JOIN universes u ON u.id = c.universe_id
     WHERE c.deleted_at IS NULL
       -- RN05: só a partir do corte de membros.
       AND c.members_count >= ${minimoDeMembros}
       AND NOT EXISTS (
         SELECT 1 FROM memberships m
          WHERE m.community_id = c.id AND m.profile_id = ${me}::uuid
       )
     ORDER BY
       -- Primeiro as dos Universos que a pessoa já frequenta.
       (c.universe_id IN (SELECT universe_id FROM meus_universos)) DESC,
       c.members_count DESC,
       c.name ASC
     LIMIT ${limite}
  `;

  return comCapas(linhas.map(montar));
}

/**
 * Troca o caminho de cada capa pelo endereço assinado.
 *
 * O depósito é privado, então o endereço vale por pouco tempo e é gerado na
 * hora de desenhar. Em lote, para uma lista de vinte comunidades não virar
 * vinte chamadas em fila.
 */
async function comCapas(linhas: ComunidadeNaLista[]): Promise<ComunidadeNaLista[]> {
  const capas = await Promise.all(linhas.map((c) => enderecoDeMidia(c.coverUrl)));
  return linhas.map((c, i) => ({ ...c, coverUrl: capas.at(i) ?? null }));
}

export type OrdemDoUniverso = "atividade" | "recentes";

/**
 * Comunidades de um Universo (tela 11), com busca dentro dele.
 *
 * "Respostas hoje" usa o **mesmo fuso do ciclo das 00h**. Dois conceitos de
 * "hoje" no mesmo produto confundiriam quem usa e quem mantém.
 */
export async function comunidadesDoUniverso(
  viewer: Viewer,
  slug: string,
  opcoes: { termo?: string; ordem?: OrdemDoUniverso; minimoDeMembros?: number } = {},
) {
  const me = viewerProfileId(viewer);
  const ordem = opcoes.ordem ?? "atividade";
  const termo = opcoes.termo?.trim() ?? "";
  const minimoDeMembros = opcoes.minimoDeMembros ?? EXPLORE_MIN_MEMBERS;

  const universo = await prisma.universe.findUnique({ where: { slug } });
  if (!universo) throw new NotFoundError("Universo");

  const linhas = await prisma.$queryRaw<LinhaCrua[]>`
    SELECT c.id, c.slug, c.name, c.intro, c.cover_url, c.members_count,
           u.id AS universe_id, u.name AS universe_name, u.slug AS universe_slug,
           EXISTS (
             SELECT 1 FROM memberships m
              WHERE m.community_id = c.id AND m.profile_id = ${me}::uuid
                AND m.banned_at IS NULL
           ) AS sou_membro,
           (
             -- conversa-de-evento: aqui topics é só a ponte para chegar às
             -- contribuições, e nenhuma linha dela chega à tela. Comentário
             -- de evento é contribuição de verdade, e uma comunidade que
             -- passou o dia combinando um encontro está movimentada.
             SELECT count(*)
               FROM answers a
               JOIN topics t ON t.id = a.topic_id
              WHERE t.community_id = c.id
                AND a.deleted_at IS NULL
                AND hub_cycle_date(a.created_at) = hub_cycle_date(now())
           ) AS respostas_hoje
      FROM communities c
      JOIN universes u ON u.id = c.universe_id
     WHERE c.deleted_at IS NULL
       AND c.universe_id = ${universo.id}::uuid
       -- RN05: o corte vale aqui também.
       AND c.members_count >= ${minimoDeMembros}
       AND (${termo} = '' OR hub_busca(c.name) LIKE '%' || hub_busca(${termo}) || '%')
     ORDER BY
       CASE WHEN ${ordem} = 'recentes' THEN c.created_at END DESC,
       CASE WHEN ${ordem} = 'atividade' THEN c.members_count END DESC,
       c.name ASC
  `;

  return { universo, comunidades: await comCapas(linhas.map(montar)) };
}

/**
 * Busca de comunidades.
 *
 * **Sem o corte de 20 membros** (RN05): quem procura pelo nome encontra, por
 * menor que seja. O corte existe para não entulhar a descoberta, não para
 * esconder.
 */
export async function buscarComunidades(viewer: Viewer, termo: string, limite = 20) {
  const me = viewerProfileId(viewer);
  const busca = termo.trim();
  if (!busca) return [];

  const linhas = await prisma.$queryRaw<LinhaCrua[]>`
    SELECT c.id, c.slug, c.name, c.intro, c.cover_url, c.members_count,
           u.id AS universe_id, u.name AS universe_name, u.slug AS universe_slug,
           EXISTS (
             SELECT 1 FROM memberships m
              WHERE m.community_id = c.id AND m.profile_id = ${me}::uuid
                AND m.banned_at IS NULL
           ) AS sou_membro,
           NULL AS respostas_hoje
      FROM communities c
      JOIN universes u ON u.id = c.universe_id
     WHERE c.deleted_at IS NULL
       AND hub_busca(c.name) LIKE '%' || hub_busca(${busca}) || '%'
     ORDER BY c.members_count DESC, c.name ASC
     LIMIT ${limite}
  `;

  return comCapas(linhas.map(montar));
}

export type TopicoNaBusca = {
  id: string;
  slug: string;
  name: string;
  comunidade: { id: string; name: string; slug: string };
  pessoas: number;
  respostas: number;
};

/** RN15: tópico mostra pessoas e respostas. Nunca um placar. */
export async function buscarTopicos(viewer: Viewer, termo: string, limite = 20) {
  const busca = termo.trim();
  if (!busca) return [];

  const linhas = await prisma.$queryRaw<
    {
      id: string;
      slug: string;
      name: string;
      community_id: string;
      community_name: string;
      community_slug: string;
      pessoas: string;
      respostas: string;
    }[]
  >`
    SELECT t.id, t.slug, t.name,
           c.id AS community_id, c.name AS community_name, c.slug AS community_slug,
           (SELECT count(DISTINCT a.author_id) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS pessoas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS respostas
      FROM topics t
      JOIN communities c ON c.id = t.community_id
     WHERE t.deleted_at IS NULL AND c.deleted_at IS NULL
       -- RN38: a conversa de um evento não aparece na busca. O resultado
       -- levaria a um endereço de tópico que não abre, e o nome dela é o do
       -- encontro — quem procurasse pelo encontro acharia duas linhas.
       AND t.event_id IS NULL
       AND hub_busca(t.name) LIKE '%' || hub_busca(${busca}) || '%'
     ORDER BY t.created_at DESC
     LIMIT ${limite}
  `;

  return linhas.map((l): TopicoNaBusca => ({
    id: l.id,
    slug: l.slug,
    name: l.name,
    comunidade: { id: l.community_id, name: l.community_name, slug: l.community_slug },
    pessoas: Number(l.pessoas),
    respostas: Number(l.respostas),
  }));
}

export type PessoaNaBusca = {
  id: string;
  handle: string;
  name: string;
  avatarUrl: string | null;
  comunidadesEmComum: number;
  seguindo: boolean;
};

/**
 * Busca de pessoas, por nome ou por @.
 *
 * RN26: quem bloqueou, ou foi bloqueado, não aparece.
 */
export async function buscarPessoas(viewer: Viewer, termo: string, limite = 20) {
  const me = viewerProfileId(viewer);
  const busca = termo.trim();
  if (!busca) return [];

  const linhas = await prisma.$queryRaw<
    {
      id: string;
      handle: string;
      name: string;
      avatar_url: string | null;
      em_comum: string;
      seguindo: boolean;
    }[]
  >`
    SELECT p.id, p.handle, p.name, p.avatar_url,
           (
             SELECT count(*) FROM memberships m1
              JOIN memberships m2 ON m2.community_id = m1.community_id
             WHERE m1.profile_id = p.id AND m2.profile_id = ${me}::uuid
               AND m1.banned_at IS NULL AND m2.banned_at IS NULL
           ) AS em_comum,
           EXISTS (
             SELECT 1 FROM follows f
              WHERE f.follower_id = ${me}::uuid AND f.followed_profile_id = p.id
           ) AS seguindo
      FROM profiles p
     WHERE p.deleted_at IS NULL
       AND p.id <> ${me}::uuid
       AND (hub_busca(p.name) LIKE '%' || hub_busca(${busca}) || '%'
            OR p.handle LIKE '%' || lower(${busca}) || '%')
       -- RN26: bloqueio esconde nos dois sentidos.
       AND NOT EXISTS (
         SELECT 1 FROM blocks b
          WHERE (b.blocker_id = ${me}::uuid AND b.blocked_id = p.id)
             OR (b.blocker_id = p.id AND b.blocked_id = ${me}::uuid)
       )
     ORDER BY p.name ASC
     LIMIT ${limite}
  `;

  // A foto vem como caminho no depósito; a tela precisa de endereço.
  return comAvatares(
    linhas.map((l): PessoaNaBusca => ({
      id: l.id,
      handle: l.handle,
      name: l.name,
      avatarUrl: l.avatar_url,
      comunidadesEmComum: Number(l.em_comum),
      seguindo: l.seguindo,
    })),
  );
}

/**
 * Comunidades em alta: onde a conversa está viva nos últimos 7 dias.
 *
 * Conta **pessoas diferentes respondendo**, não respostas — é a mesma régua
 * da RN09 e pelo mesmo motivo: quem responde dez vezes sozinho não põe a
 * comunidade em alta. Vale o corte da RN05, como no resto do Explorar.
 *
 * Quem já é membro fica de fora: "em alta" aqui é descoberta, e a lista
 * serve para achar onde entrar. As que você já frequenta aparecem em
 * Minhas Comunidades e no Início.
 */
export async function comunidadesEmAlta(
  viewer: Viewer,
  limite = 5,
  minimoDeMembros = EXPLORE_MIN_MEMBERS,
): Promise<ComunidadeNaLista[]> {
  const me = viewerProfileId(viewer);

  const linhas = await prisma.$queryRaw<LinhaCrua[]>`
    SELECT c.id, c.slug, c.name, c.intro, c.cover_url, c.members_count,
           u.id AS universe_id, u.name AS universe_name, u.slug AS universe_slug,
           false AS sou_membro,
           count(DISTINCT a.author_id)::text AS respostas_hoje
      FROM communities c
      JOIN universes u ON u.id = c.universe_id
      -- RN38: fora a conversa de evento, aqui como em toda tela de tópico.
      JOIN topics t ON t.community_id = c.id AND t.deleted_at IS NULL
                   AND t.event_id IS NULL
      JOIN answers a ON a.topic_id = t.id AND a.deleted_at IS NULL
                    AND a.created_at > now() - interval '7 days'
     WHERE c.deleted_at IS NULL
       AND c.members_count >= ${minimoDeMembros}
       AND NOT EXISTS (
         SELECT 1 FROM memberships m
          WHERE m.community_id = c.id AND m.profile_id = ${me}::uuid
       )
     GROUP BY c.id, u.id
     ORDER BY count(DISTINCT a.author_id) DESC, c.members_count DESC, c.name ASC
     LIMIT ${limite}
  `;

  return comCapas(linhas.map(montar));
}

/**
 * Tópicos em alta: mais pessoas diferentes respondendo nas últimas 24 horas.
 *
 * 24 horas no **fuso do ciclo** (`hub_cycle_timezone()`), e não no do
 * servidor: dois conceitos de "hoje" no mesmo produto confundem quem usa e
 * quem mantém.
 *
 * Diferente das comunidades, aqui entra tópico de comunidade que você já
 * frequenta — o Explorar é onde se vê o que está acontecendo no Hub, e
 * esconder a conversa mais viva porque você é membro seria esconder o
 * melhor.
 *
 * **Menos nas Recomendações do Início, que passam `foraDasMinhas`.** Ali a
 * lista fica a um palmo do feed, e o feed já traz os tópicos das suas
 * comunidades: sem o recorte, o mesmo cartão aparece duas vezes na mesma
 * rolagem. Foi visto no retrato de referência, não por um teste — duplicação
 * não quebra nada, e a seção ainda se chama "além da sua rede".
 */
/**
 * O tópico em alta carrega **quando** se mexeu pela última vez.
 *
 * `TopicoNaBusca` fica como está: a busca não tem onde mostrar isso, e
 * acrescentar o campo lá obrigaria `buscarTopicos` a calculá-lo por nada. O
 * cartão das Recomendações precisa — todo `CartaoDoFeed` tem o "há 2 dias"
 * no canto, e sem ele o cartão nasceria com um buraco.
 */
export type TopicoEmAlta = TopicoNaBusca & { ultimaAtividade: Date };

export async function topicosEmAlta(
  viewer: Viewer,
  limite = 5,
  foraDasMinhas = false,
): Promise<TopicoEmAlta[]> {
  const me = viewerProfileId(viewer);

  const linhas = await prisma.$queryRaw<
    {
      id: string;
      slug: string;
      name: string;
      community_id: string;
      community_name: string;
      community_slug: string;
      pessoas: string;
      respostas: string;
      ultima: Date;
    }[]
  >`
    SELECT t.id, t.slug, t.name,
           max(recentes.created_at) AS ultima,
           c.id AS community_id, c.name AS community_name, c.slug AS community_slug,
           (SELECT count(DISTINCT a.author_id) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS pessoas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS respostas
      FROM topics t
      JOIN communities c ON c.id = t.community_id
      JOIN answers recentes ON recentes.topic_id = t.id
                           AND recentes.deleted_at IS NULL
                           AND recentes.created_at
                               > (now() AT TIME ZONE hub_cycle_timezone()) - interval '24 hours'
     WHERE t.deleted_at IS NULL AND c.deleted_at IS NULL
       -- RN38: a conversa de um evento não entra em "tópicos em alta".
       AND t.event_id IS NULL
       AND (
         NOT ${foraDasMinhas}
         OR NOT EXISTS (
           SELECT 1 FROM memberships m
            WHERE m.community_id = c.id AND m.profile_id = ${me}::uuid
              AND m.banned_at IS NULL
         )
       )
       -- RN26: quem bloqueou, ou foi bloqueado, não aparece.
       AND NOT EXISTS (
         SELECT 1 FROM blocks b
          WHERE (b.blocker_id = ${me}::uuid AND b.blocked_id = t.author_id)
             OR (b.blocked_id = ${me}::uuid AND b.blocker_id = t.author_id)
       )
     GROUP BY t.id, c.id
     ORDER BY count(DISTINCT recentes.author_id) DESC, max(recentes.created_at) DESC
     LIMIT ${limite}
  `;

  return linhas.map((l): TopicoEmAlta => ({
    id: l.id,
    slug: l.slug,
    name: l.name,
    comunidade: { id: l.community_id, name: l.community_name, slug: l.community_slug },
    pessoas: Number(l.pessoas),
    respostas: Number(l.respostas),
    ultimaAtividade: l.ultima,
  }));
}

/**
 * Por quantos dias uma comunidade conta como nova.
 *
 * Sete, e não um: "criada no último dia" deixaria a seção vazia na maior
 * parte do tempo, e quem abre o Hub três vezes por semana nunca veria o
 * que nasceu. Uma semana é o quanto se leva para passar por aqui de novo.
 */
export const DIAS_DE_NOVIDADE = 7;

/**
 * As comunidades que acabaram de nascer, para o Início.
 *
 * Só as que a pessoa **não** frequenta: a seção é para descobrir, e o que
 * ela já tem aparece no resto da tela.
 *
 * **Ignora o corte de membros da RN05, de propósito.** O corte existe para
 * o Explorar não virar cemitério de comunidade vazia; aqui o assunto é
 * justamente o que acabou de ser criado, e toda comunidade nasce com uma
 * pessoa só. Aplicar o corte aqui esvaziaria a seção no dia em que ele
 * subir de zero.
 *
 * **"Nova" é uma data, e não uma posição na fila.** Até 12 de novembro de
 * 2026 a consulta pegava as 5 mais recentes **de todos os tempos** — num
 * Hub parado, uma comunidade de outubro contava como nova, e no dia em que
 * cinco nascessem juntas a de ontem sumia. O PO reclamou do segundo caso.
 *
 * Com a janela, a seção **some nos dias em que nada nasceu**, e isso é o
 * certo: "Novas no Hub" sem nada novo seria uma promessa vazia. A página
 * só a desenha quando a lista tem alguém.
 */
export async function comunidadesNovas(viewer: Viewer, limite = 5): Promise<ComunidadeNaLista[]> {
  const me = viewerProfileId(viewer);

  const linhas = await prisma.$queryRaw<LinhaCrua[]>`
    SELECT c.id, c.slug, c.name, c.intro, c.cover_url, c.members_count,
           u.id AS universe_id, u.name AS universe_name, u.slug AS universe_slug,
           false AS sou_membro, NULL AS respostas_hoje
      FROM communities c
      JOIN universes u ON u.id = c.universe_id
     WHERE c.deleted_at IS NULL
       AND c.created_at > now() - make_interval(days => ${DIAS_DE_NOVIDADE})
       AND NOT EXISTS (
         SELECT 1 FROM memberships m
          WHERE m.community_id = c.id AND m.profile_id = ${me}::uuid
       )
     ORDER BY c.created_at DESC
     LIMIT ${limite}
  `;

  return comCapas(linhas.map(montar));
}

/** Um encontro na vitrine das Recomendações (RN38). */
export type EventoEmAlta = {
  id: string;
  titulo: string;
  comeca: Date;
  local: string | null;
  formato: "online" | "presencial";
  comunidade: { nome: string; slug: string };
  confirmados: number;
  /** Quando foi marcado — é o "há 2 dias" do canto do cartão. */
  criadoEm: Date;
};

/**
 * Encontros em alta: os que mais ganharam confirmações nas últimas 24 horas,
 * na rede inteira.
 *
 * Nasceu em 15 de dezembro de 2026, com o PDF "Início adições": o menu das
 * Recomendações tem "Eventos = eventos com mais movimentação global". É o
 * espelho de `topicosEmAlta`, e a janela é a mesma, no **fuso do ciclo** —
 * dois conceitos de "hoje" no mesmo produto confundem quem usa e quem
 * mantém.
 *
 * **Só o que ainda não começou.** Encontro que passou não é recomendação, e
 * é a mesma regra que tira o encontro vencido do feed (decisão do PO, 4 de
 * dezembro de 2026).
 *
 * **E o desempate é por confirmados no total**, não pela data: dois
 * encontros que ganharam uma confirmação cada nas últimas 24 horas se
 * separam pelo tamanho, que é o que "em alta" quer dizer. Sem o desempate a
 * ordem seria a que o Postgres devolvesse, e a lista mudaria de ordem entre
 * dois carregamentos sem nada ter acontecido.
 */
export async function eventosEmAlta(
  viewer: Viewer,
  limite = 5,
  foraDasMinhas = false,
): Promise<EventoEmAlta[]> {
  const me = viewerProfileId(viewer);

  const linhas = await prisma.$queryRaw<
    {
      id: string;
      title: string;
      starts_at: Date;
      place: string;
      format: "online" | "presencial";
      created_at: Date;
      community_name: string;
      community_slug: string;
      confirmados: string;
    }[]
  >`
    SELECT e.id, e.title, e.starts_at, e.place, e.format::text AS format, e.created_at,
           c.name AS community_name, c.slug AS community_slug,
           (SELECT count(*) FROM event_attendances pa WHERE pa.event_id = e.id) AS confirmados
      FROM events e
      JOIN communities c ON c.id = e.community_id AND c.deleted_at IS NULL
     WHERE e.deleted_at IS NULL
       AND e.starts_at > now()
       -- "Além da sua rede": o encontro das suas comunidades já está no feed.
       AND (
         NOT ${foraDasMinhas}
         OR NOT EXISTS (
           SELECT 1 FROM memberships m
            WHERE m.community_id = e.community_id AND m.profile_id = ${me}::uuid
              AND m.banned_at IS NULL
         )
       )
       -- RN26: quem bloqueou, ou foi bloqueado, não aparece.
       AND NOT EXISTS (
         SELECT 1 FROM blocks b
          WHERE (b.blocker_id = ${me}::uuid AND b.blocked_id = e.host_id)
             OR (b.blocked_id = ${me}::uuid AND b.blocker_id = e.host_id)
       )
     ORDER BY (
       SELECT count(*) FROM event_attendances pa
        WHERE pa.event_id = e.id
          AND pa.confirmed_at > (now() AT TIME ZONE hub_cycle_timezone()) - interval '24 hours'
     ) DESC,
     (SELECT count(*) FROM event_attendances pa WHERE pa.event_id = e.id) DESC,
     e.starts_at ASC
     LIMIT ${limite}
  `;

  return linhas.map((l): EventoEmAlta => ({
    id: l.id,
    titulo: l.title,
    comeca: l.starts_at,
    local: l.place === "" ? null : l.place,
    formato: l.format,
    comunidade: { nome: l.community_name, slug: l.community_slug },
    confirmados: Number(l.confirmados),
    criadoEm: l.created_at,
  }));
}

/**
 * O destaque **da rede** nesta janela de 4 horas.
 *
 * As Recomendações são a janela para fora do que a pessoa segue, e o cartão
 * escuro delas é o equivalente global do destaque do Início: lá a eleição é
 * entre as comunidades de que você é membro, aqui é entre todas (PDF "Início
 * adições", 15 de dezembro de 2026).
 *
 * **Não filtra conversa de encontro**, pelo mesmo motivo do destaque do
 * Início: encontro que gera conversa é movimento, e movimento é o que o
 * ciclo mede. O `eventoId` viaja junto, e é ele que faz `enderecoDeConversa`
 * mandar o cartão ao encontro em vez de a um slug que não abre.
 *
 * **E ele pula as comunidades de que você é membro.** É a frase da própria
 * seção — "o que movimenta o Hub **além da sua rede**" —, e sem isso o Hub
 * desenhava o **mesmo cartão escuro duas vezes na mesma tela**: o destaque do
 * feed, no topo, e este, trinta centímetros abaixo. Foi medido na jornada do
 * destaque, que reprovou por achar dois.
 *
 * Isso **não** vale para `topicosEmAlta`, e a diferença é proposital: lá são
 * cinco cartões comuns numa vitrine, e esconder a conversa mais viva do Hub
 * porque você é membro seria esconder o melhor. Aqui é um cartão só, e ele
 * disputa o olho com um idêntico.
 *
 * Devolve **um**, e não uma lista: a tela tem um lugar para ele.
 */
export async function destaqueDaRede(viewer: Viewer): Promise<DestaqueDoInicio | null> {
  const me = viewerProfileId(viewer);

  const linhas = await prisma.$queryRaw<
    {
      topic_id: string;
      topico_slug: string;
      evento_id: string | null;
      nome: string;
      abertura: string;
      comunidade_nome: string;
      comunidade_slug: string;
      pessoas: string;
      respostas: string;
    }[]
  >`
    SELECT t.id AS topic_id, t.slug AS topico_slug, t.event_id AS evento_id,
           t.name AS nome, t.description AS abertura,
           c.name AS comunidade_nome, c.slug AS comunidade_slug,
           (SELECT count(DISTINCT a.author_id) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS pessoas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS respostas
      FROM hot_topics h
      -- conversa-de-evento: o destaque não filtra, igual a ciclo.ts e ao
      -- destaque do Início. A conversa de um encontro concorre ao Hot Topic
      -- por decisão do PO, e o cartão sabe levar ao evento.
      JOIN topics t ON t.id = h.topic_id AND t.deleted_at IS NULL
      JOIN communities c ON c.id = h.community_id AND c.deleted_at IS NULL
     WHERE h.cycle_start = hub_ciclo_atual(now())
       -- "Além da sua rede": o destaque das suas comunidades já está no topo
       -- do feed, no mesmo cartão escuro. Sem isto ele aparece duas vezes.
       AND NOT EXISTS (
         SELECT 1 FROM memberships m
          WHERE m.community_id = c.id AND m.profile_id = ${me}::uuid
            AND m.banned_at IS NULL
       )
       -- RN26: quem bloqueou, ou foi bloqueado, não aparece.
       AND NOT EXISTS (
         SELECT 1 FROM blocks b
          WHERE (b.blocker_id = ${me}::uuid AND b.blocked_id = t.author_id)
             OR (b.blocked_id = ${me}::uuid AND b.blocker_id = t.author_id)
       )
     ORDER BY h.distinct_respondents DESC, c.name ASC
     LIMIT 1
  `;

  const l = linhas[0];
  if (!l) return null;

  return {
    topicId: l.topic_id,
    topicoSlug: l.topico_slug,
    eventoId: l.evento_id,
    nome: l.nome,
    abertura: l.abertura,
    comunidade: { nome: l.comunidade_nome, slug: l.comunidade_slug },
    pessoas: Number(l.pessoas),
    respostas: Number(l.respostas),
  };
}
