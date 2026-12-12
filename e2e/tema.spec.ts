import { expect, test, type Page } from "@playwright/test";
import { color, colorDark } from "@/design/tokens";
import { canaisDaCor, fundoDaPagina } from "./apoio-tela";

/**
 * **O tema claro e escuro, medido onde ele acontece: no navegador.**
 *
 * Três coisas aqui não existem em teste de unidade, e as três já falharam uma
 * vez durante o desenvolvimento:
 *
 * 1. **a classe sobrevive à hidratação.** O script no `<head>` põe `escuro` no
 *    `<html>` antes da primeira pintura; sem `suppressHydrationWarning` o
 *    React reconstrói o DOM e a apaga. Foi medido num build de produção — a
 *    classe simplesmente não estava mais lá, e a tela piscava branca;
 * 2. **a CSP deixa o script passar.** `script-src` não tem `'unsafe-inline'`,
 *    e este é o primeiro script embutido próprio do Hub. Sem o nonce o
 *    navegador o bloqueia, o tema não resolve, e a única pista é uma linha de
 *    console que ninguém vê em produção;
 * 3. **não há clarão branco.** É a diferença entre resolver o tema durante a
 *    leitura do HTML e resolvê-lo depois — e ela só aparece medindo **antes**
 *    de a página terminar de carregar.
 *
 * O que **não** está aqui, e por quê: `prefers-reduced-transparency`. O
 * Playwright 1.65 aceita a opção em `emulateMedia` e a ignora — medido em 30
 * de novembro de 2026, a consulta continua `false` depois da chamada. Uma
 * jornada escrita assim passaria verde sem exercitar nada. A conferência mora
 * em `lib/tema.test.ts`, sobre o CSS gerado.
 */

/*
 * Os dois fundos vêm do token, pelo mesmo motivo de `fundoDaPagina()`: eles
 * eram literais, e a subida do escuro em 4 de dezembro de 2026 os fez
 * reprovar quatro testes deste arquivo afirmando que o tema não havia
 * aplicado — quando ele havia aplicado o valor novo.
 */
const CLARO = fundoDaPagina("claro");
const ESCURO = fundoDaPagina("escuro");

const fundoDoCorpo = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const corDaBarra = (page: Page) =>
  page.evaluate(
    () =>
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])')?.content ??
      null,
  );

test.describe("o tema segue o sistema quando ninguém escolheu", () => {
  for (const [esquema, esperado] of [
    ["light", CLARO],
    ["dark", ESCURO],
  ] as const) {
    test(`com o sistema no ${esquema}, a página já nasce certa`, async ({ browser }) => {
      const contexto = await browser.newContext({ colorScheme: esquema });
      const page = await contexto.newPage();

      /*
        `domcontentloaded` e não `networkidle`: é aqui que a medida vale. Em
        `networkidle` o React já hidratou, e um tema resolvido por
        `useEffect` — que é a forma errada — também passaria. O que esta
        asserção prova é que o tema estava certo **antes** disso.
      */
      await page.goto("/design", { waitUntil: "domcontentloaded" });
      expect(await fundoDoCorpo(page), "houve clarão: a página nasceu no outro tema").toBe(
        esperado,
      );

      // E continua certo depois de hidratar: é onde a classe seria apagada.
      await page.waitForLoadState("networkidle");
      expect(await fundoDoCorpo(page), "a hidratação apagou o tema").toBe(esperado);

      await contexto.close();
    });
  }
});

test("a escolha explícita vence o sistema, desde o primeiro quadro", async ({ browser }) => {
  const contexto = await browser.newContext({ colorScheme: "dark" });
  await contexto.addInitScript(() => localStorage.setItem("hub-tema", "claro"));
  const page = await contexto.newPage();

  await page.goto("/design", { waitUntil: "domcontentloaded" });
  expect(await fundoDoCorpo(page)).toBe(CLARO);

  await page.waitForLoadState("networkidle");
  expect(await fundoDoCorpo(page)).toBe(CLARO);

  /*
    E a barra do navegador fica numa cor só.

    O `themeColor` do Next sai como duas `<meta>` com `media`, uma por
    preferência de sistema — é o que atende quem está em "Sistema" sem
    esperar o JavaScript. Quando a escolha **contraria** o sistema, as duas
    são removidas e uma sem `media` toma o lugar: deixadas, continuariam
    valendo e o navegador escolheria entre três.
  */
  const metas = await page.evaluate(() =>
    [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute("media")),
  );
  expect(metas).toEqual([null]);
  expect(await corDaBarra(page)).toBe(color.surfacePage);

  await contexto.close();
});

test("o script de tema passa pela CSP e leva nonce", async ({ page }) => {
  const recusas: string[] = [];
  page.on("console", (mensagem) => {
    if (/Content Security Policy|Refused to execute/i.test(mensagem.text()))
      recusas.push(mensagem.text());
  });

  const resposta = await page.goto("/design");
  const html = (await resposta?.text()) ?? "";

  expect(html, "o script de tema não está no HTML servido").toContain("hub-tema");
  expect(html, "o script de tema saiu sem nonce, e a CSP vai bloqueá-lo").toMatch(
    /<script nonce="[a-f0-9]{32}"[^>]*>\(function\(\)\{try\{/,
  );
  expect(recusas, recusas.join("\n")).toEqual([]);
});

test.describe("o interruptor da barra", () => {
  test("alterna, diz para onde vai, e a escolha sobrevive ao recarregar", async ({ browser }) => {
    const contexto = await browser.newContext({ colorScheme: "light" });
    const page = await contexto.newPage();
    await page.goto("/design");

    const botao = page.getByRole("button", { name: "Modo escuro" });

    /*
      O rótulo diz **para onde o clique leva** e o `aria-pressed` diz **onde
      se está**: são informações diferentes, e no claro elas parecem
      contraditórias de propósito — "Modo escuro" com `aria-pressed=false`
      quer dizer "apertar liga o modo escuro, e ele está desligado".
    */
    await expect(botao).toHaveAttribute("aria-pressed", "false");

    await botao.click();
    await expect
      .poll(() => fundoDoCorpo(page), { message: "o clique não escureceu a tela" })
      .toBe(ESCURO);

    const voltar = page.getByRole("button", { name: "Modo claro" });
    await expect(voltar).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("hub-tema"))).toBe("escuro");

    // Recarregar é o teste de verdade da persistência: e sem clarão.
    await page.reload({ waitUntil: "domcontentloaded" });
    expect(await fundoDoCorpo(page), "a escolha não sobreviveu ao recarregar").toBe(ESCURO);

    await page.waitForLoadState("networkidle");
    expect(await corDaBarra(page), "a barra do navegador não acompanhou").toBe(
      colorDark.surfacePage!,
    );

    await contexto.close();
  });

  test("e volta: dois cliques devolvem o tema de antes", async ({ browser }) => {
    const contexto = await browser.newContext({ colorScheme: "light" });
    const page = await contexto.newPage();
    await page.goto("/design");

    await page.getByRole("button", { name: "Modo escuro" }).click();
    await expect.poll(() => fundoDoCorpo(page)).toBe(ESCURO);

    await page.getByRole("button", { name: "Modo claro" }).click();
    await expect.poll(() => fundoDoCorpo(page)).toBe(CLARO);
    expect(await page.evaluate(() => localStorage.getItem("hub-tema"))).toBe("claro");

    await contexto.close();
  });
});

test.describe("as três opções", () => {
  test("Sistema, Claro e Escuro — e Sistema apaga a escolha", async ({ browser }) => {
    const contexto = await browser.newContext({ colorScheme: "dark" });
    const page = await contexto.newPage();
    await page.goto("/design");

    const grupo = page.getByRole("radiogroup", { name: "Tema" });
    await expect(grupo.getByRole("radio")).toHaveCount(3);

    // Em Sistema, com o sistema no escuro, a tela está escura.
    await expect(grupo.getByRole("radio", { name: "Sistema" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(await fundoDoCorpo(page)).toBe(ESCURO);

    // Claro contraria o sistema, e ganha.
    await grupo.getByRole("radio", { name: "Claro" }).click();
    await expect.poll(() => fundoDoCorpo(page)).toBe(CLARO);
    expect(await page.evaluate(() => localStorage.getItem("hub-tema"))).toBe("claro");

    /*
      **Voltar para Sistema apaga a chave**, e é o que faz "Sistema" ser um
      estado e não um terceiro valor guardado. Guardada a palavra "sistema",
      chave ausente e chave igual a "sistema" teriam de ser tratadas igual em
      todo lugar que lê — e a primeira leitura que esquecesse viraria tema
      preso, sem ninguém saber por quê.
    */
    await grupo.getByRole("radio", { name: "Sistema" }).click();
    await expect.poll(() => fundoDoCorpo(page)).toBe(ESCURO);
    expect(await page.evaluate(() => localStorage.getItem("hub-tema"))).toBeNull();

    await contexto.close();
  });

  test("o botão da barra e a lista concordam na hora", async ({ browser }) => {
    const contexto = await browser.newContext({ colorScheme: "light" });
    const page = await contexto.newPage();
    await page.goto("/design");

    const grupo = page.getByRole("radiogroup", { name: "Tema" });
    await page.getByRole("button", { name: "Modo escuro" }).click();

    /*
      As duas telas mostram o mesmo tema, e é por isso que o estado é
      contexto e não `localStorage` lido duas vezes. Com duas leituras
      independentes, a lista ficaria em "Sistema" depois do clique no botão —
      e ver "Claro" marcado numa tela escura parece defeito do Hub, não da
      tela.
    */
    await expect(grupo.getByRole("radio", { name: "Escuro" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    await contexto.close();
  });
});

test.describe("o que só o escuro precisa", () => {
  test("a sua contribuição tem anel, e o cartão de destaque não tem contorno", async ({
    browser,
  }) => {
    const contexto = await browser.newContext({ colorScheme: "dark" });
    const page = await contexto.newPage();
    await page.goto("/design");

    /*
      As duas sombras são **sinal**, não elevação: o princípio 4 do design
      system ("plano, sem sombra") continua. No escuro `destaque` fica a
      2,3:1 de `surfacePage` e as duas superfícies de contribuição a 1,4:1 —
      separação sutil de propósito, e sutil sozinho não carrega significado.

      Medir o `box-shadow` computado, e não "parece diferente": `toBeVisible`
      passaria com as duas sombras ausentes.

      **E esperar a visibilidade antes de medir.** A primeira versão lia o
      `box-shadow` direto depois do `goto`, e recebia string vazia — de forma
      reprodutível. A causa não é o `locator`: é tempo. O `locator` resolve o
      elemento assim que ele está **anexado**, e nesta rota o HTML chega em
      fluxo, então há um instante em que o elemento existe e a folha de estilo
      ainda não foi aplicada — e aí o estilo computado de uma propriedade
      ainda não resolvida volta vazio, sem erro nenhum.

      É a mesma regra que o `CLAUDE.md` escreve para `toHaveCount(0)`, e vale
      mais largo do que ela: **espere algo positivo aparecer antes de medir.**
      O teste irmão, no claro, passava por acidente — ele já esperava
      `toBeVisible()` por outro motivo.
    */
    const destaque = page.locator(".hub-destaque").first();
    const propria = page.locator(".hub-propria").first();
    await expect(destaque).toBeVisible();
    await expect(propria).toBeVisible();

    const sombraDe = (alvo: typeof destaque) =>
      alvo.evaluate((elemento) => getComputedStyle(elemento).boxShadow);

    /*
      **O cartão de destaque não tem contorno nenhum, em tema nenhum** — PO,
      13 de dezembro de 2026: "essa borda branca nos cards de destaque não é
      necessária, deixe sem borda, use isso como padrão no sistema".

      Foram três coisas no mesmo lugar, e este teste já guardou duas: o
      filete `sun` de 2 px, que saiu em 11 de dezembro, e a borda neutra que
      entrou no lugar dele, que sai agora. O que separa o cartão da página
      passa a ser só a cor, a 2,3:1 no escuro — está na `pendencias.md`,
      para o PO olhar no ar.

      A asserção é de ausência, e por isso ela vem **depois** do
      `toBeVisible` acima: `"none"` é também o que um estilo computado antes
      da folha de estilo chegar devolveria, e o teste passaria sem medir
      nada.
    */
    await expect
      .poll(() => sombraDe(destaque), {
        message: "o cartão de destaque voltou a ter contorno no escuro",
      })
      .toBe("none");

    await expect
      .poll(() => sombraDe(propria), {
        message: "a sua contribuição perdeu o anel lavanda no escuro",
      })
      .toContain(canaisDaCor("lavender", "escuro"));

    await contexto.close();
  });

  test("no claro nenhuma das duas sombras existe", async ({ browser }) => {
    const contexto = await browser.newContext({ colorScheme: "light" });
    const page = await contexto.newPage();
    await page.goto("/design");

    /*
      Primeiro espera algo positivo: `.hub-destaque` **visível** na tela.

      São duas razões, e as duas já mordem. A asserção de ausência abaixo é
      satisfeita pelo nada, que é o estado inicial de qualquer página. E
      estilo computado lido antes da folha de estilo chegar volta vazio — e
      vazio não é `"none"`, então o teste reprovaria por tempo em vez de por
      defeito.
    */
    await expect(page.locator(".hub-destaque").first()).toBeVisible();
    await expect(page.locator(".hub-propria").first()).toBeVisible();

    /*
      No claro a lista é a mesma de sempre. No escuro, desde 13 de dezembro
      de 2026, `.hub-destaque` também não tem sombra — e quem guarda isso é
      o teste acima, no tema certo.
    */
    for (const classe of [".hub-destaque", ".hub-propria"]) {
      const sombra = await page
        .locator(classe)
        .first()
        .evaluate((elemento) => getComputedStyle(elemento).boxShadow);
      expect(sombra, `${classe} ganhou sombra no claro, e o princípio 4 proíbe`).toBe("none");
    }

    await contexto.close();
  });

  test("as imagens não brilham no escuro", async ({ browser }) => {
    const contexto = await browser.newContext({ colorScheme: "dark" });
    const page = await contexto.newPage();
    await page.goto("/design");

    const imagem = page.locator("main img").first();
    await expect(imagem).toBeVisible();

    /*
      `expect.poll` e não uma leitura só: estilo computado lido antes de a
      folha de estilo chegar volta **vazio**, e vazio não é `"none"`. Com uma
      leitura única este teste reprovava de forma reprodutível, dizendo
      "esperava brightness(0.9), recebeu ''" — uma mensagem que manda procurar
      a regra de CSS, que estava certa o tempo todo.
    */
    await expect
      .poll(() => imagem.evaluate((elemento) => getComputedStyle(elemento).filter), {
        message: "a foto chega com o brilho do claro e vira a coisa mais luminosa da tela",
      })
      .toBe("brightness(0.9)");

    await contexto.close();
  });
});
