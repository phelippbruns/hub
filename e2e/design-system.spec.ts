import { expect, test, type Page } from "@playwright/test";

/**
 * A tela /design é a conferência visual do design system.
 *
 * Estes testes guardam o que um snapshot de HTML não pega: que a página de fato
 * roda no navegador, sob a Content-Security-Policy real.
 */

test("a galeria carrega sem violar a Content-Security-Policy", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(String(error)));

  await page.goto("/design", { waitUntil: "networkidle" });

  expect(problems).toEqual([]);
});

/**
 * A CSP exige nonce nos scripts, e o Next só consegue injetá-lo quando a rota
 * renderiza por requisição. Numa rota estática os scripts saem sem nonce e o
 * navegador bloqueia tudo — sem erro no build, sem teste vermelho.
 *
 * Por isso o layout raiz marca todas as rotas como dinâmicas. Este teste varre
 * as rotas e falha se alguma voltar a sair sem nonce.
 *
 * Aqui só entram as rotas abertas. As autenticadas são conferidas em
 * `comunidades.spec.ts`, que já tem sessão — inclusive a página da
 * comunidade, a primeira com rota paralela.
 */
for (const rota of ["/", "/design"]) {
  test(`todo script de ${rota} leva nonce`, async ({ page }) => {
    await page.goto(rota);

    const semNonce = await page.evaluate(() =>
      [...document.querySelectorAll("script")]
        .filter((script) => !script.hasAttribute("nonce"))
        .map((script) => script.src || "(inline)"),
    );

    expect(semNonce).toEqual([]);
  });
}

/**
 * Utilitário sem token correspondente é **descartado em silêncio**.
 *
 * `design/tokens.css` apaga a escala padrão do Tailwind com `--spacing-*:
 * initial` para que `p-7` não exista. O efeito colateral: `inset-0` também
 * deixou de existir, porque ele se resolve a partir da mesma base. Um véu de
 * contraste com `absolute inset-0` ficou com 0 × 0 e o texto branco foi parar
 * sobre lavanda pura — sem erro de build, sem aviso do lint, sem teste
 * vermelho. Só olhando a tela.
 *
 * Existe um token `space0` por causa disso. Este teste é a barreira.
 */
test("os utilitários de zero valem zero, e não nada", async ({ page }) => {
  await page.goto("/design");

  const medidas = await page.evaluate(() => {
    const alvo = document.createElement("div");
    document.body.append(alvo);

    const ler = (classe: string, propriedade: string) => {
      alvo.className = classe;
      return getComputedStyle(alvo).getPropertyValue(propriedade);
    };

    const resultado = {
      "inset-0": ler("absolute inset-0", "top"),
      "gap-0": ler("flex gap-0", "gap"),
      "w-0": ler("w-0", "width"),
      "p-0": ler("p-0", "padding-top"),
      "min-w-0": ler("min-w-0", "min-width"),
    };

    alvo.remove();
    return resultado;
  });

  expect(medidas).toEqual({
    "inset-0": "0px",
    "gap-0": "0px",
    "w-0": "0px",
    "p-0": "0px",
    "min-w-0": "0px",
  });
});

test("a galeria hidrata: o chip responde ao clique", async ({ page }) => {
  await page.goto("/design");

  const chip = page.getByRole("button", { name: "Música", exact: true }).first();
  await expect(chip).toHaveAttribute("aria-pressed", "true");

  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "false");
});

test("cada máscara de ícone ativo tem id próprio", async ({ page }) => {
  await page.goto("/design");

  // Id repetido faria um ícone usar a máscara do outro.
  const masks = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("mask")].map((mask) => mask.id);
    return { total: ids.length, unicos: new Set(ids).size };
  });

  expect(masks.total).toBeGreaterThan(0);
  expect(masks.unicos).toBe(masks.total);
});

test("Bricolage Grotesque é servida do próprio domínio", async ({ page }) => {
  const externas: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.hostname.endsWith("gstatic.com") || url.hostname.endsWith("googleapis.com")) {
      externas.push(request.url());
    }
  });

  await page.goto("/design", { waitUntil: "networkidle" });

  /*
    O alvo é o **título**, não o corpo.

    Até 30 de novembro de 2026 esta asserção lia `document.body`, porque a
    Bricolage era a única família do Hub. Hoje ela é a fonte de **marca** e
    alcança quatro estilos de título; o corpo ficou na fonte do sistema. A
    asserção antiga reprovou nessa rodada, e estava certa em reprovar — ela
    media uma verdade que deixou de ser verdade.
  */
  const titulo = page.locator("h1.text-title").first();
  await expect(titulo).toBeVisible();
  const family = await titulo.evaluate((e) => getComputedStyle(e).fontFamily);
  expect(family).toContain("Bricolage Grotesque");

  // next/font baixa a fonte no build: nenhuma requisição ao Google em runtime.
  expect(externas).toEqual([]);
});

test("ícone sem texto tem rótulo de acessibilidade", async ({ page }) => {
  await page.goto("/design");

  // O botão de ícone da galeria não tem texto visível.
  await expect(page.getByRole("button", { name: "Criar tópico" }).first()).toBeVisible();
  // A marca # da comunidade diz o que faz e em que estado está.
  await expect(page.getByRole("button", { name: "Entrar na comunidade" }).first()).toBeVisible();
});

/*
 * As marcas da abertura se inclinam sozinhas (tela 1).
 *
 * O movimento é CSS puro, então o que dá para provar é o que o navegador
 * calculou: que há animação, que são três animações diferentes, e que elas
 * somem quando o sistema pede menos movimento.
 */
test.describe("as marcas da abertura", () => {
  const MARCAS = ["hub-marca-balanca-1", "hub-marca-balanca-2", "hub-marca-balanca-3"];

  test("as três se movem, cada uma com o seu tempo", async ({ page }) => {
    await page.goto("/");

    const nomes: string[] = [];
    for (const classe of MARCAS) {
      const marca = page.locator(`.${classe}`);
      await expect(marca).toHaveCount(1);
      nomes.push(await marca.evaluate((el) => getComputedStyle(el).animationName));
    }

    // Três animações distintas: é o que faz a inclinação virar onda em vez
    // de as três marcas pularem juntas.
    expect(new Set(nomes).size).toBe(3);
    expect(nomes.every((nome) => nome !== "none")).toBe(true);
  });

  test("com movimento reduzido, nenhuma se move", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    for (const classe of MARCAS) {
      await expect(page.locator(`.${classe}`)).toHaveCSS("animation-name", "none");
    }
  });

  /**
   * A chave fica onde o arquivo de logo a põe.
   *
   * Era a letra `{` da fonte, e a posição de uma letra vem das métricas que
   * **cada sistema** lê do arquivo: a mesma Bricolage punha a chave 1,17 px
   * abaixo do centro no macOS e perto de 1,9 px no Linux. Por isso ela
   * apareceu torta três vezes mesmo com este teste verde.
   *
   * Agora a chave é o contorno que veio de `hub-logo.svg`, com o quadrado
   * inteiro por janela: ela cai exatamente onde o desenhista a pôs, em
   * qualquer tamanho e em qualquer sistema.
   *
   * E o lugar dela **não é o centro geométrico**: a tinta vai de 387,32 a
   * 621,66 na horizontal de uma caixa de 1024, com centro em 504,49 — sete
   * unidades e meia à esquerda de 512. É acerto óptico, de propósito, e o
   * teste mede contra o arquivo, não contra o meio do quadrado. Se alguém
   * trocar o traçado ou o `transform`, isto fica vermelho.
   */
  test("a chave fica onde o arquivo de logo a põe", async ({ page }) => {
    /*
     * Com movimento reduzido as marcas param de balançar.
     *
     * Elas giram, e a caixa de um desenho girado é maior que a dele — medir
     * a tinta contra o quadrado no meio do balanço dá um número diferente a
     * cada execução. Paradas, a medida é a do arquivo.
     */
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const desvio = await page.locator(".hub-marca-balanca-1").evaluate((marca) => {
      const quadrado = marca.getBoundingClientRect();
      // A tinta, não o `<svg>`: a janela do desenho é o quadrado inteiro,
      // então medir o `<svg>` daria zero sempre e não guardaria nada.
      const tinta = marca.querySelector("path")!.getBoundingClientRect();

      // Em fração do quadrado, para a medida não depender do tamanho.
      return {
        horizontal:
          ((tinta.left + tinta.right) / 2 - (quadrado.left + quadrado.right) / 2) / quadrado.width,
        vertical:
          ((tinta.top + tinta.bottom) / 2 - (quadrado.top + quadrado.bottom) / 2) / quadrado.height,
        altura: tinta.height / quadrado.height,
      };
    });

    // 504,49 de 1024 é -0,733%; 512,51 é +0,05%.
    expect(desvio.horizontal, "a chave saiu do lugar na horizontal").toBeCloseTo(-0.00733, 3);
    expect(desvio.vertical, "a chave saiu do lugar na vertical").toBeCloseTo(0.0005, 3);
    // 634,88 de 1024: se alguém trocar o traçado por outro, o tamanho muda.
    expect(desvio.altura, "a chave mudou de tamanho").toBeCloseTo(0.62, 2);
  });
});

/**
 * A espessura da borda diz o que o elemento é.
 *
 * **Campo é moldura de conteúdo**, e leva 1 px: foi a queixa do PO, e a
 * Cabine já era assim. **Botão, chip e marca levam 2 px**, porque ali a
 * borda não contorna nada — ela é o corpo. O botão secundário *é* a
 * borda, e afiná-la o deixa frágil ao lado do primário, que é cheio.
 */
test("campo tem borda fina; botão continua com a grossa", async ({ page }) => {
  await page.goto("/entrar");

  const campo = page.getByLabel("Email");
  await expect(campo).toHaveCSS("border-top-width", "1px");

  const botao = page.getByRole("button", { name: "Entrar" });
  await expect(botao).toHaveCSS("border-top-width", "2px");
});

/**
 * **Nenhum texto da cor do fundo, nos dois temas.**
 *
 * Esta é a barreira que o tema escuro exige, e ela nasceu de um erro concreto:
 * a migração de `ink` para os tokens por papel foi feita por `grep`, e o
 * `grep` é por linha. Três `text-ink` sobre `bg-sun` e `bg-lavender` em que as
 * duas classes estavam na mesma linha foram trocados; os que estavam em linhas
 * diferentes passaram — e no escuro `ink` é claro, então viravam texto claro
 * sobre amarelo, a 1,2:1. Nenhum teste de unidade viu, porque a classe existe
 * e o snapshot continua igual a si mesmo.
 *
 * O que não dá para fazer por leitura, dá por medida: aqui o navegador resolve
 * a cor computada de **todo** elemento com texto e o fundo efetivo dele, e
 * cobra o AA. Varredura assim pega o quarto caso, que é o que nasce na feature
 * seguinte.
 *
 * Duas escolhas que valem estar escritas:
 *
 * - **o tema é aplicado depois do carregamento.** O Next reescreve o `class`
 *   do `<html>` na hidratação, e uma classe posta num `addInitScript`
 *   desaparece sem aviso: a rodada fica verde medindo o claro duas vezes. Foi
 *   medido — o fundo do corpo continuava `#F1EEFF` com a classe "aplicada";
 * - **o fundo é o primeiro ancestral opaco**, não o do próprio elemento. Quase
 *   todo texto do Hub está num elemento sem fundo próprio.
 *
 * O limite é o do WCAG: 4,5:1, ou 3:1 quando o texto é grande (24 px, ou
 * 18,66 px em negrito). A tolerância de 0,05 cobre o arredondamento da cor
 * computada.
 */
const TEMAS = ["claro", "escuro"] as const;

for (const tema of TEMAS) {
  test(`na galeria, nenhum texto reprova o contraste no tema ${tema}`, async ({ page }) => {
    await page.goto("/design");
    await page.evaluate(
      (t) => document.documentElement.classList.toggle("escuro", t === "escuro"),
      tema,
    );

    // O tema aplicou de verdade? Sem esta conferência, a medida abaixo é
    // satisfeita pelo claro medido duas vezes.
    const fundo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(fundo, `o tema ${tema} não chegou ao <body>`).toBe(
      tema === "escuro" ? "rgb(14, 12, 24)" : "rgb(241, 238, 255)",
    );

    const reprovados = await page.evaluate(() => {
      function luminancia(cor: string) {
        const canais = (cor.match(/[\d.]+/g) ?? []).map(Number).slice(0, 3);
        const [r, g, b] = canais.map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      }

      /** O primeiro ancestral com fundo opaco: é ele que o olho vê. */
      function fundoEfetivo(elemento: Element) {
        let no: Element | null = elemento;
        while (no && no !== document.documentElement) {
          const cor = getComputedStyle(no).backgroundColor;
          const canais = cor.match(/[\d.]+/g);
          if (canais && (canais.length < 4 || Number(canais[3]) > 0.5)) return cor;
          no = no.parentElement;
        }
        return getComputedStyle(document.body).backgroundColor;
      }

      const ruins: {
        classe: string;
        texto: string;
        razao: number;
        frente: string;
        fundo: string;
      }[] = [];

      for (const elemento of document.querySelectorAll("body *")) {
        const temTexto = [...elemento.childNodes].some(
          (no) => no.nodeType === Node.TEXT_NODE && (no.textContent ?? "").trim().length > 1,
        );
        if (!temTexto) continue;

        const estilo = getComputedStyle(elemento);
        if (estilo.visibility === "hidden" || estilo.display === "none") continue;
        if (Number(estilo.opacity) < 0.3) continue;
        if (!elemento.getClientRects().length) continue;
        // Texto só para leitor de tela não tem contraste a cumprir.
        if (elemento.closest(".sr-only")) continue;
        /*
          A capa é a exceção medida, e é exceção da **medida**, não da regra.
          O que fica atrás do título é o degradê do véu, que é
          `background-image` e não `background-color`: a subida de ancestrais
          não o vê e encontra o `bg-lavender` da capa. Medido com um pixel em
          30 de novembro de 2026, o fundo real atrás do título é #3F3A64 e o
          branco sobre ele dá cerca de 10:1.
        */
        if (elemento.closest(".min-h-cover")) continue;
        /*
          A faixa de controles do ajuste de imagem, pelo mesmo motivo: o que
          está atrás do rótulo é o degradê do véu, que é `background-image`, e
          a subida de ancestrais não o vê.

          Eu cheguei a registrar isto como defeito — o rótulo fica no alto da
          faixa, onde o degradê já é quase transparente — e o PO conferiu na
          tela em 30 de novembro de 2026: **está certo**. A exceção é da
          medida, não da regra, e a pendência saiu da lista.
        */
        if (elemento.closest("[data-controles]")) continue;

        const frente = estilo.color;
        const fundo = fundoEfetivo(elemento);
        const [claro, escuro] = [luminancia(frente), luminancia(fundo)].sort((a, b) => b - a);
        const razao = (claro! + 0.05) / (escuro! + 0.05);

        const tamanho = Number.parseFloat(estilo.fontSize);
        const grande = tamanho >= 24 || (tamanho >= 18.66 && Number(estilo.fontWeight) >= 700);
        const limite = grande ? 3 : 4.5;

        if (razao < limite - 0.05)
          ruins.push({
            classe: String(elemento.className).slice(0, 110),
            texto: (elemento.textContent ?? "").trim().slice(0, 40),
            razao: Number(razao.toFixed(2)),
            frente,
            fundo,
          });
      }

      return ruins;
    });

    expect(reprovados, JSON.stringify(reprovados, null, 2)).toEqual([]);
  });
}

/**
 * **As duas famílias, medidas na tela.**
 *
 * O Hub tem duas fontes desde 30 de novembro de 2026, e a divisão é por
 * papel: `brand`, `coverTitle`, `title` e `subtitle` são **título de tela** e
 * levam a Bricolage; tópico, contribuição, cartão, rótulo e legenda ficam na
 * fonte do sistema.
 *
 * Nada disso dá para conferir lendo o código: a regra é gerada em
 * `design/tokens.css` a partir do campo `familia` de cada estilo no JSON, e o
 * que chega na tela depende de a fonte ter carregado, de a regra vencer a
 * cascata e de ninguém ter posto `font-sans` por cima. Fonte errada **não
 * quebra nada** — ela só fica errada, e é o tipo de defeito que atravessa
 * meses.
 *
 * A medida é `getComputedStyle().fontFamily`, e o discriminador é **comparar
 * com o que os tokens declaram**: `--font-marca` e `--font-sans`, lidos do
 * `:root` da mesma página.
 *
 * A primeira versão adivinhava o nome que o `next/font/local` gera — supunha
 * que começava com `__`. Errado: nesta versão do Next ele é
 * `bricolageGrotesque`, o nome do export. Três testes reprovaram dizendo
 * "declarou marca e saiu em bricolageGrotesque", que é a fonte **certa** com o
 * nome que eu não esperava. Comparar com o token não depende de como o
 * framework batiza nada.
 */
async function familiasDeclaradas(page: Page) {
  return page.evaluate(() => {
    /*
      **Um elemento de prova, e não `getPropertyValue`.**

      `getComputedStyle(raiz).getPropertyValue("--font-marca")` devolve o
      texto **declarado**, com o `var(--hub-font-marca)` ainda por resolver —
      e o `fontFamily` de um elemento devolve a lista **resolvida**. Comparar
      os dois reprova sempre, e foi o que aconteceu: cinco testes de uma vez,
      todos dizendo que a fonte certa era a errada.

      Quem resolve é o navegador. Duas caixas fora da tela, cada uma com uma
      das famílias, e o `fontFamily` delas é a lista final — exatamente o que
      os elementos de verdade recebem.
    */
    const prova = (familia: string) => {
      const caixa = document.createElement("span");
      caixa.style.position = "absolute";
      caixa.style.visibility = "hidden";
      caixa.style.fontFamily = familia;
      document.body.appendChild(caixa);
      const lista = getComputedStyle(caixa).fontFamily.trim().replace(/\s+/g, " ");
      caixa.remove();
      return lista;
    };

    return { marca: prova("var(--font-marca)"), sans: prova("var(--font-sans)") };
  });
}

/** A lista computada de um elemento, normalizada para comparar com o token. */
const normalizar = (lista: string) => lista.trim().replace(/\s+/g, " ");

test.describe("as duas famílias", () => {
  test("título de tela usa a fonte de marca", async ({ page }) => {
    await page.goto("/design");

    const titulo = page.locator("h1.text-title").first();
    await expect(titulo).toBeVisible();

    const declaradas = await familiasDeclaradas(page);
    const familia = normalizar(await titulo.evaluate((e) => getComputedStyle(e).fontFamily));
    expect(familia, "o título de tela não saiu na fonte de marca").toBe(declaradas.marca);
  });

  test("a pergunta do tópico aberto usa a fonte do sistema", async ({ page }) => {
    await page.goto("/design");

    const abertura = page.locator("h1.text-topicTitle").first();
    await expect(abertura).toBeVisible();

    const declaradas = await familiasDeclaradas(page);
    const familia = normalizar(await abertura.evaluate((e) => getComputedStyle(e).fontFamily));
    expect(familia, "a pergunta do tópico é conversa, não título de tela").toBe(declaradas.sans);
  });

  test("a contribuição usa a fonte do sistema, e tem 16 px", async ({ page }) => {
    await page.goto("/design");

    const texto = page.locator("article.hub-propria p").first();
    await expect(texto).toBeVisible();

    const medidas = await texto.evaluate((e) => {
      const estilo = getComputedStyle(e);
      return { familia: estilo.fontFamily, tamanho: estilo.fontSize, altura: estilo.lineHeight };
    });

    const declaradas = await familiasDeclaradas(page);
    expect(normalizar(medidas.familia)).toBe(declaradas.sans);
    /*
      16 px e não 15: a fonte do sistema tem altura de x menor que a
      Bricolage, e no mesmo tamanho ela lia menor. O número está no
      `tokens.json`; aqui ele é cobrado onde as pessoas o leem.
    */
    expect(medidas.tamanho).toBe("16px");
    expect(medidas.altura).toBe("22px");
  });

  /*
   * E a divisão vale para **todos** os estilos, não só para os três de cima.
   *
   * A galeria desenha a escala inteira, cada amostra com a classe do estilo.
   * Esta varredura lê o campo `familia` do JSON e cobra a tela — é o elo que
   * fecha a corrente: JSON → regra gerada → pixel.
   */
  test("cada estilo da escala sai na família que declarou", async ({ page }) => {
    await page.goto("/design");

    const { readFileSync } = await import("node:fs");
    const json = JSON.parse(readFileSync("docs/design-system/tokens.json", "utf8")) as {
      type: { groups: { styles: { name: string; familia: string }[] }[] };
    };
    const declaradas = await familiasDeclaradas(page);
    const estilos = json.type.groups.flatMap((g) => g.styles);
    expect(estilos.length, "a escala encolheu; confira o JSON").toBeGreaterThan(10);

    const erradas: string[] = [];
    for (const { name, familia } of estilos) {
      const amostra = page.locator(`.text-${name}`).first();
      if ((await amostra.count()) === 0) {
        erradas.push(`${name}: nenhuma amostra na galeria`);
        continue;
      }
      await expect(amostra).toBeVisible();

      const lista = normalizar(await amostra.evaluate((e) => getComputedStyle(e).fontFamily));
      const esperada = familia === "marca" ? declaradas.marca : declaradas.sans;
      if (lista !== esperada) erradas.push(`${name}: declarou "${familia}" e saiu em "${lista}"`);
    }

    expect(erradas, erradas.join("\n")).toEqual([]);
  });
});
