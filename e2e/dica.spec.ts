import { expect, test, type Page } from "@playwright/test";

/**
 * **A Dica, medida nos quatro caminhos de entrada.**
 *
 * Nada aqui existe em teste de unidade: o atraso de 400 ms, o `:focus-visible`,
 * o mouse podendo entrar no balão, o balão parando a 8 px da borda da tela e o
 * fechar ao rolar são todos comportamento de navegador.
 *
 * A galeria é o alvo porque ela tem os dois gatilhos lado a lado — um botão de
 * ação com dica e um ⓘ — e não precisa de conta.
 */

const balao = (page: Page) => page.locator("#hub-dica");

/** Visível de verdade: o balão existe sempre, e o que muda é a marca. */
const estaVisivel = async (page: Page) =>
  (await balao(page).getAttribute("data-visivel")) === "sim" &&
  (await balao(page)
    .isVisible()
    .catch(() => false));

test.describe("abrir e fechar", () => {
  test("o mouse parado abre, e sair fecha", async ({ page }) => {
    await page.goto("/design");

    const alvo = page.getByRole("button", { name: "Com dica" });
    await expect(alvo).toBeVisible();
    expect(await estaVisivel(page), "a dica já estava aberta sem ninguém pedir").toBe(false);

    await alvo.hover();
    /*
      `expect.poll` e não uma leitura só: são 400 ms de espera por desenho, e
      numa máquina ocupada podem ser mais. O que esta asserção prova é que ela
      **abre**, não quando.
    */
    await expect
      .poll(() => estaVisivel(page), { message: "o mouse parado não abriu a dica" })
      .toBe(true);
    await expect(balao(page)).toContainText("Uma estrela por contribuição");

    // Sair fecha — com 150 ms de atraso, então `poll` de novo.
    await page.mouse.move(5, 5);
    await expect.poll(() => estaVisivel(page)).toBe(false);
  });

  test("o mouse pode entrar na dica sem ela fechar", async ({ page }) => {
    await page.goto("/design");

    const alvo = page.getByRole("button", { name: "Com dica" });
    await alvo.hover();
    await expect.poll(() => estaVisivel(page)).toBe(true);

    /*
      É requisito explícito da WCAG 1.4.13 ("hoverable"), e é o que permite ler
      uma dica comprida sem ela desaparecer debaixo do cursor. O caminho do
      mouse passa pelo meio do balão.
    */
    const caixa = await balao(page).boundingBox();
    expect(caixa, "o balão não tem caixa: ele não foi posicionado").not.toBeNull();
    await page.mouse.move(caixa!.x + caixa!.width / 2, caixa!.y + caixa!.height / 2);

    // Meio segundo depois ela continua lá: o atraso de fechar é 150 ms.
    await page.waitForTimeout(500);
    expect(await estaVisivel(page), "entrar no balão fechou a dica").toBe(true);
  });

  test("chegar com Tab abre na hora, e Esc fecha", async ({ page }) => {
    await page.goto("/design");

    const alvo = page.getByRole("button", { name: "Com dica" });
    await expect(alvo).toBeVisible();

    /*
      **Tab de verdade, e não `focus()`.**

      `:focus-visible` depende da *modalidade* do foco, não do foco: no
      Chromium, `elemento.focus()` por código **não** o ativa. A primeira
      versão chamava `focus()` e reprovava dizendo "o foco não abriu a dica" —
      e o foco tinha chegado, só não do jeito que conta.

      A segunda versão focava "o focável anterior" e dava um Tab. Ela caiu num
      `<textarea>`: a minha lista de focáveis era `button, a[href], input`, e a
      ordem de tabulação de verdade inclui `textarea`, `select` e qualquer
      coisa com `tabindex`. Manter essa lista correta é manter uma segunda
      definição de ordem de tabulação, e ela ia divergir.

      Esta versão não precisa saber a ordem: foca o alvo por código, **sai**
      com Shift+Tab e **volta** com Tab. O retorno é por teclado, que é o que
      o `:focus-visible` exige, e quem decide para onde ir é o navegador.
    */
    await alvo.evaluate((elemento: HTMLElement) => elemento.focus());
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");

    /*
      Com teclado não há atraso — quem chegou com Tab pediu para estar ali. E
      só com `:focus-visible`: clicar num botão também dá foco, e abrir a dica
      no clique explicaria algo que a pessoa acabou de fazer.
    */
    await expect.poll(() => estaVisivel(page), { message: "Tab não abriu a dica" }).toBe(true);

    await page.keyboard.press("Escape");
    expect(await estaVisivel(page), "Esc não fechou").toBe(false);
  });

  test("rolar a tela fecha", async ({ page }) => {
    await page.goto("/design");

    const alvo = page.getByRole("button", { name: "Com dica" });
    await alvo.hover();
    await expect.poll(() => estaVisivel(page)).toBe(true);

    await page.mouse.wheel(0, 300);
    await expect.poll(() => estaVisivel(page), { message: "rolar não fechou" }).toBe(false);
  });
});

test.describe("o ⓘ", () => {
  /*
    **Num contexto com toque, e não com o mouse.**

    O ⓘ existe porque no celular não há "passar o mouse", e toque longo não é
    descoberto por quase ninguém. Medir com `click()` não mede isso: o
    Playwright passa o mouse sobre o alvo antes de clicar, e isso **já abre a
    dica** — então o clique seguinte a fecha, porque o ⓘ é um alternador. A
    primeira versão reprovou exatamente assim, dizendo "o ⓘ não abriu" quando
    o que tinha acontecido era abrir e fechar.

    É o único lugar da suíte com `hasTouch`, e não é layout de celular: é o
    gesto. O layout continua sendo só de computador até a F21.
  */
  test("abre com um toque e fecha com outro", async ({ browser }) => {
    const contexto = await browser.newContext({ hasTouch: true });
    const page = await contexto.newPage();
    await page.goto("/design");

    const info = page.getByRole("button", { name: "Sobre o limite" });
    await expect(info).toBeVisible();

    await info.tap();
    await expect.poll(() => estaVisivel(page), { message: "o toque no ⓘ não abriu" }).toBe(true);
    await expect(balao(page)).toContainText("240 caracteres");

    await info.tap();
    await expect
      .poll(() => estaVisivel(page), { message: "o segundo toque não fechou" })
      .toBe(false);

    await contexto.close();
  });

  test("em botão de ação, o toque simples executa e não abre", async ({ browser }) => {
    const contexto = await browser.newContext({ hasTouch: true });
    const page = await contexto.newPage();
    await page.goto("/design");

    /*
      O toque simples tem de **executar a ação**. Se ele abrisse a dica, todo
      botão do Hub ganharia uma explicação no caminho de usá-lo — e é por isso
      que a dica em botão de ação só vem com toque longo, e por isso que ela
      nunca guarda informação essencial.
    */
    const alvo = page.getByRole("button", { name: "Com dica" });
    await expect(alvo).toBeVisible();

    await alvo.tap();
    await page.waitForTimeout(700);
    expect(await estaVisivel(page), "o toque simples abriu a dica").toBe(false);

    await contexto.close();
  });

  test("tem alvo de pelo menos 44 px, mesmo com 22 de desenho", async ({ page }) => {
    await page.goto("/design");

    const info = page.getByRole("button", { name: "Sobre o limite" });
    await expect(info).toBeVisible();

    /*
      O desenho é de 22 px e a área vem do `after:-inset-3`, que é
      pseudo-elemento — então a caixa do botão **não** a inclui. A medida tem
      de ser do que recebe o clique, e é por isso que a conta usa o `inset`
      declarado em vez da caixa: 22 + 12 + 12 = 46.
    */
    const area = await info.evaluate((elemento) => {
      const estilo = getComputedStyle(elemento, "::after");
      const caixa = elemento.getBoundingClientRect();
      // `inset` negativo vem como string: "-12px".
      const folga = Math.abs(Number.parseFloat(estilo.top || "0"));
      return { largura: caixa.width + folga * 2, altura: caixa.height + folga * 2 };
    });

    expect(area.largura).toBeGreaterThanOrEqual(44);
    expect(area.altura).toBeGreaterThanOrEqual(44);
  });
});

test.describe("uma só, e dentro da tela", () => {
  test("passar de um gatilho para outro troca o conteúdo, sem dois balões", async ({ page }) => {
    await page.goto("/design");

    await page.getByRole("button", { name: "Com dica" }).hover();
    await expect.poll(() => estaVisivel(page)).toBe(true);

    await page.getByRole("button", { name: "Sobre o limite" }).hover();
    /*
      Espera algo **positivo** — o texto novo — antes de contar balões. A
      asserção de contagem é satisfeita pelo nada, e nada é o estado de
      qualquer página que ainda não terminou de responder.
    */
    await expect(balao(page)).toContainText("240 caracteres");
    await expect(page.locator("#hub-dica")).toHaveCount(1);
  });

  test("perto da borda, o balão para a 8 px dela", async ({ page }) => {
    await page.goto("/design");

    /*
      O alvo é empurrado para o canto direito com `position: fixed`: é a única
      forma de garantir que ele fique na borda em qualquer largura de tela, e
      a medida é sobre o limite, não sobre onde a galeria desenha as coisas.
    */
    await page.evaluate(() => {
      const alvo = [...document.querySelectorAll<HTMLElement>("[data-dica]")].find((e) =>
        e.textContent?.includes("Com dica"),
      );
      if (!alvo) throw new Error("gatilho não encontrado");
      alvo.style.position = "fixed";
      alvo.style.right = "0px";
      alvo.style.top = "200px";
      alvo.style.zIndex = "50";
    });

    await page.getByRole("button", { name: "Com dica" }).hover();
    await expect.poll(() => estaVisivel(page)).toBe(true);

    const { caixa, largura } = await page.evaluate(() => ({
      caixa: document.getElementById("hub-dica")!.getBoundingClientRect(),
      largura: window.innerWidth,
    }));

    expect(caixa.left, "o balão passou da margem esquerda").toBeGreaterThanOrEqual(7.5);
    expect(caixa.right, "o balão saiu pela direita").toBeLessThanOrEqual(largura - 7.5);
  });
});

test("o alvo só aponta para a dica enquanto ela está aberta", async ({ page }) => {
  await page.goto("/design");

  const alvo = page.getByRole("button", { name: "Com dica" });
  await expect(alvo).toBeVisible();

  /*
    Fixo, o `aria-describedby` faria o leitor de tela anunciar a dica em todo
    foco, e o controle passaria a ter duas frases em vez de um nome. A WCAG
    1.4.13 pede que o conteúdo seja alcançável, não que seja lido sempre.
  */
  await expect(alvo).not.toHaveAttribute("aria-describedby", /.+/);

  await alvo.hover();
  await expect.poll(() => estaVisivel(page)).toBe(true);
  await expect(alvo).toHaveAttribute("aria-describedby", "hub-dica");

  await page.keyboard.press("Escape");
  await expect(alvo).not.toHaveAttribute("aria-describedby", /.+/);
});
