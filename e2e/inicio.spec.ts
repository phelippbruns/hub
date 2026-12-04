import { expect, test, type Page } from "@playwright/test";
import { consultar, esperarNoBanco } from "./apoio-banco";
import {
  cadastroConcluido,
  campoDeContribuicao,
  concluirOnboarding,
  preencherNovaComunidade,
  criarTopico,
  botaoDeContribuir,
  esperarTopicoNoPainel,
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
 * O Início (F11).
 *
 * Os limites de cada seção têm 17 testes contra o banco em
 * `lib/data/inicio.db.test.ts`. Aqui é a tela: a ordem das seções, o fim da
 * lista e o estado vazio.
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
  test("sempre acaba em Você está em dia", async ({ page }) => {
    await entrarNoApp(page, "termina");

    // Princípio 3: a lista termina. Mesmo sem nada para mostrar.
    await expect(page.getByText("Você está em dia.")).toBeVisible();
  });

  test("o título é Hoje, e o item da navegação é Início", async ({ page }) => {
    await entrarNoApp(page, "titulo");

    await expect(page.getByRole("heading", { name: "Hoje", level: 1 })).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Navegação principal" })
        .getByRole("link", { name: "Início", exact: true }),
    ).toBeVisible();
  });
});

test.describe("sem comunidade nenhuma", () => {
  test("mostra o estado vazio com sugestões e o botão Explorar", async ({ page }) => {
    await entrarNoApp(page, "vazio");

    /*
     * Tirar as três comunidades do onboarding direto no banco: sair pela
     * tela é jornada da F07 e já tem teste lá. Aqui o assunto é o que o
     * Início mostra para quem não acompanha nada.
     */
    await consultar(`
      DELETE FROM memberships
       WHERE profile_id = (
         SELECT id FROM profiles WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 1
       )`);

    await page.goto("/inicio");

    await expect(page.getByText("Suas comunidades aparecem aqui")).toBeVisible();
    await expect(page.getByText(/Entre em comunidades para acompanhar/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Explorar comunidades" })).toBeVisible();

    /*
     * **F12.1: nenhuma sugestão diz "Hubverso".** A linha de sugestão
     * mostrava `comunidade.universo.name` na segunda linha, e como toda
     * comunidade cai no Hubverso desde a F12.1, ela dizia "Hubverso" para
     * todas. A jornada que guarda a saída do Universo cobria só o Explorar,
     * e este é o **único** lugar do app que desenha `SuggestionRow` — por
     * isso o nome sobreviveu aqui.
     *
     * A espera positiva vem antes: as sugestões de verdade têm de estar na
     * tela para a contagem zero significar algo. `toHaveCount(0)` é a única
     * asserção do Playwright satisfeita pelo **nada**, e nada é o estado
     * inicial de qualquer página.
     */
    const sugestoes = page.getByText(/\d+ membros?$/);
    await expect(sugestoes.first()).toBeVisible();
    await expect(page.getByText("Hubverso")).toHaveCount(0);

    // E o estado vazio não termina em "Você está em dia": não há o que estar
    // em dia quando não se acompanha nada.
    await expect(page.getByText("Você está em dia.")).toHaveCount(0);
  });
});

test.describe("com conteúdo", () => {
  /** Uma comunidade minha, um tópico, e o ciclo virado em cima dele. */
  async function cenarioComDestaque(page: Page) {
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
    await consultar(`SELECT hub_virar_ciclo(hub_ciclo_anterior(now()))`);

    return comunidade;
  }

  test("o Hot Topic aparece no topo e leva ao tópico", async ({ page }) => {
    await entrarNoApp(page, "destaque");
    await cenarioComDestaque(page);

    await page.goto("/inicio");

    await expect(page.getByRole("heading", { name: "Hot Topics" })).toBeVisible();
    await expect(page.getByText("A pergunta que vai virar destaque.")).toBeVisible();

    /*
      O cartão inteiro leva ao tópico desde 12 de novembro de 2026 — antes
      só o botão "Contribuir" no canto. O botão saiu junto: âncora dentro
      de âncora é HTML inválido.
    */
    await page.getByText("A pergunta que vai virar destaque.").click();
    await esperarTopicoNoPainel(page, "assunto-do-inicio");
  });

  test("abrir o tópico zera as novas", async ({ page }) => {
    await entrarNoApp(page, "zera");
    const comunidade = await cenarioComDestaque(page);

    await page.goto(`${comunidade}/assunto-do-inicio`);
    await page.getByRole("button", { name: /^Seguir o tópico/ }).click();
    await expect(page.getByRole("button", { name: /^Seguindo o tópico/ })).toBeVisible();

    await esperarNoBanco(`
      SELECT 1 FROM follows f JOIN topics t ON t.id = f.topic_id
       WHERE t.slug = 'assunto-do-inicio' AND f.target = 'topic'`);

    /*
     * Sair da página do tópico antes de a resposta chegar: enquanto a
     * pessoa está lá, cada carregamento marca o tópico como visto, e a
     * resposta nasceria já lida.
     */
    await page.goto("/inicio");

    // Uma resposta nova chega depois de a pessoa ter seguido.
    await consultar(`
      WITH alvo AS (
        SELECT id FROM topics WHERE slug = 'assunto-do-inicio' ORDER BY created_at DESC LIMIT 1
      ), quem AS (
        -- Outra pessoa, de propósito: a própria resposta nunca é novidade
        -- para quem a escreveu.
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

  test("suas últimas interações mostram o que veio depois da sua", async ({ page }) => {
    await entrarNoApp(page, "depois");
    const comunidade = await cenarioComDestaque(page);

    await page.goto(`${comunidade}/assunto-do-inicio`);
    await campoDeContribuicao(page).fill("minha resposta");
    await botaoDeContribuir(page).click();
    // No painel: o cartão de destaque da comunidade repete o texto.
    await expect(
      page
        .getByRole("complementary", { name: /Tópico/ })
        .locator("article")
        .filter({ hasText: "minha resposta" }),
    ).toBeVisible();

    await consultar(`
      WITH alvo AS (
        SELECT id FROM topics WHERE slug = 'assunto-do-inicio' ORDER BY created_at DESC LIMIT 1
      ), gente AS (SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT 2)
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), alvo.id, gente.id, 'veio depois', now() + interval '1 second'
        FROM alvo, gente`);

    await page.goto("/inicio");
    await expect(page.getByRole("heading", { name: "Suas últimas interações" })).toBeVisible();
    await expect(page.getByText(/2 depois da sua/)).toBeVisible();
  });
  /**
   * O que saiu do Início (pedido do PO, 12 de novembro de 2026).
   *
   * Aqui dentro porque é aqui que mora `cenarioComDestaque`, que deixa a
   * pessoa seguindo um tópico — sem isso a seção nem é desenhada.
   */
  test('"Ver coleção" não existe mais', async ({ page }) => {
    await entrarNoApp(page, "semcolecao");
    const comunidade = await cenarioComDestaque(page);

    /*
      Seguir o tópico: a seção "Tópicos que você segue" só é desenhada
      quando há algum, e `cenarioComDestaque` cria o tópico sem segui-lo.
    */
    await page.goto(`${comunidade}/assunto-do-inicio`);
    await page.getByRole("button", { name: /^Seguir o tópico/ }).click();
    await expect(page.getByRole("button", { name: /^Seguindo o tópico/ })).toBeVisible();

    /*
     * **Esperar o banco antes de navegar.**
     *
     * O botão do olho troca de estado numa transição do React, e o rótulo
     * "Seguindo o tópico" aparece **antes** de a Server Action terminar de
     * gravar. Sem esta espera, o `goto` partia na frente: o Início montava
     * sem o seguido, a seção "Tópicos que você segue" não era desenhada — ela
     * só existe quando há algum — e o teste reprovava na barreira positiva.
     *
     * Medido, e os dois lados: sem a espera, passou numa rodada em 4,1 s e
     * reprovou na seguinte em 9,1 s — com o filtro da conversa de evento
     * instalado nas duas, o que descarta o predicado como causa (predicado
     * errado reprova **sempre**, e falha que alterna é temporização). Com a
     * espera, 4 de 4 verdes.
     *
     * A mesma espera já existe em `e2e/comunidades.spec.ts`, com o mesmo
     * motivo escrito.
     */
    await esperarNoBanco(
      `SELECT 1 FROM follows f
         JOIN topics t ON t.id = f.topic_id
        WHERE f.target = 'topic' AND t.slug = 'assunto-do-inicio'`,
    );

    await page.goto("/inicio");

    // Positivo primeiro: a seção de que o link saiu está na tela.
    await expect(page.getByRole("heading", { name: "Tópicos que você segue" })).toBeVisible();

    await expect(page.getByRole("link", { name: "Ver coleção" })).toHaveCount(0);
  });

  test("o Início continua terminando em 'Você está em dia'", async ({ page }) => {
    await entrarNoApp(page, "emdia");
    await cenarioComDestaque(page);
    await page.goto("/inicio");

    // A janela de 7 dias pode esvaziar "Novas no Hub"; o fim da tela não
    // depende dela.
    await expect(page.getByText("Você está em dia.")).toBeVisible();
  });
});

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
