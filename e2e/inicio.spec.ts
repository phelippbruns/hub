import { expect, test, type Page } from "@playwright/test";
import { consultar, esperarNoBanco } from "./apoio-banco";
import {
  aplicarTemaNaTela,
  cadastroConcluido,
  concluirOnboarding,
  preencherNovaComunidade,
  criarTopico,
  esperarTopicoNoPainel,
  TEMAS_DA_TELA,
  textosQueReprovamContraste,
} from "./apoio-tela";

/**
 * Um instante **dentro da janela de ciclo que acabou de fechar**.
 *
 * O ciclo vira a cada 4 horas desde 3 de dezembro de 2026 (RN09), e isto
 * era `ONTEM_AO_MEIO_DIA`: ancorado no dia, que é o que a eleição media
 * antes. Com a janela de 4 horas, meio-dia de ontem cai fora dela e a
 * eleição não acha nada — sintoma: "o destaque não aparece".
 *
 * A borda é **perguntada ao banco**, nunca calculada aqui: uma conta em
 * JavaScript seria uma segunda definição de janela, e divergiria na
 * primeira vez que a duração ou o fuso mudassem. Um minuto depois da borda
 * é dentro da janela em qualquer duração, e longe o bastante dela para a
 * jornada não depender do relógio — foi o que tornava a versão ancorada em
 * "24 horas atrás" vermelha às 20h01 de Brasília numa CI que só mexia em
 * documento.
 */
const NA_JANELA_QUE_FECHOU = `hub_ciclo_anterior(now()) + interval '1 minute'`;

/**
 * O Início como **feed** (RN19 reescrita, 3 de dezembro de 2026).
 *
 * As cinco fontes, os tetos e a janela têm 43 testes contra o banco em
 * `lib/data/inicio.db.test.ts`. Aqui é a tela: os chips presos no topo, o
 * filtro na URL, o divisor, a ordem, o fim da lista e os dois estados vazios.
 */

function unico(p: string) {
  return `${p}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`;
}

/** Cria conta e para no onboarding, antes de escolher comunidades. */
async function criarConta(page: Page, prefixo: string) {
  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa do Início");
  await page.getByLabel("Email").fill(`${unico(prefixo)}@teste.hub`);
  await page.getByLabel("@").fill(unico("ini").slice(0, 20));
  await page.getByLabel("Senha", { exact: true }).fill("senhaboa123");
  await page.getByLabel("Data de nascimento").fill(`${new Date().getUTCFullYear() - 25}-03-10`);

  const caixa = page.getByRole("checkbox");
  await caixa.click();
  await expect(caixa).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Continuar" }).click();
  await cadastroConcluido(page);
}

async function entrarNoApp(page: Page, prefixo: string) {
  await criarConta(page, prefixo);
  await concluirOnboarding(page);
  await expect(page).toHaveURL(/\/inicio/);
}

test.describe("o Início termina", () => {
  test("sempre acaba em Você está em dia, com a nota embaixo", async ({ page }) => {
    await entrarNoApp(page, "termina");

    /*
     * Princípio 3: a lista termina. A conta acabou de nascer e já é membro
     * das três comunidades do onboarding, então ela **está** em dia — e por
     * isso lê a frase. Quem não acompanha nada não lê (ver o estado vazio
     * sem comunidade).
     */
    await expect(page.getByText("Você está em dia.")).toBeVisible();
    await expect(page.getByText(/A próxima descoberta pode estar aqui embaixo/)).toBeVisible();
  });

  test("o título é Início, e o item da navegação também", async ({ page }) => {
    await entrarNoApp(page, "titulo");

    await expect(page.getByRole("heading", { name: "Início", level: 1 })).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Navegação principal" })
        .getByRole("link", { name: "Início", exact: true }),
    ).toBeVisible();
  });
});

test.describe("os dois estados de feed vazio", () => {
  /*
   * **Duas frases, e a diferença é decisão do PO.** Quem nunca entrou em
   * nada recebe a instrução; quem já é membro e teve uma semana quieta não
   * pode ler "seu Início está vazio" — para essa pessoa a frase soa como
   * defeito do Hub, e "siga comunidades" não serve, porque ela já segue.
   */
  test("sem comunidade nenhuma: a frase da instrução, e as Recomendações", async ({ page }) => {
    await entrarNoApp(page, "vazio");

    /*
     * Tirar as três comunidades do onboarding direto no banco: sair pela
     * tela é jornada da F07 e já tem teste lá. Aqui o assunto é o que o
     * Início mostra para quem não acompanha nada.
     *
     * **E apagar os `follows` junto.** A primeira versão apagava só os
     * membros, e o feed continuava cheio: o onboarding **segue** as
     * comunidades escolhidas (RN18), e seguir sobrevive a sair — dá para
     * acompanhar uma comunidade sem ser membro dela. Sair da comunidade não
     * é parar de vê-la, e descobri isso medindo.
     */
    await consultar(`
      WITH eu AS (
        SELECT id FROM profiles WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 1
      )
      DELETE FROM memberships WHERE profile_id = (SELECT id FROM eu)`);
    await consultar(`
      WITH eu AS (
        SELECT id FROM profiles WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 1
      )
      DELETE FROM follows WHERE follower_id = (SELECT id FROM eu)`);

    await page.goto("/inicio");

    await expect(page.getByText("Seu Início ainda está vazio.")).toBeVisible();
    await expect(page.getByText(/Siga comunidades e pessoas/)).toBeVisible();

    // Os chips somem: filtrar o nada é oferecer quatro botões sem efeito.
    await expect(page.getByRole("group", { name: "Filtrar o feed" })).toHaveCount(0);

    /*
     * E as Recomendações estão logo abaixo — foi o pedido do PO: a frase de
     * vazio tem de incentivar descoberta, não só anunciar o vazio.
     *
     * A espera positiva vem antes da contagem zero: `toHaveCount(0)` é a
     * única asserção do Playwright satisfeita pelo **nada**, e nada é o
     * estado inicial de qualquer página.
     */
    await expect(page.getByRole("heading", { name: "Recomendações do Hub" })).toBeVisible();
    const sugestoes = page.getByText(/\d+ membros?$/);
    await expect(sugestoes.first()).toBeVisible();

    // F12.1: nenhuma sugestão diz "Hubverso".
    await expect(page.getByText("Hubverso")).toHaveCount(0);
  });

  test("com comunidade e semana quieta: a outra frase, que não chama de vazio", async ({
    page,
  }) => {
    await entrarNoApp(page, "quieta");

    /*
     * **Membro das três comunidades do onboarding, sem seguir nenhuma.**
     *
     * Só os `follows` saem; os membros ficam. É o estado de quem participa e
     * teve uma semana parada — e foi preciso montá-lo à mão porque a conta
     * nova **não** nasce assim: o onboarding segue o que você escolhe, e as
     * comunidades do seed têm conteúdo, então o Início de quem acaba de
     * entrar já vem cheio. Isso é bom para o produto e inútil para este
     * teste.
     */
    await consultar(`
      WITH eu AS (
        SELECT id FROM profiles WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 1
      )
      DELETE FROM follows WHERE follower_id = (SELECT id FROM eu)`);

    await page.goto("/inicio");
    await expect(page.getByText("Semana quieta nas suas comunidades.")).toBeVisible();
    await expect(page.getByText("Seu Início ainda está vazio.")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Recomendações do Hub" })).toBeVisible();
  });
});

test.describe("com conteúdo", () => {
  /**
   * Uma comunidade minha, um tópico seguido com contribuição nova, e o ciclo
   * virado em cima dele — o que faz o item aparecer no feed **e** ser o
   * destaque da janela.
   */
  async function cenarioComFeed(page: Page, opcoes: { comDestaque?: boolean } = {}) {
    await preencherNovaComunidade(page, `Início ${Date.now()}`, "Comunidade do teste do Início.");
    await page.waitForURL(/\/c\/[^/]+$/);
    const comunidade = new URL(page.url()).pathname;

    await criarTopico(page, comunidade, "assunto do inicio", "A pergunta que vai virar destaque.");
    await esperarTopicoNoPainel(page, "assunto-do-inicio");

    await consultar(`
      WITH alvo AS (
        SELECT id FROM topics WHERE slug = 'assunto-do-inicio' ORDER BY created_at DESC LIMIT 1
      ), gente AS (SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT 3)
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), alvo.id, gente.id, 'contribuicao da janela', ${NA_JANELA_QUE_FECHOU}
        FROM alvo, gente`);

    /*
      Seguir a comunidade direto no banco: entrar nela já aconteceu ao
      criá-la, mas **seguir é outra coisa** (RN18) e é o que põe os tópicos
      dela no feed. Pela tela isso é jornada da F12.
    */
    await consultar(`
      INSERT INTO follows (id, follower_id, target, community_id, created_at)
      SELECT gen_random_uuid(), p.id, 'community', c.id, now()
        FROM profiles p, communities c
       WHERE p.deleted_at IS NULL AND c.deleted_at IS NULL
       ORDER BY p.created_at DESC, c.created_at DESC
       LIMIT 1
      ON CONFLICT DO NOTHING`);

    /*
      Virar o ciclo é opcional **porque o destaque muda o cartão**: ele sai
      no cartão escuro (`HotTopicCard`), que por desenho não tem o selo de
      "N novas" — o selo é do cartão comum do feed. Um teste de selo com o
      ciclo virado reprova com os dois lados certos.
    */
    if (opcoes.comDestaque !== false) {
      await consultar(`SELECT hub_virar_ciclo(hub_ciclo_anterior(now()))`);

      /*
        **E a janela seguinte também.**

        Com o ciclo de 4 horas a borda passa seis vezes por dia, e a suíte
        leva 27 minutos: montar o cenário sob uma janela e afirmar sob a
        próxima deixou de ser raro. A CI pegou às 03h59 de Brasília — o
        destaque estava gravado para a janela das 00h e a tela procurava a
        das 04h.

        Com o ciclo diário isso podia acontecer uma vez por dia. Com 4 horas,
        seis. Por isso a correção não é rodar de novo: é eleger as duas
        janelas, para o destaque existir de qualquer lado da borda.

        A segunda leva é datada **dentro da janela atual, no passado** — e
        não em now(). Em now() ela viraria a última contribuição do tópico e
        roubaria o fragmento do cartão de quem o teste acabou de escrever;
        três jornadas reprovaram assim antes desta linha existir.
      */
      await consultar(`
        WITH alvo AS (
          SELECT id FROM topics WHERE slug = 'assunto-do-inicio'
           ORDER BY created_at DESC LIMIT 1
        ), gente AS (SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT 3)
        INSERT INTO answers (id, topic_id, author_id, text, created_at)
        SELECT gen_random_uuid(), alvo.id, gente.id, 'contribuicao da janela', greatest(hub_ciclo_atual(now()), now() - interval '1 minute')
          FROM alvo, gente`);
      await consultar(`SELECT hub_virar_ciclo(hub_ciclo_atual(now()))`);

      /*
        **A barreira que torna a correção verificável.**

        Sem ela eu estaria só rodando de novo e torcendo para a borda não
        passar — e uma rodada verde não provaria nada, porque a falha só
        aparece em seis minutos de cada 24 horas. O que prova é a tabela ter
        destaque para a janela atual **e** para a seguinte.
      */
      const janelas = await consultar<{ janelas: string }>(`
        SELECT count(*)::text AS janelas FROM hot_topics
         WHERE cycle_start IN (
           hub_ciclo_atual(now()),
           hub_ciclo_atual(now()) + hub_ciclo_duracao()
         )`);
      expect(
        Number(janelas[0]?.janelas ?? 0),
        "o destaque não cobre as duas janelas: a borda vai derrubar esta jornada",
      ).toBeGreaterThanOrEqual(2);
    }

    /*
      **Apaga as marcas de lido que a própria montagem gravou** (F25).

      Criar um tópico pela tela abre o painel dele, e o painel marca o item
      como lido — o que está certo: você acabou de ver. Mas as contribuições
      deste cenário são datadas na **janela anterior**, para a eleição do
      ciclo achá-las, e isso as põe *antes* da marca. Pela regra, atividade
      anterior à leitura não traz o item de volta, e o feed nascia vazio.

      Em uso real isso não acontece: contribuição chega com `now()`, sempre
      depois da marca. É artefato de montagem, e por isso se apaga aqui em
      vez de mudar a regra. Oito jornadas reprovaram de uma vez por causa
      disto, e nenhuma delas era sobre a fila.
    */
    await consultar(`
      DELETE FROM feed_lidos
       WHERE profile_id = (
         SELECT id FROM profiles WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 1
       )`);

    return comunidade;
  }

  test("o destaque entra no feed, no cartão escuro, com a explicação embaixo", async ({ page }) => {
    await entrarNoApp(page, "destaque");
    await cenarioComFeed(page);
    await page.goto("/inicio");

    // O cartão escuro é o mesmo da comunidade: quem lê lá reconhece a forma.
    const cartao = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(cartao).toBeVisible();
    await expect(cartao).toContainText("A pergunta que vai virar destaque.");

    /*
      E o fragmento da última contribuição, que o Início nunca mostrou: a
      prop existe no componente desde o protótipo v6 e ficava nula aqui.
    */
    await expect(cartao).toContainText("contribuicao da janela");

    // A linha explicativa fica **fora** do link: dentro dele, tocar na
    // explicação abriria o tópico.
    await expect(
      page.getByText(/O tópico com mais pessoas contribuindo nas suas comunidades/),
    ).toBeVisible();
  });

  /**
   * **O destaque também abre por cima do Início** — item 11 do PDF do PO, de
   * 11 de dezembro de 2026. Ele mora aqui, e não em
   * `conversa-por-cima.spec.ts`, porque o cenário dele é o deste arquivo: o
   * cartão escuro só existe com a eleição do ciclo virada, e duplicar essa
   * montagem seria duplicar a parte que já cobrou três jornadas.
   */
  test("o destaque abre no Início, sem levar embora", async ({ page }) => {
    await entrarNoApp(page, "destnomodal");
    await cenarioComFeed(page);
    await page.goto("/inicio");

    const destaque = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(destaque).toBeVisible();

    /*
      O endereço do link, antes do clique: ele aponta para **esta** tela, com
      a comunidade junto (`?t=<com>/<topico>`), porque fora de `/c/<com>` não
      há de onde tirá-la. Um link para a comunidade não quebra nada — só leva
      a pessoa embora, que é o defeito que o PO relatou.
    */
    const link = destaque.getByRole("link").first();
    await expect(link).toHaveAttribute("href", /^\/inicio\?t=[^/]+%2Fassunto-do-inicio$/);

    await link.click();
    await expect(page.getByRole("dialog", { name: /assunto do inicio/i })).toBeVisible();
    expect(new URL(page.url()).pathname, "saiu do Início").toBe("/inicio");
    await expect(page.getByRole("heading", { name: "Início", level: 1 })).toBeVisible();
  });

  test("o destaque é a primeira coisa do feed", async ({ page }) => {
    await entrarNoApp(page, "destnotopo");
    await cenarioComFeed(page);
    await page.goto("/inicio");

    /*
      **Positivo antes de contar.** O feed chega num `<Suspense>`, e medir a
      posição de um item que ainda não existe mediria o nada.
    */
    const destaque = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(destaque).toBeVisible();

    /*
      Ele vai para o topo **mesmo não sendo o item mais recente** — e no
      cenário ele não é: o feed traz tópicos com movimento de agora. Até 3 de
      dezembro de 2026 ele ficava na posição cronológica, e a volta é decisão
      do PO em 5 de dezembro, no `vacilos.md` 28.

      Medido pela posição vertical, e não pela ordem no HTML: é o que a
      pessoa vê.
    */
    const caixaDoDestaque = (await destaque.boundingBox())!;
    const outros = page.locator("article").filter({ hasNotText: "EM DESTAQUE" });
    expect(await outros.count(), "o cenário precisa de outros cartões").toBeGreaterThan(0);

    for (const caixa of await outros.evaluateAll((nos) =>
      nos.map((n) => n.getBoundingClientRect().y),
    )) {
      expect(caixaDoDestaque.y, "um cartão comum ficou acima do destaque").toBeLessThan(caixa);
    }
  });

  test("o × do destaque mora dentro do cartão, e dispensa sem abrir", async ({ page }) => {
    await entrarNoApp(page, "xdodestaque");
    await cenarioComFeed(page);
    await page.goto("/inicio");

    const destaque = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(destaque).toBeVisible();

    /*
      **Dentro do cartão**, e não ao lado da legenda, que é onde ele ficava
      até 5 de dezembro de 2026. É isso que obriga o link esticado no
      `HotTopicCard`: sem `relative` no ×, o clique abre o tópico **em
      silêncio** — nada quebra, a pessoa só deixa de conseguir dispensar.
    */
    await destaque.getByRole("button", { name: /^Dispensar/ }).click();

    await expect(destaque).toHaveCount(0);
    await expect(page, "o × abriu o tópico em vez de dispensá-lo").toHaveURL(/\/inicio/);
  });

  test("o cartão leva ao tópico", async ({ page }) => {
    await entrarNoApp(page, "levaao");
    await cenarioComFeed(page);
    await page.goto("/inicio");

    /*
      **Pelo link, e não pelo texto.** Desde 5 de dezembro de 2026 o cartão
      de destaque tem o × por dentro, e por isso a âncora é esticada
      (`absolute inset-0`) em vez de envolver o cartão — ela cobre o texto,
      e clicar no texto reprova com "intercepts pointer events". O nome
      acessível da âncora é o nome do tópico.
    */
    await page.getByRole("link", { name: "assunto do inicio" }).click();
    await esperarTopicoNoPainel(page, "assunto-do-inicio");
  });

  test("os chips ficam presos no topo ao rolar", async ({ page }) => {
    await entrarNoApp(page, "chips");
    const comunidade = await cenarioComFeed(page);

    /*
      **Uma página que role de verdade.**

      A primeira versão deste teste rolava 600 px com um item só no feed, e
      a página inteira só tinha 80 px de rolagem: os chips desciam 80 px e
      nunca chegavam ao topo, onde o `sticky` começa a valer. O teste
      reprovava com o `sticky` funcionando — ele media uma situação em que
      não havia nada para medir.

      Oito tópicos com contribuição resolvem, e direto no banco porque criar
      oito pela tela são oito jornadas dentro de uma.

      **Oito e não doze**: a RN07 limita a 10 tópicos por pessoa por dia em
      cada comunidade, e o gatilho barrou a primeira tentativa com doze — a
      regra funcionando, e de quebra uma confirmação de que o ciclo de 4
      horas não a transformou em "10 por 4 horas".
    */
    const slug = comunidade.replace("/c/", "");
    await consultar(`
      WITH c AS (SELECT id FROM communities WHERE slug = '${slug}' LIMIT 1),
      quem AS (SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT 1),
      criados AS (
        -- Nem topics nem answers têm updated_at: conferido em
        -- information_schema. Escrever o id à mão é obrigatório, porque
        -- nenhum default do Prisma existe no banco.
        INSERT INTO topics (id, community_id, author_id, name, slug, description, cycle_date, created_at)
        SELECT gen_random_uuid(), c.id, quem.id, 'assunto ' || g, 'assunto-extra-' || g,
               'Abertura do assunto ' || g || '.', hub_cycle_date(now()), now()
          FROM c, quem, generate_series(1, 8) g
        RETURNING id
      )
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), criados.id, quem.id, 'contribuicao', now()
        FROM criados, quem`);

    await page.goto("/inicio");

    const chips = page.getByRole("group", { name: "Filtrar o feed" });
    await expect(chips).toBeVisible();

    const antes = await chips.boundingBox();
    expect(antes, "os chips não têm caixa").not.toBeNull();

    // Até o fim da página: é o maior deslocamento possível.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const rolou = await page.evaluate(() => window.scrollY);
    expect(rolou, "a página não rolou, e sem rolar não há o que medir").toBeGreaterThan(300);

    /*
      Medido, não suposto: `toBeVisible` passa com os chips rolando para fora
      da tela. O que prova "preso" é a caixa continuar no alto da janela
      depois de a página ter rolado centenas de pixels.
    */
    await expect(chips).toBeVisible();
    const depois = await chips.boundingBox();
    expect(depois!.y, "os chips rolaram com a página").toBeLessThan(antes!.y);
    expect(depois!.y, "os chips saíram do alto da janela").toBeLessThanOrEqual(8);
    expect(depois!.y).toBeGreaterThanOrEqual(0);
  });

  test("só um chip ativo, e tocar no ativo volta para Tudo", async ({ page }) => {
    await entrarNoApp(page, "umchip");
    await cenarioComFeed(page);
    await page.goto("/inicio");

    const tudo = page.getByRole("button", { name: "Tudo" });
    const topicos = page.getByRole("button", { name: "Tópicos" });

    await expect(tudo).toHaveAttribute("aria-pressed", "true");
    await expect(topicos).toHaveAttribute("aria-pressed", "false");

    await topicos.click();
    await expect(page).toHaveURL(/filtro=topico/);
    await expect(topicos).toHaveAttribute("aria-pressed", "true");
    await expect(tudo).toHaveAttribute("aria-pressed", "false");

    // Tocar no ativo volta para Tudo, e o endereço fica limpo.
    await topicos.click();
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(tudo).toHaveAttribute("aria-pressed", "true");
  });

  test("o filtro sobrevive ao recarregar", async ({ page }) => {
    await entrarNoApp(page, "recarrega");
    await cenarioComFeed(page);
    await page.goto("/inicio?filtro=evento");

    await expect(page.getByRole("button", { name: "Eventos" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.reload();
    await expect(page.getByRole("button", { name: "Eventos" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("filtrar não apaga os outros parâmetros da busca", async ({ page }) => {
    await entrarNoApp(page, "params");
    await cenarioComFeed(page);

    /*
      Um parâmetro estranho na URL. Hoje o Início não tem outro — e é
      exatamente por isso que o atalho de montar o endereço do zero tenta: o
      décimo quinto parâmetro nasce na feature seguinte, e aí o apagão é
      silencioso.
    */
    await page.goto("/inicio?lembrete=teste");
    await page.getByRole("button", { name: "Tópicos" }).click();

    await expect(page).toHaveURL(/lembrete=teste/);
    await expect(page).toHaveURL(/filtro=topico/);
  });

  test("cada filtro sem resultado mostra a frase dele", async ({ page }) => {
    await entrarNoApp(page, "vaziofiltro");
    await cenarioComFeed(page);

    // O cenário tem tópico e não tem evento nem post.
    await page.goto("/inicio?filtro=evento");
    await expect(page.getByText(/Nenhum encontro movimentado por quem você segue/)).toBeVisible();

    await page.goto("/inicio?filtro=blog");
    await expect(page.getByText(/Ninguém que você segue publicou no blog/)).toBeVisible();

    // E com resultado, a frase não aparece.
    await page.goto("/inicio?filtro=topico");
    await expect(page.getByText(/Nenhum encontro movimentado/)).toHaveCount(0);
    await expect(page.locator("article", { hasText: "EM DESTAQUE" })).toBeVisible();
  });

  test("as Recomendações nunca vêm antes do fim do feed", async ({ page }) => {
    await entrarNoApp(page, "ordemrec");
    await cenarioComFeed(page);
    await page.goto("/inicio");

    const fim = page.getByText("Você está em dia.");
    const recomendacoes = page.getByRole("heading", { name: "Recomendações do Hub" });

    await expect(fim).toBeVisible();
    await expect(recomendacoes).toBeVisible();

    /*
      Medido pela posição vertical, não pela ordem no HTML: o que a pessoa vê
      é a ordem na tela. O feed é o que ela escolheu; a recomendação é o que o
      Hub oferece, e a ordem diz qual dos dois manda.
    */
    const caixaDoFim = await fim.boundingBox();
    const caixaDasRec = await recomendacoes.boundingBox();
    expect(caixaDoFim!.y).toBeLessThan(caixaDasRec!.y);
  });

  test("o divisor separa o que chegou desde a sua última visita", async ({ page }) => {
    await entrarNoApp(page, "divisor");
    const comunidade = await cenarioComFeed(page, { comDestaque: false });
    const slug = comunidade.replace("/c/", "");

    /*
      **Esta visita é o que cria a marca.** A página lê a última visita antes
      de gravar a de agora, então é a partir daqui que "desde a sua última
      visita" começa a querer dizer algo.
    */
    await page.goto("/inicio");
    await expect(page.locator("article").first()).toBeVisible();

    /*
      **A marca de visita é posta à mão, e não por uma navegação.**

      Desde a F25 ela é gravada **uma vez por dia** (decisão do PO), e a
      visita do onboarding já consumiu a de hoje — então abrir o Início aqui
      não move nada, e tudo que o cenário criou continua "novo". A primeira
      versão deste teste dependia da navegação e reprovava por isso.

      Pondo a marca em `now()` aqui, o que existe fica abaixo do divisor e o
      que vier depois fica acima. É o que o teste quer provar, e sem depender
      de quantas visitas houve antes.
    */
    await consultar(`
      UPDATE profiles SET inicio_visto_em = now()
       WHERE id = (
         SELECT id FROM profiles WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 1
       )`);

    // Agora um tópico novo, depois da visita.
    await consultar(`
      WITH c AS (SELECT id FROM communities WHERE slug = '${slug}' LIMIT 1),
      quem AS (SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT 1),
      novo AS (
        INSERT INTO topics (id, community_id, author_id, name, slug, description, cycle_date, created_at)
        SELECT gen_random_uuid(), c.id, quem.id, 'chegou depois', 'chegou-depois',
               'Abertura do que chegou depois.', hub_cycle_date(now()), now()
          FROM c, quem
        RETURNING id
      )
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), novo.id, quem.id, 'contribuicao nova', now()
        FROM novo, quem`);

    await page.reload();

    const divisor = page.getByText("Mais cedo nesta semana");
    await expect(divisor).toBeVisible();

    /*
      Medido pela posição vertical: o que chegou depois fica **acima** do
      divisor, e o que já estava, abaixo. A ordem no HTML diria o mesmo, mas
      o que a pessoa lê é a ordem na tela.
    */
    const novoCartao = page.locator("article", { hasText: "chegou depois" });
    /*
      Pelo **nome** do tópico, não pela abertura dele.

      A primeira versão procurava "A pergunta que vai virar destaque." e
      reprovou: o cartão comum do feed **não mostra a abertura**. Só o cartão
      escuro do destaque mostra — e é o desenho certo, porque no cartão comum
      quem ocupa esse lugar é o fragmento da última contribuição, que diz o
      que está sendo falado agora em vez do que foi perguntado no começo.
    */
    const antigo = page.locator("article", { hasText: "assunto do inicio" });
    await expect(novoCartao).toBeVisible();
    await expect(antigo).toBeVisible();

    const caixaDoNovo = await novoCartao.boundingBox();
    const caixaDoDivisor = await divisor.boundingBox();
    const caixaDoAntigo = await antigo.boundingBox();

    expect(caixaDoNovo!.y).toBeLessThan(caixaDoDivisor!.y);
    expect(caixaDoDivisor!.y).toBeLessThan(caixaDoAntigo!.y);
  });

  test("abrir o tópico zera as novas", async ({ page }) => {
    await entrarNoApp(page, "zera");
    // Sem destaque: o selo "N novas" é do cartão comum, não do cartão escuro.
    const comunidade = await cenarioComFeed(page, { comDestaque: false });

    await page.goto(`${comunidade}/assunto-do-inicio`);
    await page.getByRole("button", { name: /^Seguir o tópico/ }).click();
    await expect(page.getByRole("button", { name: /^Seguindo o tópico/ })).toBeVisible();

    await esperarNoBanco(`
      SELECT 1 FROM follows f JOIN topics t ON t.id = f.topic_id
       WHERE t.slug = 'assunto-do-inicio' AND f.target = 'topic'`);

    /*
     * Sair da página do tópico antes de a contribuição chegar: enquanto a
     * pessoa está lá, cada carregamento marca o tópico como visto, e a
     * contribuição nasceria já lida.
     */
    await page.goto("/inicio");

    await consultar(`
      WITH alvo AS (
        SELECT id FROM topics WHERE slug = 'assunto-do-inicio' ORDER BY created_at DESC LIMIT 1
      ), quem AS (
        -- Outra pessoa, de propósito: a própria contribuição nunca é
        -- novidade para quem a escreveu.
        SELECT p.id FROM profiles p, alvo
         WHERE p.deleted_at IS NULL
           AND p.id <> (SELECT author_id FROM topics WHERE id = alvo.id)
         LIMIT 1
      )
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), alvo.id, quem.id, 'chegou agora', now() FROM alvo, quem`);

    await page.reload();
    await expect(page.getByText("1 nova")).toBeVisible();

    // Abrir o tópico é o que zera: é o que a palavra "nova" promete.
    await page.goto(`${comunidade}/assunto-do-inicio`);
    await page.goto("/inicio");
    await expect(page.getByText("1 nova")).toHaveCount(0);
  });

  /**
   * **A fila (F25).** O feed deixa de ser "o que aconteceu" e passa a ser uma
   * fila que a pessoa consome.
   */
  test("abrir o tópico tira o cartão do Início, e contribuição nova o traz de volta", async ({
    page,
  }) => {
    await entrarNoApp(page, "fila");
    const comunidade = await cenarioComFeed(page, { comDestaque: false });

    await page.goto("/inicio");
    const cartao = page.locator("article", { hasText: "assunto do inicio" });
    await expect(cartao).toBeVisible();

    /*
      A marca é gravada quando o **destino carrega**, não no clique: clique
      que não chega a lugar nenhum não faz o item sumir do Início de ninguém.
    */
    await page.goto(`${comunidade}/assunto-do-inicio`);
    await esperarTopicoNoPainel(page, "assunto-do-inicio");

    await page.goto("/inicio");
    // Barreira positiva antes da contagem zero: a tela tem de ter carregado.
    await expect(page.getByText("Você está em dia.")).toBeVisible();
    await expect(cartao).toHaveCount(0);

    // Contribuição de **outra** pessoa o traz de volta.
    await consultar(`
      WITH alvo AS (
        SELECT id, author_id FROM topics WHERE slug = 'assunto-do-inicio'
         ORDER BY created_at DESC LIMIT 1
      ), quem AS (
        SELECT p.id FROM profiles p, alvo
         WHERE p.deleted_at IS NULL AND p.id <> alvo.author_id LIMIT 1
      )
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), alvo.id, quem.id, 'chegou depois de eu ler', now()
        FROM alvo, quem`);

    await page.reload();
    await expect(cartao).toBeVisible();
  });

  test("o × dispensa o cartão sem abrir, e não abre o item", async ({ page }) => {
    await entrarNoApp(page, "dispensa");
    await cenarioComFeed(page, { comDestaque: false });

    await page.goto("/inicio");
    const cartao = page.locator("article", { hasText: "assunto do inicio" });
    await expect(cartao).toBeVisible();

    /*
      **Este clique é o que o link esticado pode engolir.**

      O cartão inteiro é clicável por um `<a>` `absolute inset-0` irmão dos
      controles. Sem `relative` no ×, o link pinta por cima e o clique abre o
      tópico **em silêncio** — nada quebra, a pessoa só deixa de conseguir
      dispensar. Por isso a asserção confere as duas coisas: o cartão saiu
      **e** o endereço continua no Início.
    */
    await page
      .getByRole("button", { name: /^Dispensar/ })
      .first()
      .click();

    await expect(cartao).toHaveCount(0);
    await expect(page, "o × abriu o item em vez de dispensá-lo").toHaveURL(/\/inicio/);
  });

  test("o destaque lido dá lugar ao seguinte", async ({ page }) => {
    await entrarNoApp(page, "segundodest");
    await cenarioComFeed(page);

    await page.goto("/inicio");
    const destaque = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(destaque).toBeVisible();
    await expect(destaque).toContainText("A pergunta que vai virar destaque.");

    // Abrir o destaque grava a marca; ele sai e, sem um segundo, não há
    // cartão escuro até o ciclo virar.
    await page.goto("/inicio?t=");
    /*
      **Pelo link, e não pelo texto.** Desde 5 de dezembro de 2026 o cartão
      de destaque tem o × por dentro, e por isso a âncora é esticada
      (`absolute inset-0`) em vez de envolver o cartão — ela cobre o texto,
      e clicar no texto reprova com "intercepts pointer events". O nome
      acessível da âncora é o nome do tópico.
    */
    await page.getByRole("link", { name: "assunto do inicio" }).click();
    await esperarTopicoNoPainel(page, "assunto-do-inicio");

    await page.goto("/inicio");
    await expect(page.getByText("Você está em dia.")).toBeVisible();
    await expect(page.locator("article", { hasText: "EM DESTAQUE" })).toHaveCount(0);
  });

  test("o divisor sobrevive a recarregar", async ({ page }) => {
    await entrarNoApp(page, "divisorfica");
    const comunidade = await cenarioComFeed(page, { comDestaque: false });
    const slug = comunidade.replace("/c/", "");

    await page.goto("/inicio");
    await expect(page.locator("article").first()).toBeVisible();

    await consultar(`
      WITH c AS (SELECT id FROM communities WHERE slug = '${slug}' LIMIT 1),
      quem AS (SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT 1),
      novo AS (
        INSERT INTO topics (id, community_id, author_id, name, slug, description, cycle_date, created_at)
        SELECT gen_random_uuid(), c.id, quem.id, 'veio agora', 'veio-agora',
               'Abertura do que veio agora.', hub_cycle_date(now()), now()
          FROM c, quem
        RETURNING id
      )
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), novo.id, quem.id, 'contribuicao nova', now()
        FROM novo, quem`);

    await page.reload();
    await expect(page.getByText("Mais cedo nesta semana")).toBeVisible();

    /*
      **E continua lá depois de recarregar de novo.** Era aqui que o divisor
      morria: a marca de visita era regravada a cada carregamento, e depois de
      recarregar nada era novo. Agora ela é uma por dia.
    */
    await page.reload();
    await expect(page.getByText("Mais cedo nesta semana")).toBeVisible();
  });

  test("nada sai pela borda direita, a 1280 e a 800 px", async ({ page }) => {
    await entrarNoApp(page, "borda");
    await cenarioComFeed(page);

    for (const largura of [1280, 800]) {
      await page.setViewportSize({ width: largura, height: 900 });
      await page.goto("/inicio");
      await expect(page.locator("article").first()).toBeVisible();

      const medida = await page.evaluate(() => ({
        rolagem: document.documentElement.scrollWidth,
        janela: window.innerWidth,
      }));
      expect(medida.rolagem, `estourou em ${largura} px`).toBeLessThanOrEqual(medida.janela + 1);
    }
  });

  test("as três linhas do Início antigo não existem mais", async ({ page }) => {
    await entrarNoApp(page, "semlinhas");
    await cenarioComFeed(page);
    await page.goto("/inicio");

    // Positivo primeiro: o feed está na tela.
    await expect(page.locator("article", { hasText: "EM DESTAQUE" })).toBeVisible();

    for (const titulo of [
      "Hot Topics",
      "Tópicos que você segue",
      "Pessoas que você segue",
      "Suas últimas interações",
      "Novas no Hub",
    ]) {
      await expect(page.getByRole("heading", { name: titulo })).toHaveCount(0);
    }
  });
});

/**
 * **O feed medido no navegador, nos dois temas.**
 *
 * A galeria já é varrida assim, e o Início precisa da sua própria varredura
 * por um motivo concreto: os três fundos tingidos do cartão (`cartaoTopico`,
 * `cartaoEvento`, `cartaoBlog`) só existem aqui, e o tingimento muda de
 * direção entre os temas — ele aproxima o cartão da página no claro e o
 * afasta no escuro.
 *
 * Foi uma varredura assim que achou a etiqueta "GIF" a 1,86:1 no claro
 * passando a 6,05 no escuro: a pior forma de errar contraste, porque metade
 * das revisões não vê.
 */
for (const tema of TEMAS_DA_TELA) {
  test(`no Início, nenhum texto reprova o contraste no tema ${tema}`, async ({ page }) => {
    await entrarNoApp(page, `contraste${tema}`);
    await page.goto("/inicio");

    // Positivo primeiro: o feed está desenhado antes de medir o que ele tem.
    await expect(page.locator("article").first()).toBeVisible();

    await aplicarTemaNaTela(page, tema);
    const reprovados = await textosQueReprovamContraste(page);
    expect(reprovados, JSON.stringify(reprovados, null, 2)).toEqual([]);
  });
}

test.describe("o sino", () => {
  test("ganha o ponto quando há notificação não lida", async ({ page }) => {
    await entrarNoApp(page, "sino");

    const sino = page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Notificações", exact: true });

    await expect(sino.getByText("Há novidade")).toHaveCount(0);

    await consultar(`
      INSERT INTO notifications (id, profile_id, kind, payload)
      SELECT gen_random_uuid(), p.id, 'topic_became_hot', '{}'::jsonb
        FROM profiles p WHERE p.deleted_at IS NULL ORDER BY p.created_at DESC LIMIT 1`);

    await page.reload();
    await expect(sino.getByRole("status")).toBeVisible();
  });
});
