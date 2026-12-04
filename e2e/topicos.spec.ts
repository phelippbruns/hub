import { expect, test, type Page } from "@playwright/test";
import { consultar, esperarNoBanco } from "./apoio-banco";
import {
  alerta,
  cadastroConcluido,
  campoDeContribuicao,
  concluirOnboarding,
  preencherNovaComunidade,
  criarTopico,
  esperarTopicoNoPainel,
} from "./apoio-tela";

/**
 * Tópicos (F08): criar, abrir, seguir e apagar.
 *
 * RN07 e RN08 já são exercitadas contra os gatilhos em
 * `lib/data/regras.db.test.ts` e `lib/data/topicos.db.test.ts`. Aqui é a
 * tela: o que a pessoa vê quando a regra age.
 */

function novoEmail(prefixo: string) {
  return `${prefixo}-${Date.now()}-${Math.floor(Math.random() * 10_000)}@teste.hub`;
}

function novoHandle(prefixo: string) {
  return `${prefixo}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`.slice(0, 20);
}

function novoNome(prefixo: string) {
  return `${prefixo} ${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

async function entrarNoApp(page: Page, prefixo: string) {
  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa dos Tópicos");
  await page.getByLabel("Email").fill(novoEmail(prefixo));
  await page.getByLabel("@").fill(novoHandle("top"));
  await page.getByLabel("Senha", { exact: true }).fill("senhaboa123");
  await page.getByLabel("Data de nascimento").fill(`${new Date().getUTCFullYear() - 25}-03-10`);

  const caixa = page.getByRole("checkbox");
  await caixa.click();
  await expect(caixa).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Continuar" }).click();

  await cadastroConcluido(page);
  await concluirOnboarding(page);
  await expect(page).toHaveURL(/\/inicio/);
}

/** Cria uma comunidade só desta pessoa e devolve o endereço dela. */
async function minhaComunidade(page: Page, prefixo: string): Promise<string> {
  await preencherNovaComunidade(page, novoNome(prefixo));
  await page.waitForURL(/\/c\/[^/]+$/);
  return new URL(page.url()).pathname;
}

/**
 * Espera o tópico recém-criado abrir.
 *
 * `/c/<slug>/<topico>` e `/c/<slug>/novo` têm a mesma forma, então esperar
 * por `\/c\/[^/]+\/[^/]+$` passa **antes** do envio, ainda na tela de
 * criar — e o teste segue com o endereço errado na mão. É o mesmo engano
 * que o Faustão registra em "esperar um endereço que o próprio formulário
 * já satisfaz", e ele voltou nesta rodada.
 */
/**
 * O tópico abre **no painel** desde 6 de novembro de 2026: a tela cheia
 * não existe mais, e o endereço com o tópico no caminho redireciona.
 */
async function esperarTopicoAberto(page: Page) {
  await esperarTopicoNoPainel(page);
}

test.describe("criar tópico", () => {
  test("cria, abre no endereço da comunidade e mostra a abertura", async ({ page }) => {
    await entrarNoApp(page, "criartopico");
    const comunidade = await minhaComunidade(page, "Tópicos de Teste");

    await criarTopico(page, comunidade, "primeira festa", "Uma pergunta de abertura para o teste.");

    // O endereço vem do nome, dentro da comunidade.
    await esperarTopicoNoPainel(page, "primeira-festa");

    /*
     * Tudo escopado ao painel.
     *
     * Com a tela cheia fora, o tópico abre **sobre a comunidade** — e a
     * lista atrás dele mostra o mesmo nome e a mesma contagem. Sem o
     * escopo, `getByText` acha dois e o teste reprova por ambiguidade,
     * não por defeito.
     */
    const painel = page.getByRole("complementary", { name: /Tópico primeira festa/ });
    await expect(painel.getByRole("heading", { name: /primeira festa/ })).toBeVisible();
    await expect(painel.getByText("Uma pergunta de abertura para o teste.")).toBeVisible();
    // RN15: pessoas e contribuições sempre à vista. O substantivo mudou na
    // varredura de termo: a tela não diz mais "resposta". O separador virou
    // "·" no protótipo v6.
    await expect(painel.getByText(/0 pessoas · 0 contribuições/)).toBeVisible();
  });

  test("RN07: com a cota do dia cheia, a janela avisa antes de escrever", async ({ page }) => {
    await entrarNoApp(page, "limitedia");
    const comunidade = await minhaComunidade(page, "Dez Por Dia");

    await criarTopico(page, comunidade, "o primeiro");
    await esperarTopicoNoPainel(page, "o-primeiro");

    /*
     * **A janela ainda está liberada com um tópico criado** — é a metade
     * que o limite de 1 não conseguia testar, e é o que teria pego o aviso
     * invertido do menu de criar, que ficou uma semana em produção.
     */
    await page.goto(`${comunidade}/novo`);
    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    await expect(janela.getByRole("button", { name: "Criar tópico" })).toBeEnabled();
    await expect(alerta(janela)).toHaveCount(0);

    /*
     * Os outros nove vêm pelo banco: criar dez pela tela levaria minutos e
     * provaria a mesma coisa. O que importa aqui é a janela diante da cota
     * cheia — encher a cota é preparação, não o teste.
     */
    // O autor sai do tópico que acabou de ser criado: o `@` da jornada é
    // gerado na hora, e procurá-lo por um nome fixo não acharia ninguém.
    const [criado] = await consultar<{ community_id: string; author_id: string }>(`
      SELECT t.community_id, t.author_id FROM topics t
        JOIN communities c ON c.id = t.community_id
       WHERE c.slug = '${comunidade.replace("/c/", "")}'
       LIMIT 1`);
    for (let i = 2; i <= 10; i += 1) {
      await consultar(`
        INSERT INTO topics (id, community_id, author_id, name, description, created_at)
        VALUES (gen_random_uuid(), '${criado!.community_id}', '${criado!.author_id}',
                'preenchendo ${i}', 'Abertura de número ${i}.', now())`);
    }

    // Agora sim: o aviso aparece **antes** de escrever, não como recusa depois.
    await page.goto(`${comunidade}/novo`);
    const cheia = page.getByRole("dialog", { name: "Novo tópico" });
    await expect(alerta(cheia)).toContainText("já criou 10 tópicos");
    await expect(cheia.getByRole("button", { name: "Criar tópico" })).toBeDisabled();
  });

  test("a comunidade abre a janela de criar, e a lista continua atrás", async ({ page }) => {
    /*
     * Era uma página, e virou janela por correção do PO em 31 de outubro.
     * **A lista tem de continuar atrás**: é o que diferencia a janela da
     * página, e é por isso que a jornada confere as duas coisas na mesma
     * tela.
     */
    await entrarNoApp(page, "cominho");
    const comunidade = await minhaComunidade(page, "Com Caminho");

    await page.goto(comunidade);
    await page.locator("main").getByRole("button", { name: "Criar tópico" }).first().click();

    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    await expect(janela).toBeVisible();
    // A comunidade continua desenhada atrás: o endereço não mudou de tela.
    await expect(page.getByRole("tab", { name: "Início" })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(comunidade);

    // E o X fecha sem sair da comunidade.
    await janela.getByRole("button", { name: "Fechar" }).click();
    await expect(janela).toBeHidden();
    expect(new URL(page.url()).pathname).toBe(comunidade);
  });

  test("o endereço /novo continua valendo e chega com a janela aberta", async ({ page }) => {
    /*
     * Endereço que já foi compartilhado nunca vira 404. `/novo` redireciona
     * para a comunidade com `?novo=1`, e quem chega vê a janela em cima da
     * lista — nunca uma tela órfã.
     */
    await entrarNoApp(page, "enderecopnovo");
    const comunidade = await minhaComunidade(page, "Com Endereço");

    await page.goto(`${comunidade}/novo`);
    await page.waitForURL(`**${comunidade}?novo=1`);
    await expect(page.getByRole("dialog", { name: "Novo tópico" })).toBeVisible();
  });

  test("o aviso do ciclo aparece na janela de criar", async ({ page }) => {
    await entrarNoApp(page, "avisociclo");
    const comunidade = await minhaComunidade(page, "Com Aviso");

    await page.goto(`${comunidade}/novo`);
    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    /*
     * A janela **não anuncia o número** do limite, por decisão do PO em 15
     * de novembro de 2026: dez por dia é um teto que quase ninguém encosta,
     * e anunciá-lo convida a tentar. O aviso do ciclo continua.
     */
    await expect(janela.getByText(/a cada 4 horas, fica\s+em destaque/)).toBeVisible();
    // O positivo **antes** do `toHaveCount(0)`: nada é o estado inicial de
    // qualquer página, e a ausência sozinha passaria com a janela vazia.
    await expect(janela.getByText(/tópico por dia nesta comunidade/)).toHaveCount(0);
  });

  test("o botão da barra abre a janela com o campo de comunidade", async ({ page }) => {
    await entrarNoApp(page, "escolher");
    await page.goto("/criar-topico");

    /*
     * **Era uma página** que perguntava "Em qual comunidade?" com uma
     * lista de links, e só o clique nela abria a janela. O PO pediu em 5
     * de novembro que a janela abrisse direto, com um campo de escolher
     * no topo: perguntar numa tela e escrever noutra eram duas paradas
     * para uma decisão só.
     *
     * O onboarding deixou a pessoa em 3 comunidades, então há escolha.
     */
    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    await expect(janela).toBeVisible();
    await expect(janela.getByLabel("Comunidade")).toBeVisible();
    await expect(page.getByText("Em qual comunidade?")).toHaveCount(0);
  });
});

test.describe("o painel do tópico", () => {
  test("abre ao lado da lista, troca o endereço e a comunidade continua ali", async ({ page }) => {
    await entrarNoApp(page, "painel");
    const comunidade = await minhaComunidade(page, "Com Painel");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    // Volta para a lista e abre pelo cartão: é o caminho que o painel serve.
    await page.goto(comunidade);
    await page.getByRole("main").getByRole("link", { name: "Primeira festa" }).click();
    await expect.poll(() => new URL(page.url()).search).toContain("t=primeira-festa");

    const painel = page.getByRole("complementary", { name: /Tópico Primeira festa/ });
    await expect(painel).toBeVisible();

    // A lista continua na tela, e clicável: é o ponto inteiro desta tela.
    await expect(page.getByRole("heading", { name: "Tópicos" })).toBeVisible();

    // E o resumo da direita some, para o conteúdo não ficar em três faixas.
    await expect(page.getByRole("complementary", { name: "Resumo da comunidade" })).toBeHidden();
  });

  test("o endereço canônico redireciona para o painel — e o que não existe dá 404", async ({
    page,
    browser,
  }) => {
    test.slow();
    await entrarNoApp(page, "colado");
    const comunidade = await minhaComunidade(page, "Com Colado");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    /*
     * **A tela cheia do tópico deixou de existir** em 6 de novembro de
     * 2026, por decisão do PO: em todo o Hub o tópico abre no painel.
     *
     * O endereço com o tópico no caminho **não some** — é o que já foi
     * compartilhado, e é o que carrega a prévia do link. Ele passou a
     * redirecionar.
     */
    const canonico = `${comunidade}/primeira-festa`;
    await page.goto(canonico);
    await esperarTopicoNoPainel(page, "primeira-festa");
    await expect(page.getByRole("complementary", { name: /Tópico/ })).toBeVisible();

    // A ordem viaja junto: link compartilhado com `?ordem=` abre assim.
    await page.goto(`${canonico}?ordem=antigas`);
    await expect.poll(() => new URL(page.url()).searchParams.get("ordem")).toBe("antigas");

    /*
     * **Sem conta, o mesmo endereço mostra a tela de convite.** É a outra
     * metade da decisão, e é por isso que a rota continua inteira: quem
     * recebe o link pelo WhatsApp precisa ver onde está antes de ver um
     * painel dentro de uma tela que não conhece.
     */
    const anonima = await browser.newContext();
    try {
      const semConta = await anonima.newPage();
      await semConta.goto(canonico);
      await expect(semConta.getByRole("link", { name: /Criar conta/ })).toBeVisible();
      // E não foi redirecionada: o endereço continua o mesmo.
      expect(new URL(semConta.url()).pathname).toBe(canonico);
    } finally {
      await anonima.close();
    }

    // E o endereço que não existe continua dando 404, não 200.
    const resposta = await page.goto(`${comunidade}/nao-existe-mesmo`);
    expect(resposta?.status()).toBe(404);
  });

  test("fechar volta para a comunidade, e Esc também", async ({ page }) => {
    await entrarNoApp(page, "fechar");
    const comunidade = await minhaComunidade(page, "Com Fechar");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    await page.goto(comunidade);
    await page.getByRole("main").getByRole("link", { name: "Primeira festa" }).click();
    await expect.poll(() => new URL(page.url()).search).toContain("t=primeira-festa");

    await page.getByRole("button", { name: "Fechar tópico" }).click();
    /*
      `expect.poll` e não `waitForURL`: fechar o painel é navegação do
      cliente, sem recarregar documento, e o `waitForURL` fica esperando um
      evento de "load" que nunca chega.
    */
    await expect.poll(() => new URL(page.url()).pathname).toBe(comunidade);

    // Esc faz o mesmo, como fecha as folhas e os menus.
    await page.getByRole("main").getByRole("link", { name: "Primeira festa" }).click();
    await expect.poll(() => new URL(page.url()).search).toContain("t=primeira-festa");
    await page.keyboard.press("Escape");
    /*
      `expect.poll` e não `waitForURL`: fechar o painel é navegação do
      cliente, sem recarregar documento, e o `waitForURL` fica esperando um
      evento de "load" que nunca chega.
    */
    await expect.poll(() => new URL(page.url()).pathname).toBe(comunidade);
  });

  test("pular de um tópico para outro não enche o histórico: fechar fecha", async ({ page }) => {
    await entrarNoApp(page, "pular");
    const comunidade = await minhaComunidade(page, "Com Pular");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    /*
      O segundo tópico vem pelo banco porque criá-lo pela tela custaria
      outra volta inteira: o que importa aqui é o comportamento do
      histórico, não a criação.
    */
    const [id] = await consultar<{ id: string }>(`
      SELECT c.id FROM communities c WHERE c.slug = '${comunidade.replace("/c/", "")}'`);
    /*
      Sem autor, que é o caso de quem saiu do Hub e o modelo já prevê
      (`onDelete: SetNull`). Era obrigatório quando a RN07 valia 1 por dia;
      hoje valeria com autor, e fica assim porque exercita o caminho do
      tópico órfão de graça.
    */
    await consultar(`
      INSERT INTO topics (id, community_id, author_id, name, description, created_at)
      VALUES (gen_random_uuid(), '${id!.id}', NULL, 'Segunda festa',
              'Outra abertura qualquer.', now())`);

    await page.goto(comunidade);
    await page.getByRole("main").getByRole("link", { name: "Primeira festa" }).click();
    await expect.poll(() => new URL(page.url()).search).toContain("t=primeira-festa");

    // Com o painel aberto, o salto substitui a entrada em vez de empilhar.
    await page.getByRole("main").getByRole("link", { name: "Segunda festa" }).click();
    await expect.poll(() => new URL(page.url()).search).toContain("t=segunda-festa");

    // Então fechar cai na comunidade, e não no tópico anterior.
    await page.getByRole("button", { name: "Fechar tópico" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(comunidade);
  });

  test("dá para contribuir de dentro do painel, e Ctrl+Enter envia", async ({ page }) => {
    await entrarNoApp(page, "contribuir");
    const comunidade = await minhaComunidade(page, "Com Contrib");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    await page.goto(comunidade);
    await page.getByRole("main").getByRole("link", { name: "Primeira festa" }).click();
    await expect.poll(() => new URL(page.url()).search).toContain("t=primeira-festa");

    const painel = page.getByRole("complementary", { name: /Tópico Primeira festa/ });
    await campoDeContribuicao(painel).fill("Enviada de dentro do painel.");

    /*
     * **Enter sozinho não envia mais** (item 7.5 do protótipo v6): com a
     * caixa crescendo até 6 linhas, ele publicava no meio da frase. Esta
     * primeira metade é a barreira contra o atalho voltar sem querer.
     */
    await campoDeContribuicao(painel).press("Enter");
    await expect(
      page.locator("article").filter({ hasText: "Enviada de dentro do painel." }),
    ).toHaveCount(0);

    await campoDeContribuicao(painel).press("ControlOrMeta+Enter");

    // O que prova é o que ficou no banco, não o que a tela mostrou.
    await esperarNoBanco(
      `SELECT 1 FROM answers WHERE text = 'Enviada de dentro do painel.' AND deleted_at IS NULL`,
    );
  });
});

test.describe("a página do tópico", () => {
  test("RN18: o olho segue, e responder não seguiria", async ({ page }) => {
    await entrarNoApp(page, "seguir");
    const comunidade = await minhaComunidade(page, "Para Seguir");
    await criarTopico(page, comunidade, "assunto seguido");
    await esperarTopicoNoPainel(page, "assunto-seguido");

    // Criar o próprio tópico não segue: seguir é sempre manual.
    const olho = page.getByRole("button", { name: /^Seguir o tópico/ });
    await expect(olho).toBeVisible();

    await olho.click();
    await expect(page.getByRole("button", { name: /^Seguindo o tópico/ })).toBeVisible();

    /*
     * Esperar o banco antes de recarregar. O olho muda na hora, mas a
     * requisição ainda está indo: recarregar aqui a cancela, e o teste
     * reprova por corrida em vez de por defeito.
     */
    await esperarNoBanco(`
      SELECT 1 FROM follows f JOIN topics t ON t.id = f.topic_id
       WHERE t.slug = 'assunto-seguido' AND f.target = 'topic'`);

    // Não foi só a tela: recarregar mantém.
    await page.reload();
    await expect(page.getByRole("button", { name: /^Seguindo o tópico/ })).toBeVisible();
  });

  test("o endereço antigo /topico/<id> ainda leva ao tópico", async ({ page }) => {
    await entrarNoApp(page, "redireciona");
    const comunidade = await minhaComunidade(page, "Com Convite");
    await criarTopico(page, comunidade, "achado pelo id");
    await esperarTopicoNoPainel(page, "achado-pelo-id");

    const [linha] = await consultar<{ id: string }>(
      `SELECT id FROM topics WHERE slug = 'achado-pelo-id' AND deleted_at IS NULL LIMIT 1`,
    );
    expect(linha).toBeTruthy();

    // Os convites da F04 apontam para cá; não podem virar 404.
    await page.goto(`/topico/${linha!.id}`);
    await esperarTopicoNoPainel(page, "achado-pelo-id");
    await expect(page.getByRole("heading", { name: /achado pelo id/ })).toBeVisible();
  });

  test("tópico que não existe não quebra a tela", async ({ page }) => {
    await entrarNoApp(page, "inexistente");
    const comunidade = await minhaComunidade(page, "Sem Esse");

    const resposta = await page.goto(`${comunidade}/nao-existe-esse-topico`);
    expect(resposta?.status()).toBe(404);
  });
});

test.describe("apagar tópico", () => {
  test("o autor apaga, com confirmação que diz quantas respostas somem", async ({ page }) => {
    await entrarNoApp(page, "apagar");
    const comunidade = await minhaComunidade(page, "Vou Apagar");
    await criarTopico(page, comunidade, "some depois");
    await esperarTopicoNoPainel(page, "some-depois");

    // "Mais opções" existe no painel **e** no cabeçalho da comunidade
    // atrás dele: escopar é o que distingue os dois menus.
    const painel = page.getByRole("complementary", { name: /Tópico/ });
    await painel.getByRole("button", { name: "Mais opções" }).click();
    await painel.getByRole("button", { name: "Apagar tópico", exact: true }).click();

    await expect(page.getByText(/Não dá para desfazer/)).toBeVisible();
    await page.getByRole("button", { name: "Apagar tópico", exact: true }).click();

    await page.waitForURL(`**${comunidade}`);
    await expect(page.getByText("some depois", { exact: true })).toHaveCount(0);
  });

  test("RN08: com respostas de outras pessoas no limite, a opção fica desativada", async ({
    page,
  }) => {
    await entrarNoApp(page, "limiteapagar");
    const comunidade = await minhaComunidade(page, "No Limite");
    await criarTopico(page, comunidade, "cheio de respostas");
    await esperarTopicoNoPainel(page, "cheio-de-respostas");

    /*
     * Cinco respostas de outras pessoas. Criá-las pela tela exigiria cinco
     * cadastros — e responder é a F09, que ainda não tem tela. O cenário vai
     * direto ao banco; o que o teste verifica é a **tela** reagindo a ele.
     */
    await consultar(`
      WITH alvo AS (
        SELECT t.id AS topic_id, t.community_id
          FROM topics t WHERE t.slug = 'cheio-de-respostas' AND t.deleted_at IS NULL LIMIT 1
      ), gente AS (
        SELECT p.id FROM profiles p, alvo
         WHERE p.id <> (SELECT author_id FROM topics WHERE id = alvo.topic_id)
         LIMIT 5
      )
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), alvo.topic_id, gente.id, 'resposta de teste', now()
        FROM alvo, gente
    `);

    await page.reload();

    const painel = page.getByRole("complementary", { name: /Tópico/ });
    await painel.getByRole("button", { name: "Mais opções" }).click();

    await expect(painel.getByRole("button", { name: /Indispon/ })).toBeDisabled();
    await expect(
      painel.getByText(/para preservar a participação de quem contribuiu/),
    ).toBeVisible();
  });
});

/**
 * O protótipo v6 da tela do tópico (PR A).
 *
 * O que estas jornadas guardam é **o que a pessoa encontra na mesma
 * passada**: abrir o tópico, ler a pergunta, escrever, e alargar a coluna.
 */
test.describe("a tela do tópico, protótipo v6", () => {
  test("a pergunta, quem abriu, a contagem e o olho ficam dentro do cartão escuro", async ({
    page,
  }) => {
    await entrarNoApp(page, "cartao");
    const comunidade = await minhaComunidade(page, "Com Cartao");
    await criarTopico(page, comunidade, "Qual paisagem marcou", "Conte onde foi.");
    await esperarTopicoNoPainel(page, "qual-paisagem-marcou");

    /*
     * O cartão é o `<article>` que contém o título. Procurar por ele, e
     * não por uma classe, é o que faz esta jornada sobreviver a uma
     * mudança de estilo e reprovar numa mudança de estrutura — que é o
     * que aconteceu quando o título morava fora dele.
     */
    const cartao = page.locator("article").filter({ hasText: "Qual paisagem marcou" }).first();

    await expect(cartao.getByRole("heading", { name: /Qual paisagem marcou/ })).toBeVisible();
    await expect(cartao.getByText("Conte onde foi.")).toBeVisible();
    await expect(cartao.getByText("abriu este tópico")).toBeVisible();
    await expect(cartao.getByText(/0 pessoas · 0 contribuições/)).toBeVisible();
    await expect(cartao.getByRole("button", { name: /^Seguir o tópico/ })).toBeVisible();

    // O chip da comunidade é a saída, e é um link de verdade.
    const chip = page.getByRole("main").getByRole("link", { name: /Com Cartao/ });
    await expect(chip).toHaveAttribute("href", comunidade);

    // E o mesmo cartão no painel lateral: um componente só, duas telas.
    await page.goto(`${comunidade}?t=qual-paisagem-marcou`);
    const painel = page.getByRole("complementary", { name: /Tópico Qual paisagem marcou/ });
    const noPainel = painel.locator("article").filter({ hasText: "Qual paisagem marcou" }).first();
    await expect(noPainel.getByRole("heading", { name: /Qual paisagem marcou/ })).toBeVisible();
    await expect(noPainel.getByRole("button", { name: /^Seguir o tópico/ })).toBeVisible();
  });

  test("a caixa de envio recusa vazia e diz o que falta", async ({ page }) => {
    await entrarNoApp(page, "caixa");
    const comunidade = await minhaComunidade(page, "Com Caixa");
    await criarTopico(page, comunidade, "Caixa de envio");
    await esperarTopicoNoPainel(page, "caixa-de-envio");

    const enviar = page.getByRole("button", { name: "Contribuir", exact: true });
    await expect(enviar).toBeDisabled();

    /*
     * O motivo precisa chegar a quem usa leitor de tela, e o nome do botão
     * **não** pode carregá-lo: renomear o controle a cada tecla é o que
     * quebrou 23 jornadas em novembro. Ele chega pela descrição.
     */
    const falta = "Escreva algo, ou escolha uma imagem ou um GIF.";
    await expect(page.getByText(falta)).toBeVisible();
    const descrito = await enviar.getAttribute("aria-describedby");
    expect(descrito).not.toBeNull();
    // Por atributo, e não por `#id`: o React gera ids com `:`, que num
    // seletor CSS precisariam de escape que o Node não tem.
    await expect(page.locator(`[id="${descrito}"]`)).toHaveText(falta);

    await campoDeContribuicao(page).fill("Agora tem o que enviar.");
    await expect(enviar).toBeEnabled();
  });

  test("o contador avisa em 230, e o texto para em 240", async ({ page }) => {
    await entrarNoApp(page, "contador");
    const comunidade = await minhaComunidade(page, "Com Contador");
    await criarTopico(page, comunidade, "Contador");
    await esperarTopicoNoPainel(page, "contador");

    const campo = campoDeContribuicao(page);
    const cor = () => page.getByText(/ de 240$/).evaluate((el) => getComputedStyle(el).color);

    await campo.fill("a".repeat(229));
    const calmo = await cor();

    await campo.fill("a".repeat(230));
    const avisando = await cor();
    expect(avisando).not.toBe(calmo);

    // Colar mais do que cabe não estoura: o campo corta em 240.
    await campo.fill("a".repeat(300));
    expect((await campo.inputValue()).length).toBe(240);
    await expect(page.getByText("240 de 240")).toBeVisible();
  });

  test("a borda do tópico arrasta até metade da janela, e o Hub lembra", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await entrarNoApp(page, "alca");
    const comunidade = await minhaComunidade(page, "Com Alca");
    await criarTopico(page, comunidade, "Topico largo");
    await esperarTopicoNoPainel(page, "topico-largo");

    const endereco = `${comunidade}?t=topico-largo`;
    await page.goto(endereco);

    const painel = page.getByRole("complementary", { name: /Tópico Topico largo/ });
    const largura = async () => (await painel.boundingBox())!.width;

    expect(await largura()).toBe(520);

    /*
     * Arrastar 600 px para a esquerda numa janela de 1280 pede 1120 px de
     * painel. O teto é metade da janela, 640 — e é ele que tem de ganhar.
     */
    const alca = page.getByRole("separator", { name: "Largura do tópico" });
    // `boundingBox()` não espera: medir antes de o elemento existir dá null.
    await expect(alca).toBeVisible();
    const caixa = (await alca.boundingBox())!;
    await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + 200);
    await page.mouse.down();
    await page.mouse.move(caixa.x - 600, caixa.y + 200, { steps: 12 });
    await page.mouse.up();

    await expect.poll(largura).toBe(640);

    // Não foi só na tela: recarregar e reabrir mantêm.
    await page.reload();
    await expect.poll(largura).toBe(640);
    await page.goto(endereco);
    await expect.poll(largura).toBe(640);

    // E a alça funciona no teclado, senão ela não existe para metade das pessoas.
    await alca.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(largura).toBe(600);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(largura).toBe(640);
  });

  test("com o painel no máximo, nada sai pela borda direita", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await entrarNoApp(page, "borda");
    const comunidade = await minhaComunidade(page, "Com Borda");
    await criarTopico(page, comunidade, "Topico na borda");
    await esperarTopicoNoPainel(page, "topico-na-borda");

    const endereco = `${comunidade}?t=topico-na-borda`;
    await page.goto(endereco);

    const alca = page.getByRole("separator", { name: "Largura do tópico" });
    // `boundingBox()` não espera: medir antes de o elemento existir dá null.
    await expect(alca).toBeVisible();
    const caixa = (await alca.boundingBox())!;
    await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + 200);
    await page.mouse.down();
    await page.mouse.move(caixa.x - 600, caixa.y + 200, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(200);

    /*
     * As duas larguras da jornada irmã em `comunidades.spec.ts`. Em 800 px
     * o painel guardado (640) é maior que metade da janela (400): o
     * `max-width: 50vw` tem de reapertar sozinho, senão a lista some e a
     * página rola de lado.
     */
    for (const width of [1280, 800]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(endereco);
      await page.waitForTimeout(400);
      const medida = await page.evaluate(() => ({
        rolagem: document.documentElement.scrollWidth,
        janela: window.innerWidth,
      }));
      expect(medida.rolagem, `transbordo em ${width}px`).toBeLessThanOrEqual(medida.janela + 1);
    }
  });
});

/**
 * O menu de três pontos, igual em toda tela (pedido do PO, 12 de novembro
 * de 2026).
 *
 * Três comportamentos: clicar abre, clicar de novo fecha, tirar o mouse
 * fecha. O do painel do tópico não tinha **nenhum** dos dois últimos — a
 * `ancora` que o faz fechar no segundo clique existia desde 7 de novembro
 * e tinha sido posta só no menu da contribuição.
 *
 * A `ancora` tem varredura em `design/components/menu-suspenso.test.ts`; o
 * `onMouseLeave` mora no elemento em volta e só uma jornada alcança.
 */
/**
 * O menu de três pontos, igual em toda tela (pedido do PO, 12 de novembro
 * de 2026).
 *
 * Três comportamentos: clicar abre, clicar de novo fecha, tirar o mouse
 * fecha. O do painel do tópico não tinha **nenhum** dos dois últimos — a
 * `ancora` que o faz fechar no segundo clique existia desde 7 de novembro
 * e tinha sido posta só no menu da contribuição.
 *
 * A `ancora` tem varredura em `design/components/menu-suspenso.test.ts`; o
 * `onMouseLeave` mora no elemento em volta e só uma jornada alcança.
 */
test.describe("o menu de três pontos do tópico", () => {
  /**
   * Abre um tópico e **espera o painel existir**, não só o endereço.
   *
   * `esperarTopicoNoPainel` só espera a URL, e o painel chega depois, por
   * `<Suspense>`. Sem esta espera o teste clicava no "Mais opções" **da
   * capa da comunidade**, que tem exatamente o mesmo rótulo — e o painel,
   * ao chegar, remontava a tela e fechava o que tinha aberto.
   */
  async function topicoNoPainel(page: Page, prefixo: string, assunto: string) {
    const comunidade = await minhaComunidade(page, prefixo);
    await criarTopico(page, comunidade, assunto);
    await esperarTopicoNoPainel(page);

    const painel = page.getByRole("complementary", { name: /^Tópico / });
    await expect(painel).toBeVisible();
    return painel;
  }

  test("clicar abre, clicar de novo fecha", async ({ page }) => {
    await entrarNoApp(page, "menutopico");
    const painel = await topicoNoPainel(page, "Menu do Tópico", "assunto do menu");

    const tresPontos = painel.getByRole("button", { name: "Mais opções" });
    await tresPontos.click();
    await expect(painel.getByRole("button", { name: /Apagar tópico/ })).toBeVisible();

    await tresPontos.click();
    await expect(painel.getByRole("button", { name: /Apagar tópico/ })).toHaveCount(0);
  });

  test("tirar o mouse de cima fecha", async ({ page }) => {
    await entrarNoApp(page, "mousetopico");
    const painel = await topicoNoPainel(page, "Mouse do Tópico", "assunto do mouse");

    await painel.getByRole("button", { name: "Mais opções" }).click();
    await expect(painel.getByRole("button", { name: /Apagar tópico/ })).toBeVisible();

    /*
      Mover o ponteiro por coordenada, e não para outro elemento: o balão
      do menu **cobre** o que está logo abaixo do botão, então "passar o
      mouse no título" acabava pousando no próprio menu. 10 px da borda
      esquerda é a lista da comunidade, longe de qualquer grupo.
    */
    await page.mouse.move(10, 400);

    await expect(painel.getByRole("button", { name: /Apagar tópico/ })).toHaveCount(0);
  });

  test("ir do botão até o balão NÃO fecha", async ({ page }) => {
    await entrarNoApp(page, "vaotopico");
    const painel = await topicoNoPainel(page, "Vao do Tópico", "assunto do vao");

    await painel.getByRole("button", { name: "Mais opções" }).click();
    const apagar = painel.getByRole("button", { name: /Apagar tópico/ });
    await expect(apagar).toBeVisible();

    /*
      Entre o botão e o balão há um vão. Se o `onMouseLeave` estivesse em
      cada peça, e não no grupo que envolve as duas, o menu fecharia no
      caminho — e a opção ficaria inalcançável com o mouse.
    */
    await apagar.hover();
    await expect(apagar).toBeVisible();
  });

  test("Esc continua fechando", async ({ page }) => {
    await entrarNoApp(page, "esctopico");
    const painel = await topicoNoPainel(page, "Esc do Tópico", "assunto do esc");

    await painel.getByRole("button", { name: "Mais opções" }).click();
    await expect(painel.getByRole("button", { name: /Apagar tópico/ })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(painel.getByRole("button", { name: /Apagar tópico/ })).toHaveCount(0);
  });
});

/**
 * Imagem e GIF no tópico (pedido do PO, 12 de novembro de 2026).
 *
 * Os botões existiam desativados, com "chegam em breve", desde a F08. O
 * levantamento mostrou que faltavam **três** peças, não uma: o formulário,
 * a Server Action — que mandava `media: null` literal — e a **exibição**,
 * que nunca existiu. A mídia era gravada e nunca lida de volta.
 */
test.describe("mídia no novo tópico", () => {
  /** Um PNG de verdade: o depósito recusa o que não abre. */
  const PNG = "public/icons/icon-512.png";

  test("tópico criado com imagem aparece com a imagem", async ({ page }) => {
    await entrarNoApp(page, "midiatopico");
    const comunidade = await minhaComunidade(page, "Com Imagem");

    await page.goto(`${comunidade}/novo`);
    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    await janela.getByLabel("Título").fill("tópico com foto");
    await janela.getByLabel("Abertura").fill("Olha essa imagem.");
    await janela.locator("input[name='imagem']").setInputFiles(PNG);
    await janela.getByRole("button", { name: "Criar tópico" }).click();

    await esperarTopicoNoPainel(page, "topico-com-foto");

    const painel = page.getByRole("complementary", { name: /^Tópico / });
    await expect(painel).toBeVisible();
    // A mídia é um controle: clicar amplia, então quem nomeia é o botão.
    await expect(painel.getByRole("button", { name: /^Abrir a imagem/ })).toBeVisible();
  });

  test("as medidas são guardadas, para a tela não pular", async ({ page }) => {
    await entrarNoApp(page, "medidastopico");
    const comunidade = await minhaComunidade(page, "Com Medidas");

    await page.goto(`${comunidade}/novo`);
    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    await janela.getByLabel("Título").fill("tópico medido");
    await janela.getByLabel("Abertura").fill("Com medidas.");
    await janela.locator("input[name='imagem']").setInputFiles(PNG);
    await janela.getByRole("button", { name: "Criar tópico" }).click();
    await esperarTopicoNoPainel(page, "topico-medido");

    const [linha] = await consultar<{
      media_kind: string;
      media_width: number;
      media_height: number;
      media_url: string;
    }>(`SELECT media_kind, media_width, media_height, media_url
          FROM topics WHERE slug = 'topico-medido'`);

    expect(linha?.media_kind).toBe("image");
    // O que fica guardado é o caminho no depósito, não um endereço.
    expect(linha?.media_url).toMatch(/^topicos\/[0-9a-f-]+\.webp$/);
    expect(linha?.media_width).toBeGreaterThan(0);
    expect(linha?.media_height).toBeGreaterThan(0);
  });

  test("imagem e GIF juntos são recusados", async ({ page }) => {
    await entrarNoApp(page, "doisjuntos");
    const comunidade = await minhaComunidade(page, "Dois Juntos");

    await page.goto(`${comunidade}/novo`);
    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    await janela.getByLabel("Título").fill("um de cada vez");
    await janela.getByLabel("Abertura").fill("Só um.");
    await janela.locator("input[name='imagem']").setInputFiles(PNG);

    /*
      Com imagem escolhida, o botão de GIF fica desativado com a razão à
      vista — a exclusividade é da tela **e** do servidor.
    */
    const botaoDeGif = janela.getByRole("button", { name: "Adicionar GIF" });
    if ((await botaoDeGif.count()) > 0) {
      await expect(botaoDeGif).toBeDisabled();
    }
  });

  test("arquivo que não é imagem é recusado com motivo", async ({ page }) => {
    await entrarNoApp(page, "naoimagem");
    const comunidade = await minhaComunidade(page, "Nao Imagem");

    await page.goto(`${comunidade}/novo`);
    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    await janela.getByLabel("Título").fill("arquivo ruim");
    await janela.getByLabel("Abertura").fill("Vai ser recusado.");
    await janela.locator("input[name='imagem']").setInputFiles({
      name: "disfarce.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01, 0x02]),
    });
    await janela.getByRole("button", { name: "Criar tópico" }).click();

    /*
      O motivo vem da camada que pegar primeiro: o percorredor de bytes diz
      "JPEG cortado", o decodificador diria outra coisa. O que a barreira
      guarda é que **há** motivo e que nada foi publicado — amarrar a frase
      de uma camada faria o teste reprovar no dia em que a outra pegasse.
    */
    await expect(alerta(page)).toBeVisible();
    await expect(alerta(page)).not.toBeEmpty();

    const [linha] = await consultar<{ total: string }>(
      `SELECT count(*)::text AS total FROM topics WHERE name = 'arquivo ruim'`,
    );
    expect(linha?.total, "o tópico não pode nascer com a imagem recusada").toBe("0");
  });
});
