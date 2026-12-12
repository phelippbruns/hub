import { expect, test, type Browser, type Page } from "@playwright/test";
import { consultar } from "./apoio-banco";
import {
  botaoDeContribuir,
  cadastroConcluido,
  concluirOnboarding,
  criarTopico,
  preencherNovaComunidade,
  quemRecebeOClique,
  respostaPublicada,
} from "./apoio-tela";

/**
 * **A conversa abre onde você está** — item 11 do PDF do PO, de 11 de
 * dezembro de 2026: "hoje quando um tópico é aberto eu vou para a
 * comunidade, não é esse o comportamento, eu quero ficar na mesma página
 * que estou e o tópico deve abrir acima dela".
 *
 * O que estas jornadas medem, e por que cada uma existe:
 *
 * - **o caminho não muda.** É a asserção central, e a única que não dá para
 *   fazer sem navegador: o `href` certo no HTML não prova que o modal abre,
 *   e o modal aberto na comunidade não prova que a pessoa ficou onde estava;
 * - **a tela de trás continua sendo a de antes.** Modal sem o feed atrás é
 *   navegação com véu;
 * - **fechar devolve com os parâmetros intactos.** O filtro escolhido no
 *   Início tem de sobreviver a abrir e fechar uma conversa;
 * - **o endereço antigo continua abrindo.** `/c/<slug>?t=<topico>` já foi
 *   compartilhado, e endereço que existiu não vira 404.
 */

function unico(p: string) {
  return `${p}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`;
}

async function entrarNoApp(page: Page, prefixo: string) {
  const handle = unico("cim").slice(0, 20);
  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa de Cima");
  await page.getByLabel("Email").fill(`${unico(prefixo)}@teste.hub`);
  await page.getByLabel("@").fill(handle);
  await page.getByLabel("Senha", { exact: true }).fill("senhaboa123");
  await page.getByLabel("Data de nascimento").fill(`${new Date().getUTCFullYear() - 25}-03-10`);

  const caixa = page.getByRole("checkbox");
  await caixa.click();
  await expect(caixa).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Continuar" }).click();

  await cadastroConcluido(page);
  await concluirOnboarding(page);
  await expect(page).toHaveURL(/\/inicio/);
  return handle;
}

/** Uma comunidade minha com um tópico dentro, e os dois endereços. */
async function comunidadeComTopico(page: Page, prefixo: string, nomeDoTopico: string) {
  await preencherNovaComunidade(page, unico(prefixo));
  await page.waitForURL(/\/c\/[^/]+$/);
  const comunidade = new URL(page.url()).pathname;

  await criarTopico(page, comunidade, nomeDoTopico);
  await page.waitForURL(/[?&]t=/);
  const topico = new URL(page.url()).searchParams.get("t")!;

  return { comunidade, topico, slug: comunidade.replace("/c/", "") };
}

/** O modal de um tópico: é um diálogo, e o nome dele é o do tópico. */
function modal(page: Page, nome: string) {
  return page.getByRole("dialog", { name: nome });
}

test.describe("o tópico abre por cima da tela de origem", () => {
  /**
   * Um tópico escrito por **outra pessoa** na minha comunidade.
   *
   * É o que o feed mostra: o Início é uma fila que se consome (RN42), e o
   * tópico que eu mesma acabei de criar já foi marcado como lido — criar
   * redireciona para a conversa aberta, e abrir é ler. Com o meu próprio
   * tópico o feed vem vazio, e a jornada acusaria o endereço por um
   * problema de cenário.
   */
  async function topicoDeOutraPessoa(browser: Browser, comunidade: string, nomeDoTopico: string) {
    const contexto = await browser.newContext();
    const dela = await contexto.newPage();
    try {
      await entrarNoApp(dela, "cimaoutra");
      await dela.goto(comunidade);
      await dela.getByRole("button", { name: /^Entrar em / }).click();
      await expect(dela.getByRole("button", { name: /^Membro de / })).toBeVisible();

      await criarTopico(dela, comunidade, nomeDoTopico);
      await dela.waitForURL(/[?&]t=/);
      return new URL(dela.url()).searchParams.get("t")!;
    } finally {
      await contexto.close();
    }
  }

  /**
   * **Seguir a comunidade, direto no banco.** Criar uma comunidade me faz
   * membro dela, e **seguir é outra coisa** (RN18): é o `follow` que põe os
   * tópicos dela no feed, e hoje só o onboarding cria esse laço — não há
   * tela no Hub que siga uma comunidade. Sem esta linha o feed vem sem o
   * tópico, e a jornada acusaria o endereço por um problema de cenário.
   *
   * O dono é quem a criou (`created_by_id`), e não "o perfil mais recente":
   * a segunda conta nasce depois da minha, e o laço cairia nela.
   */
  async function seguirAComunidade(comunidade: string) {
    const slug = comunidade.replace("/c/", "");
    await consultar(`
      INSERT INTO follows (id, follower_id, target, community_id, created_at)
      SELECT gen_random_uuid(), c.created_by_id, 'community', c.id, now()
        FROM communities c
       WHERE c.slug = '${slug}' AND c.created_by_id IS NOT NULL
      ON CONFLICT DO NOTHING`);
  }

  test("do Início: fica no Início, com o feed atrás e o filtro intacto", async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    await entrarNoApp(page, "cimainicio");
    await preencherNovaComunidade(page, unico("Com Cima"));
    await page.waitForURL(/\/c\/[^/]+$/);
    const comunidade = new URL(page.url()).pathname;
    const topico = await topicoDeOutraPessoa(browser, comunidade, "A festa de cima");
    await seguirAComunidade(comunidade);

    /*
      Esperar o cartão aparecer é a espera positiva antes de medir: sem ela
      o clique cairia no vazio e a falha acusaria o endereço.

      E com o filtro na busca, porque abrir uma conversa **não pode apagar
      a escolha de quem estava filtrando**.
    */
    await page.goto("/inicio?filtro=topico");
    const cartao = page.getByRole("link", { name: /A festa de cima/ }).first();
    await expect(cartao).toBeVisible();

    /*
      **O endereço do link, antes do clique.** É o que prova que ele aponta
      para esta tela e não para a comunidade — um link para o lugar errado
      não quebra nada, ele só leva a pessoa embora. O valor leva a
      comunidade junto (`?t=<com>/<topico>`), porque fora de `/c/<com>` não
      há de onde tirá-la.
    */
    const slug = comunidade.replace("/c/", "");
    await expect(cartao).toHaveAttribute(
      "href",
      `/inicio?filtro=topico&t=${encodeURIComponent(`${slug}/${topico}`)}`,
    );

    await cartao.click();
    await expect(modal(page, "A festa de cima")).toBeVisible();
    expect(new URL(page.url()).pathname, "saiu do Início").toBe("/inicio");

    // A tela de trás é o Início, e não a comunidade.
    await expect(page.getByRole("heading", { name: "Início", level: 1 })).toBeVisible();

    /*
      E o véu intercepta o clique na lista atrás, como em toda outra tela:
      `toBeVisible` ficaria verde com o feed clicável.
    */
    expect(await quemRecebeOClique(page, cartao)).toBe("modal");

    // Fechar devolve o Início com o filtro que estava escolhido.
    await page.getByRole("button", { name: "Fechar tópico" }).click();
    await expect(modal(page, "A festa de cima")).toHaveCount(0);
    await expect(page).toHaveURL(/\/inicio\?filtro=topico$/);
  });

  test("do perfil, pela aba Contribuições", async ({ page }) => {
    await entrarNoApp(page, "cimaperfil");
    const { comunidade, topico } = await comunidadeComTopico(
      page,
      "Com Perfil",
      "A festa do perfil",
    );

    // Uma contribuição minha, para a aba ter o que mostrar.
    await page.goto(`${comunidade}?t=${topico}`);
    const dentro = modal(page, "A festa do perfil");
    await dentro.getByLabel("Sua contribuição").fill("escrevi aqui");
    await botaoDeContribuir(dentro).click();
    await expect(dentro.getByText("escrevi aqui")).toBeVisible();

    await page.goto("/perfil?aba=contribuicoes");
    const linha = page.getByRole("link", { name: /A festa do perfil/ }).first();
    await expect(linha).toBeVisible();

    await linha.click();
    await expect(modal(page, "A festa do perfil")).toBeVisible();
    expect(new URL(page.url()).pathname, "saiu do perfil").toBe("/perfil");
  });

  test("da notificação: fica em Notificações, com a lista atrás", async ({ page, browser }) => {
    test.setTimeout(120_000);
    const meuHandle = await entrarNoApp(page, "cimaaviso");
    const { comunidade, topico } = await comunidadeComTopico(page, "Com Aviso", "A festa avisada");

    /*
      **O aviso é uma marcação, não a contribuição em si.** Contribuir no
      tópico de alguém não avisa o autor — só o `@` notifica, e `avisar()`
      nunca avisa alguém do que a própria pessoa fez (RN34). Então quem
      produz o aviso é outra conta escrevendo o meu `@`.
    */
    const contexto = await browser.newContext();
    const dela = await contexto.newPage();
    try {
      await entrarNoApp(dela, "cimaavisoutra");

      // Marcar só avisa entre membros da mesma comunidade (RN15, item 7).
      await dela.goto(comunidade);
      await dela.getByRole("button", { name: /^Entrar em / }).click();
      await expect(dela.getByRole("button", { name: /^Membro de / })).toBeVisible();

      await dela.goto(`${comunidade}?t=${topico}`);
      const janela = modal(dela, "A festa avisada");
      await janela.getByLabel("Sua contribuição").fill(`oi @${meuHandle}`);
      await botaoDeContribuir(janela).click();

      /*
        **A medida é o cartão publicado, nunca o texto na tela.** Com
        `getByText` esta asserção ficou verde numa rodada em que a
        contribuição foi **recusada** — ela não era membro da comunidade
        (RN13), e o texto continuava na caixa. O cenário errado só apareceu
        três passos depois, na lista de avisos vazia.
      */
      await expect(respostaPublicada(dela, `oi @${meuHandle}`)).toBeVisible();
    } finally {
      await contexto.close();
    }

    await page.goto("/notificacoes");
    const aviso = page.getByRole("link", { name: /A festa avisada/ }).first();
    await expect(aviso).toBeVisible();

    /*
      O endereço do aviso leva a comunidade junto, porque `/notificacoes` não
      tem de onde tirá-la — é o mesmo formato do feed.
    */
    const slug = comunidade.replace("/c/", "");
    await expect(aviso).toHaveAttribute(
      "href",
      `/notificacoes?t=${encodeURIComponent(`${slug}/${topico}`)}`,
    );

    await aviso.click();
    await expect(modal(page, "A festa avisada")).toBeVisible();
    expect(new URL(page.url()).pathname, "saiu das Notificações").toBe("/notificacoes");
    await expect(page.getByRole("heading", { name: "Notificações", level: 1 })).toBeVisible();
    expect(await quemRecebeOClique(page, aviso)).toBe("modal");

    await page.getByRole("button", { name: "Fechar tópico" }).click();
    await expect(modal(page, "A festa avisada")).toHaveCount(0);
    await expect(page).toHaveURL(/\/notificacoes$/);
  });

  test("do Explorar, pela lista de tópicos em alta", async ({ page }) => {
    await entrarNoApp(page, "cimaexplorar");
    const { topico } = await comunidadeComTopico(page, "Com Alta", "A festa em alta");

    /*
      **"Em alta" é uma lista com teto, ordenada por pessoas diferentes
      respondendo nas últimas 24 horas.** Uma contribuição só punha o tópico
      na lista quando esta jornada rodava sozinha; na suíte inteira ela caiu
      fora do teto, atrás dos tópicos de três pessoas que outros arquivos e o
      seed já deixaram no banco — e a falha apontou o cartão, não o cenário.

      Três contribuintes, pelo banco, é o que põe o tópico no topo: a ordem
      desempata pelo mais recente. Pelo banco e não por três navegadores
      porque o que esta jornada mede é o **endereço do link**, e três
      cadastros custariam um minuto para montar um número.
    */
    await consultar(`
      WITH alvo AS (
        SELECT id FROM topics WHERE slug = '${topico}' ORDER BY created_at DESC LIMIT 1
      ), gente AS (SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT 3)
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), alvo.id, gente.id, 'veio de fora', now()
        FROM alvo, gente`);

    await page.goto("/comunidades");
    const linha = page.getByRole("link", { name: /A festa em alta/ }).first();
    await expect(linha).toBeVisible();

    await linha.click();
    await expect(modal(page, "A festa em alta")).toBeVisible();
    expect(new URL(page.url()).pathname, "saiu do Explorar").toBe("/comunidades");
  });

  test("da busca, pelo resultado de tópicos", async ({ page }) => {
    await entrarNoApp(page, "cimabusca");
    await comunidadeComTopico(page, "Com Busca", "A festa procurada");

    await page.goto("/busca?q=procurada");
    const linha = page.getByRole("link", { name: /A festa procurada/ }).first();
    await expect(linha).toBeVisible();

    await linha.click();
    await expect(modal(page, "A festa procurada")).toBeVisible();
    const url = new URL(page.url());
    expect(url.pathname, "saiu da busca").toBe("/busca");
    expect(url.searchParams.get("q"), "o termo buscado se perdeu").toBe("procurada");
  });

  test("na comunidade, o endereço curto de sempre continua abrindo", async ({ page }) => {
    await entrarNoApp(page, "cimacurto");
    const { comunidade, topico } = await comunidadeComTopico(page, "Com Curto", "A festa curta");

    /*
      O formato curto (`?t=<slug>`, sem comunidade) é o que foi
      compartilhado desde novembro. Ele continua valendo **na comunidade**,
      que é a única tela que tem comunidade no caminho de onde tirá-la.
    */
    await page.goto(`${comunidade}?t=${topico}`);
    await expect(modal(page, "A festa curta")).toBeVisible();

    // E o link da lista continua sendo o curto, byte a byte o de antes.
    await page.goto(comunidade);
    const naLista = page.locator(`[data-topico="${topico}"]`).first();
    await expect(naLista).toBeVisible();
    await expect(naLista).toHaveAttribute("href", `${comunidade}?t=${topico}`);
  });
});
