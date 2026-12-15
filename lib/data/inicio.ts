/**
 * O que o Início mostra (RN19).
 *
 * Princípio 1: **comunidades são o centro.** O conteúdo de pessoas não
 * define esta tela — ele aparece depois dos destaques, e limitado.
 *
 * Princípio 3: **a lista termina.** Nada aqui pagina; cada seção tem um teto
 * e a tela acaba em "Você está em dia".
 */
import { prisma } from "./prisma";
import { enderecosDeMidia } from "@/lib/midia/deposito";
import { viewerProfileId, type Viewer } from "./viewer";

/** Até onde cada seção vai. A tela termina, então os limites são a regra. */
const LIMITES = {
  /** RN19: "até 3 interações recentes de pessoas que você segue". */
  pessoas: 3,
  topicosSeguidos: 5,
  minhasInteracoes: 5,
} as const;

export type DestaqueDoInicio = {
  topicId: string;
  topicoSlug: string;
  /**
   * Preenchido quando o destaque é a conversa de um encontro (RN38).
   *
   * É o que `enderecoDeConversa` lê para mandar o cartão ao evento em vez de
   * `?t=<slug>` — o slug da conversa é `evento:<id>`, e ele não abre painel.
   */
  eventoId: string | null;
  nome: string;
  abertura: string;
  comunidade: { nome: string; slug: string };
  pessoas: number;
  respostas: number;
};

/**
 * Os destaques desta janela de 4 horas, só das comunidades de que sou
 * membro.
 *
 * RN19. O "só das minhas" não é refinamento: sem ele o Início mostraria o
 * destaque de comunidades em que a pessoa nunca entrou.
 *
 * RN09: a janela é `hub_ciclo_atual(now())` desde 3 de dezembro de 2026, e
 * era o dia até então. A lista muda seis vezes por dia.
 */
export async function hotTopicsParaMim(viewer: Viewer): Promise<DestaqueDoInicio[]> {
  const me = viewerProfileId(viewer);
  if (!me) return [];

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
      -- conversa-de-evento: **o destaque não filtra**, igual a
      -- ciclo.ts. A conversa de um encontro concorre ao Hot Topic por decisão
      -- do PO, e desde a área de comentários o cartão sabe levar ao evento:
      -- event_id vem junto e enderecoDeConversa escolhe o endereço.
      JOIN topics t ON t.id = h.topic_id AND t.deleted_at IS NULL
      JOIN communities c ON c.id = h.community_id AND c.deleted_at IS NULL
      JOIN memberships m ON m.community_id = c.id
                        AND m.profile_id = ${me}::uuid
                        AND m.banned_at IS NULL
     WHERE h.cycle_start = hub_ciclo_atual(now())
     ORDER BY h.distinct_respondents DESC, c.name ASC
  `;

  return linhas.map((l) => ({
    topicId: l.topic_id,
    topicoSlug: l.topico_slug,
    /** Preenchido só na conversa de um encontro: é ele que decide o endereço. */
    eventoId: l.evento_id,
    nome: l.nome,
    abertura: l.abertura,
    comunidade: { nome: l.comunidade_nome, slug: l.comunidade_slug },
    pessoas: Number(l.pessoas),
    respostas: Number(l.respostas),
  }));
}

export type TopicoSeguido = {
  topicId: string;
  topicoSlug: string;
  nome: string;
  comunidade: { nome: string; slug: string };
  pessoas: number;
  respostas: number;
  novas: number;
};

/**
 * Os tópicos que a pessoa segue, com o que chegou desde a última visita.
 *
 * "Nova" quer dizer **depois da última vez que ela abriu aquele tópico** —
 * decisão tomada com o PO. É a única leitura em que o número zera quando a
 * pessoa lê.
 *
 * Sem visita registrada, conta a partir de quando ela começou a seguir: é o
 * mais próximo de "o que apareceu desde que isto passou a me interessar".
 *
 * **A ordem é a da última movimentação**, pedido do PO em 12 de novembro de
 * 2026. Era `novas DESC, t.created_at DESC` — e aí um tópico parado com 2
 * contribuições não lidas ficava acima de um que acabou de se mexer com
 * zero. O contador de novas continua existindo e continua no selo; ele só
 * deixou de mandar na fila.
 *
 * "Movimentação" é a contribuição mais recente, e a abertura do tópico
 * quando ainda não há nenhuma — senão tópico recém-aberto, que é
 * exatamente o que merece atenção, nasceria no fim da lista.
 *
 * O índice que isto usa (`answers` por tópico e data) já existe desde a
 * F09: nenhuma migration.
 */
export async function topicosQueSigoComNovas(viewer: Viewer): Promise<TopicoSeguido[]> {
  const me = viewerProfileId(viewer);
  if (!me) return [];

  const linhas = await prisma.$queryRaw<
    {
      topic_id: string;
      topico_slug: string;
      nome: string;
      comunidade_nome: string;
      comunidade_slug: string;
      pessoas: string;
      respostas: string;
      novas: string;
    }[]
  >`
    SELECT t.id AS topic_id, t.slug AS topico_slug, t.name AS nome,
           c.name AS comunidade_nome, c.slug AS comunidade_slug,
           (SELECT count(DISTINCT a.author_id) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS pessoas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS respostas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id
               AND a.deleted_at IS NULL
               AND a.created_at > COALESCE(f.last_seen_at, f.created_at)
               -- A própria resposta nunca é novidade para quem a escreveu.
               AND a.author_id IS DISTINCT FROM ${me}::uuid) AS novas,
           -- A última movimentação: a contribuição mais recente, ou a
           -- abertura do tópico quando ninguém contribuiu ainda.
           GREATEST(
             t.created_at,
             COALESCE(
               (SELECT max(a.created_at) FROM answers a
                 WHERE a.topic_id = t.id AND a.deleted_at IS NULL),
               t.created_at
             )
           ) AS movimentacao
      FROM follows f
      -- RN38: seguir a conversa de um evento está fora de escopo, e sem este
      -- filtro uma linha seguida por outro caminho apareceria na Coleção com
      -- endereço que não abre.
      JOIN topics t ON t.id = f.topic_id AND t.deleted_at IS NULL AND t.event_id IS NULL
      JOIN communities c ON c.id = t.community_id AND c.deleted_at IS NULL
     WHERE f.follower_id = ${me}::uuid AND f.target = 'topic'
     ORDER BY movimentacao DESC
     LIMIT ${LIMITES.topicosSeguidos}
  `;

  return linhas.map((l) => ({
    topicId: l.topic_id,
    topicoSlug: l.topico_slug,
    nome: l.nome,
    comunidade: { nome: l.comunidade_nome, slug: l.comunidade_slug },
    pessoas: Number(l.pessoas),
    respostas: Number(l.respostas),
    novas: Number(l.novas),
  }));
}

export type InteracaoDeQuemSigo = {
  id: string;
  quem: { nome: string; handle: string };
  oQueFez: "respondeu" | "criou";
  topico: { nome: string; slug: string };
  comunidade: { nome: string; slug: string };
  quando: Date;
};

/**
 * O que as pessoas seguidas fizeram, **no máximo 3**.
 *
 * O teto é regra, não corte de desempenho: o Princípio 1 diz que o conteúdo
 * de pessoas não define o Início. Três é o suficiente para dar vontade de
 * visitar um perfil, e pouco o bastante para a tela continuar sendo sobre
 * comunidades.
 */
export async function interacoesDeQuemSigo(viewer: Viewer): Promise<InteracaoDeQuemSigo[]> {
  const me = viewerProfileId(viewer);
  if (!me) return [];

  const linhas = await prisma.$queryRaw<
    {
      id: string;
      nome: string;
      handle: string;
      o_que_fez: "respondeu" | "criou";
      topico_nome: string;
      topico_slug: string;
      comunidade_nome: string;
      comunidade_slug: string;
      quando: Date;
    }[]
  >`
    WITH seguidas AS (
      SELECT followed_profile_id AS id
        FROM follows
       WHERE follower_id = ${me}::uuid AND target = 'profile'
    ),
    /* RN26: bloqueio esconde nos dois sentidos. */
    visiveis AS (
      SELECT s.id FROM seguidas s
       WHERE NOT EXISTS (
         SELECT 1 FROM blocks b
          WHERE (b.blocker_id = ${me}::uuid AND b.blocked_id = s.id)
             OR (b.blocker_id = s.id AND b.blocked_id = ${me}::uuid)
       )
         /*
          * F12: silenciar tira a pessoa **daqui**, e só daqui. Diferente de
          * bloquear, ela continua sendo seguida e não perde nada — é a
          * saída para quem posta demais, não para quem faz mal.
          */
         AND NOT EXISTS (
           SELECT 1 FROM mutes mu
            WHERE mu.muter_id = ${me}::uuid AND mu.muted_id = s.id
         )
    ),
    acoes AS (
      SELECT a.id, a.author_id, 'respondeu'::text AS o_que_fez,
             a.topic_id, a.created_at AS quando
        FROM answers a
       WHERE a.deleted_at IS NULL AND a.author_id IN (SELECT id FROM visiveis)
      UNION ALL
      SELECT t.id, t.author_id, 'criou'::text, t.id, t.created_at
        FROM topics t
       WHERE t.deleted_at IS NULL AND t.author_id IN (SELECT id FROM visiveis)
         -- RN38: ninguém "criou um tópico" ao marcar um encontro. A conversa
         -- nasce por gatilho, e anunciá-la como ação da pessoa seria
         -- atividade inventada.
         AND t.event_id IS NULL
    )
    SELECT acoes.id, p.name AS nome, p.handle, acoes.o_que_fez,
           t.name AS topico_nome, t.slug AS topico_slug,
           c.name AS comunidade_nome, c.slug AS comunidade_slug,
           acoes.quando
      FROM acoes
      JOIN profiles p ON p.id = acoes.author_id AND p.deleted_at IS NULL
      -- RN38: e o comentário num encontro também não entra na atividade de
      -- quem se segue, porque a linha mostra o nome e o endereço do tópico.
      JOIN topics t ON t.id = acoes.topic_id AND t.deleted_at IS NULL
                   AND t.event_id IS NULL
      JOIN communities c ON c.id = t.community_id AND c.deleted_at IS NULL
     ORDER BY acoes.quando DESC
     LIMIT ${LIMITES.pessoas}
  `;

  return linhas.map((l) => ({
    id: l.id,
    quem: { nome: l.nome, handle: l.handle },
    oQueFez: l.o_que_fez,
    topico: { nome: l.topico_nome, slug: l.topico_slug },
    comunidade: { nome: l.comunidade_nome, slug: l.comunidade_slug },
    quando: l.quando,
  }));
}

export type MinhaInteracao = {
  topicId: string;
  topicoSlug: string;
  nome: string;
  comunidade: { nome: string; slug: string };
  pessoas: number;
  respostas: number;
  /** Quantas chegaram **depois da minha última** — outra conta que "novas". */
  depoisDaMinha: number;
};

/** Os tópicos em que respondi, e o que veio depois da minha última resposta. */
export async function minhasUltimasInteracoes(viewer: Viewer): Promise<MinhaInteracao[]> {
  const me = viewerProfileId(viewer);
  if (!me) return [];

  const linhas = await prisma.$queryRaw<
    {
      topic_id: string;
      topico_slug: string;
      nome: string;
      comunidade_nome: string;
      comunidade_slug: string;
      pessoas: string;
      respostas: string;
      depois: string;
    }[]
  >`
    WITH minhas AS (
      SELECT a.topic_id, max(a.created_at) AS ultima
        FROM answers a
       WHERE a.author_id = ${me}::uuid AND a.deleted_at IS NULL
       GROUP BY a.topic_id
    )
    SELECT t.id AS topic_id, t.slug AS topico_slug, t.name AS nome,
           c.name AS comunidade_nome, c.slug AS comunidade_slug,
           (SELECT count(DISTINCT a.author_id) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS pessoas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS respostas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id
               AND a.deleted_at IS NULL
               AND a.created_at > minhas.ultima
               AND a.author_id IS DISTINCT FROM ${me}::uuid) AS depois
      FROM minhas
      -- RN38: idem em "onde você contribuiu". É o que mais vai doer quando a
      -- área de comentários existir — quem comentou num encontro vai querer
      -- achá-lo por aqui —, e é exatamente por isso que o filtro sai junto
      -- com o endereço que funciona, e não antes.
      JOIN topics t ON t.id = minhas.topic_id AND t.deleted_at IS NULL
                   AND t.event_id IS NULL
      JOIN communities c ON c.id = t.community_id AND c.deleted_at IS NULL
     ORDER BY minhas.ultima DESC
     LIMIT ${LIMITES.minhasInteracoes}
  `;

  return linhas.map((l) => ({
    topicId: l.topic_id,
    topicoSlug: l.topico_slug,
    nome: l.nome,
    comunidade: { nome: l.comunidade_nome, slug: l.comunidade_slug },
    pessoas: Number(l.pessoas),
    respostas: Number(l.respostas),
    depoisDaMinha: Number(l.depois),
  }));
}

/** Se há notificação não lida, para o ponto amarelo no sino. */
export async function temNovidade(viewer: Viewer): Promise<boolean> {
  const me = viewerProfileId(viewer);
  if (!me) return false;

  const achada = await prisma.notification.findFirst({
    where: { profileId: me, readAt: null },
    select: { id: true },
  });
  return achada !== null;
}

/**
 * Marca que a pessoa viu este tópico agora.
 *
 * Só mexe em quem segue: para quem não segue, não há "novas" a zerar, e
 * gravar seria escrita a cada visita sem nada em troca.
 */
/**
 * Quando a pessoa viu este tópico pela última vez.
 *
 * Precisa ser lido **antes** de `marcarTopicoComoVisto`, e na mesma tela:
 * abrir o tópico zera a marca, então quem perguntar depois recebe "agora" e
 * a linha de "novas desde a sua última visita" nunca apareceria. Foi o
 * primeiro jeito que tentei, e a linha simplesmente não existia.
 *
 * Nulo para quem não segue o tópico: sem seguir não há marca de visita, e
 * inventar uma faria toda contribuição parecer nova em toda visita.
 */
export async function quandoVisitouOTopico(viewer: Viewer, topicId: string): Promise<Date | null> {
  const me = viewerProfileId(viewer);
  if (!me) return null;

  const seguindo = await prisma.follow.findFirst({
    where: { followerId: me, topicId, target: "topic" },
    select: { lastSeenAt: true },
  });

  return seguindo?.lastSeenAt ?? null;
}

export async function marcarTopicoComoVisto(viewer: Viewer, topicId: string): Promise<void> {
  const me = viewerProfileId(viewer);
  if (!me) return;

  await prisma.follow.updateMany({
    where: { followerId: me, topicId, target: "topic" },
    data: { lastSeenAt: new Date() },
  });
}

/* ------------------------------------------------------------------ feed */

/**
 * **A última visita ao Início.** Leia antes de marcar.
 *
 * Nula em quem nunca abriu. A ordem importa pelo mesmo motivo do painel do
 * tópico: marcar primeiro faz a leitura seguinte devolver "agora", e o
 * divisor "Mais cedo nesta semana" nunca aparece — a tela fica certa e o
 * recurso desaparece em silêncio.
 */
export async function quandoVisitouOInicio(viewer: Viewer): Promise<Date | null> {
  const me = viewerProfileId(viewer);
  if (!me) return null;

  const perfil = await prisma.profile.findUnique({
    where: { id: me },
    select: { inicioVistoEm: true },
  });

  return perfil?.inicioVistoEm ?? null;
}

/**
 * Marca a visita ao Início — **no máximo uma vez por dia**.
 *
 * Decisão do PO em 3 de dezembro de 2026. Antes ela era regravada a cada
 * carregamento, e o divisor "Mais cedo nesta semana" desaparecia ao
 * recarregar: depois de recarregar, nada era novo. O Início é a tela onde se
 * cai ao voltar de qualquer lugar, e cada volta apagava a marca de onde a
 * pessoa parou.
 *
 * **Isso não torna a tela estática.** A marca decide onde o divisor fica, e
 * nada mais: a rota é dinâmica e consulta o banco a cada carregamento, então
 * item novo aparece na hora em que existe — só que acima do divisor, porque é
 * novo desde a primeira visita do dia.
 *
 * O dia é o do fuso do ciclo (`hub_cycle_date`), o mesmo dos limites diários,
 * e não uma diferença de 24 horas: assim a marca vira à meia-noite para todo
 * mundo ao mesmo tempo.
 */
export async function marcarInicioComoVisto(viewer: Viewer): Promise<void> {
  const me = viewerProfileId(viewer);
  if (!me) return;

  await prisma.$executeRaw`
    UPDATE profiles
       SET inicio_visto_em = now()
     WHERE id = ${me}::uuid
       AND (
         inicio_visto_em IS NULL
         OR hub_cycle_date(inicio_visto_em) < hub_cycle_date(now())
       )
  `;
}

/** Os tipos de item que o feed sabe marcar como lido. */
export type TipoDeItemDoFeed = "topico" | "evento" | "post";

/**
 * **Marca um item do feed como lido** (F25).
 *
 * Chamada quando a página do destino **carrega** — não no clique. Foi escolha
 * do PO em 3 de dezembro de 2026, e é a mais cuidadosa: clique que não chega
 * a lugar nenhum (conexão ruim, clique do meio, Esc antes de carregar) não
 * faz o item sumir do Início de ninguém.
 *
 * Idempotente: abrir o mesmo item dez vezes mantém a marca da primeira. A
 * marca **não** é atualizada em cada visita de propósito — ela é a linha de
 * corte do "o que chegou depois que eu li", e empurrá-la para frente a cada
 * abertura esconderia o que chegou no meio.
 */
export async function marcarItemDoFeedComoLido(
  viewer: Viewer,
  tipo: TipoDeItemDoFeed,
  objetoId: string,
): Promise<void> {
  const me = viewerProfileId(viewer);
  if (!me) return;

  await prisma.feedLido.upsert({
    where: { profileId_tipo_objetoId: { profileId: me, tipo, objetoId } },
    create: { profileId: me, tipo, objetoId },
    update: {},
  });
}

/**
 * **Dispensa um item sem abri-lo** (F25, o × no cartão).
 *
 * É a mesma marca de lido, e de propósito: dispensar e ler significam a mesma
 * coisa para o feed — "estou em dia com isto". As regras de volta valem
 * iguais, então um tópico dispensado volta se outra pessoa contribuir.
 *
 * Separada de `marcarItemDoFeedComoLido` só pelo nome, para quem lê a tela
 * entender o que o botão faz sem abrir a camada de dados.
 */
export async function dispensarItemDoFeed(
  viewer: Viewer,
  tipo: TipoDeItemDoFeed,
  objetoId: string,
): Promise<void> {
  await marcarItemDoFeedComoLido(viewer, tipo, objetoId);
}

/** A janela do feed, em dias. */
export const JANELA_DO_FEED = {
  /**
   * O piso: mesmo quem acabou de abrir vê a semana.
   *
   * Sem ele, abrir o Início duas vezes no mesmo minuto deixaria a segunda
   * vazia — e "Você está em dia" com nada acima parece defeito, não dia em
   * dia.
   */
  minimoEmDias: 7,
  /**
   * O teto, que o pedido não tinha.
   *
   * Quem volta depois de três meses receberia tudo, e o Hub promete que a
   * lista termina (Princípio 3). Trinta dias é o que ainda dá para percorrer
   * de uma vez; acima disso o feed deixa de ser "o que você perdeu" e vira
   * arquivo.
   */
  maximoEmDias: 30,
  /** O teto de itens, para a lista acabar mesmo numa semana cheia. */
  itens: 40,
  /**
   * Quantos tópicos uma comunidade seguida pode trazer na janela.
   *
   * Decisão do PO em 3 de dezembro de 2026. Sem teto, com 10 tópicos por
   * pessoa por dia (RN07), uma comunidade de cinquenta membros ocuparia o
   * feed inteiro — e o feed de quem segue cinco comunidades mostraria uma.
   */
  topicosPorComunidade: 3,
} as const;

export type ItemDoFeedDeDados =
  | {
      tipo: "topico";
      /** O id do objeto, e a chave da deduplicação. */
      id: string;
      ocorridoEm: Date;
      topicoSlug: string;
      /** Preenchido só quando o tópico é a conversa de um encontro (RN38). */
      eventoId: string | null;
      nome: string;
      /** A abertura do tópico. O cartão de destaque a mostra; o comum, não. */
      abertura: string;
      comunidade: { nome: string; slug: string };
      pessoas: number;
      contribuicoes: number;
      /**
       * **Este tópico é o destaque da janela** (RN09).
       *
       * Booleano e não um valor de `origem`, porque as duas coisas são
       * ortogonais: o destaque pode estar no feed **também** porque alguém
       * que eu sigo contribuiu nele, e a tela precisa das duas informações —
       * `origem` diz por que ele está aqui, `destaque` diz que ele venceu o
       * ciclo.
       */
      destaque: boolean;
      /** Quantas chegaram desde a última visita ao **tópico**, se eu o sigo. */
      novas: number;
      /**
       * A última contribuição, para o cartão mostrar **o que está sendo dito
       * agora** (regra 5.4 do pedido).
       *
       * Nula no tópico que só tem a abertura. Quando a contribuição é só
       * mídia, `texto` vem vazio e `tipoDaMidia` diz o quê — a tela mostra a
       * etiqueta no lugar do texto.
       */
      ultima: {
        texto: string;
        autorNome: string;
        autorHandle: string;
        autorAvatarUrl: string | null;
        tipoDaMidia: "image" | "gif" | null;
      } | null;
      /** As caras de quem contribuiu na janela, para o gatilho e o rodapé. */
      rostos: { nome: string; handle: string; avatarUrl: string | null }[];
      /** De onde este item veio, para a tela montar o gatilho. */
      origem: "topico_seguido" | "comunidade_seguida" | "pessoa_seguida";
    }
  | {
      tipo: "evento";
      id: string;
      ocorridoEm: Date;
      comeca: Date;
      nome: string;
      local: string | null;
      formato: "online" | "presencial";
      comunidade: { nome: string; slug: string };
      /** Quantas pessoas confirmaram presença, no total (RN38). */
      confirmados: number;
      /** Quantas delas eu sigo — é o que torna o número uma razão para ir. */
      confirmadosQueEuSigo: number;
      /**
       * Por que o encontro está aqui.
       *
       * `comunidade_seguida` entrou em 15 de dezembro de 2026, com a fonte
       * nova: antes todo encontro vinha de alguém que eu sigo ter
       * confirmado, e a constante bastava.
       */
      origem: "pessoa_seguida" | "comunidade_seguida";
    }
  | {
      tipo: "post";
      id: string;
      ocorridoEm: Date;
      postSlug: string;
      titulo: string;
      resumo: string;
      autor: { nome: string; handle: string; avatarUrl: string | null };
      /** A prévia da foto do post, já assinada. */
      capaUrl: string | null;
      origem: "pessoa_seguida";
    };

/**
 * **O feed do Início: um item por objeto, em ordem cronológica, e finito.**
 *
 * RN19, reescrita em 3 de dezembro de 2026. Era quatro seções com teto; virou
 * uma lista só, com cinco fontes.
 *
 * ## As cinco fontes, e por que cada uma existe
 *
 * 1. **tópico que eu sigo** com contribuição nova de outra pessoa (RN18);
 * 2. **tópico de comunidade que eu sigo**, no máximo 3 por comunidade — o
 *    teto é decisão do PO, e sem ele a RN07 permite que uma comunidade ativa
 *    ocupe o feed inteiro;
 * 3. **tópico em que alguém que eu sigo contribuiu ou criou**;
 * 4. **evento** em que alguém que eu sigo confirmou presença (RN38). Evento
 *    novo de comunidade seguida, sem ação de quem eu sigo, **não entra** —
 *    senão toda comunidade ativa viraria uma agenda no meu Início;
 * 5. **post** de pessoa que eu sigo (RN39).
 *
 * ## Um item por objeto
 *
 * O mesmo tópico pode chegar pelas três primeiras fontes de uma vez. A
 * deduplicação é por `(tipo, id)` e guarda **a atividade mais recente** e a
 * origem mais específica: quem eu sigo contribuindo vale mais do que a
 * comunidade ter movimento, porque é o que a tela tem para dizer.
 *
 * ## A janela
 *
 * `max(última visita, 7 dias)`, com teto de 30. O piso é para a tela nunca
 * nascer vazia; o teto é porque a lista termina.
 *
 * ## O que não está aqui, de propósito
 *
 * **Nenhuma recomendação.** Elas vêm depois de "Você está em dia", de outra
 * função, porque misturar o que a pessoa escolheu seguir com o que o Hub
 * sugere é o começo de um feed que não acaba.
 */
export async function feedDoInicio(
  viewer: Viewer,
  vistoEm: Date | null = null,
): Promise<ItemDoFeedDeDados[]> {
  const me = viewerProfileId(viewer);
  if (!me) return [];

  const linhas = await prisma.$queryRaw<
    {
      tipo: "topico" | "evento" | "post";
      id: string;
      ocorrido_em: Date;
      origem: ItemDoFeedDeDados["origem"];
      slug: string | null;
      evento_id: string | null;
      nome: string;
      resumo: string | null;
      comunidade_nome: string | null;
      comunidade_slug: string | null;
      autor_nome: string | null;
      autor_handle: string | null;
      /*
        As colunas numéricas são compartilhadas pelos três tipos, porque um
        UNION exige a mesma forma em todos os ramos. No tópico elas são
        pessoas e contribuições; no evento, confirmados e confirmados que eu
        sigo. É feio e é o preço de uma consulta só — três consultas
        separadas seriam três idas ao banco por abertura do Início, e a
        ordenação cronológica teria de ser feita aqui, em JavaScript, sem o
        LIMIT do banco para cortar.
      */
      pessoas: string | null;
      contribuicoes: string | null;
      novas: string | null;
      comeca: Date | null;
      local: string | null;
      formato: "online" | "presencial" | null;
      ultima_texto: string | null;
      ultima_nome: string | null;
      ultima_handle: string | null;
      ultima_avatar: string | null;
      ultima_midia: "image" | "gif" | null;
      /* Os rostos vêm como JSON: um array por linha, numa consulta só. */
      rostos: { nome: string; handle: string; avatar: string | null }[] | null;
      capa: string | null;
      abertura: string | null;
      destaque: boolean | null;
    }[]
  >`
    WITH janela AS (
      /*
        A janela é **sempre de pelo menos 7 dias**, e a última visita só a
        estende. É o que "desde a última visita, com no mínimo 7 dias"
        quer dizer, e a primeira versão daqui entendeu ao contrário: ela
        usava o piso só quando não havia visita nenhuma, e aí abrir o
        Início duas vezes no mesmo minuto deixava a segunda vazia.

        O teto de 30 dias é o outro lado: quem volta depois de três meses
        tem uma visita muito antiga, e sem ele a janela seria de três
        meses — a lista deixaria de terminar.

        least põe o piso, greatest põe o teto. A última visita só importa
        no meio dos dois, e é ela que posiciona o divisor "Mais cedo nesta
        semana" — essa parte é da tela, não da janela.
      */
      SELECT greatest(
               least(
                 coalesce(${vistoEm}::timestamptz, now()),
                 now() - make_interval(days => ${JANELA_DO_FEED.minimoEmDias})
               ),
               now() - make_interval(days => ${JANELA_DO_FEED.maximoEmDias})
             ) AS de
    ),
    /* RN26 e F12: bloqueio esconde nos dois sentidos, silenciar só aqui. */
    pessoas_visiveis AS (
      SELECT f.followed_profile_id AS id
        FROM follows f
       WHERE f.follower_id = ${me}::uuid AND f.target = 'profile'
         AND NOT EXISTS (
           SELECT 1 FROM blocks b
            WHERE (b.blocker_id = ${me}::uuid AND b.blocked_id = f.followed_profile_id)
               OR (b.blocker_id = f.followed_profile_id AND b.blocked_id = ${me}::uuid)
         )
         AND NOT EXISTS (
           SELECT 1 FROM mutes mu
            WHERE mu.muter_id = ${me}::uuid AND mu.muted_id = f.followed_profile_id
         )
    ),

    -- 1. tópico que eu sigo, com contribuição nova de outra pessoa
    de_topico_seguido AS (
      SELECT t.id AS topic_id,
             max(a.created_at) AS ocorrido_em,
             'topico_seguido'::text AS origem
        FROM follows f
        -- conversa-de-evento: o tópico seguido é assunto da comunidade, e a
        -- conversa de um encontro não é seguível — o endereço dela não abre
        -- painel. O encontro entra pela fonte 4, pelo evento.
        JOIN topics t ON t.id = f.topic_id AND t.deleted_at IS NULL AND t.event_id IS NULL
        JOIN answers a ON a.topic_id = t.id AND a.deleted_at IS NULL
                      AND a.author_id IS DISTINCT FROM ${me}::uuid
                      AND a.created_at >= (SELECT de FROM janela)
       WHERE f.follower_id = ${me}::uuid AND f.target = 'topic'
       GROUP BY t.id
    ),

    -- 2. tópico de comunidade que eu sigo, com teto por comunidade
    movimento_da_comunidade AS (
      SELECT t.id AS topic_id,
             t.community_id,
             greatest(t.created_at, coalesce(max(a.created_at), t.created_at)) AS ocorrido_em,
             count(DISTINCT a.author_id) AS pessoas_na_janela
        FROM follows f
        -- conversa-de-evento: idem. A lista de tópicos da comunidade nunca
        -- mostra a conversa de um encontro, e o feed segue a mesma regra.
        JOIN topics t ON t.community_id = f.community_id
                     AND t.deleted_at IS NULL AND t.event_id IS NULL
        JOIN communities c ON c.id = t.community_id AND c.deleted_at IS NULL
        LEFT JOIN answers a ON a.topic_id = t.id AND a.deleted_at IS NULL
                           AND a.created_at >= (SELECT de FROM janela)
       WHERE f.follower_id = ${me}::uuid AND f.target = 'community'
         AND (t.created_at >= (SELECT de FROM janela) OR a.id IS NOT NULL)
       GROUP BY t.id, t.community_id, t.created_at
    ),
    de_comunidade_seguida AS (
      /*
        O teto por comunidade é uma janela, não um LIMIT: o LIMIT cortaria a
        lista inteira e a comunidade mais movimentada comeria as outras.
        Ordena por gente na janela, e desempata pelo mais recente.
      */
      SELECT topic_id, ocorrido_em, 'comunidade_seguida'::text AS origem
        FROM (
          SELECT m.*,
                 row_number() OVER (
                   PARTITION BY m.community_id
                   ORDER BY m.pessoas_na_janela DESC, m.ocorrido_em DESC
                 ) AS posicao
            FROM movimento_da_comunidade m
        ) ordenados
       WHERE posicao <= ${JANELA_DO_FEED.topicosPorComunidade}
    ),

    -- 3. tópico em que alguém que eu sigo contribuiu ou criou
    de_pessoa_seguida AS (
      SELECT acoes.topic_id, max(acoes.quando) AS ocorrido_em,
             'pessoa_seguida'::text AS origem
        FROM (
          SELECT a.topic_id, a.created_at AS quando
            FROM answers a
           WHERE a.deleted_at IS NULL
             AND a.author_id IN (SELECT id FROM pessoas_visiveis)
             AND a.created_at >= (SELECT de FROM janela)
          UNION ALL
          -- RN38: ninguém "criou um tópico" ao marcar um encontro — a
          -- conversa nasce por gatilho.
          SELECT t.id, t.created_at
            FROM topics t
           WHERE t.deleted_at IS NULL AND t.event_id IS NULL
             AND t.author_id IN (SELECT id FROM pessoas_visiveis)
             AND t.created_at >= (SELECT de FROM janela)
        ) acoes
        JOIN topics t ON t.id = acoes.topic_id
                     AND t.deleted_at IS NULL AND t.event_id IS NULL
       GROUP BY acoes.topic_id
    ),

    /*
      6. **o destaque da janela**, entre as comunidades de que eu sou membro.

      Ele é fonte como as outras, e não um cartão colado no topo: assim a
      posição cronológica dele sai de graça, que é o que o pedido pede
      ("entra no feed na posição dele, sem ficar fixo no topo"). Colado no
      topo, ele mentiria sobre a ordem — e a ordem é a única promessa que
      este feed faz.

      Membro, e não seguidor: é a mesma regra do destaque que já existia no
      Início, e sem ela a tela mostraria o destaque de comunidade em que a
      pessoa nunca entrou.
    */
    destaque_da_janela AS (
      SELECT t.id AS topic_id,
             greatest(t.created_at, coalesce(max(a.created_at), t.created_at)) AS ocorrido_em,
             'destaque'::text AS origem
        FROM hot_topics h
        /*
          conversa-de-evento: **o destaque não filtra, de propósito.**

          A eleição nunca filtrou — encontro que gera conversa é movimento, e
          movimento é o que o ciclo mede (decisão do PO). A **exibição**
          também não filtra desde 26 de novembro de 2026, porque o cartão
          sabe ir ao encontro: event_id vem junto e enderecoDeConversa
          escolhe o endereço. (Sem acento grave aqui: ele fecharia este
          template, e foi o que aconteceu na primeira tentativa.)

          A primeira versão desta consulta filtrou aqui, e a jornada "o
          destaque do Início também abre o encontro" reprovou — ela existe
          exatamente para impedir que alguém refaça esse filtro. As outras
          três fontes de tópico **continuam** filtrando, e isso não é
          incoerência: ali a conversa entraria como assunto da comunidade,
          que ela não é. Aqui ela entra como o que venceu o ciclo.
        */
        JOIN topics t ON t.id = h.topic_id AND t.deleted_at IS NULL
        JOIN communities c ON c.id = h.community_id AND c.deleted_at IS NULL
        JOIN memberships m ON m.community_id = c.id
                          AND m.profile_id = ${me}::uuid
                          AND m.banned_at IS NULL
        LEFT JOIN answers a ON a.topic_id = t.id AND a.deleted_at IS NULL
       WHERE h.cycle_start = hub_ciclo_atual(now())
         /*
           **O primeiro ainda não lido**, e não simplesmente o primeiro.

           Decisão do PO em 4 de dezembro de 2026: o destaque "some e dá lugar
           ao segundo, e assim sucessivamente". hot_topics guarda um vencedor
           por comunidade, e a pessoa é membro de várias — então já existe uma
           fila de destaques ordenada por gente, e ler o primeiro revela o
           seguinte.

           Aqui a marca basta sozinha, sem a conta de atividade nova: o
           destaque dura uma janela de 4 horas e é trocado pelo ciclo, não por
           contribuição. Quem leu os três destaques das suas comunidades fica
           sem cartão escuro até a próxima virada, e isso é o certo — não há
           quarto para mostrar.
         */
         AND NOT EXISTS (
           SELECT 1 FROM feed_lidos fl
            WHERE fl.profile_id = ${me}::uuid
              AND fl.tipo = 'topico'
              AND fl.objeto_id = t.id
         )
       GROUP BY t.id, t.created_at, h.distinct_respondents
       ORDER BY h.distinct_respondents DESC, t.created_at ASC
       LIMIT 1
    ),

    /*
      A união das quatro, com um item por tópico.
      A origem mais específica ganha: o que a tela diz sobre o item vem dela,
      e "Lia contribuiu" é informação, "a comunidade teve movimento" não é.
    */
    topicos AS (
      SELECT topic_id,
             max(ocorrido_em) AS ocorrido_em,
             min(
               CASE origem
                 WHEN 'pessoa_seguida' THEN 1
                 WHEN 'topico_seguido' THEN 2
                 WHEN 'comunidade_seguida' THEN 3
                 ELSE 4
               END
             ) AS prioridade,
             bool_or(origem = 'destaque') AS destaque
        FROM (
          SELECT * FROM de_topico_seguido
          UNION ALL SELECT * FROM de_comunidade_seguida
          UNION ALL SELECT * FROM de_pessoa_seguida
          UNION ALL SELECT * FROM destaque_da_janela
        ) tudo
       GROUP BY topic_id
    ),

    /*
      4. **o encontro, por dois caminhos.**

      O primeiro é antigo: alguém que eu sigo confirmou presença.

      O segundo entrou em 15 de dezembro de 2026, com o PDF "Início adições"
      — "Eventos = eventos relacionados às comunidades que o usuário segue".
      Ele **desfaz** a decisão de 3 de dezembro, que mantinha o encontro fora
      do feed sem ação de quem eu sigo para o Início não virar agenda. O
      custo está escrito no vacilos.md: o feed cresce, e o teto de 40 itens
      passa a cortar mais cedo. (Sem acento grave neste comentário: ele
      fecharia o template da consulta, como já aconteceu uma vez logo acima.)

      **Encontro que já começou continua saindo**, e não é aqui que isso
      acontece: o SELECT final tem starts_at > now() desde 4 de dezembro
      de 2026, e ele vale para os dois caminhos. Repetir a condição aqui
      seria uma segunda fonte da mesma verdade, pronta para divergir na
      primeira vez que uma das duas mudar.

      Os dois ramos são UNION ALL com max() por encontro: o mesmo
      encontro pode chegar pelos dois, e a ocorrência mais recente é a que
      posiciona o cartão na ordem do tempo.
    */
    eventos AS (
      SELECT event_id, max(ocorrido_em) AS ocorrido_em
        FROM (
          SELECT e.id AS event_id, p.confirmed_at AS ocorrido_em
            FROM event_attendances p
            JOIN events e ON e.id = p.event_id AND e.deleted_at IS NULL
            JOIN communities c ON c.id = e.community_id AND c.deleted_at IS NULL
           WHERE p.profile_id IN (SELECT id FROM pessoas_visiveis)
             AND p.confirmed_at >= (SELECT de FROM janela)
          UNION ALL
          SELECT e.id AS event_id, e.created_at AS ocorrido_em
            FROM follows f
            JOIN events e ON e.community_id = f.community_id AND e.deleted_at IS NULL
            JOIN communities c ON c.id = e.community_id AND c.deleted_at IS NULL
           WHERE f.follower_id = ${me}::uuid AND f.target = 'community'
             AND e.created_at >= (SELECT de FROM janela)
        ) vindos
       GROUP BY event_id
    ),

    -- 5. post de pessoa que eu sigo
    posts_de_quem_sigo AS (
      SELECT po.id AS post_id, po.created_at AS ocorrido_em
        FROM posts po
       WHERE po.deleted_at IS NULL
         AND po.author_id IN (SELECT id FROM pessoas_visiveis)
         AND po.created_at >= (SELECT de FROM janela)
    ),

    /*
      **O que já foi lido sai do feed, e volta com atividade de outra
      pessoa.** F25, decisão do PO em 3 de dezembro de 2026.

      A comparação é com a **última atividade de outras pessoas**, nunca com
      a ocorrido_em do item: essa inclui a contribuição da própria pessoa em
      duas das três fontes, e aí responder num tópico que você acabou de ler o
      traria de volta — o contrário do que foi decidido.

      Item sem atividade de outros depois da marca fica fora para sempre, que
      é o caso do post: nada acontece num post depois de publicado, e editar é
      ação do autor.
    */
    ultima_de_outros AS (
      SELECT a.topic_id, max(a.created_at) AS quando
        FROM answers a
       WHERE a.deleted_at IS NULL AND a.author_id IS DISTINCT FROM ${me}::uuid
       GROUP BY a.topic_id
    ),
    /*
      No encontro, **confirmação de presença conta como contribuição**
      (decisão do PO, 4 de dezembro de 2026). Só as de quem eu sigo: uma
      confirmação de desconhecido não é notícia para mim, e seria um item
      voltando sem motivo visível na tela.
    */
    ultima_confirmacao AS (
      SELECT p.event_id, max(p.confirmed_at) AS quando
        FROM event_attendances p
       WHERE p.profile_id IN (SELECT id FROM pessoas_visiveis)
       GROUP BY p.event_id
    )

    SELECT 'topico'::text AS tipo, t.id, x.ocorrido_em,
           (CASE x.prioridade WHEN 1 THEN 'pessoa_seguida'
                              WHEN 2 THEN 'topico_seguido'
                              ELSE 'comunidade_seguida' END)::text AS origem,
           t.slug, t.event_id AS evento_id, t.name AS nome,
           NULL::text AS resumo,
           c.name AS comunidade_nome, c.slug AS comunidade_slug,
           NULL::text AS autor_nome, NULL::text AS autor_handle,
           (SELECT count(DISTINCT a.author_id) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS pessoas,
           (SELECT count(*) FROM answers a
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL) AS contribuicoes,
           /*
             As "novas" são desde a última visita ao **tópico**, não ao
             Início: é a conta que o selo do cartão promete, e ela só existe
             para quem segue o tópico. Zero para os outros.
           */
           (SELECT count(*) FROM answers a
              JOIN follows f2 ON f2.follower_id = ${me}::uuid
                            AND f2.topic_id = t.id AND f2.target = 'topic'
             WHERE a.topic_id = t.id AND a.deleted_at IS NULL
               AND a.author_id IS DISTINCT FROM ${me}::uuid
               AND a.created_at > coalesce(f2.last_seen_at, f2.created_at)) AS novas,
           NULL::timestamptz AS comeca, NULL::varchar AS local, NULL::text AS formato,
           u.text AS ultima_texto, u.name AS ultima_nome, u.handle AS ultima_handle,
           u.avatar_url AS ultima_avatar, u.media_kind::text AS ultima_midia,
           r.rostos,
           NULL::varchar AS capa,
           t.description AS abertura,
           x.destaque
      FROM topicos x
      JOIN topics t ON t.id = x.topic_id
      JOIN communities c ON c.id = t.community_id AND c.deleted_at IS NULL
      LEFT JOIN feed_lidos fl ON fl.profile_id = ${me}::uuid
                             AND fl.tipo = 'topico' AND fl.objeto_id = t.id
      LEFT JOIN ultima_de_outros uo ON uo.topic_id = t.id
      /*
        A última contribuição por LATERAL, e não por subconsulta no SELECT:
        é o que deixa o banco usar o índice (topic_id, created_at) em vez de
        ordenar as contribuições do tópico inteiro.
      */
      LEFT JOIN LATERAL (
        SELECT a.text, a.media_kind, ap.name, ap.handle, ap.avatar_url
          FROM answers a
          LEFT JOIN profiles ap ON ap.id = a.author_id
         WHERE a.topic_id = t.id AND a.deleted_at IS NULL
         ORDER BY a.created_at DESC
         LIMIT 1
      ) u ON true
      /*
        Os rostos em JSON, um array por linha.
        Sem isso seriam N consultas — uma por item do feed — ou um JOIN que
        repetiria cada tópico quatro vezes para o banco remontar o mesmo
        resultado. O LIMIT de 4 é o que o cartão desenha.
      */
      LEFT JOIN LATERAL (
        SELECT jsonb_agg(jsonb_build_object('nome', q.name, 'handle', q.handle, 'avatar', q.avatar_url)) AS rostos
          FROM (
            SELECT DISTINCT ON (ap2.id) ap2.id, ap2.name, ap2.handle, ap2.avatar_url
              FROM answers a2
              JOIN profiles ap2 ON ap2.id = a2.author_id AND ap2.deleted_at IS NULL
             WHERE a2.topic_id = t.id AND a2.deleted_at IS NULL
               AND a2.created_at >= (SELECT de FROM janela)
             LIMIT 4
          ) q
      ) r ON true

     WHERE fl.lido_em IS NULL OR uo.quando > fl.lido_em

    UNION ALL

    /*
      A origem do encontro **não** sai daqui: ela é derivada no TypeScript,
      a partir do número de confirmados que eu sigo, que esta consulta já
      devolve. Escrevê-la aqui também seria uma segunda fonte da mesma
      verdade — e foi o que a primeira versão fez: um CASE neste SELECT e
      uma constante no mapeamento, com o mapeamento vencendo calado.
    */
    SELECT 'evento'::text, e.id, x.ocorrido_em, 'pessoa_seguida'::text,
           NULL::varchar, NULL::uuid, e.title,
           NULL::text,
           c.name, c.slug,
           NULL::text, NULL::text,
           (SELECT count(*) FROM event_attendances pa WHERE pa.event_id = e.id),
           (SELECT count(*) FROM event_attendances pa
             WHERE pa.event_id = e.id
               AND pa.profile_id IN (SELECT id FROM pessoas_visiveis)),
           NULL::bigint,
           e.starts_at, e.place, e.format::text,
           NULL::text, NULL::varchar, NULL::varchar, NULL::varchar, NULL::text,
           NULL::jsonb,
           NULL::varchar,
           NULL::varchar, NULL::boolean
      FROM eventos x
      JOIN events e ON e.id = x.event_id
      JOIN communities c ON c.id = e.community_id
      LEFT JOIN feed_lidos fl ON fl.profile_id = ${me}::uuid
                             AND fl.tipo = 'evento' AND fl.objeto_id = e.id
      LEFT JOIN ultima_confirmacao uc ON uc.event_id = e.id
       /*
         **Encontro que já começou sai do feed**, lido ou não (decisão do PO,
         4 de dezembro de 2026): ele deixou de ser convite. Quem foi não
         precisa dele, e quem não foi perdeu.
       */
     WHERE e.starts_at > now()
       AND (fl.lido_em IS NULL OR uc.quando > fl.lido_em)

    UNION ALL

    SELECT 'post'::text, po.id, x.ocorrido_em, 'pessoa_seguida'::text,
           po.slug, NULL::uuid, po.title,
           po.excerpt,
           NULL::varchar, NULL::varchar,
           ap.name, ap.handle,
           NULL::bigint, NULL::bigint, NULL::bigint,
           NULL::timestamptz, NULL::varchar, NULL::text,
           NULL::text, NULL::varchar, NULL::varchar, ap.avatar_url, NULL::text,
           NULL::jsonb,
           po.cover_url,
           NULL::varchar, NULL::boolean
      FROM posts_de_quem_sigo x
      JOIN posts po ON po.id = x.post_id
      JOIN profiles ap ON ap.id = po.author_id AND ap.deleted_at IS NULL
      /*
        Post lido **não volta**. Não é escolha nova: é consequência das duas
        regras de cima — nada acontece num post depois de publicado, e editar
        é ação do autor, que pela regra do tópico não traz nada de volta.
      */
      LEFT JOIN feed_lidos fl ON fl.profile_id = ${me}::uuid
                             AND fl.tipo = 'post' AND fl.objeto_id = po.id
     WHERE fl.lido_em IS NULL

     ORDER BY ocorrido_em DESC
     LIMIT ${JANELA_DO_FEED.itens}
  `;

  /*
    **Assinar endereço é ida à rede, e vai em lote.**

    Um feed de 40 itens com quatro rostos cada daria até 200 idas ao depósito
    se cada avatar fosse assinado onde é usado. `enderecosDeMidia` faz uma
    chamada só e casa **pelo caminho**, nunca pela posição — a ordem da
    resposta não é promessa de ninguém, e trocaria a foto de uma pessoa pela
    de outra.
  */
  const caminhos = linhas.flatMap((l) => [
    l.ultima_avatar,
    l.capa,
    ...(l.rostos ?? []).map((r) => r.avatar),
  ]);
  const assinados = await enderecosDeMidia(caminhos);
  const endereco = new Map<string, string | null>();
  caminhos.forEach((caminho, i) => {
    if (caminho) endereco.set(caminho, assinados.at(i) ?? null);
  });
  const assinar = (caminho: string | null) => (caminho ? (endereco.get(caminho) ?? null) : null);

  return linhas.map((l): ItemDoFeedDeDados => {
    if (l.tipo === "evento") {
      return {
        tipo: "evento",
        id: l.id,
        ocorridoEm: l.ocorrido_em,
        comeca: l.comeca!,
        nome: l.nome,
        local: l.local,
        formato: l.formato ?? "online",
        comunidade: { nome: l.comunidade_nome ?? "", slug: l.comunidade_slug ?? "" },
        confirmados: Number(l.pessoas ?? 0),
        confirmadosQueEuSigo: Number(l.contribuicoes ?? 0),
        /*
         * **Derivada, e não constante**, desde 15 de dezembro de 2026: com
         * o encontro entrando também pela comunidade seguida, "pessoa
         * seguida" passou a ser mentira em metade dos casos. Ninguém
         * desenha esta origem hoje — o cartão do encontro se explica pelos
         * confirmados —, e é por isso que ela mentiria calada.
         */
        origem: Number(l.contribuicoes ?? 0) > 0 ? "pessoa_seguida" : "comunidade_seguida",
      };
    }

    if (l.tipo === "post") {
      return {
        tipo: "post",
        id: l.id,
        ocorridoEm: l.ocorrido_em,
        postSlug: l.slug ?? "",
        titulo: l.nome,
        resumo: l.resumo ?? "",
        autor: {
          nome: l.autor_nome ?? "",
          handle: l.autor_handle ?? "",
          avatarUrl: assinar(l.ultima_avatar),
        },
        capaUrl: assinar(l.capa),
        origem: "pessoa_seguida",
      };
    }

    return {
      tipo: "topico",
      id: l.id,
      ocorridoEm: l.ocorrido_em,
      topicoSlug: l.slug ?? "",
      eventoId: l.evento_id,
      nome: l.nome,
      abertura: l.abertura ?? "",
      destaque: l.destaque === true,
      comunidade: { nome: l.comunidade_nome ?? "", slug: l.comunidade_slug ?? "" },
      pessoas: Number(l.pessoas ?? 0),
      contribuicoes: Number(l.contribuicoes ?? 0),
      novas: Number(l.novas ?? 0),
      ultima:
        l.ultima_nome && l.ultima_handle
          ? {
              texto: l.ultima_texto ?? "",
              autorNome: l.ultima_nome,
              autorHandle: l.ultima_handle,
              autorAvatarUrl: assinar(l.ultima_avatar),
              tipoDaMidia: l.ultima_midia,
            }
          : null,
      rostos: (l.rostos ?? []).map((r) => ({
        nome: r.nome,
        handle: r.handle,
        avatarUrl: assinar(r.avatar),
      })),
      origem: l.origem,
    };
  });
}
