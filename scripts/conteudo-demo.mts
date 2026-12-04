/**
 * Uma conta de teste, e movimento nas comunidades de quem pediu.
 *
 * Existe porque **produção nasceu sem conteúdo**: `npm run conteudo:inicial`
 * cria as comunidades, mas comunidade sem conversa não produz feed. Medido em
 * 4 de dezembro de 2026: a Música Eletrônica tinha 4 membros e **zero
 * tópicos**, e por isso o Início mostrava "Semana quieta nas suas
 * comunidades". A tela estava certa; não havia o que mostrar.
 *
 * **Uma pessoa só, e nas comunidades que você já tem.** A primeira versão
 * inventava oito pessoas e cinco comunidades próprias, e o PO recusou: oito
 * desconhecidos conversando num Hub de quatro pessoas é mais confuso do que
 * vazio. Aqui a conta de teste entra onde você já está, e você passa a
 * segui-la.
 *
 * A conta **não entra no Hub**: `encrypted_password` fica vazio e não existe
 * identidade, então nenhum login a alcança. Ela existe para ser seguida,
 * lida e respondida.
 *
 * **Como reconhecê-la:** o email em `auth.users` termina em `@demo.hub`. É
 * invisível em tela e é por ele que `--remover` encontra tudo. Sem uma marca
 * assim, conteúdo de teste vira conteúdo de verdade no dia em que alguém
 * esquecer qual era qual.
 *
 * **Roda de novo sem duplicar** porque sempre apaga o que criou antes e
 * insere de novo — idempotência por construção, não por `ON CONFLICT` em
 * sete tabelas.
 *
 * Uso:
 *   npm run conteudo:demo -- --para lia             # banco local
 *   npm run conteudo:demo -- --remoto --para lia    # pergunta a conexão
 *   npm run conteudo:demo -- --remoto --remover     # desfaz tudo
 */
import pg from "pg";

/*
 * O ajudante de conexão é carregado **só** no caminho remoto, e nunca no topo.
 *
 * Importá-lo abre a leitura do teclado assim que o arquivo é lido, e fora de
 * um terminal — numa tarefa de fundo, numa CI — ele espera a entrada terminar,
 * o que nunca acontece: o comando local fica pendurado para sempre, sem erro
 * nenhum. Aconteceu aqui, e `rodar-ciclo.mts` já carregava a mesma cicatriz.
 */
async function encerrar(codigo = 0): Promise<never> {
  if (remoto) (await import("./conexao.mts")).encerrar(codigo);
  process.exit(codigo);
}

const argumentos = process.argv.slice(2);
const remoto = argumentos.includes("--remoto");
const apenasRemover = argumentos.includes("--remover");
const paraHandle = argumentos
  .at(argumentos.indexOf("--para") + 1)
  ?.replace(/^@/, "")
  .toLowerCase();

if (!apenasRemover && (!paraHandle || paraHandle.startsWith("--"))) {
  console.error(
    "Falta dizer de quem é o Início a encher:\n\n" +
      "  npm run conteudo:demo -- --para lia\n\n" +
      "O @ é o do seu perfil, sem a arroba e sem < >. Ele é quem passa a seguir\n" +
      "a conta de teste — sem isso o feed continua vazio, porque o feed é do\n" +
      "que *você* segue.",
  );
  process.exit(1);
}

/** O domínio que marca a conta como de teste. Nunca aparece em tela. */
const MARCA = "@demo.hub";

const CONTA = {
  handle: "nina_rocha",
  nome: "Nina Rocha",
  bio: "Conta de teste do Hub. Escuto mais do que falo.",
} as const;

/**
 * Até quantas comunidades receber conversa.
 *
 * O feed traz no máximo 3 tópicos por comunidade seguida, e tem teto de 40
 * itens. Encher dez comunidades não mostraria mais nada — só faria o
 * `--remover` demorar.
 */
const ATE_COMUNIDADES = 5;

/**
 * Perguntas que funcionam em qualquer comunidade.
 *
 * Elas são genéricas de propósito: o script escreve nas comunidades que
 * **você** tem, e não dá para saber de antemão se são de música ou de
 * marcenaria. Pergunta específica numa comunidade errada é pior que
 * genérica.
 *
 * `ha` é em **horas atrás**. A janela do feed é de 7 dias, então nada aqui
 * passa de 168 horas — conteúdo mais velho entraria no banco e não na tela,
 * o que daria a impressão errada de que o comando não funcionou.
 */
const CONVERSAS: { nome: string; abertura: string; seguem: { texto: string; ha: number }[] }[] = [
  {
    nome: "O que te trouxe para cá?",
    abertura: "Não o que você faz. O que te fez procurar gente que faz a mesma coisa.",
    seguem: [
      { texto: "Começo eu: cansei de não ter com quem comentar depois.", ha: 2 },
      { texto: "E tem a parte de descobrir o que você nem sabia que existia.", ha: 1 },
    ],
  },
  {
    nome: "Uma coisa sobre a qual você mudou de ideia",
    abertura: "Daquelas que você defendia com convicção e hoje acha estranho ter defendido.",
    seguem: [{ texto: "A minha: achava que pressa era sinal de domínio. Não é.", ha: 5 }],
  },
  {
    nome: "O erro que mais te ensinou",
    abertura: "Não o mais caro. O que mudou o jeito de fazer daqui para a frente.",
    seguem: [
      { texto: "O meu foi querer acertar de primeira e por isso não começar.", ha: 12 },
      { texto: "E o segundo foi achar que ninguém mais tinha errado igual.", ha: 9 },
    ],
  },
  {
    nome: "O que você faria se tivesse começado hoje",
    abertura: "Com tudo que existe agora e não existia quando você começou.",
    seguem: [{ texto: "Começaria mostrando antes de estar pronto. Levei anos para isso.", ha: 20 }],
  },
  {
    nome: "A recomendação que você mais repete",
    abertura: "Aquela que você já deu tantas vezes que decorou.",
    seguem: [
      { texto: "A minha é chata: faça pouco, mas faça toda semana.", ha: 30 },
      { texto: "Funciona mal em três meses e muito bem em três anos.", ha: 26 },
    ],
  },
  {
    nome: "O que ninguém te avisou",
    abertura: "A parte que só se descobre fazendo, e que todo mundo passa.",
    seguem: [{ texto: "Que a parte difícil não é a técnica. É continuar quando esfria.", ha: 44 }],
  },
  {
    nome: "Uma coisa pequena que mudou tudo",
    abertura: "Um ajuste bobo, de cinco minutos, com efeito desproporcional.",
    seguem: [{ texto: "Anotar antes de fechar. Só isso. Dobrou o que eu aproveito.", ha: 52 }],
  },
  {
    nome: "O que você guarda e nunca usa",
    abertura: "Aquilo que você não se desfaz mesmo sabendo que não vai usar.",
    seguem: [{ texto: "Tenho uma caixa inteira. Abro uma vez por ano e fecho de novo.", ha: 70 }],
  },
  {
    nome: "Como você sabe que ficou bom",
    abertura: "O sinal que te diz para parar. Cada pessoa tem o seu.",
    seguem: [{ texto: "Quando eu paro de querer mexer e começo a querer mostrar.", ha: 95 }],
  },
  {
    nome: "O que você começou e não terminou",
    abertura: "Sem culpa. Às vezes não terminar é a decisão certa.",
    seguem: [{ texto: "Três coisas. Duas eu não retomo, e uma me cutuca até hoje.", ha: 120 }],
  },
];

const ENCONTRO = {
  titulo: "Conversa aberta, sem pauta",
  descricao: "Uma hora, câmera opcional, e quem quiser só escutar pode só escutar.",
  emDias: 3,
  confirmadoHa: 16,
};

const POSTS = [
  {
    titulo: "Comecei de novo, e dessa vez devagar",
    resumo: "O que muda quando você para de medir por quanto avançou numa semana.",
    paragrafos: [
      "Passei anos medindo o que eu fazia pelo tanto que rendia por semana. Funcionava, até parar.",
      "O que destravou foi trocar a pergunta: em vez de quanto avancei, o que eu entendi hoje.",
      "Rende menos por semana. Rende muito mais por ano, e eu não desisto no meio.",
    ],
    ha: 22,
  },
  {
    titulo: "Ninguém faz sozinho, e isso não é consolo",
    resumo: "É descrição. O que a gente chama de talento quase sempre teve plateia antes.",
    paragrafos: [
      "A história que a gente conta é de alguém trancado praticando até acertar.",
      "A história de verdade quase sempre tem gente em volta: alguém que mostrou, alguém que corrigiu.",
      "Por isso procurar gente não é atalho. É o método, e demorei para aceitar isso.",
    ],
    ha: 56,
  },
];

const { url, host } = remoto
  ? await (await import("./conexao.mts")).pedirConexao()
  : {
      url: process.env.DIRECT_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
      host: "",
    };

if (!remoto && !/localhost|127\.0\.0\.1/.test(url)) {
  console.error("Esta conexão não é local. Para um banco de verdade, use --remoto.");
  process.exit(1);
}

const onde = host ? `em ${host}` : "no banco local";
const deOnde = host ? `de ${host}` : "do banco local";

const client = new pg.Client({ connectionString: url });
await client.connect();

/** Apaga tudo que este comando já criou, na ordem que as chaves exigem. */
async function removerDemo(): Promise<number> {
  const { rows } = await client.query<{ id: string }>(
    `SELECT id FROM auth.users WHERE email LIKE $1`,
    [`%${MARCA}`],
  );
  const ids = rows.map((linha) => linha.id);
  if (ids.length === 0) return 0;

  /*
   * As tabelas de conteúdo apagam **antes** dos perfis, e não por cascata:
   * `topics.author_id`, `answers.author_id` e `posts.author_id` são
   * ON DELETE SET NULL. Apagar só a pessoa deixaria o tópico de pé, órfão e
   * sem marca nenhuma — e aí não haveria como removê-lo nunca mais.
   */
  await client.query(`DELETE FROM answers WHERE author_id = ANY($1::uuid[])`, [ids]);
  await client.query(`DELETE FROM posts WHERE author_id = ANY($1::uuid[])`, [ids]);
  await client.query(`DELETE FROM events WHERE host_id = ANY($1::uuid[])`, [ids]);
  await client.query(`DELETE FROM topics WHERE author_id = ANY($1::uuid[])`, [ids]);
  // auth.users → profiles é ON DELETE CASCADE, e profiles leva junto
  // memberships, follows, event_attendances e notifications.
  await client.query(`DELETE FROM auth.users WHERE id = ANY($1::uuid[])`, [ids]);
  return ids.length;
}

try {
  await client.query("BEGIN");

  const removidas = await removerDemo();

  if (apenasRemover) {
    await client.query("COMMIT");
    await client.end();
    console.log(
      removidas === 0
        ? "\nNão havia conta de teste neste banco."
        : `\nPronto: a conta de teste e todo o conteúdo dela saíram ${deOnde}.`,
    );
    await encerrar(0);
  }

  const { rows: donos } = await client.query<{ id: string; nome: string }>(
    `SELECT id, name AS nome FROM profiles WHERE handle = $1 AND deleted_at IS NULL`,
    [paraHandle!],
  );
  const dono = donos[0];
  if (!dono) {
    throw new Error(
      `Não existe perfil com o @ "${paraHandle}" neste banco.\n` +
        `É o @ que aparece no seu perfil, sem a arroba.`,
    );
  }

  /*
   * As comunidades são as **suas**: participação ou seguir, as duas contam.
   *
   * Escolhidas aqui e não escritas no script porque o pedido é "conteúdo nas
   * comunidades que meu @ segue" — uma lista fixa escreveria em comunidade
   * nenhuma na conta de quem entrou em outras.
   */
  const { rows: comunidades } = await client.query<{ id: string; nome: string }>(
    `SELECT c.id, c.name AS nome
       FROM communities c
      WHERE c.deleted_at IS NULL
        AND (
          EXISTS (SELECT 1 FROM memberships m
                   WHERE m.community_id = c.id AND m.profile_id = $1::uuid
                     AND m.banned_at IS NULL)
          OR EXISTS (SELECT 1 FROM follows f
                      WHERE f.community_id = c.id AND f.follower_id = $1::uuid
                        AND f.target = 'community')
        )
      ORDER BY c.members_count DESC
      LIMIT ${ATE_COMUNIDADES}`,
    [dono.id],
  );

  if (comunidades.length === 0) {
    throw new Error(
      `@${paraHandle} não participa nem segue nenhuma comunidade neste banco.\n` +
        `Entre em pelo menos uma pelo Hub e rode de novo — o conteúdo é escrito\n` +
        `nas suas comunidades, de propósito.`,
    );
  }

  // --- a conta de teste -----------------------------------------------------
  const { rows: criada } = await client.query<{ id: string }>(
    `INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password,
                             email_confirmed_at, created_at, updated_at)
     VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000000',
             'authenticated', 'authenticated', $1, '', now(), now(), now())
     RETURNING id`,
    [`${CONTA.handle}${MARCA}`],
  );
  const nina = criada[0]!.id;

  await client.query(
    `INSERT INTO profiles (id, handle, name, bio, birth_date,
                           age_verification_status, age_verification_method,
                           age_verified_at, terms_version, onboarded_at, updated_at)
     VALUES ($1::uuid, $2, $3, $4, DATE '1995-05-20',
             'verified', 'self_declared', now(), '2026-10-01', now(), now())`,
    [nina, CONTA.handle, CONTA.nome, CONTA.bio],
  );

  // Vocês dois se seguem: é o que faz o feed ter o que mostrar, e de quebra
  // abre a Cabine sem convite (RN20), que precisa do laço mútuo.
  for (const [quem, aQuem] of [
    [dono.id, nina],
    [nina, dono.id],
  ]) {
    await client.query(
      `INSERT INTO follows (id, follower_id, target, followed_profile_id, created_at)
       VALUES (gen_random_uuid(), $1::uuid, 'profile', $2::uuid, now())
       ON CONFLICT (follower_id, followed_profile_id) DO NOTHING`,
      [quem, aQuem],
    );
  }

  // --- a conversa, comunidade por comunidade --------------------------------
  let topicos = 0;
  let contribuicoes = 0;
  const primeiroTopico: string[] = [];

  for (const [posicao, comunidade] of comunidades.entries()) {
    // A conta precisa participar para poder escrever (RN03), e seguir para o
    // tópico dela chegar pelo caminho da comunidade também.
    await client.query(
      `INSERT INTO memberships (community_id, profile_id)
       VALUES ($1::uuid, $2::uuid) ON CONFLICT DO NOTHING`,
      [comunidade.id, nina],
    );
    // E você segue a comunidade: participar não é seguir, e é o seguir que
    // traz os tópicos dela para o Início (RN19).
    await client.query(
      `INSERT INTO follows (id, follower_id, target, community_id, created_at)
       VALUES (gen_random_uuid(), $1::uuid, 'community', $2::uuid, now())
       ON CONFLICT (follower_id, community_id) DO NOTHING`,
      [dono.id, comunidade.id],
    );
    await client.query(
      `INSERT INTO memberships (community_id, profile_id)
       VALUES ($1::uuid, $2::uuid) ON CONFLICT DO NOTHING`,
      [comunidade.id, dono.id],
    );

    // Duas conversas por comunidade: o feed traz no máximo 3 por comunidade
    // seguida, e com duas dá para ver o teto sem que uma comunidade só tome
    // a tela inteira.
    for (const n of [0, 1]) {
      const conversa = CONVERSAS.at((posicao * 2 + n) % CONVERSAS.length)!;
      // A abertura é datada logo antes da primeira contribuição dela.
      const haDoTopico = (conversa.seguem.at(-1)?.ha ?? 6) + 2;

      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO topics (id, community_id, author_id, name, description, cycle_date, created_at)
         VALUES (gen_random_uuid(), $1::uuid, $2::uuid, $3, $4,
                 CURRENT_DATE, now() - make_interval(hours => $5::int))
         RETURNING id`,
        [comunidade.id, nina, conversa.nome, conversa.abertura, haDoTopico],
      );
      const topicId = rows[0]!.id;
      topicos += 1;
      if (primeiroTopico.length < 2) primeiroTopico.push(topicId);

      for (const fala of conversa.seguem) {
        await client.query(
          `INSERT INTO answers (id, topic_id, author_id, text, created_at)
           VALUES (gen_random_uuid(), $1::uuid, $2::uuid, $3,
                   now() - make_interval(hours => $4::int))`,
          [topicId, nina, fala.texto, fala.ha],
        );
        contribuicoes += 1;
      }
    }
  }

  // Você segue os dois primeiros tópicos: é a fonte 1 do feed ("tópico que
  // você segue teve contribuição nova"), e sem ela faltaria um dos tipos de
  // cartão.
  for (const topicId of primeiroTopico) {
    await client.query(
      `INSERT INTO follows (id, follower_id, target, topic_id, created_at)
       VALUES (gen_random_uuid(), $1::uuid, 'topic', $2::uuid, now() - interval '3 days')
       ON CONFLICT (follower_id, topic_id) DO NOTHING`,
      [dono.id, topicId],
    );
  }

  // --- um encontro ----------------------------------------------------------
  const { rows: evento } = await client.query<{ id: string }>(
    `INSERT INTO events (id, community_id, host_id, title, description, format,
                         starts_at, place, join_url, created_at, updated_at)
     VALUES (gen_random_uuid(), $1::uuid, $2::uuid, $3, $4, 'online',
             now() + make_interval(days => $5::int), '', $6,
             now() - interval '2 days', now())
     RETURNING id`,
    [
      comunidades[0]!.id,
      nina,
      ENCONTRO.titulo,
      ENCONTRO.descricao,
      ENCONTRO.emDias,
      "https://meet.jit.si/hub-conversa-aberta",
    ],
  );
  await client.query(
    `INSERT INTO event_attendances (event_id, profile_id, confirmed_at)
     VALUES ($1::uuid, $2::uuid, now() - make_interval(hours => $3::int))
     ON CONFLICT DO NOTHING`,
    [evento[0]!.id, nina, ENCONTRO.confirmadoHa],
  );

  // --- os posts -------------------------------------------------------------
  for (const post of POSTS) {
    const corpo = {
      type: "doc",
      content: post.paragrafos.map((texto) => ({
        type: "paragraph",
        content: [{ type: "text", text: texto }],
      })),
    };
    await client.query(
      `INSERT INTO posts (id, author_id, title, body, excerpt, read_minutes,
                          created_at, updated_at)
       VALUES (gen_random_uuid(), $1::uuid, $2, $3::jsonb, $4, 2,
               now() - make_interval(hours => $5::int), now())`,
      [nina, post.titulo, JSON.stringify(corpo), post.resumo, post.ha],
    );
  }

  /*
   * A fila do Início (RN42) começa limpa para você, e a marca de visita volta
   * para dois dias atrás.
   *
   * A marca **não** limita o que a tela busca — a janela do feed é de 7 dias
   * de qualquer jeito. Ela posiciona o divisor "Mais cedo nesta semana":
   * deixada em "agora", todo item nasceria mais velho que ela e o divisor
   * ficaria no topo, dizendo que nada é novo. Com dois dias, metade do
   * conteúdo cai de cada lado. Ela é lida antes de ser escrita, então o
   * divisor aparece na primeira carga e sobe na seguinte — que é o
   * comportamento desenhado.
   */
  await client.query(`DELETE FROM feed_lidos WHERE profile_id = $1::uuid`, [dono.id]);
  await client.query(
    `UPDATE profiles SET inicio_visto_em = now() - interval '2 days' WHERE id = $1::uuid`,
    [dono.id],
  );

  await client.query("COMMIT");

  /*
   * A eleição roda **fora** da transação: ela grava em hot_topics e precisa
   * enxergar as contribuições já confirmadas.
   *
   * Só a janela que acabou de fechar, e **não** a atual: `hub_virar_ciclo`
   * conta a janela que recebe e grava o resultado na seguinte, então eleger
   * a atual congelaria o destaque das próximas 4 horas a partir de uma
   * janela pela metade — e, sendo idempotente, o `pg_cron` não corrigiria
   * depois. As contribuições mais recentes são de 1 a 5 horas atrás
   * justamente para que a janela fechada nunca esteja vazia, em qualquer
   * hora do dia em que este comando rodar.
   */
  const { rows: eleitos } = await client.query<{ eleitos: number }>(
    `SELECT hub_virar_ciclo(hub_ciclo_anterior(now())) AS eleitos`,
  );

  console.log(
    `\nPronto, ${onde}.\n\n` +
      `  A conta de teste é @${CONTA.handle} (${CONTA.nome}).\n` +
      `  ${topicos} tópicos e ${contribuicoes} contribuições nos últimos 7 dias\n` +
      `  em ${comunidades.map((c) => c.nome).join(", ")}.\n` +
      `  1 encontro marcado, ${POSTS.length} posts de blog, ` +
      `${eleitos[0]!.eleitos} ${eleitos[0]!.eleitos === 1 ? "destaque eleito" : "destaques eleitos"}.\n\n` +
      `@${paraHandle} e @${CONTA.handle} agora se seguem.\n` +
      `Abra /inicio. Para desfazer: npm run conteudo:demo --` +
      `${remoto ? " --remoto" : ""} --remover\n`,
  );
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("\nNada foi gravado. O erro:\n");
  console.error(error);
  await client.end();
  await encerrar(1);
}

await client.end();
await encerrar(0);
