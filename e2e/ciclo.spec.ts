import { expect, test, type Page } from "@playwright/test";
import { consultar } from "./apoio-banco";
import {
  cadastroConcluido,
  campoDeContribuicao,
  concluirOnboarding,
  preencherNovaComunidade,
  respostaPublicada,
  criarTopico,
  botaoDeContribuir,
  esperarTopicoNoPainel,
  enderecoAtual,
} from "./apoio-tela";

/**
 * O ciclo do destaque (F10), na tela.
 *
 * As regras da eleição — RN09, RN10, o desempate — têm 18 testes contra o
 * banco em `lib/data/ciclo.db.test.ts`. Aqui é o que a pessoa vê depois da
 * virada.
 */

function unico(p: string) {
  return `${p}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`;
}

/** Devolve o `@` criado: quem não precisa dele só ignora o retorno. */
async function entrarNoApp(page: Page, prefixo: string): Promise<string> {
  const handle = unico("cic").slice(0, 20);

  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa do Ciclo");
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

/** Uma comunidade minha, com um tópico, e o endereço da comunidade. */
async function minhaComunidadeComTopico(page: Page, prefixo: string) {
  await preencherNovaComunidade(page, `${prefixo} ${Date.now()}`, "Comunidade do teste do ciclo.");
  await page.waitForURL(/\/c\/[^/]+$/);
  const comunidade = new URL(page.url()).pathname;

  await criarTopico(page, comunidade, "assunto da virada", "A pergunta que vai virar destaque.");
  await esperarTopicoNoPainel(page, "assunto-da-virada");

  return { comunidade, topico: enderecoAtual(page) };
}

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
 * Põe contribuições na janela que fechou e vira o ciclo.
 *
 * Direto no banco porque nenhum caminho do produto deixa escolher quando uma
 * contribuição aconteceu — e sem contribuições na janela não há o que eleger.
 *
 * `hub_virar_ciclo(inicio)` conta a janela que começa em `inicio` e grava o
 * vencedor na **seguinte**: o movimento da janela que fechou é o destaque da
 * que está em curso. Por isso o instante que entra aqui é
 * `hub_ciclo_anterior(now())`, e a tela procura a janela atual.
 */
async function houveMovimentoNaJanelaEOCicloVirou(slugDoTopico: string, pessoas: number) {
  await consultar(`
    WITH alvo AS (
      -- Ordenado pelo mais recente, e não só LIMIT 1: depois do primeiro
      -- teste do arquivo existem dois tópicos com este endereço, em
      -- comunidades diferentes, e o LIMIT 1 sem ordem pegava o da rodada
      -- anterior. As respostas de ontem iam para o tópico errado e a
      -- eleição não achava nada -- sintoma: "o destaque não aparece".
      -- (Sem acento grave aqui: ele fecharia este template.)
      SELECT id FROM topics WHERE slug = '${slugDoTopico}' AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 1
    ), gente AS (
      SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT ${pessoas}
    )
    INSERT INTO answers (id, topic_id, author_id, text, created_at)
    SELECT gen_random_uuid(), alvo.id, gente.id, 'contribuicao da janela', ${NA_JANELA_QUE_FECHOU}
      FROM alvo, gente
  `);

  await consultar(`SELECT hub_virar_ciclo(hub_ciclo_anterior(now()))`);

  /*
        **E a janela seguinte também é eleita.**

        Com o ciclo de 4 horas a borda passa seis vezes por dia, e a suíte
        leva 27 minutos: montar o cenário sob uma janela e afirmar sob a
        próxima deixou de ser raro. A CI pegou às 03h59 de Brasília — o
        destaque estava gravado para a janela das 00h, e a tela procurava a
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
      SELECT id FROM topics WHERE slug = '${slugDoTopico}' AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 1
    ), gente AS (
      SELECT id FROM profiles WHERE deleted_at IS NULL LIMIT ${pessoas}
    )
    INSERT INTO answers (id, topic_id, author_id, text, created_at)
    SELECT gen_random_uuid(), alvo.id, gente.id, 'contribuicao da janela', greatest(hub_ciclo_atual(now()), now() - interval '1 minute')
      FROM alvo, gente
  `);
  await consultar(`SELECT hub_virar_ciclo(hub_ciclo_atual(now()))`);
}

test.describe("depois da virada", () => {
  test("o destaque aparece no topo da comunidade", async ({ page }) => {
    await entrarNoApp(page, "virada");
    const { comunidade } = await minhaComunidadeComTopico(page, "Com Virada");

    await houveMovimentoNaJanelaEOCicloVirou("assunto-da-virada", 3);

    await page.goto(comunidade);

    /*
      O rótulo mora **dentro** do cartão desde 31 de outubro: era um título
      de seção acima dele, e título de seção promete uma lista.
    */
    await expect(page.getByRole("heading", { name: "Em destaque", exact: true })).toHaveCount(0);

    const cartao = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(cartao).toBeVisible();
    await expect(cartao.getByText("assunto da virada")).toBeVisible();
    await expect(cartao.getByText("A pergunta que vai virar destaque.")).toBeVisible();

    /*
      **E ele é a primeira linha da lista**, não uma seção acima dela
      (pedido do PO, 7/11). Medir a ordem no DOM, e não só "está
      visível": seção própria acima também fica visível, e era
      exatamente o estado anterior.
    */
    /*
      Com um tópico só, "é o primeiro" é verdade sem ninguém fixar nada —
      e a barreira passava verde com a fixação arrancada; medi. Então
      entra um tópico **mais novo**, e a conferência vai em
      `?filtro=recentes`, onde a ordem é a data de criação: sem a
      fixação, quem abre a lista é o novo.
    */
    const slugDaComunidade = comunidade.replace("/c/", "");
    /*
      Direto no banco, e sem autor: pela tela não dá, porque a RN07 só
      deixa **um tópico por pessoa por dia** em cada comunidade — o campo
      chega desativado. `cycle_date` é do gatilho, e `author_id` nulo
      também foge do índice único da regra.
    */
    await consultar(`
      INSERT INTO topics (id, community_id, author_id, name, description, created_at)
      SELECT gen_random_uuid(), c.id, NULL, 'assunto recem-nascido',
             'Aberto depois do destaque.', now()
        FROM communities c WHERE c.slug = '${slugDaComunidade}'`);

    await page.goto(`${comunidade}?filtro=recentes`);
    await expect(page.locator("article", { hasText: "EM DESTAQUE" })).toBeVisible();

    const posicao = await page.evaluate(() => {
      const destaque = Array.from(document.querySelectorAll("main article")).find((a) =>
        a.textContent?.includes("EM DESTAQUE"),
      );
      if (!destaque) return "sem destaque";
      /*
        `closest("a")`: desde 12 de novembro de 2026 o cartão de destaque é
        envolvido pelo mesmo `LinkDoTopico` dos outros, porque ele passou a
        abrir num clique. Antes ele era filho direto da lista e os outros
        não — agora todos são iguais, e quem é irmão na lista é o link.
      */
      const item = destaque.closest("a") ?? destaque;
      const lista = item.parentElement;
      if (!lista) return "sem lista";
      const irmaos = lista.children.length;
      return lista.firstElementChild === item ? `primeiro de ${irmaos}` : "não é o primeiro";
    });
    expect(posicao).toBe("primeiro de 2");

    // E o cartão leva ao tópico — o cartão inteiro, não um botão no canto.
    await cartao.getByText("assunto da virada").click();
    await esperarTopicoNoPainel(page, "assunto-da-virada");
  });

  test('o filtro "Seguindo" não injeta o destaque que ele excluiu', async ({ page }) => {
    await entrarNoApp(page, "seguindohot");
    const { comunidade } = await minhaComunidadeComTopico(page, "Com Filtro");

    await houveMovimentoNaJanelaEOCicloVirou("assunto-da-virada", 3);

    // Sem filtro ele está lá: sem esta linha, o teste abaixo passaria
    // verde com o destaque quebrado em toda a tela.
    await page.goto(comunidade);
    await expect(page.locator("article", { hasText: "EM DESTAQUE" })).toBeVisible();

    /*
      Eu criei o tópico mas não o sigo — criar não segue. Fixar o
      destaque no topo de um filtro que o excluiu seria o filtro
      mentindo, e é o motivo de ele ser **fixado**, nunca injetado.
    */
    await page.goto(`${comunidade}?filtro=seguindo`);
    await expect(page.getByText("Você não segue nenhum tópico aqui")).toBeVisible();
    await expect(page.locator("article", { hasText: "EM DESTAQUE" })).toHaveCount(0);
  });

  test("o cartão mostra a última contribuição, que é o que faz entrar", async ({ page }) => {
    await entrarNoApp(page, "ultimahot");
    const { comunidade, topico } = await minhaComunidadeComTopico(page, "Com Última");

    /*
      O cartão era título, abertura e dois números — o que diz que há
      movimento, mas não diz qual. O protótipo v6 põe ali a última
      contribuição, com a cara e o @ de quem escreveu.
    */
    await page.goto(topico);
    await campoDeContribuicao(page).fill("o galpão lotou e ninguém saiu");
    await page.getByRole("button", { name: "Contribuir" }).click();
    await expect(respostaPublicada(page, "o galpão lotou e ninguém saiu")).toBeVisible();

    await houveMovimentoNaJanelaEOCicloVirou("assunto-da-virada", 3);
    await page.goto(comunidade);

    const cartao = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(cartao.getByText("o galpão lotou e ninguém saiu")).toBeVisible();
    // E a contagem usa a palavra certa (RN28).
    await expect(cartao.getByText(/contribuiç(ão|ões)/)).toBeVisible();
    await expect(cartao.getByText(/respostas?\b/)).toHaveCount(0);
  });

  test("comunidade sem movimento não inventa destaque", async ({ page }) => {
    await entrarNoApp(page, "semvirada");
    const { comunidade } = await minhaComunidadeComTopico(page, "Sem Virada");

    await consultar(`SELECT hub_virar_ciclo(hub_ciclo_anterior(now()))`);
    await page.goto(comunidade);

    await expect(page.locator("article", { hasText: "EM DESTAQUE" })).toHaveCount(0);
    // A lista normal continua lá.
    await expect(page.getByRole("heading", { name: "Tópicos" })).toBeVisible();
  });

  test("buscando, o destaque só aparece quando está no resultado", async ({ page }) => {
    await entrarNoApp(page, "buscavirada");
    const { comunidade } = await minhaComunidadeComTopico(page, "Busca Virada");

    await houveMovimentoNaJanelaEOCicloVirou("assunto-da-virada", 2);

    /*
      **Esta regra mudou em 7/11, junto com o destaque virar linha da
      lista.** Enquanto ele era uma seção acima da lista, buscar o
      escondia — seção que ignora a busca confunde o resultado.

      Agora ele é a primeira linha da própria lista, então a regra é a da
      lista: aparece quando a busca o acha, e só então.
    */
    await page.goto(`${comunidade}?q=assunto`);
    const destaque = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(destaque).toBeVisible();

    // E some quando o resultado não o inclui. O positivo vem antes: o
    // nada satisfaz `toHaveCount(0)` sozinho.
    await page.goto(`${comunidade}?q=cerveja`);
    await expect(page.getByText(/Nada encontrado para/)).toBeVisible();
    await expect(destaque).toHaveCount(0);
  });
});

test.describe("a disputa em andamento", () => {
  test('"Seu tópico está em 1º" aparece em Minhas Comunidades', async ({ page }) => {
    await entrarNoApp(page, "posicao");
    await minhaComunidadeComTopico(page, "Com Posicao");

    // Uma contribuição de agora põe o tópico na disputa da janela em
    // curso, que fecha na próxima borda de 4 horas.
    await campoDeContribuicao(page).fill("respondendo o meu");
    await botaoDeContribuir(page).click();
    await expect(page.locator("article").filter({ hasText: "respondendo o meu" })).toBeVisible();

    await page.goto("/comunidades/minhas");
    await expect(page.getByText("Seu tópico está em 1º no ciclo")).toBeVisible();
  });

  test("sem tópico na disputa, a linha não aparece", async ({ page }) => {
    await entrarNoApp(page, "semposicao");
    await minhaComunidadeComTopico(page, "Sem Posicao");

    await page.goto("/comunidades/minhas");
    await expect(page.getByText(/no ciclo$/)).toHaveCount(0);
  });
});

test.describe("o agendamento", () => {
  test("existe, e chama a virada de hora em hora", async () => {
    const [tarefa] = await consultar<{ schedule: string; command: string }>(
      `SELECT schedule, command FROM cron.job WHERE jobname = 'hub-virar-ciclo'`,
    );

    /*
     * De hora em hora, e **não de 4 em 4**, embora o ciclo agora vire a
     * cada 4 horas (RN09).
     *
     * Dois motivos. O pg_cron agenda no fuso do servidor (UTC) e o fuso do
     * ciclo é configuração. E uma execução perdida não pode custar quatro
     * horas sem destaque: de hora em hora o atraso máximo é de uma hora, e
     * `hub_ciclo_pendente()` não faz nada quando a janela atual já foi
     * eleita.
     */
    expect(tarefa?.schedule, "o ciclo não está agendado").toBe("0 * * * *");
    expect(tarefa?.command).toContain("hub_ciclo_pendente");
  });
});

/**
 * O cartão de destaque abre num clique (pedido do PO, 12 de novembro de
 * 2026).
 *
 * Até ali, a **única** parte clicável do cartão era o botão "Contribuir" no
 * canto inferior: clicar no título ou na pergunta não fazia nada. O botão
 * saiu, e quem abre é o cartão inteiro — envolvido pelo mesmo link da lista.
 */
test.describe("o cartão de destaque abre num clique", () => {
  test("clicar no título do destaque abre o tópico no painel", async ({ page }) => {
    await entrarNoApp(page, "cliquedestaque");
    const { comunidade } = await minhaComunidadeComTopico(page, "Clique no Destaque");

    await houveMovimentoNaJanelaEOCicloVirou("assunto-da-virada", 3);
    await page.goto(comunidade);

    const cartao = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(cartao).toBeVisible();

    await cartao.getByText("assunto da virada").click();

    await expect(page).toHaveURL(/\?t=assunto-da-virada/);
    await esperarTopicoNoPainel(page, "assunto-da-virada");
  });

  test("clicar na pergunta também abre — não só o título", async ({ page }) => {
    await entrarNoApp(page, "cliquepergunta");
    const { comunidade } = await minhaComunidadeComTopico(page, "Clique na Pergunta");

    await houveMovimentoNaJanelaEOCicloVirou("assunto-da-virada", 3);
    await page.goto(comunidade);

    const cartao = page.locator("article", { hasText: "EM DESTAQUE" });
    await cartao.getByText("A pergunta que vai virar destaque.").click();

    await expect(page).toHaveURL(/\?t=assunto-da-virada/);
  });

  test("o cartão não tem mais botão próprio", async ({ page }) => {
    await entrarNoApp(page, "semcontribuir");
    const { comunidade } = await minhaComunidadeComTopico(page, "Sem Contribuir");

    await houveMovimentoNaJanelaEOCicloVirou("assunto-da-virada", 3);
    await page.goto(comunidade);

    const cartao = page.locator("article", { hasText: "EM DESTAQUE" });
    // Positivo primeiro: o cartão chegou. Senão o zero abaixo passaria com
    // a página ainda vazia.
    await expect(cartao).toBeVisible();
    await expect(cartao.getByRole("link", { name: "Contribuir" })).toHaveCount(0);
  });

  test("o rodapé diz quem criou, pelo @", async ({ page }) => {
    const handle = await entrarNoApp(page, "quemcriou");
    const { comunidade } = await minhaComunidadeComTopico(page, "Quem Criou");

    await houveMovimentoNaJanelaEOCicloVirou("assunto-da-virada", 3);
    await page.goto(comunidade);

    const cartao = page.locator("article", { hasText: "EM DESTAQUE" });
    await expect(cartao).toContainText(`Criado por @${handle}`);
  });
});
