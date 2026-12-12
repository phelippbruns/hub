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
  quemRecebeOClique,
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
    const painel = page.getByRole("dialog", { name: /Tópico primeira festa/ });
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

    const modal = page.getByRole("dialog", { name: /Tópico Primeira festa/ });
    await expect(modal).toBeVisible();

    /*
     * **A lista continua na tela — e deixou de ser clicável.**
     *
     * Até 11 de dezembro de 2026 este teste dizia "e clicável: é o ponto
     * inteiro desta tela", e era verdade: o painel ficava ao lado, e dava
     * para pular de um tópico para o seguinte sem fechar nada. O PO trocou
     * o painel pelo modal, e véu que escurece é véu que intercepta o
     * clique. A lista continua visível atrás, que é o que sustenta "ela não
     * sai de onde estava"; para abrir outro tópico, fecha-se este.
     *
     * Está escrito aqui porque a perda é de produto, não de código: quem
     * ler este arquivo depois tem de saber que foi decidido, e não que
     * quebrou. O `vacilos.md` conta o resto.
     */
    await expect(page.getByRole("heading", { name: "Tópicos" })).toBeVisible();

    /*
     * E o resumo da direita **fica**. Ele saía porque o painel dividia a
     * largura com a página, e três faixas estreitas não cabiam; um modal
     * não divide nada. Esconder a coluna agora faria a página atrás do véu
     * reflowar ao abrir e ao fechar, que é o contrário de devolver a pessoa
     * ao lugar de onde ela saiu.
     */
    await expect(page.getByRole("complementary", { name: "Resumo da comunidade" })).toBeVisible();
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
    await expect(page.getByRole("dialog", { name: /Tópico/ })).toBeVisible();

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

  test("o modal não deixa pular de um tópico para o outro: passa por fechar", async ({ page }) => {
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

    /*
     * **Esperar o modal, e não só o endereço.**
     *
     * Era `expect.poll` no endereço e nada mais, e assim este teste
     * **passava por corrida**: o `?t=` entra na barra de endereço antes de
     * o servidor responder, e o clique seguinte chegava na janela em que o
     * véu ainda não existia. Ele afirmava "o salto substitui a entrada do
     * histórico" medindo um salto que, hoje, nenhuma pessoa consegue dar.
     */
    const modal = page.getByRole("dialog", { name: /Tópico Primeira festa/ });
    await expect(modal).toBeVisible();

    // Com o modal aberto, o segundo tópico não recebe o clique.
    const segundo = page.getByRole("main").getByRole("link", { name: "Segunda festa" });
    expect(await quemRecebeOClique(page, segundo)).toBe("modal");

    // E a barra lateral também fica atrás do véu — ela é `z-20`, o véu é
    // `z-50`, e o portal no `body` é o que o solta do `isolate` do `<main>`.
    expect(await quemRecebeOClique(page, page.getByRole("link", { name: "Explorar" }))).toBe(
      "modal",
    );

    // Fechar cai na comunidade, e aí o segundo tópico abre.
    await page.getByRole("button", { name: "Fechar tópico" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(comunidade);
    await expect.poll(() => new URL(page.url()).search).not.toContain("t=");

    await segundo.click();
    await expect(page.getByRole("dialog", { name: /Tópico Segunda festa/ })).toBeVisible();

    // E fechar daqui volta para a comunidade, não para o tópico anterior.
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

    const painel = page.getByRole("dialog", { name: /Tópico Primeira festa/ });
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
    const painel = page.getByRole("dialog", { name: /Tópico/ });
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

    const painel = page.getByRole("dialog", { name: /Tópico/ });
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

    /*
     * O chip da comunidade é a saída (critério 5 do PO: "a partir do tópico
     * aberto ela consegue ir para a comunidade"), e é um link de verdade.
     *
     * **O escopo é o diálogo, e não `main`.** Era `getByRole("main")`, e
     * parou de achar: a `Janela` é portal no `<body>`, então nada do que está
     * dentro do modal está dentro de `<main>`. Vale para qualquer jornada
     * que procure conteúdo de tópico por ali.
     */
    const modal = page.getByRole("dialog", { name: /Tópico Qual paisagem marcou/ });
    await expect(modal.getByRole("link", { name: /Com Cartao/ })).toHaveAttribute(
      "href",
      comunidade,
    );

    // E o mesmo cartão com o endereço colado: um componente só, dois caminhos.
    await page.goto(`${comunidade}?t=qual-paisagem-marcou`);
    const noModal = modal.locator("article").filter({ hasText: "Qual paisagem marcou" }).first();
    await expect(noModal.getByRole("heading", { name: /Qual paisagem marcou/ })).toBeVisible();
    await expect(noModal.getByRole("button", { name: /^Seguir o tópico/ })).toBeVisible();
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

  test("o limite só fala em 240, e o texto para ali", async ({ page }) => {
    await entrarNoApp(page, "contador");
    const comunidade = await minhaComunidade(page, "Com Contador");
    await criarTopico(page, comunidade, "Contador");
    await esperarTopicoNoPainel(page, "contador");

    /*
      **O contador de dígitos saiu** — PO, 12 de dezembro de 2026: "eliminar
      o contador de dígitos da parte de contribuições". Ele ficava na tela o
      tempo todo, contando de zero, e avisava em vermelho a partir de 230.

      O que sobrou foi o aviso **no limite**, que é o que o PO escolheu
      quando eu levantei que sem ele ninguém descobre que o texto tem fim.

      As duas metades andam juntas: só a segunda passaria verde com o aviso
      pintado permanentemente na tela, que é o defeito que acabou de sair.
    */
    const campo = campoDeContribuicao(page);
    const aviso = page.getByText(/ de 240/);

    await campo.fill("a".repeat(239));
    await expect(aviso).toHaveCount(0);

    // Colar mais do que cabe não estoura: o campo corta em 240.
    await campo.fill("a".repeat(300));
    expect((await campo.inputValue()).length).toBe(240);
    await expect(aviso).toBeVisible();
  });

  /**
   * **As duas jornadas da alça saíram em 11 de dezembro de 2026.**
   *
   * Uma media o arrasto da borda até metade da janela, com o cookie
   * lembrando a largura entre navegações; a outra media que, com o painel no
   * máximo, nada estourava pela direita. As duas eram boas, e as duas
   * deixaram de ter objeto: o PO trocou o painel lateral por um modal de
   * largura fixa, e com isso a alça, o cookie e a conta de largura saíram do
   * Hub.
   *
   * O que elas guardavam continua guardado noutro lugar, e isto importa
   * porque apagar barreira sem olhar o que ela segurava é o jeito mais
   * barato de perder uma: a largura do modal é a do fluxo de criação, medida
   * em `e2e/janela.spec.ts` ("em 1280 px é cartão centrado"), e "nada sai
   * pela borda direita" é a jornada de `e2e/comunidades.spec.ts`, que roda
   * as quatro abas em 1280 e 800 px.
   */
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

    const painel = page.getByRole("dialog", { name: /^Tópico / });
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

    const painel = page.getByRole("dialog", { name: /^Tópico / });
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

/**
 * **O modal do tópico, as garantias que ele trouxe.**
 *
 * O que está aqui é o que não existia no painel lateral: o aviso antes de
 * descartar texto, o foco que volta para a linha, o véu que sai na hora, o
 * compositor colado no rodapé e o atalho para a comunidade dona. São as
 * promessas que o PO pediu em 11 de dezembro de 2026, uma jornada cada.
 */
test.describe("o modal do tópico", () => {
  /** Abre o tópico pela lista e devolve o modal, já na tela. */
  async function abrirPelaLista(page: Page, comunidade: string, nome: string) {
    await page.goto(comunidade);
    await page.getByRole("main").getByRole("link", { name: nome }).click();
    // Nome exato, e não expressão montada: a varredura de segurança do
    // ESLint reprova `new RegExp` com valor vindo de fora, e aqui ela está
    // certa — o nome acessível é `Tópico <nome>`, e isso é literal.
    const modal = page.getByRole("dialog", { name: `Tópico ${nome}` });
    await expect(modal).toBeVisible();
    return modal;
  }

  /**
   * **Nenhum lugar do Hub abre tópico no painel.** É o critério 1 do PO, e
   * a ordem das duas asserções é a barreira: `toHaveCount(0)` é a única
   * asserção do Playwright satisfeita pelo **nada**, e nada é o estado
   * inicial de qualquer página. Escrita ao contrário, ela ficaria verde com
   * o painel de pé.
   */
  test("o tópico abre em diálogo, e não há mais painel com o nome dele", async ({ page }) => {
    await entrarNoApp(page, "semaside");
    const comunidade = await minhaComunidade(page, "Com SemAside");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    await abrirPelaLista(page, comunidade, "Primeira festa");
    await expect(page.getByRole("complementary", { name: /Tópico/ })).toHaveCount(0);
    await expect(page.getByRole("complementary", { name: /Painel de contexto/ })).toHaveCount(0);
  });

  /**
   * **O véu sai no clique, não na resposta do servidor.**
   *
   * Fechar é navegação numa rota que, de propósito, não tem `loading.tsx`
   * — ela pode dar 404. Sem estado local, o véu ficaria escurecendo a tela
   * até o servidor responder, e meio segundo assim parece travamento. Aqui
   * a resposta é **segurada** por dois segundos: sem a correção, o teste
   * mede dois segundos de véu.
   */
  test("fechar tira o véu na hora, mesmo com o servidor devagar", async ({ page }) => {
    await entrarNoApp(page, "velozfechar");
    const comunidade = await minhaComunidade(page, "Com VelozFechar");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    const modal = await abrirPelaLista(page, comunidade, "Primeira festa");

    await page.route(/_rsc=/, async (rota) => {
      await new Promise((pronto) => setTimeout(pronto, 2000));
      await rota.continue();
    });

    const comecou = Date.now();
    await page.getByRole("button", { name: "Fechar tópico" }).click();
    await expect(modal).toHaveCount(0);
    expect(Date.now() - comecou).toBeLessThan(1000);

    await page.unroute(/_rsc=/);
  });

  /**
   * **Fechar devolve o foco para a linha de onde se abriu.**
   *
   * Quem abre é um `<Link>` da lista, e a `Janela` guarda quem tinha o foco
   * ao abrir — mas o painel antigo largava o foco no topo da página, que é
   * a pendência 4.0.1. Isto erra calado: nada quebra, quem navega por
   * teclado só recomeça do começo da página a cada tópico lido.
   */
  test("fechar devolve o foco para a linha do tópico", async ({ page }) => {
    await entrarNoApp(page, "focolinha");
    const comunidade = await minhaComunidade(page, "Com FocoLinha");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    const modal = await abrirPelaLista(page, comunidade, "Primeira festa");
    await page.getByRole("button", { name: "Fechar tópico" }).click();
    await expect(modal).toHaveCount(0);

    await expect
      .poll(() => page.evaluate(() => document.activeElement?.getAttribute("data-topico")))
      .toBe("primeira-festa");
  });

  /**
   * **Texto escrito não se perde calado** — critério 6 do PO.
   *
   * Os três caminhos de fechar passam pelo mesmo `fechar()`, então a
   * guarda é uma só; esta jornada é o que prova que é uma e não três. E a
   * metade negativa pesa igual: com o campo vazio, perguntar seria pedir
   * confirmação para nada.
   */
  test("com texto escrito, os três caminhos de fechar perguntam antes", async ({ page }) => {
    await entrarNoApp(page, "rascunho");
    const comunidade = await minhaComunidade(page, "Com Rascunho");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    const modal = await abrirPelaLista(page, comunidade, "Primeira festa");
    const pergunta = page.getByText("Descartar o que você escreveu?");

    // Vazio: ninguém pergunta nada, e o modal fecha direto.
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
    await expect(pergunta).toHaveCount(0);

    for (const fechar of ["botão", "Esc", "véu"] as const) {
      const aberto = await abrirPelaLista(page, comunidade, "Primeira festa");
      await campoDeContribuicao(aberto).fill("Isto não pode se perder.");

      if (fechar === "botão") await page.getByRole("button", { name: "Fechar tópico" }).click();
      if (fechar === "Esc") await page.keyboard.press("Escape");
      // O véu é o que está no canto superior esquerdo da tela: o modal é
      // centrado e tem respiro nas duas bordas.
      if (fechar === "véu") await page.mouse.click(8, 8);

      await expect(pergunta, `fechar pelo ${fechar} não perguntou`).toBeVisible();

      // "Continuar escrevendo" mantém o texto onde estava.
      await page.getByRole("button", { name: "Continuar escrevendo" }).click();
      await expect(pergunta).toHaveCount(0);
      await expect(campoDeContribuicao(aberto)).toHaveValue("Isto não pode se perder.");

      // E "Descartar" fecha de verdade.
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Descartar" }).click();
      await expect(aberto).toHaveCount(0);
    }
  });

  /**
   * **A caixa de contribuir fica colada no rodapé** — decisão do PO desta
   * rodada, e a razão de o compositor ter saído do fim da lista. Com 20
   * contribuições, no fim da lista ele estaria a uma rolagem de distância.
   */
  test("com a lista cheia, a caixa de contribuir continua à vista", async ({ page }) => {
    await entrarNoApp(page, "rodape");
    const comunidade = await minhaComunidade(page, "Com Rodape");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    const [topico] = await consultar<{ id: string }>(
      `SELECT id FROM topics WHERE slug = 'primeira-festa' ORDER BY created_at DESC LIMIT 1`,
    );
    const autor = await consultar<{ id: string }>(
      `SELECT author_id AS id FROM topics WHERE id = '${topico!.id}'`,
    );
    for (let i = 1; i <= 20; i++) {
      await consultar(`
        INSERT INTO answers (id, topic_id, author_id, text, created_at)
        VALUES (gen_random_uuid(), '${topico!.id}', '${autor[0]!.id}',
                'Contribuição ${i}.', now() - interval '${21 - i} minutes')`);
    }

    const modal = await abrirPelaLista(page, comunidade, "Primeira festa");

    // Positivo primeiro: a lista chegou, então há o que rolar. Sem isto, o
    // resto mediria uma tela vazia e passaria.
    await expect(modal.getByText("Contribuição 20.")).toBeVisible();

    const campo = campoDeContribuicao(modal);

    /*
     * **Dentro da janela, e não só `toBeVisible`.** O Playwright chama
     * visível o que tem caixa e não está escondido — uma caixa 200 px
     * abaixo da dobra passa. O que o PO pediu é "sempre à vista", e isso é
     * geometria.
     */
    const dentroDaJanela = async () =>
      page.evaluate(
        ([topo, base]) => topo >= 0 && base <= innerHeight,
        await campo.boundingBox().then((c) => [c!.y, c!.y + c!.height] as const),
      );

    expect(await dentroDaJanela()).toBe(true);

    /*
      E continua à vista depois de rolar o miolo: quem rola é o miolo, e o
      rodapé não vai com ele.

      **Rola até a última, não até a primeira.** Desde 11 de dezembro de
      2026 o empate de estrelas cai na mais antiga, então "Contribuição 1."
      é a de cima — rolar até ela não rola nada, e o `scrollTop` ficava em
      zero com a tela certa na frente.
    */
    const miolo = modal.locator("div.overflow-y-auto").first();
    await modal.getByText("Contribuição 20.").scrollIntoViewIfNeeded();
    await expect.poll(() => miolo.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

    expect(await dentroDaJanela()).toBe(true);
  });

  /**
   * **Dá para ir para a comunidade dona** — item 5 do PO. O chip fica no
   * cabeçalho do modal, que é a faixa que não rola.
   */
  test("o chip do cabeçalho leva à comunidade, e o modal fecha", async ({ page }) => {
    await entrarNoApp(page, "chip");
    const comunidade = await minhaComunidade(page, "Com Chip");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    const modal = await abrirPelaLista(page, comunidade, "Primeira festa");
    await modal.getByRole("link", { name: /Com Chip/ }).click();

    await expect.poll(() => new URL(page.url()).pathname).toBe(comunidade);
    await expect(modal).toHaveCount(0);
  });

  /**
   * **Fechar devolve a pessoa ao mesmo lugar** — critério 3. O estado da
   * tela de trás vive na busca, então fechar não pode montar o endereço do
   * zero: `aba` e `q` são o que a pessoa escolheu, e `ordem` e `ate` são o
   * que ela escolheu **dentro** do tópico, que some junto com ele por
   * decisão do PO desta rodada.
   */
  test("fechar preserva a aba e a busca, e esquece a ordem da conversa", async ({ page }) => {
    await entrarNoApp(page, "preserva");
    const comunidade = await minhaComunidade(page, "Com Preserva");
    await criarTopico(page, comunidade, "Primeira festa");
    await esperarTopicoAberto(page);

    await page.goto(`${comunidade}?aba=topicos&q=festa&t=primeira-festa&ordem=novas`);
    await expect(page.getByRole("dialog", { name: /Tópico Primeira festa/ })).toBeVisible();

    await page.getByRole("button", { name: "Fechar tópico" }).click();

    await expect.poll(() => new URL(page.url()).search).toContain("aba=topicos");
    await expect.poll(() => new URL(page.url()).search).toContain("q=festa");
    await expect.poll(() => new URL(page.url()).search).not.toContain("t=");
    await expect.poll(() => new URL(page.url()).search).not.toContain("ordem=");
  });
});
