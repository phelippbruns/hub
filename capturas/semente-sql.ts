import { consultar } from "../e2e/apoio-banco";

/**
 * **O que a captura não consegue fazer pela tela.**
 *
 * Tudo o mais nas páginas de referência é construído clicando, como uma
 * pessoa faria — é o que garante que nenhum estado capturado seja um estado
 * que o produto não permitiria. Este arquivo é a exceção, e cada função aqui
 * precisa justificar por que não passa pela tela.
 *
 * Duas justificam:
 *
 * - **o post de blog** não tem editor ainda (chega na F7). `e2e/blog.spec.ts`
 *   já cria assim, pelo mesmo motivo;
 * - **o ciclo do Hot Topic** olha o dia **anterior**, e nenhum caminho do
 *   produto deixa escolher quando uma contribuição aconteceu. Sem
 *   contribuição de ontem não há o que eleger.
 *
 * Quando o editor de post existir, a primeira sai daqui. A segunda não sai: é
 * da natureza do ciclo.
 *
 * `consultar` recusa banco que não seja local — a proteção vem de graça com o
 * helper, e é por isso que ele é reaproveitado em vez de um cliente novo.
 */

/**
 * Um instante **dentro da janela de ciclo que acabou de fechar**.
 *
 * O ciclo vira a cada 4 horas desde 3 de dezembro de 2026 (RN09), e isto era
 * `ONTEM_AO_MEIO_DIA`: ancorado no dia, que é o que a eleição media antes.
 * Com a janela de 4 horas, meio-dia de ontem cai fora dela.
 *
 * **Este arquivo ficou atrás do Bloco 1 por uma hora.** A varredura que
 * atualizou as três specs de jornada não incluiu `capturas/` na lista de
 * pastas, e `npm run referencia` não entra no `verificar` nem na CI — então
 * nada reclamou até eu rodar o gerador de retratos à mão. A borda é
 * perguntada ao banco, como nas specs, e por isso há um lugar só onde ela
 * pode mudar.
 */
const NA_JANELA_QUE_FECHOU = `hub_ciclo_anterior(now()) + interval '1 minute'`;

/** Um post de blog, para a aba Blog do perfil ter o que mostrar. */
/**
 * Um corpo de verdade, e não `{"content":[]}`.
 *
 * O post semeado nasceu sem corpo, e o retrato da tela saía com título e
 * data e **nada embaixo** — uma página de referência que não referencia
 * coisa alguma. Passou despercebido enquanto o post abria num painel
 * cortado pela borda da tela; no modal, centrado, a falta ficou à vista.
 *
 * Os nós aqui são os que `features/perfil/blog/documento.tsx` sabe
 * desenhar, e o retrato serve para conferir a escala do post: o `h2`, o
 * parágrafo e a citação na mesma foto.
 */
const CORPO_DE_EXEMPLO = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Vi três vezes no mesmo mês, e na terceira entendi que não era sobre o filme.",
        },
      ],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "O que eu não tinha visto" }],
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "A cena do corredor dura quarenta segundos e não tem corte. Da primeira vez eu estava esperando o que vinha depois; da terceira, só olhei para as mãos dela.",
        },
      ],
    },
    {
      type: "blockquote",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Ninguém atravessa o mesmo corredor duas vezes." }],
        },
      ],
    },
  ],
};

export async function criarPost(
  handle: string,
  titulo: string,
  extras: { fixado?: boolean; dias?: number; resumo?: string } = {},
): Promise<void> {
  const quando = `now() - interval '${extras.dias ?? 0} days'`;

  await consultar(
    `INSERT INTO posts (author_id, title, body, excerpt, read_minutes, pinned_at, created_at, updated_at)
     SELECT id, '${titulo}', '${JSON.stringify(CORPO_DE_EXEMPLO)}'::jsonb,
            '${extras.resumo ?? `Resumo de ${titulo}.`}', 3,
            ${extras.fixado ? quando : "NULL"},
            ${quando}, ${quando}
       FROM profiles WHERE handle = '${handle}'`,
  );
}

/**
 * Põe contribuições na janela que fechou e vira o ciclo, elegendo o destaque.
 *
 * `hub_virar_ciclo(inicio)` conta a janela que começa em `inicio` e grava o
 * vencedor na **seguinte**: o movimento da janela que fechou é o destaque da
 * que está em curso. Por isso o instante que entra é
 * `hub_ciclo_anterior(now())`, e a tela procura a janela atual.
 *
 * A eleição é por **pessoas diferentes** respondendo, não por número de
 * respostas — daí o `LIMIT` em perfis distintos.
 */
export async function elegerDestaque(slugDoTopico: string, pessoas = 4): Promise<void> {
  /*
   * **Quem contribui entra na comunidade primeiro.**
   *
   * A primeira versão pegava quatro perfis quaisquer (`LIMIT 4` sobre
   * `profiles`) e punha contribuições deles no tópico. Funcionava — e o
   * retrato saía com um cartão de destaque listando seis pessoas enquanto a
   * comunidade dizia ter dois membros. Estado que o produto nunca produziria,
   * numa página feita para servir de referência do produto.
   *
   * Ser membro é estado legítimo, então a correção é dar a eles o que
   * faltava, não esconder o número.
   */
  await consultar(`
    WITH alvo AS (
      SELECT id, community_id FROM topics WHERE slug = '${slugDoTopico}' AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 1
    ), gente AS (
      SELECT p.id FROM profiles p, alvo
       WHERE p.deleted_at IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM memberships m
            WHERE m.profile_id = p.id AND m.community_id = alvo.community_id
         )
       LIMIT ${pessoas}
    )
    -- Chave composta (community_id, profile_id): a tabela não tem coluna
    -- \`id\`, e o tempo de entrada se chama \`joined_at\`.
    INSERT INTO memberships (community_id, profile_id, role, joined_at)
    SELECT alvo.community_id, gente.id, 'member', now() - interval '2 days'
      FROM alvo, gente
  `);

  await consultar(`
    WITH alvo AS (
      SELECT id, community_id FROM topics WHERE slug = '${slugDoTopico}' AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 1
    ), gente AS (
      SELECT m.profile_id AS id FROM memberships m, alvo
       WHERE m.community_id = alvo.community_id
       LIMIT ${pessoas}
    )
    INSERT INTO answers (id, topic_id, author_id, text, created_at)
    SELECT gen_random_uuid(), alvo.id, gente.id, 'contribuicao da janela', ${NA_JANELA_QUE_FECHOU}
      FROM alvo, gente
  `);

  await consultar(`SELECT hub_virar_ciclo(hub_ciclo_anterior(now()))`);
}

/** O endereço do tópico mais recente com este nome, para montar a URL do painel. */
/**
 * Esvazia a fila do Início de uma pessoa (RN42).
 *
 * **Por que o retrato precisa disto.** O Início é uma fila que se consome: o
 * cartão sai do feed quando a página do tópico **carrega**. E a cena da
 * referência põe a persona A contribuindo no tópico que vai ser eleito —
 * contribuir é abrir o painel —, então, na hora de retratar o Início dela, o
 * destaque já tinha sido lido e o feed saía sem ele.
 *
 * Foi assim que `npm run referencia` quebrou sem ninguém saber: os retratos
 * foram gerados por último no commit anterior ao da fila, e quem regerou
 * depois foi esta rodada, três commits adiante. Nada avisa — é a pendência de
 * pôr o comando na CI.
 *
 * Ter aberto o painel para escrever é **andaime da cena**, não parte dela: a
 * cena é "a pessoa chega ao Hub e encontra o destaque". Limpar a fila é
 * desmontar o andaime, e não maquiar o produto — a tela desenhada é a que
 * qualquer pessoa vê no primeiro acesso do dia.
 */
export async function limparFilaDoInicio(handle: string): Promise<void> {
  await consultar(
    `DELETE FROM feed_lidos
      WHERE profile_id = (SELECT id FROM profiles WHERE handle = '${handle}')`,
  );
}

export async function slugDoTopico(nome: string): Promise<string> {
  const linhas = await consultar<{ slug: string }>(
    `SELECT slug FROM topics WHERE name = '${nome}' AND deleted_at IS NULL
      ORDER BY created_at DESC LIMIT 1`,
  );

  const slug = linhas[0]?.slug;
  if (!slug)
    throw new Error(`Nenhum tópico chamado "${nome}". A cena anterior não criou o que prometeu.`);
  return slug;
}

/** O endereço do post mais recente desta pessoa, para montar a URL do painel. */
export async function slugDoPost(handle: string): Promise<string> {
  const linhas = await consultar<{ slug: string }>(
    `SELECT p.slug FROM posts p JOIN profiles f ON f.id = p.author_id
      WHERE f.handle = '${handle}' AND p.deleted_at IS NULL
      ORDER BY p.created_at DESC LIMIT 1`,
  );

  const slug = linhas[0]?.slug;
  if (!slug)
    throw new Error(`Nenhum post de @${handle}. A cena anterior não criou o que prometeu.`);
  return slug;
}

/**
 * Tira todas as comunidades de uma pessoa, para o Início vazio existir.
 *
 * **O estado vazio do Início é inalcançável pela tela.** A RN31 obriga a
 * escolher três comunidades no onboarding, e sem concluir o onboarding a
 * pessoa não chega ao Início — então "quem não acompanha nada" nunca é o
 * primeiro estado de ninguém. É um vazio real do produto (basta sair das
 * comunidades depois) e um vazio que nenhuma conta nova vê.
 *
 * `e2e/inicio.spec.ts` faz igual, pelo mesmo motivo, com o argumento escrito
 * lá: sair pela tela é jornada da F07 e já tem teste próprio.
 */
export async function esvaziarComunidades(handle: string): Promise<void> {
  /*
   * **Os membros e os `follows`, não só os membros.**
   *
   * Apagar só os membros deixava o Início cheio: o onboarding **segue** as
   * comunidades escolhidas (RN18), e seguir sobrevive a sair — dá para
   * acompanhar uma comunidade sem ser membro dela. Com o Início virando feed,
   * o retrato do vazio passou a depender disso, e a primeira execução
   * reprovou por aqui.
   */
  await consultar(
    `DELETE FROM memberships
      WHERE profile_id = (SELECT id FROM profiles WHERE handle = '${handle}')`,
  );
  await consultar(
    `DELETE FROM follows
      WHERE follower_id = (SELECT id FROM profiles WHERE handle = '${handle}')`,
  );
}
