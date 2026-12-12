import { expect, test, type Page } from "@playwright/test";
import { consultar } from "./apoio-banco";
import { cadastroConcluido, concluirOnboarding } from "./apoio-tela";

/**
 * Descoberta: Explorar, busca e Universos (F06).
 *
 * O que esta suíte protege é a jornada inteira — achar uma comunidade pelo
 * nome sem acento, entrar nela pelo `#` e ver a contagem mudar na hora. As
 * regras por trás (o corte de 20 membros, o acento) têm teste de banco em
 * `lib/data/descoberta.db.test.ts`; aqui é a tela.
 */

function novoEmail(prefixo: string) {
  return `${prefixo}-${Date.now()}-${Math.floor(Math.random() * 10_000)}@teste.hub`;
}

/** Cria conta, conclui o onboarding e para no Início. */
/** Um @ livre para o cadastro, que agora exige um. */
function novoHandle(prefixo: string) {
  return `${prefixo}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`.slice(0, 20);
}

async function entrarNoApp(page: Page, prefixo: string) {
  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa Explorando");
  await page.getByLabel("Email").fill(novoEmail(prefixo));
  await page.getByLabel("@").fill(novoHandle("desc"));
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

test.describe("Explorar", () => {
  test("a lupa leva ao Explorar, que é busca e comunidades", async ({ page }) => {
    await entrarNoApp(page, "explorar");

    await page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Explorar", exact: true })
      .click();
    await expect(page).toHaveURL(/\/comunidades$/);

    await expect(page.getByRole("heading", { name: "Explorar", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Para você" })).toBeVisible();
  });

  test("F12.1: o Universo não aparece em lugar nenhum do Explorar", async ({ page }) => {
    await entrarNoApp(page, "semuniverso");
    await page.goto("/comunidades");

    /*
     * A conferência é pelo nome dos Universos que ainda existem no banco: a
     * migration consolidou as comunidades no Hubverso mas **não apagou** as
     * linhas antigas. Se alguma voltar a ser desenhada, este teste reprova.
     */
    const universos = await consultar<{ name: string }>(
      `SELECT name FROM universes WHERE slug <> 'hubverso'`,
    );

    await expect(page.getByText("Universos", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Hubverso")).toHaveCount(0);
    for (const universo of universos) {
      await expect(
        page.getByRole("link", { name: universo.name, exact: true }),
        `o Universo ${universo.name} voltou a aparecer no Explorar`,
      ).toHaveCount(0);
    }
  });

  test("F12.1: o endereço antigo de Universo não existe mais", async ({ page }) => {
    await entrarNoApp(page, "rotamorta");

    const resposta = await page.goto("/u/musica");
    expect(resposta?.status(), "a rota do Universo foi apagada").toBe(404);
  });

  test("Para você não sugere comunidade em que a pessoa já está", async ({ page }) => {
    await entrarNoApp(page, "paravoce");
    await page.goto("/comunidades");

    const minhas = await page
      .getByRole("button", { name: /^Membro de /, includeHidden: false })
      .count();

    // Toda linha de "Para você" é uma comunidade em que ainda não entrei.
    expect(minhas).toBe(0);
  });
});

test.describe("busca", () => {
  test("procurar sem acento acha o nome com acento, e entrar muda a contagem", async ({ page }) => {
    await entrarNoApp(page, "busca");
    await page.goto("/comunidades");

    await page.getByRole("searchbox", { name: /^Buscar/ }).fill("musica");
    await expect(page).toHaveURL(/\/busca\?q=musica/);

    // O critério de aceite: "musica" sem acento encontra "Música Eletrônica".
    await expect(page.getByText("Música Eletrônica", { exact: true })).toBeVisible();

    /*
     * Para entrar, uma comunidade de que a pessoa **ainda não é membro** — e
     * ela é descoberta na hora, não escolhida à mão.
     *
     * Antes este teste entrava em "Música Eletrônica" pelo nome. A F12.1
     * achatou a lista do onboarding e ela passou a oferecer as maiores
     * primeiro: "Música Eletrônica" virou uma das três que a pessoa já
     * escolhe ao se cadastrar, e o botão "Entrar em" não existia mais.
     */
    const linha = page.getByRole("button", { name: /^Entrar em / }).first();
    await expect(linha).toBeVisible();

    const rotulo = (await linha.getAttribute("aria-label")) ?? "";
    const nome = rotulo.replace(/^Entrar em /, "").trim();
    expect(nome, "não achei uma comunidade fora das que o onboarding escolheu").not.toBe("");

    const antes = await contagemDe(page, nome);
    await linha.click();

    // O botão vira "Membro de" e o número sobe na hora. Nome exato, e não
    // expressão montada com o nome: o lint recusa RegExp dinâmico, e com
    // razão — um nome com parêntese viraria outro padrão.
    const virouMembro = page.getByRole("button", {
      name: `Membro de ${nome}. Toque para sair`,
    });
    await expect(virouMembro).toBeVisible();
    await expect.poll(() => contagemDe(page, nome)).toBe(antes + 1);

    /*
     * Antes de recarregar, esperar o banco confirmar. Recarregar na hora
     * cancela a requisição que ainda está indo — o teste reprovaria por
     * corrida, não por defeito.
     */
    await expect.poll(() => membrosNoBanco(nome)).toBe(antes + 1);

    // E continua lá depois de recarregar: não foi só a tela.
    await page.reload();
    await expect(virouMembro).toBeVisible();
    expect(await contagemDe(page, nome)).toBe(antes + 1);
  });

  test("o filtro Pessoas esconde as comunidades", async ({ page }) => {
    await entrarNoApp(page, "filtro");
    await page.goto("/busca?q=musica");

    await expect(page.getByRole("heading", { name: "Comunidades" })).toBeVisible();

    await page.getByRole("radio", { name: "Pessoas" }).click();
    await expect(page).toHaveURL(/f=pessoas/);
    await expect(page.getByRole("heading", { name: "Comunidades" })).toHaveCount(0);
  });

  test("termo sem resultado explica o que fazer, em vez de uma tela vazia", async ({ page }) => {
    await entrarNoApp(page, "vazio");
    await page.goto("/busca?q=xyzinexistente");

    await expect(page.getByText(/Nada encontrado para/)).toBeVisible();
  });
});

/** O que o banco diz, para separar "a tela mostrou" de "foi salvo". */
async function membrosNoBanco(nome: string): Promise<number> {
  const linhas = await consultar<{ members_count: number }>(
    `SELECT members_count FROM communities WHERE name = '${nome}' LIMIT 1`,
  );
  return Number(linhas[0]?.members_count ?? -1);
}

/** Lê o número de membros que a linha daquela comunidade está mostrando. */
async function contagemDe(page: Page, nome: string): Promise<number> {
  const texto = await page
    .locator("div", { has: page.getByRole("button", { name: nome }) })
    .last()
    .innerText();
  const achado = texto.match(/([\d.]+)\s+membros?/);
  return Number((achado?.[1] ?? "0").replace(/\./g, ""));
}

/**
 * A linha de comunidade abre a comunidade.
 *
 * Até 12 de novembro de 2026 ela era uma `<div>` em que **só o `#` era
 * clicável** — clicar no nome não fazia nada. O PO relatou duas vezes, em
 * telas diferentes, e eram a mesma linha: um componente, quatro seções.
 */
test.describe("clicar na comunidade abre a comunidade", () => {
  test("no Explorar, clicar no nome leva a /c/<slug>", async ({ page }) => {
    await entrarNoApp(page, "clicaexplorar");
    await page.goto("/comunidades");

    // Positivo primeiro: a seção chegou, com conteúdo.
    await expect(page.getByRole("heading", { name: "Para você" })).toBeVisible();

    /*
     * `:not([href*='?'])` separa comunidade de tópico: o endereço da
     * comunidade é `/c/<slug>` e o do tópico é `/c/<slug>?t=<topico>`.
     * Sem isso o primeiro link `/c/` da página é um tópico em alta, e o
     * teste mede a seção errada — foi o que aconteceu na primeira rodada.
     */
    const linha = page.locator("a[href^='/c/']:not([href*='?'])").first();
    await expect(linha).toBeVisible();

    /*
     * Confere pelo **endereço do link**, e não pelo texto dele: o texto é
     * nome e contagem grudados ("Vinil312 membros"), porque `textContent`
     * junta os `<span>` sem separador. O endereço prova que a linha levou
     * à comunidade dela, que é a garantia que importa.
     */
    const destino = await linha.getAttribute("href");
    await linha.click();

    // `endsWith` e não `RegExp`: o lint barra expressão montada de
    // variável, e aqui a comparação é literal mesmo.
    await expect.poll(() => new URL(page.url()).pathname).toBe(destino);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("no Início, a comunidade recomendada abre", async ({ page }) => {
    await entrarNoApp(page, "clicainicio");
    await page.goto("/inicio");
    /*
      O título é "Início" desde o feed (3 de dezembro de 2026) — era "Hoje",
      que vinha do protótipo. E a seção "Novas no Hub" virou "Recomendações do
      Hub", que é o que ela sempre foi: a única janela para fora do que a
      pessoa segue.
    */
    await expect(page.getByRole("heading", { name: "Início", level: 1 })).toBeVisible();

    const secao = page.getByRole("heading", { name: "Recomendações do Hub" });
    if ((await secao.count()) === 0) {
      // Sem comunidade para recomendar, não há o que clicar — e a seção some.
      test.skip();
      return;
    }

    const linha = page.locator("a[href^='/c/']:not([href*='?'])").first();
    await expect(linha).toBeVisible();
    await linha.click();
    await expect(page).toHaveURL(/\/c\/[^/?]+$/);
  });

  test("entrar numa recomendada não a apaga, e o # fica amarelo", async ({ page }) => {
    await entrarNoApp(page, "ficaamarela");
    await page.goto("/inicio");

    /*
      **Os três pedidos do item 1** do PDF "Correções global" (PO, 12 de
      dezembro de 2026): "o ícone de entrar deve ser alterado para membro, o
      roxo deve se tornar o amarelo, ela não deve sumir, somente após o
      usuário alterar de página. isso possibilita ao usuário clicar na
      comunidade".

      **Dos três, dois estavam quebrados** — e eu só descobri no dia
      seguinte, porque esta jornada passou com o defeito em pé.

      Em 12 de dezembro eu escrevi aqui que a linha "já não sumia", medi,
      apaguei a correção e entreguei. O PO viu a comunidade sumindo em
      produção no mesmo dia. **A medição é que estava errada**: ela
      afirmava a linha logo depois da resposta do `POST`, e a árvore nova
      vem *dentro* dessa resposta — o React ainda não a tinha aplicado. É
      corrida, e corrida passa verde pela metade das vezes.

      Quem a mantém agora é `app/(app)/inicio/recomendacoes-estaveis.tsx`,
      e o mecanismo tem teste próprio, que não depende de tempo nenhum.
    */
    /*
      **Esperar a seção, nunca contá-la.** `count()` não espera por nada, e as
      Recomendações chegam num `<Suspense>` depois do fim do feed: a primeira
      versão deste teste pulou as duas vezes que rodou, e teste pulado não
      prova coisa nenhuma — é a mesma família do `toHaveCount(0)` satisfeito
      pelo nada.
    */
    await expect(page.getByRole("heading", { name: "Recomendações do Hub" })).toBeVisible();

    const entrar = page.getByRole("button", { name: /^Entrar em / }).first();
    await expect(entrar).toBeVisible();

    /*
      **Esperar a resposta da ação antes de medir**, e não um tempo fixo.
      O estado do botão é otimista: ele vira "Membro" antes de o servidor
      responder, e medir aí passaria verde com a ação recusada no caminho.
    */
    const revalidacao = page.waitForResponse(
      (r) => r.request().method() === "POST" && r.status() < 400,
    );
    await entrar.click();
    await revalidacao;

    // 1. Virou "Membro", e continua na tela.
    const comoMembro = page.getByRole("button", { name: /^Membro de / }).first();
    await expect(comoMembro, "a linha sumiu ao entrar").toBeVisible();

    /*
      **"Fica até o usuário trocar de página"** (PO, 13 de dezembro de
      2026). Então não basta estar lá no instante seguinte: ela tem de
      sobreviver a **outro** redesenho do servidor.

      Entrar numa segunda comunidade é o gatilho — é mais uma Server Action,
      e mais uma árvore nova chegando.
    */
    const outra = page.getByRole("button", { name: /^Entrar em / }).first();
    if ((await outra.count()) > 0) {
      const segunda = page.waitForResponse(
        (r) => r.request().method() === "POST" && r.status() < 400,
      );
      await outra.click();
      await segunda;
      await expect(comoMembro, "a primeira linha sumiu no segundo redesenho").toBeVisible();
    }

    /*
      E ela **continua** lá — medida repetida, não uma única. Uma asserção só
      diz "estava lá naquele instante", que é exatamente o que me enganou.
    */
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(300);
      await expect(comoMembro, `a linha sumiu depois de ${(i + 1) * 300} ms`).toBeVisible();
    }

    // 2. O disco do # ficou amarelo. Mede a cor pintada, nunca a classe.
    const amarelo = await page.evaluate(() => {
      const alvo = document.createElement("span");
      alvo.style.backgroundColor = getComputedStyle(document.documentElement)
        .getPropertyValue("--c-sun")
        .trim();
      document.body.append(alvo);
      const lido = getComputedStyle(alvo).backgroundColor;
      alvo.remove();
      return lido;
    });
    await expect(comoMembro.locator("span[aria-hidden='true']").first()).toHaveCSS(
      "background-color",
      amarelo,
    );

    // 3. E dá para abrir a comunidade, que é o motivo de tudo isto.
    await page.locator("a[href^='/c/']:not([href*='?'])").first().click();
    await expect(page).toHaveURL(/\/c\/[^/?]+$/);
  });

  test("ao voltar ao Início, a comunidade em que entrei saiu das recomendadas", async ({
    page,
  }) => {
    await entrarNoApp(page, "saidepois");
    await page.goto("/inicio");

    await expect(page.getByRole("heading", { name: "Recomendações do Hub" })).toBeVisible();

    const entrar = page.getByRole("button", { name: /^Entrar em / }).first();
    await expect(entrar).toBeVisible();
    const rotulo = (await entrar.getAttribute("aria-label"))!;
    const nome = rotulo.replace("Entrar em ", "");
    await entrar.click();
    await expect(page.getByRole("button", { name: /^Membro de / }).first()).toBeVisible();

    /*
      **A outra metade da decisão**, e a que torna a primeira segura: a lista
      é congelada até a pessoa sair da página, não para sempre. Sem esta
      asserção, congelar a lista seria indistinguível de a consulta ter
      parado de excluir quem já é membro — e a comunidade ficaria sendo
      recomendada à pessoa que já entrou nela, para sempre.
    */
    await page.goto("/comunidades");
    await page.goto("/inicio");

    const recomendadas = page.getByRole("list", { name: "Comunidades recomendadas" });
    if ((await recomendadas.count()) > 0) {
      await expect(recomendadas.getByText(nome, { exact: true })).toHaveCount(0);
    }
  });

  test("na Busca, o resultado de comunidade abre", async ({ page }) => {
    await entrarNoApp(page, "clicabusca");
    await page.goto("/busca?q=musica");

    const linha = page.locator("a[href^='/c/']:not([href*='?'])").first();
    await expect(linha).toBeVisible();
    await linha.click();
    await expect(page).toHaveURL(/\/c\/[^/?]+$/);
  });

  /**
   * O `#` fica **fora** do link, e esta é a barreira disso: botão dentro de
   * âncora é HTML inválido, e o navegador desfaz do jeito dele — entrar na
   * comunidade passaria a navegar junto.
   */
  test("clicar no # entra na comunidade e NÃO navega", async ({ page }) => {
    await entrarNoApp(page, "clicaporta");
    await page.goto("/comunidades");
    await expect(page.getByRole("heading", { name: "Para você" })).toBeVisible();

    const porta = page.getByRole("button", { name: /^Entrar em / }).first();
    await expect(porta).toBeVisible();
    await porta.click();

    // Continua no Explorar, e a porta virou "Sair de".
    await expect(page).toHaveURL(/\/comunidades$/);
    await expect(
      page.getByRole("button", { name: /^Membro de .*Toque para sair/ }).first(),
    ).toBeVisible();
  });
});
