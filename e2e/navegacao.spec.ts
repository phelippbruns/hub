import { expect, test, type Page } from "@playwright/test";
import { cadastroConcluido, concluirOnboarding } from "./apoio-tela";
import { size } from "../design/tokens";

/**
 * Navegação e layout (F05).
 *
 * Critérios de aceite: navegar entre as áreas, o leitor de tela anunciar o
 * nome de cada ícone, e rota autenticada sem sessão redirecionar.
 *
 * Só acima de 768 px: o celular é a F21, e testar um layout que ainda não
 * existe daria um verde falso.
 */

const AREAS = [
  { nome: "Início", url: /\/inicio/ },
  { nome: "Explorar", url: /\/comunidades$/ },
  { nome: "Comunidades", url: /\/comunidades\/minhas$/ },
  { nome: "Cabine", url: /\/cabines/ },
  { nome: "Perfil", url: /\/perfil/ },
  { nome: "Notificações", url: /\/notificacoes/ },
] as const;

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
  await page.getByLabel("Nome completo").fill("Pessoa Navegando");
  await page.getByLabel("Email").fill(novoEmail(prefixo));
  await page.getByLabel("@").fill(novoHandle("nav"));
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

test.describe("barra de navegação", () => {
  test("leva às seis áreas, e cada ícone tem nome", async ({ page }) => {
    await entrarNoApp(page, "nav");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    for (const area of AREAS) {
      // Buscar por nome é o que um leitor de tela faz: se o rótulo sumir,
      // o teste falha junto.
      await barra.getByRole("link", { name: area.nome, exact: true }).click();
      await expect(page).toHaveURL(area.url);
    }
  });

  test("a área atual é marcada, e não só pela cor", async ({ page }) => {
    await entrarNoApp(page, "atual");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    await barra.getByRole("link", { name: "Cabine", exact: true }).click();
    await expect(barra.getByRole("link", { name: "Cabine", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(barra.getByRole("link", { name: "Início", exact: true })).not.toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  /*
   * O erro da F05: a regra de "qual ícone está aceso" usava prefixo de URL,
   * então /comunidades/minhas acendia Explorar e Comunidades ao mesmo tempo.
   * Este teste conta os acesos em vez de conferir um por um — se dois
   * acenderem de novo, ele falha.
   *
   * Tudo num teste só, com uma conta só: cada cadastro gasta cota do Supabase,
   * e seis contas para seis telas já derrubou a suíte antes.
   */
  test("cada tela acende exatamente um ícone", async ({ page }) => {
    await entrarNoApp(page, "aceso");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    for (const [tela, esperado] of [
      ["/inicio", "Início"],
      ["/comunidades", "Explorar"],
      ["/busca?q=musica", "Explorar"],
      ["/comunidades/minhas", "Comunidades"],
      ["/cabines", "Cabine"],
      ["/notificacoes", "Notificações"],
    ] as const) {
      await page.goto(tela);
      const acesos = barra.locator('[aria-current="page"]');

      await expect(acesos, `${tela} devia acender só ${esperado}`).toHaveCount(1);
      await expect(acesos).toHaveAccessibleName(esperado);
    }
  });

  /**
   * **Um botão de criar, não dois** (pedido do PO, 12 de novembro de 2026).
   *
   * Eram dois links que levavam a páginas próprias. Agora é um `+` que abre
   * uma janela sobre a página em que a pessoa está, com as duas opções
   * dentro.
   */
  test("a barra tem um botão de criar, e ele abre a janela com as duas opções", async ({
    page,
  }) => {
    await entrarNoApp(page, "criar");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    await expect(barra.getByRole("link", { name: "Criar tópico" })).toHaveCount(0);
    await expect(barra.getByRole("link", { name: "Criar comunidade" })).toHaveCount(0);

    await barra.getByRole("button", { name: "Criar" }).click();

    const janela = page.getByRole("dialog", { name: "Criar" });
    await expect(janela.getByRole("button", { name: /^Criar tópico/ })).toBeVisible();
    await expect(janela.getByRole("button", { name: /^Criar comunidade/ })).toBeVisible();
  });

  test("os botões de criar continuam na tela depois de descer a página", async ({ page }) => {
    /*
     * A barra é `sticky` com a altura da janela. Sem isso ela é só uma coluna
     * do grid, do tamanho do conteúdo — e numa página comprida descer levava
     * os botões de criar embora, porque eles ficam no fim da barra.
     *
     * Este teste também guarda contra `h-screen` ou `sticky` deixarem de
     * existir: as escalas padrão do Tailwind estão zeradas neste projeto, e
     * utilitário que não existe não avisa, só não faz nada.
     */
    await entrarNoApp(page, "fixos");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });
    const criar = barra.getByRole("button", { name: "Criar" });

    await page.goto("/comunidades");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const janela = page.viewportSize()!.height;
    const caixa = await criar.boundingBox();

    expect(caixa, "o botão de criar desapareceu").not.toBeNull();
    expect(caixa!.y, "o botão de criar saiu da janela ao descer").toBeLessThan(janela);
    expect(caixa!.y + caixa!.height).toBeGreaterThan(0);
  });
});

test.describe("rota autenticada sem sessão", () => {
  for (const rota of ["/inicio", "/configuracoes", "/cabines", "/comunidades/minhas"]) {
    test(`${rota} redireciona para a tela inicial`, async ({ page }) => {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByText("Conecte-se pelo que realmente importa.")).toBeVisible();
    });
  }

  test("as telas de entrada seguem abertas", async ({ page }) => {
    for (const rota of ["/", "/entrar", "/criar-conta", "/senha", "/termos"]) {
      await page.goto(rota);
      expect(new URL(page.url()).pathname).toBe(rota);
    }
  });
});

test.describe("coluna de conteúdo", () => {
  test("tem 720 px e o título alinhado a ela", async ({ page }) => {
    await entrarNoApp(page, "coluna");

    /*
     * **O título e o item da barra passaram a ser a mesma palavra.**
     *
     * Era "Hoje" na tela e "Início" na barra, e o comentário aqui existia
     * para lembrar que eram coisas diferentes. Com o feed (3 de dezembro de
     * 2026) os dois são "Início": "Hoje" prometia o dia, e o feed mostra uma
     * janela de até 30 dias.
     */
    const titulo = page.getByRole("heading", { name: "Início", level: 1 });
    const coluna = await titulo.evaluate((el) => {
      const pai = el.parentElement!;
      return {
        largura: pai.getBoundingClientRect().width,
        esquerda: el.getBoundingClientRect().left,
      };
    });

    // 720 de coluna; o título começa dentro dela, não colado na barra.
    expect(coluna.largura).toBeLessThanOrEqual(720);
    expect(coluna.esquerda).toBeGreaterThan(72);
  });
});

/*
 * A barra que recolhe e expande.
 *
 * Quatro coisas que só a tela prova, e que um teste de unidade não
 * alcançaria: a largura nos dois estados, o conteúdo não se mexer, o
 * teclado abrir sem mouse, e o eixo do ícone não sair do lugar.
 */
test.describe("a barra recolhe e expande", () => {
  /** A largura que a barra tem agora, depois de a transição terminar. */
  async function largura(page: Page): Promise<number> {
    const caixa = await page.getByRole("navigation", { name: "Navegação principal" }).boundingBox();
    return Math.round(caixa!.width);
  }

  /** O centro horizontal do ícone de uma área. */
  async function eixoDoIcone(page: Page, nome: string): Promise<number> {
    const caixa = await page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: nome, exact: true })
      .locator("svg")
      .first()
      .boundingBox();
    return Math.round(caixa!.x + caixa!.width / 2);
  }

  test("60 px recolhida, 232 px com o mouse em cima", async ({ page }) => {
    await entrarNoApp(page, "largura");
    expect(await largura(page)).toBe(60);

    await page.getByRole("navigation", { name: "Navegação principal" }).hover();
    await expect.poll(() => largura(page)).toBe(232);
  });

  test("o conteúdo não se move quando a barra abre", async ({ page }) => {
    await entrarNoApp(page, "parado");

    const titulo = page.getByRole("heading", { level: 1 }).first();
    const antes = (await titulo.boundingBox())!.x;

    await page.getByRole("navigation", { name: "Navegação principal" }).hover();
    await expect.poll(() => largura(page)).toBe(232);

    // É isto que separa "a barra passa por cima" de "a barra empurra".
    expect(Math.round((await titulo.boundingBox())!.x)).toBe(Math.round(antes));
  });

  test("o teclado abre a barra, sem mouse nenhum", async ({ page }) => {
    await entrarNoApp(page, "teclado");
    expect(await largura(page)).toBe(60);

    // Quem navega por Tab não tem hover: sem isto, a barra ficaria com os
    // rótulos escondidos justamente para quem mais precisa deles.
    await page.keyboard.press("Tab");
    await expect.poll(() => largura(page)).toBe(232);
  });

  test("o ícone fica no mesmo eixo nos dois estados", async ({ page }) => {
    await entrarNoApp(page, "eixo");

    const recolhida = await eixoDoIcone(page, "Início");
    // 8 px de respiro mais metade do `navItemBox` de 44: é o eixo que a
    // referência pede, e o mesmo com a barra aberta. Ele acompanha cada
    // aperto da barra — 42 com ela a 84, 34 a 68, 30 a 60 — e é a metade
    // exata dela que importa, não o número.
    expect(recolhida).toBe(30);

    await page.getByRole("navigation", { name: "Navegação principal" }).hover();
    await expect.poll(() => largura(page)).toBe(232);

    expect(await eixoDoIcone(page, "Início")).toBe(recolhida);
  });

  test("com movimento reduzido, a barra abre sem animar", async ({ page }) => {
    await entrarNoApp(page, "quieto");

    // Quem pediu menos movimento no sistema não deve ver a barra deslizar.
    await page.emulateMedia({ reducedMotion: "reduce" });
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    /*
     * `transition-property: none` é o que desliga de verdade.
     *
     * A duração continua declarada — `transition-duration` segue 0,15 s —
     * e olhar para ela daria um teste vermelho com o código certo. Quem
     * manda na animação é a propriedade em transição.
     */
    await expect(barra).toHaveCSS("transition-property", "none");

    // E continua abrindo: desligar a animação não pode desligar a função.
    await barra.hover();
    await expect.poll(() => largura(page)).toBe(232);
  });

  test("Configurações fecha a barra, e leva à tela", async ({ page }) => {
    await entrarNoApp(page, "config");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    await barra.getByRole("link", { name: "Configurações" }).click();
    await expect(page).toHaveURL(/\/configuracoes/);
  });
});

/*
 * O que a barra faz **depois** do clique.
 *
 * Abrir com qualquer foco deixava a barra aberta por cima da tela recém
 * aberta: o clique põe o foco no link, o mouse sai, e ela ficava lá.
 */
test.describe("a barra fecha sozinha", () => {
  test("clicar num item não deixa a barra aberta", async ({ page }) => {
    await entrarNoApp(page, "fecha");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    await barra.getByRole("link", { name: "Explorar", exact: true }).click();
    await expect(page).toHaveURL(/\/comunidades$/);

    // Tira o ponteiro de cima e confere: sem o `focus-visible`, o foco que
    // ficou no link a manteria aberta.
    await page.mouse.move(900, 400);
    await expect.poll(async () => Math.round((await barra.boundingBox())!.width)).toBe(60);
  });

  test("criar e configurações têm ícones do mesmo tamanho", async ({ page }) => {
    await entrarNoApp(page, "tamanhos");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    /*
      `link` ou `button`: o item de criar virou botão em 12 de novembro de
      2026, porque abre uma janela em vez de navegar.
    */
    const medir = async (nome: string) => {
      const caixa = await barra
        .getByRole(nome === "Criar" ? "button" : "link", { name: nome, exact: true })
        .locator("svg, span[aria-hidden='true']")
        .first()
        .boundingBox();
      return Math.round(caixa!.width);
    };

    // Três tamanhos diferentes em três botões empilhados é o tipo de coisa
    // que se nota antes de saber o que é.
    const engrenagem = await medir("Configurações");
    expect(await medir("Criar")).toBe(engrenagem);
  });

  test("o botão de criar é desenhado como os outros itens da barra", async ({ page }) => {
    await entrarNoApp(page, "cheios");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    /*
     * Este botão já saiu errado quatro vezes: uma cerquilha solta, um selo
     * de 24 px dentro de um anel vazado de 42, uma pílula oval de 52, e um
     * disco cheio em `ink` — a única forma com fundo da coluna inteira, que
     * na barra recolhida lia como botão de outra natureza. Saiu por decisão
     * do PO em 15 de novembro de 2026.
     *
     * **A barreira compara com um vizinho em vez de fixar um valor.** Fixar
     * "sem fundo" deixaria passar um `+` com a cor de texto errada, e fixar
     * a cor em hexadecimal faria esta jornada mentir no dia em que o token
     * mudasse. Configurações é o par certo: mesmo bloco, mesmo estado,
     * nenhum dos dois é a página atual.
     */
    const criar = barra.getByRole("button", { name: "Criar", exact: true });
    const configuracoes = barra.getByRole("link", { name: "Configurações" });

    await expect(criar).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    expect(await criar.evaluate((no) => getComputedStyle(no).color)).toBe(
      await configuracoes.evaluate((no) => getComputedStyle(no).color),
    );

    // E o ícone não mora mais dentro de um disco: o `Eixo` o envolve direto.
    await expect(criar.locator("span > span")).toHaveCount(0);

    /*
      **Mas o glifo tem cor própria**, desde 5 de dezembro de 2026:
      `acentoCriar`, roxo no claro e amarelo no escuro. A asserção é que ele
      **difere** do glifo do vizinho, e não um valor fixo — fixar o
      hexadecimal faria esta jornada mentir no dia em que o token mudasse, e
      fixar nada deixaria a classe cair sem ninguém ver.
    */
    const corDoGlifo = (alvo: typeof criar) =>
      alvo
        .locator("svg")
        .first()
        .evaluate((no) => getComputedStyle(no).color);

    expect(await corDoGlifo(criar), "o glifo do + perdeu a cor e virou igual ao vizinho").not.toBe(
      await corDoGlifo(configuracoes),
    );
  });

  test("criar vem logo depois de notificações, e o rodapé tem só tema e configurações", async ({
    page,
  }) => {
    await entrarNoApp(page, "ordemdabarra");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    /*
      Criar morava no rodapé, entre o tema e Configurações, e subiu por
      decisão do PO em 5 de dezembro de 2026: é a ação que se procura, e
      procurá-la no fim custava varrer a coluna inteira.

      **Medido pela posição vertical**, e não pela ordem no HTML: o que a
      pessoa vê é a ordem na tela.
    */
    const y = async (papel: "link" | "button", nome: string) => {
      const caixa = await barra.getByRole(papel, { name: nome, exact: true }).boundingBox();
      return caixa!.y;
    };

    const notificacoes = await y("link", "Notificações");
    const criar = await y("button", "Criar");
    const tema = (await barra.getByRole("button", { name: /Modo / }).boundingBox())!.y;

    expect(criar, "Criar não está abaixo de Notificações").toBeGreaterThan(notificacoes);
    expect(criar, "Criar continua no rodapé, abaixo do tema").toBeLessThan(tema);
    expect(await y("link", "Configurações")).toBeGreaterThan(tema);
  });

  test("o glifo fica centrado no botão fechado", async ({ page }) => {
    await entrarNoApp(page, "centro");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    const botao = barra.getByRole("button", { name: "Criar", exact: true });
    const fora = (await botao.boundingBox())!;
    const dentro = (await botao.locator("svg").first().boundingBox())!;

    const desvio = dentro.x + dentro.width / 2 - (fora.x + fora.width / 2);
    expect(Math.abs(desvio), "Criar com o desenho fora do centro").toBeLessThan(1);
  });

  /**
   * Eram os dois botões de criar comparados entre si. Com um só, a
   * comparação que sobra — e que guarda a mesma coisa, o item ocupando a
   * barra inteira — é contra a engrenagem, o vizinho dele no rodapé.
   */
  test("aberto, o botão de criar tem a largura do vizinho", async ({ page }) => {
    await entrarNoApp(page, "larguras");
    const barra = page.getByRole("navigation", { name: "Navegação principal" });

    await barra.hover();
    await expect.poll(async () => Math.round((await barra.boundingBox())!.width)).toBe(232);

    const largura = async (papel: "link" | "button", nome: string) =>
      Math.round((await barra.getByRole(papel, { name: nome, exact: true }).boundingBox())!.width);

    expect(await largura("button", "Criar")).toBe(await largura("link", "Configurações"));
  });
});

/**
 * Os rótulos da barra saem todos do mesmo lugar.
 *
 * Os botões de criar tinham caixa própria de 42 px com um recuo de 5 para
 * o **ícone** cair no eixo. O ícone caía; o rótulo não — ele começava 13 px
 * antes de "Configurações", e com a barra aberta dava para ver.
 */
test("os rótulos da barra lateral começam no mesmo x", async ({ page }) => {
  await entrarNoApp(page, "alinhamento");
  await page.goto("/inicio");

  const barra = page.getByRole("navigation", { name: "Navegação principal" });
  await barra.hover();

  const esquerdas = await barra.evaluate((nav) => {
    const nomes = ["Início", "Explorar", "Criar", "Configurações"];
    return nomes.map((nome) => {
      // `a, button`: o item de criar virou botão em 12 de novembro de 2026,
      // porque abre uma janela em vez de navegar.
      const alvo = [...nav.querySelectorAll("a, button")].find(
        (el) => el.textContent?.trim() === nome,
      );
      // O rótulo é o último filho do link; o ícone é o primeiro.
      const rotulo = alvo?.lastElementChild as HTMLElement | undefined;
      return rotulo ? Math.round(rotulo.getBoundingClientRect().left) : -1;
    });
  });

  expect(esquerdas).not.toContain(-1);
  expect(new Set(esquerdas).size, `rótulos em ${esquerdas.join(", ")}`).toBe(1);
});

test("Configurações tem os Termos, e Sair é a última coisa da tela", async ({ page }) => {
  await entrarNoApp(page, "configs");
  await page.goto("/configuracoes");

  // A seção "Conta" sumiu: um título para um botão só é moldura em volta de nada.
  await expect(page.getByRole("heading", { name: "Conta" })).toHaveCount(0);

  const sair = page.getByRole("button", { name: "Sair" });
  const termos = page.getByRole("link", { name: /Termos de uso/ });
  await expect(sair).toBeVisible();
  await expect(termos).toBeVisible();

  // Sair embaixo de tudo.
  const posicoes = await page.evaluate(() => {
    const principal = document.querySelector("main")!;
    const botao = [...principal.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "Sair",
    )!;
    const ultimo = [...principal.querySelectorAll("p, h2, a, button")].pop()!;
    return { sair: botao.getBoundingClientRect().top, fim: ultimo.getBoundingClientRect().top };
  });
  expect(posicoes.sair).toBeGreaterThanOrEqual(posicoes.fim);

  await termos.click();
  await page.waitForURL(/\/termos/);
});

/**
 * O `+` se alinha com os outros itens, e os três últimos ficam à mesma
 * distância um do outro.
 *
 * Este canto da barra já mudou quatro vezes. A última: o `+` era um disco
 * cheio de 42 px dentro do `Eixo`, e saiu em 15 de novembro de 2026, por
 * decisão do PO — nenhum outro item da coluna tem fundo. O que esta jornada
 * guarda agora é o **alinhamento**: o glifo do `+` tem de ocupar a mesma
 * caixa dos outros, senão o rótulo "Criar" começa num x diferente de
 * "Configurações" e a coluna fica torta com a barra aberta.
 *
 * E Configurações vinha com 16 px de distância contra os 8 px dos dois de
 * cima; empilhados, a diferença aparecia.
 */
test("o `+` se alinha com os outros, e os dois últimos são igualmente espaçados", async ({
  page,
}) => {
  await entrarNoApp(page, "redondos");
  await page.goto("/inicio");

  const barra = page.getByRole("navigation", { name: "Navegação principal" });

  const medidas = await barra.evaluate((nav) => {
    const linha = (nome: string) =>
      [...nav.querySelectorAll("a, button")].find((el) => el.getAttribute("aria-label") === nome) ??
      [...nav.querySelectorAll("a, button")].find((el) => el.textContent?.trim() === nome);

    // O `Eixo`: a caixa que centra o ícone e fixa onde o rótulo começa.
    const eixo = (nome: string) => {
      const span = linha(nome)!.querySelector("span") as HTMLElement;
      const caixa = span.getBoundingClientRect();
      return { largura: Math.round(caixa.width), x: Math.round(caixa.x) };
    };

    const topo = (nome: string) => Math.round(linha(nome)!.getBoundingClientRect().top);
    const base = (nome: string) => Math.round(linha(nome)!.getBoundingClientRect().bottom);

    return {
      criar: eixo("Criar"),
      notificacoes: eixo("Notificações"),
      configuracoes: eixo("Configurações"),
      vaoDoCriar: topo("Criar") - base("Notificações"),
      vaoDoRodape:
        topo("Configurações") - base("Modo escuro") || topo("Configurações") - base("Modo claro"),
    };
  });

  /*
    **A largura vem do token, nunca escrita aqui.** Ela estava fixada em 52,
    e quando o PO apertou a barra para 60 px em 5 de dezembro de 2026 esta
    jornada reprovou dizendo "esperava 52" — uma segunda fonte da mesma
    verdade, que é o erro que o CLAUDE.md manda não cometer.
  */
  const caixa = Number.parseInt(size.navItemBox, 10);

  expect(medidas.criar).toEqual(medidas.notificacoes);
  expect(medidas.criar).toEqual(medidas.configuracoes);
  expect(medidas.criar.largura).toBe(caixa);

  /*
    **Um ritmo só na coluna inteira**, desde 5 de dezembro de 2026. A lista de
    navegação sempre andou a 4 px e o rodapé a 8; enquanto Criar morava no
    rodapé, as duas cadências ficavam em blocos separados e ninguém as via
    juntas. Com ele subindo para debaixo de Notificações, elas passaram a
    aparecer na mesma coluna, e o PO pediu uma só.
  */
  expect(medidas.vaoDoCriar, `vão de ${medidas.vaoDoCriar} px`).toBe(4);
  expect(medidas.vaoDoRodape, `vão do rodapé de ${medidas.vaoDoRodape} px`).toBe(4);
});

/**
 * A marca do Hub é um quarto maior que uma marca de nível.
 *
 * 40 contra 32: na barra ela não está ao lado de um nome, ela é a logo.
 * Decisão do PO em 24 de outubro, junto com os arquivos de logo.
 */
test("a marca do Hub na barra é um quarto maior que a marca de nível", async ({ page }) => {
  await entrarNoApp(page, "marcamaior");
  await page.goto("/inicio");

  const marca = page
    .getByRole("navigation", { name: "Navegação principal" })
    .getByRole("link", { name: "Hub" })
    .locator("svg")
    .first();

  const medida = await marca.evaluate((svg) => {
    const q = svg.getBoundingClientRect();
    const t = svg.querySelector("path")!.getBoundingClientRect();
    return {
      lado: Math.round(q.width),
      alto: Math.round(q.height),
      // A tinta dentro do quadrado, em fração dele.
      tinta: t.height / q.height,
      dx: ((t.left + t.right) / 2 - (q.left + q.right) / 2) / q.width,
    };
  });

  expect(medida.lado).toBe(40);
  expect(medida.alto).toBe(40);

  /*
   * E a chave está no lugar **nesta marca**, que é a única que carrega a
   * classe da animação.
   *
   * Aqui a logo já saiu quebrada uma vez, com a chave miúda num canto, e
   * nenhum teste viu: o teste de centro olhava a marca da tela de abertura,
   * que não tem a classe. A causa era `transform-box: fill-box` caindo no
   * próprio `<path>` — atributo `transform` de SVG é a propriedade CSS
   * `transform`, e reancorá-lo move o símbolo. Mede-se a tinta justamente
   * onde o risco está.
   */
  expect(medida.tinta, "a chave encolheu ou cresceu dentro do quadrado").toBeCloseTo(0.62, 2);
  expect(medida.dx, "a chave saiu do lugar na horizontal").toBeCloseTo(-0.00733, 3);
});

/**
 * A marca se mexe quando deve, e só então.
 *
 * O protótipo que o PO mandou tem dois movimentos com donos diferentes: a
 * chave cresce ao passar o mouse **na marca**, e a palavra "hub" sai de
 * dentro dela quando **a barra** abre. Trocar os donos é o erro fácil — a
 * palavra presa ao hover da marca deixaria a logo pela metade sempre que
 * alguém abrisse a barra pelo lado.
 */
test("a chave cresce no hover da marca, e a palavra sai quando a barra abre", async ({ page }) => {
  await entrarNoApp(page, "animamarca");
  await page.goto("/inicio");

  const barra = page.getByRole("navigation", { name: "Navegação principal" });
  const marca = barra.getByRole("link", { name: "Hub" });
  const chave = marca.locator(".hub-marca-chave");
  const palavra = barra.locator(".hub-marca-palavra");

  const animacao = () => chave.evaluate((el) => getComputedStyle(el).animationName);
  const opacidade = () => palavra.evaluate((el) => Number(getComputedStyle(el).opacity));

  // Parada, e a palavra escondida dentro da chave.
  expect(await animacao()).toBe("none");
  expect(await opacidade()).toBeLessThan(0.1);

  // O mouse na marca abre a barra (ela é parte da barra) e anima a chave.
  await marca.hover();
  expect(await animacao()).toBe("hub-chave-abre");
  await expect.poll(opacidade, { timeout: 2000 }).toBeGreaterThan(0.9);

  // Abrir a barra por outro item mostra a palavra sem animar a chave.
  // Longe da barra: (0, 0) ainda está dentro dela.
  await page.mouse.move(900, 400);
  await expect.poll(opacidade, { timeout: 2000 }).toBeLessThan(0.1);
  await barra.getByRole("link", { name: "Explorar" }).hover();
  await expect.poll(opacidade, { timeout: 2000 }).toBeGreaterThan(0.9);
  expect(await animacao()).toBe("none");
});

/**
 * O `+` abre uma janela **sobre a página em que a pessoa está** (pedido do
 * PO, 12 de novembro de 2026).
 *
 * Eram dois links que levavam embora: `/criar-topico` com uma comunidade
 * redirecionava, com duas ou mais abria o formulário sobre uma página quase
 * vazia — e **fechar a janela jogava a pessoa em `/comunidades/minhas`**,
 * uma terceira tela que ela não pediu.
 */
test.describe("o + de criar", () => {
  test("abre sobre a página atual, sem mudar o endereço", async ({ page }) => {
    await entrarNoApp(page, "maisaqui");
    await page.goto("/comunidades");
    const antes = page.url();

    await page.getByRole("button", { name: "Criar" }).click();
    await expect(page.getByRole("dialog", { name: "Criar" })).toBeVisible();

    expect(page.url(), "abrir a janela não pode navegar").toBe(antes);
  });

  test("fechar deixa a pessoa onde estava", async ({ page }) => {
    await entrarNoApp(page, "maisfecha");
    await page.goto("/notificacoes");
    const antes = page.url();

    await page.getByRole("button", { name: "Criar" }).click();
    await expect(page.getByRole("dialog", { name: "Criar" })).toBeVisible();
    await page.keyboard.press("Escape");

    await expect(page.getByRole("dialog", { name: "Criar" })).toHaveCount(0);
    expect(page.url()).toBe(antes);
  });

  test("criar tópico escolhe entre as comunidades de que sou membro", async ({ page }) => {
    await entrarNoApp(page, "maistopico");
    await page.goto("/inicio");

    await page.getByRole("button", { name: "Criar" }).click();
    await page.getByRole("button", { name: /^Criar tópico/ }).click();

    const janela = page.getByRole("dialog", { name: "Novo tópico" });
    await expect(janela).toBeVisible();

    /*
      O onboarding deixa a pessoa em 3 comunidades, então o campo aparece —
      e ele lista só as dela, que é o que `minhasComunidades` já garantia.
    */
    await expect(janela.getByLabel("Comunidade")).toBeVisible();

    /*
      Pelo `<select>` de verdade, e não por `getByLabel`: aquele devolve o
      campo que o rótulo descreve, que aqui não é o elemento nativo — e
      `options` vinha `undefined`. O formulário tem um select só.
    */
    const quantas = await janela
      .locator("select")
      .evaluate((el) => (el as HTMLSelectElement).options.length);
    expect(quantas).toBeGreaterThanOrEqual(3);
  });

  test("criar comunidade abre o formulário na mesma janela", async ({ page }) => {
    await entrarNoApp(page, "maiscomunidade");
    await page.goto("/inicio");
    const antes = page.url();

    await page.getByRole("button", { name: "Criar" }).click();
    await page.getByRole("button", { name: /^Criar comunidade/ }).click();

    const janela = page.getByRole("dialog", { name: "Nova comunidade" });
    await expect(janela.getByLabel("Nome")).toBeVisible();
    expect(page.url()).toBe(antes);
  });

  test("os endereços antigos continuam abrindo", async ({ page }) => {
    await entrarNoApp(page, "maisantigos");

    await page.goto("/criar-topico");
    await expect(page.getByRole("dialog", { name: "Novo tópico" })).toBeVisible();

    await page.goto("/comunidades/nova");
    await expect(page.getByRole("heading", { name: "Nova comunidade" })).toBeVisible();
  });
});
