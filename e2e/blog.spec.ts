import sharp from "sharp";
import { expect, test, type Page } from "@playwright/test";
import { consultar } from "./apoio-banco";
import { alerta, cadastroConcluido, concluirOnboarding, quemRecebeOClique } from "./apoio-tela";

/**
 * O blog no perfil (RN39).
 *
 * Esta jornada cresce com os blocos: aqui ficam as abas e a Coleção, que é
 * o Bloco 3. A lista, o modal e o editor entram nos blocos seguintes.
 */

/** Um PNG de 1×1, o menor arquivo que passa pela conferência de bytes. */
const PNG_DE_UM_PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

function unico(p: string) {
  return `${p}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`;
}

async function entrarNoApp(page: Page, prefixo: string): Promise<string> {
  const handle = unico("b").slice(0, 20);

  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa do Blog");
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

/** Visitante no Hub é outra pessoa **com conta**: o perfil não é público. */
async function trocarDePessoa(page: Page, prefixo: string): Promise<string> {
  await page.context().clearCookies();
  return entrarNoApp(page, prefixo);
}

/**
 * Cria um post direto no banco.
 *
 * O editor só chega no Bloco 7, e a lista precisa de posts para ser
 * testada. É o mesmo caminho que `ciclo.spec.ts` usa para ter dois tópicos
 * no mesmo dia, que a RN07 não deixaria criar pela tela.
 */
async function criarPost(
  handle: string,
  titulo: string,
  extras: { fixado?: boolean; capa?: string; dias?: number } = {},
) {
  const quando = `now() - interval '${extras.dias ?? 0} days'`;
  await consultar(
    `INSERT INTO posts (author_id, title, body, excerpt, read_minutes, cover_url, pinned_at, created_at, updated_at)
     SELECT id, '${titulo}', '{"type":"doc","content":[]}'::jsonb,
            'Resumo de ${titulo}.', 2,
            ${extras.capa ? `'${extras.capa}'` : "NULL"},
            ${extras.fixado ? quando : "NULL"},
            ${quando}, ${quando}
       FROM profiles WHERE handle = '${handle}'`,
  );
}

/** A âncora positiva de cada troca de contexto: a tela certa carregou. */
async function perfilCarregado(page: Page, handle: string) {
  await expect(page.getByRole("heading", { level: 1, name: handle })).toBeVisible();
}

test.describe("as abas do perfil", () => {
  test("Blog é a primeira aba, e é a que abre num perfil sem post", async ({ page }) => {
    const handle = await entrarNoApp(page, "abas");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    const abas = page.getByRole("tab");
    await expect(abas).toHaveText(["Blog", "Contribuições", "Comunidades"]);
    await expect(page.getByRole("tab", { name: "Blog" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Nenhum post ainda")).toBeVisible();
  });

  test("Blog também é a que abre no perfil de outra pessoa", async ({ page }) => {
    const dona = await entrarNoApp(page, "donaabas");

    await trocarDePessoa(page, "visitaabas");
    await page.goto(`/${dona}`);
    await perfilCarregado(page, dona);

    await expect(page.getByRole("tab", { name: "Blog" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Nenhum post ainda")).toBeVisible();
  });

  test("a Coleção saiu das abas", async ({ page }) => {
    const handle = await entrarNoApp(page, "semcolecao");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    // Positivo primeiro: as três abas chegaram. Senão o zero abaixo seria
    // satisfeito pela página ainda vazia.
    await expect(page.getByRole("tab")).toHaveCount(3);
    await expect(page.getByRole("tab", { name: "Coleção" })).toHaveCount(0);
  });
});

test.describe("a Coleção perdeu a porta, não o endereço", () => {
  test("o dono não tem mais o menu de três pontos, nem o atalho", async ({ page }) => {
    const handle = await entrarNoApp(page, "colmenu");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    /*
     * Positivo primeiro: a engrenagem é a ação que **sobrou** no canto do
     * dono. Sem ela, os dois zeros abaixo passariam com a página vazia —
     * que é o estado inicial de qualquer tela.
     */
    await expect(page.getByRole("link", { name: "Editar perfil" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mais opções do seu perfil" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Coleção", exact: true })).toHaveCount(0);
  });

  test("RN27: o visitante não tem esse menu, nem o endereço da Coleção", async ({ page }) => {
    const dona = await entrarNoApp(page, "donacol");

    await trocarDePessoa(page, "visitacol");
    await page.goto(`/${dona}?aba=colecao`);
    await perfilCarregado(page, dona);

    // O endereço é aceito e cai no padrão, em vez de quebrar — mas a
    // Coleção não aparece, e o menu do dono não existe aqui.
    await expect(page.getByText("Só você vê a sua Coleção.")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Mais opções do seu perfil" })).toHaveCount(0);
  });

  test("?aba=colecao continua abrindo a Coleção para o dono", async ({ page }) => {
    const handle = await entrarNoApp(page, "endantigo");

    // O endereço que alguém pode ter guardado de antes da mudança.
    await page.goto("/perfil?aba=colecao");
    await perfilCarregado(page, handle);

    await expect(page.getByText("Só você vê a sua Coleção.")).toBeVisible();
  });
});

test.describe("RN39: a lista do blog", () => {
  test("RN39: os fixados vêm numa seção, acima dos demais", async ({ page }) => {
    const handle = await entrarNoApp(page, "listafix");

    // Publicado há mais tempo, mas fixado: tem de aparecer acima do recente.
    await criarPost(handle, "Antigo e fixado", { fixado: true, dias: 30 });
    await criarPost(handle, "Recente sem fixar", { dias: 1 });

    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await expect(page.getByRole("heading", { name: "Fixados" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Todos os posts" })).toBeVisible();

    const titulos = page.getByRole("heading", { level: 3 });
    await expect(titulos).toHaveText(["Antigo e fixado", "Recente sem fixar"]);
  });

  test("sem fixado nenhum, não há seção — só a lista", async ({ page }) => {
    const handle = await entrarNoApp(page, "listalimpa");
    await criarPost(handle, "Um post só");

    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    // Positivo primeiro: o post chegou. Senão o zero abaixo seria
    // satisfeito pela aba ainda vazia.
    await expect(page.getByRole("heading", { name: "Um post só" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Fixados" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Todos os posts" })).toHaveCount(0);
  });

  test("RN39: a lista aparece no perfil de outra pessoa", async ({ page }) => {
    const dona = await entrarNoApp(page, "donalista");
    await criarPost(dona, "O que eu escrevi", { dias: 2 });

    await trocarDePessoa(page, "visitalista");
    await page.goto(`/${dona}`);
    await perfilCarregado(page, dona);

    await expect(page.getByRole("heading", { name: "O que eu escrevi" })).toBeVisible();
    // Tempo de leitura e data juntos, discretos, no fim da linha de selos.
    /*
      **Só a data**, desde 10 de dezembro de 2026. A linha dizia
      "2 min · há 2 dias", e o PO tirou o tempo de leitura do cartão: numa
      lista, o que importa é quando a pessoa escreveu.

      A asserção negativa vem **depois** da positiva, de propósito: sozinha,
      ela passaria com a lista inteira ausente.
    */
    await expect(page.getByText("há 2 dias")).toBeVisible();
    await expect(page.getByText(/\d+ min · /)).toHaveCount(0);
  });

  test("sem imagem nenhuma, a prévia é a inicial do título", async ({ page }) => {
    const handle = await entrarNoApp(page, "semimagem");
    await criarPost(handle, "Vinil na chuva");

    await page.goto("/perfil");
    await perfilCarregado(page, handle);
    await expect(page.getByRole("heading", { name: "Vinil na chuva" })).toBeVisible();

    // A inicial é decorativa e não entra na árvore de acessibilidade, então
    // o que se confere é que não há imagem desenhada na linha.
    const linha = page.getByRole("heading", { name: "Vinil na chuva" }).locator("../../..");
    await expect(linha.locator("img")).toHaveCount(0);
    await expect(linha.getByText("V", { exact: true })).toBeVisible();
  });
});

test.describe("o post aberto no modal", () => {
  test("abrir põe o post na URL e destaca a linha", async ({ page }) => {
    const handle = await entrarNoApp(page, "abrirpost");
    await criarPost(handle, "Uma noite no galpão");

    await page.goto("/perfil");
    await perfilCarregado(page, handle);
    await page.getByRole("heading", { name: "Uma noite no galpão" }).click();

    await expect(page).toHaveURL(/post=uma-noite-no-galpao/);
    await expect(page.getByRole("dialog", { name: /^Post / })).toBeVisible();
  });

  /**
   * **Trocar de post passou a exigir fechar.**
   *
   * Este teste dizia "abrir outro troca o conteúdo sem fechar o painel", e
   * era verdade: o painel ficava ao lado da lista, e a lista aceitava
   * clique. Em 11 de dezembro de 2026 o PO trocou o painel pelo modal, e
   * véu que escurece é véu que intercepta — a lista continua visível atrás,
   * e inerte.
   *
   * A primeira versão deste teste continuou clicando na linha e **expirou
   * em um minuto**, reprovando com "timeout" em vez de dizer que havia um
   * véu na frente. Por isso a medida é `elementFromPoint`, no ajudante de
   * `apoio-tela.ts`, e a jornada afirma as duas metades.
   */
  test("com o modal aberto a lista não recebe clique; fechado, o outro post abre", async ({
    page,
  }) => {
    const handle = await entrarNoApp(page, "trocarpost");
    await criarPost(handle, "Primeiro post", { dias: 2 });
    await criarPost(handle, "Segundo post", { dias: 1 });

    await page.goto("/perfil?post=primeiro-post");
    await perfilCarregado(page, handle);
    await expect(page.getByRole("dialog", { name: "Post Primeiro post" })).toBeVisible();

    const outro = page.getByRole("heading", { name: "Segundo post" });
    expect(await quemRecebeOClique(page, outro)).toBe("modal");

    await page.getByRole("button", { name: "Fechar post" }).click();
    await expect(page.getByRole("dialog", { name: "Post Primeiro post" })).toHaveCount(0);
    await expect.poll(() => new URL(page.url()).searchParams.get("post")).toBeNull();

    await outro.click();
    await expect(page.getByRole("dialog", { name: "Post Segundo post" })).toBeVisible();
  });

  test("Esc fecha o modal e o foco volta para a linha que estava aberta", async ({ page }) => {
    const handle = await entrarNoApp(page, "focovolta");
    await criarPost(handle, "Volta para mim");

    await page.goto("/perfil?post=volta-para-mim");
    await perfilCarregado(page, handle);
    await expect(page.getByRole("dialog", { name: /^Post / })).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(page.getByRole("dialog", { name: /^Post / })).toHaveCount(0);
    /*
     * O foco volta para a linha, e não para o topo da página. Era o defeito
     * que o painel do tópico tinha e este não herdou; desde 11 de dezembro
     * de 2026 a `Janela` faz isso para os três (tópico, encontro e post),
     * pela prop `devolverFocoPara`, e a pendência 4.0.1 fechou.
     */
    /*
     * **Esperar o foco chegar, e não olhá-lo uma vez.**
     *
     * A volta acontece na **limpeza de um efeito** (hoje dentro de
     * `design/components/janela.tsx`), que o React roda durante a
     * desmontagem. O `toHaveCount(0)` acima passa assim que o modal sai do
     * HTML — e isso pode ser antes de o `focus()` da limpeza ter rodado. Lendo `activeElement` num instante só, o teste
     * media a ordem de dois eventos que não têm ordem garantida.
     *
     * Oscilou três vezes em dois dias na CI, sempre verde na repetição. Uma
     * jornada que pisca repetidamente treina quem olha a ignorar vermelho,
     * que é o pior defeito que uma suíte pode ter.
     */
    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.activeElement?.closest("[data-post]")?.getAttribute("data-post") ?? null,
          ),
        { message: "o foco não voltou para a linha do post" },
      )
      .toBe("volta-para-mim");
  });

  test("fechar o modal preserva os outros parâmetros da URL", async ({ page }) => {
    const handle = await entrarNoApp(page, "fecharparam");
    await criarPost(handle, "Com parâmetro");

    // `aba=comunidades` é um parâmetro que a tela usa e que não tem nada a
    // ver com o modal: fechar o post não pode levá-lo junto.
    await page.goto("/perfil?aba=comunidades&post=com-parametro");
    await perfilCarregado(page, handle);
    await expect(page.getByRole("dialog", { name: /^Post / })).toBeVisible();

    await page.getByRole("button", { name: "Fechar post" }).click();

    await expect(page).toHaveURL(/aba=comunidades/);
    await expect(page).not.toHaveURL(/post=/);
  });

  test("sem post aberto, a coluna do perfil continua centralizada", async ({ page }) => {
    const handle = await entrarNoApp(page, "colunaigual");
    await criarPost(handle, "Existe mas está fechado");

    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    /*
     * **O critério que o PO fixou**: sem `?post=`, o perfil é o de antes.
     * O modal só nasce quando há post aberto, então
     * sem ele não existe `<aside>` nenhum e a coluna fica centrada.
     */
    await expect(page.getByRole("dialog", { name: /^Post / })).toHaveCount(0);

    const centrada = await page.evaluate(() => {
      const titulo = document.querySelector("h1");
      const coluna = titulo?.closest("div.mx-auto") ?? titulo?.parentElement;
      if (!coluna) return null;
      const caixa = coluna.getBoundingClientRect();
      const esquerda = caixa.left;
      const direita = window.innerWidth - caixa.right;
      return Math.abs(esquerda - direita);
    });

    expect(centrada, "a coluna deveria estar centrada na janela").not.toBeNull();
    expect(centrada!).toBeLessThan(90);
  });

  test("o endereço canônico leva ao modal", async ({ page }) => {
    const handle = await entrarNoApp(page, "canonico");
    await criarPost(handle, "Link de fora");

    await page.goto(`/${handle}/link-de-fora`);

    // Redireciona para o perfil com o modal aberto — o endereço canônico
    // é o que se compartilha, não uma tela.
    await expect(page).toHaveURL(/post=link-de-fora/);
    await expect(page.getByRole("dialog", { name: "Post Link de fora" })).toBeVisible();
  });

  test("endereço de post que não existe dá 404 de verdade", async ({ page }) => {
    const handle = await entrarNoApp(page, "quatrocentos");

    const resposta = await page.goto(`/${handle}/nunca-escrevi-isso`);

    // O código, não a tela: `loading.tsx` nesta rota faria o 404 virar 200
    // com a tela de não encontrado no meio do fluxo.
    expect(resposta?.status()).toBe(404);
  });

  test("RN39: o dono fixa pelo modal, e o selo aparece na lista", async ({ page }) => {
    const handle = await entrarNoApp(page, "fixarpainel");
    await criarPost(handle, "Vou ser fixado");

    await page.goto("/perfil?post=vou-ser-fixado");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Mais opções do post" }).click();
    await page.getByRole("button", { name: "Fixar no perfil" }).click();

    await expect(page.getByRole("heading", { name: "Fixados" })).toBeVisible();
    await expect(page.getByText("Fixado", { exact: true })).toBeVisible();
  });

  /**
   * **Um `Esc` fecha uma coisa, e aqui há três camadas.**
   *
   * Consequência direta da pilha de `design/pilha-de-esc.ts`: o modal do
   * post, o menu de três pontos dentro dele e o editor por cima de tudo são
   * três ouvintes da mesma tecla. Até 11 de dezembro de 2026 não havia
   * pilha nenhuma, e um `Esc` com o editor aberto fechava o editor **e** o
   * post — levando embora um texto inteiro sem perguntar.
   *
   * Cada passo afirma o positivo antes de afirmar o negativo: sem isso,
   * `toHaveCount(0)` ficaria verde com a tela ainda vazia.
   */
  test("Esc fecha uma camada por vez: menu, editor e só então o post", async ({ page }) => {
    const handle = await entrarNoApp(page, "trescamadas");
    await criarPost(handle, "Três camadas");

    await page.goto("/perfil?post=tres-camadas");
    await perfilCarregado(page, handle);
    const modal = page.getByRole("dialog", { name: "Post Três camadas" });
    await expect(modal).toBeVisible();

    // 1. O menu: Esc fecha ele, e o post fica.
    await page.getByRole("button", { name: "Mais opções do post" }).click();
    const editarPost = page.getByRole("button", { name: "Editar post" });
    await expect(editarPost).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(editarPost).toHaveCount(0);
    await expect(modal).toBeVisible();

    // 2. O editor: Esc fecha ele, e o post continua aberto.
    await page.getByRole("button", { name: "Mais opções do post" }).click();
    await page.getByRole("button", { name: "Editar post" }).click();
    const editor = page.getByRole("dialog", { name: "Editar post" });
    await expect(editor).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(editor).toHaveCount(0);
    await expect(modal).toBeVisible();

    // 3. E então o post.
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
  });

  /**
   * **Post escrito e não publicado não se perde calado** — critério 6 do
   * PO. No editor isso pesa mais do que no compositor da conversa: o que se
   * perde é um texto longo, e o editor fecha com `Esc` e com clique no véu.
   *
   * A metade negativa pesa igual: abrir para editar e sair sem digitar nada
   * **não** pergunta. Perguntar ali seria pedir confirmação para sair de
   * uma leitura — e é o engano que uma guarda escrita como "há texto?"
   * cometeria, porque editar começa com o texto do post na tela.
   */
  test("sair do editor com texto novo pergunta antes; sem mexer, não", async ({ page }) => {
    const handle = await entrarNoApp(page, "rascunhodepost");
    await criarPost(handle, "Já publicado");

    await page.goto("/perfil?post=ja-publicado");
    await perfilCarregado(page, handle);

    const abrirEditor = async () => {
      await page.getByRole("button", { name: "Mais opções do post" }).click();
      await page.getByRole("button", { name: "Editar post" }).click();
      const editor = page.getByRole("dialog", { name: "Editar post" });
      await expect(editor).toBeVisible();
      return editor;
    };
    const pergunta = page.getByText("Descartar o que você escreveu?");

    // Sem mexer em nada: fecha direto.
    const semMexer = await abrirEditor();
    await page.keyboard.press("Escape");
    await expect(semMexer).toHaveCount(0);
    await expect(pergunta).toHaveCount(0);

    // Com uma letra a mais no título: pergunta.
    const editor = await abrirEditor();
    // `getByRole("textbox", { name: "Título", exact: true })`, como o
    // ajudante `titulo()` deste arquivo faz: sem isso, "Título" casa também
    // com os botões de cabeçalho da barra de formato.
    const campoDeTitulo = editor.getByRole("textbox", { name: "Título", exact: true });
    await campoDeTitulo.fill("Já publicado, revisado");
    await page.keyboard.press("Escape");
    await expect(pergunta).toBeVisible();

    // "Continuar escrevendo" mantém o que estava escrito.
    await page.getByRole("button", { name: "Continuar escrevendo" }).click();
    await expect(campoDeTitulo).toHaveValue("Já publicado, revisado");

    // E "Descartar" fecha o editor — e só ele: o post fica aberto.
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Descartar" }).click();
    await expect(editor).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Post Já publicado" })).toBeVisible();
  });

  test("RN39: o quarto fixado é recusado com a frase, não em silêncio", async ({ page }) => {
    const handle = await entrarNoApp(page, "quartofixo");
    for (const titulo of ["Um", "Dois", "Três"]) {
      await criarPost(handle, titulo, { fixado: true });
    }
    await criarPost(handle, "Quatro");

    await page.goto("/perfil?post=quatro");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Mais opções do post" }).click();
    await page.getByRole("button", { name: "Fixar no perfil" }).click();

    // `alerta()` e não `getByRole("alert")`: o anunciador de rota do Next
    // também tem esse papel, e casa junto. O projeto já caiu nisso três
    // vezes — é por isso que a função existe.
    await expect(alerta(page)).toContainText(/até 3 posts/);
  });

  test("o visitante vê a Cabine, e não o menu do dono", async ({ page }) => {
    const dona = await entrarNoApp(page, "donapost");
    await criarPost(dona, "O que eu penso");

    await trocarDePessoa(page, "visitapost");
    await page.goto(`/${dona}?post=o-que-eu-penso`);
    await perfilCarregado(page, dona);

    await expect(page.getByRole("dialog", { name: "Post O que eu penso" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Conversar com/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mais opções do post" })).toHaveCount(0);
  });
});

/**
 * O corpo do post é um `contenteditable` do Tiptap, não um campo.
 *
 * E o título pede `exact`: sem ele, "Título" casa também com o botão
 * "Subtítulo" da barra de formatação, e o seletor fica ambíguo.
 */
const corpoDoPost = (page: Page) => page.getByRole("textbox", { name: "Corpo do post" });
const titulo = (page: Page) => page.getByRole("textbox", { name: "Título", exact: true });

async function escrever(page: Page, texto: string) {
  await corpoDoPost(page).click();
  await page.keyboard.type(texto);
}

/**
 * Liga uma formatação e espera o editor estar pronto para receber texto.
 *
 * **Duas esperas, e as duas são necessárias.** `aria-pressed` diz que o
 * comando rodou; o foco de volta no `contenteditable` diz que as teclas
 * vão chegar. Com só a primeira, mediu-se "MEU SUBTITULO" virar
 * "SUBTITULO" — `keyboard.type` começa antes de o foco voltar do botão, e
 * as teclas do começo somem sem erro nenhum.
 */
async function aplicar(page: Page, nome: string) {
  const botao = page.getByRole("button", { name: nome, exact: true });
  await botao.click();
  await expect(botao).toHaveAttribute("aria-pressed", "true");
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("contenteditable") === "true",
  );
}

/** Desliga uma formatação, com a mesma espera de foco. */
async function desaplicar(page: Page, nome: string) {
  const botao = page.getByRole("button", { name: nome, exact: true });
  await botao.click();
  await expect(botao).toHaveAttribute("aria-pressed", "false");
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("contenteditable") === "true",
  );
}

test.describe("RN39: escrever um post", () => {
  test("RN39: escrevo, publico, e o post abre no modal", async ({ page }) => {
    const handle = await entrarNoApp(page, "escrever");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await expect(page.getByRole("dialog", { name: "Novo post" })).toBeVisible();

    await titulo(page).fill("Uma noite no galpão");

    await escrever(page, "Toquei das 2h às 5h num galpão sem janela nenhuma.");
    await page.keyboard.press("Enter");

    await aplicar(page, "Título");
    await page.keyboard.type("O que funcionou");

    // Sair do cabeçalho: o Enter abre um parágrafo, que é o que se quer.
    await page.keyboard.press("Enter");
    await page.keyboard.type("Começar mais lento do que eu queria.");

    await page.getByRole("button", { name: "Publicar" }).click();

    // Vai direto para o post publicado: é a melhor confirmação possível.
    await expect(page).toHaveURL(/post=uma-noite-no-galpao/);
    const modal = page.getByRole("dialog", { name: "Post Uma noite no galpão" });
    await expect(modal).toBeVisible();
    await expect(modal.getByRole("heading", { level: 2, name: "O que funcionou" })).toBeVisible();
    await expect(modal.getByText("Começar mais lento do que eu queria.")).toBeVisible();
  });

  test("o servidor calcula o resumo e o tempo de leitura", async ({ page }) => {
    const handle = await entrarNoApp(page, "resumo");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Discos por ano");
    /*
      **125 palavras, 1.000 caracteres** — o limite do post desde 13 de
      dezembro de 2026. Eram 400 palavras aqui, e com elas esta jornada
      passou a reprovar no clique: Publicar fica travado acima do limite,
      que é exatamente o que o PO pediu.
    */
    await escrever(page, "palavra ".repeat(125).trim());
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page).toHaveURL(/post=discos-por-ano/);

    const [linha] = await consultar<{ excerpt: string; read_minutes: number }>(
      `SELECT excerpt, read_minutes FROM posts
        WHERE author_id = (SELECT id FROM profiles WHERE handle = '${handle}')`,
    );

    // 125 palavras a 200 por minuto, arredondado: 1. O resumo para em 200.
    expect(linha?.read_minutes).toBe(1);
    expect(linha?.excerpt.length).toBeLessThanOrEqual(200);
    expect(linha?.excerpt).toMatch(/…$/);
  });

  test("sem título ou sem parágrafo, o botão diz o que falta", async ({ page }) => {
    const handle = await entrarNoApp(page, "oquefalta");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    const publicar = page.getByRole("button", { name: "Publicar" });

    await expect(publicar).toBeDisabled();
    /*
      **O motivo vai no `title`, não embaixo do botão** (PO, 10 de dezembro
      de 2026): a frase visível esticava o irmão ao lado e punha um erro na
      tela antes de a pessoa tentar qualquer coisa. O `title` continua sendo
      anunciado por leitor de tela.
    */
    await expect(publicar).toHaveAttribute("title", "Dê um título ao post.");
    await expect(page.getByText("Dê um título ao post.")).toHaveCount(0);

    await titulo(page).fill("Tem título");
    await expect(publicar).toHaveAttribute("title", "Escreva ao menos um parágrafo.");

    await escrever(page, "Agora tem texto.");
    await expect(publicar).toBeEnabled();
  });

  /**
   * **O roxo é o sinal de que dá para clicar** (PO, 10 de dezembro de 2026),
   * e os dois botões do rodapé têm o mesmo tamanho.
   *
   * As duas coisas vêm do mesmo defeito. O motivo de o botão estar
   * desativado era uma frase **abaixo** dele: o botão virava uma coluna de
   * duas linhas, e o Cancelar ao lado esticava para a altura dela. E o
   * desativado usava a cor da ação apagada, o que punha roxo num botão que
   * não age.
   *
   * A medida é `background-color` computado e a altura dos dois. Nenhuma das
   * duas falha com `toBeVisible`.
   */
  test("o roxo só aparece quando dá para publicar, e os dois botões têm o mesmo tamanho", async ({
    page,
  }) => {
    const handle = await entrarNoApp(page, "roxo");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    const publicar = page.getByRole("button", { name: "Publicar" });
    const cancelar = page.getByRole("dialog").getByRole("button", { name: "Cancelar" });

    // Positivo antes de medir: os dois existem antes de qualquer comparação.
    await expect(publicar).toBeVisible();
    await expect(cancelar).toBeVisible();

    const fundo = (alvo: typeof publicar) =>
      alvo.evaluate((no) => getComputedStyle(no).backgroundColor);
    const altura = async (alvo: typeof publicar) => {
      const caixa = await alvo.boundingBox();
      if (!caixa) throw new Error("botão sem caixa");
      return Math.round(caixa.height);
    };

    expect(await fundo(publicar), "o Publicar desativado tem preenchimento").toMatch(
      /rgba\(0, 0, 0, 0\)|transparent/,
    );
    expect(
      Math.abs((await altura(publicar)) - (await altura(cancelar))),
      "os dois botões do rodapé saíram de alturas diferentes",
    ).toBeLessThanOrEqual(1);

    await titulo(page).fill("Agora dá");
    await escrever(page, "Com um parágrafo.");
    await expect(publicar).toBeEnabled();

    const aceso = await fundo(publicar);
    expect(aceso, "o Publicar ativo continua sem cor").not.toMatch(
      /rgba\(0, 0, 0, 0\)|transparent/,
    );
    expect(aceso, "o Publicar ativo ficou da cor do Cancelar").not.toBe(await fundo(cancelar));
    expect(
      Math.abs((await altura(publicar)) - (await altura(cancelar))),
      "habilitar mudou a altura de um dos dois",
    ).toBeLessThanOrEqual(1);
  });

  /**
   * Substituiu "dá para reordenar e tirar blocos", que era do editor de
   * blocos: com texto rico não há blocos a mover — move-se o cursor. O que
   * continua valendo é que **a ordem do que se escreve é a ordem do que se
   * lê**, e é isso que esta jornada guarda.
   */
  test("a ordem do que se escreve é a ordem do que se lê", async ({ page }) => {
    const handle = await entrarNoApp(page, "ordem");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Em ordem");
    await escrever(page, "Era o primeiro.");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Era o segundo.");

    await page.getByRole("button", { name: "Publicar" }).click();

    await expect(page).toHaveURL(/post=em-ordem/);
    const modal = page.getByRole("dialog", { name: "Post Em ordem" });
    const paragrafos = modal.locator("p");
    await expect(paragrafos.first()).toContainText("Era o primeiro.");
    await expect(paragrafos.nth(1)).toContainText("Era o segundo.");
  });

  /**
   * **A formatação tem de se ver no editor**, e não só depois de publicar.
   *
   * Esta é a jornada que faltava. Em 10 de dezembro de 2026 o PO relatou
   * "negrito e itálico estavam ok, subtítulo e lista não funcionavam, não
   * aplica a formatação" — e reproduzido, as três **aplicavam**: o HTML do
   * editor saía `<h2>` e `<ul><li>`.
   *
   * O que não acontecia era parecer aplicado. O preflight do Tailwind zera
   * `font-size` e `font-weight` de todo heading e tira o marcador de toda
   * lista, então dentro do editor um subtítulo saía do tamanho de um
   * parágrafo e uma lista saía sem marcador e sem recuo. Negrito e itálico
   * escapavam porque `<strong>` e `<em>` não são zerados.
   *
   * A jornada irmã, que mede o post **publicado**, estava verde o tempo
   * todo — e é por isso que ela não bastava. Esta mede o que a pessoa vê
   * enquanto escreve: o tamanho em pixels, não a tag.
   */
  test("a formatação se vê dentro do editor, não só depois de publicar", async ({ page }) => {
    const handle = await entrarNoApp(page, "vejo");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Dá para ver");
    await corpoDoPost(page).click();

    await page.keyboard.type("um parágrafo");
    await page.keyboard.press("Enter");
    await aplicar(page, "Título");
    await page.keyboard.type("um título");
    await page.keyboard.press("Enter");
    await aplicar(page, "Subtítulo");
    await page.keyboard.type("um subtítulo");

    // Positivo antes de medir: sem isto, um editor vazio passaria.
    const umTitulo = corpoDoPost(page).locator("h2");
    const umSubtitulo = corpoDoPost(page).locator("h3");
    await expect(umTitulo).toHaveText("um título");
    await expect(umSubtitulo).toHaveText("um subtítulo");

    /*
      **Pelo peso, não pelo tamanho.** O Título do Hub é `bodyStrong`: os
      mesmos 16 px do parágrafo, com peso 600 — quem o distingue é o peso, e
      é exatamente ele que o preflight zerava dentro do editor
      (`font-weight: inherit`). Medir tamanho aqui mediria uma diferença que
      o desenho nunca teve.
    */
    const peso = (alvo: ReturnType<typeof corpoDoPost>) =>
      alvo.evaluate((no) => Number.parseInt(getComputedStyle(no).fontWeight, 10));

    const doParagrafo = await peso(corpoDoPost(page).locator("p").first());
    expect(await peso(umTitulo), "o Título sai com o peso de um parágrafo").toBeGreaterThan(
      doParagrafo,
    );
    expect(await peso(umSubtitulo), "o Subtítulo sai com o peso de um parágrafo").toBeGreaterThan(
      doParagrafo,
    );

    const tamanho = (alvo: ReturnType<typeof corpoDoPost>) =>
      alvo.evaluate((no) => Number.parseFloat(getComputedStyle(no).fontSize));

    /*
      **A escala é 24 / 18 / 14, e a ordem é o que se mede** (PO, 10 de
      dezembro de 2026). O defeito que trouxe esta asserção: o Subtítulo
      saía MENOR que o texto normal — o segundo degrau descia em vez de
      subir —, e o Título era `bodyStrong`, os mesmos 16 px do texto com
      peso 600.

      Medir cada tamanho contra um número escrito aqui seria uma segunda
      fonte da mesma verdade, e foi assim que seis jornadas caíram quando o
      tema escuro subiu um degrau. A ordem é o invariante.
    */
    const doTitulo = await tamanho(umTitulo);
    const doSubtitulo = await tamanho(umSubtitulo);
    const doTexto = await tamanho(corpoDoPost(page).locator("p").first());

    expect(doTitulo, "o Título não é maior que o Subtítulo").toBeGreaterThan(doSubtitulo);
    expect(doSubtitulo, "o Subtítulo não é maior que o texto normal").toBeGreaterThan(doTexto);

    await page.keyboard.press("Enter");
    await aplicar(page, "Lista com marcadores");
    await page.keyboard.type("um item");

    const item = corpoDoPost(page).locator("li");
    await expect(item).toHaveText("um item");

    /*
      O marcador e o recuo, que é o que distingue uma lista de um parágrafo
      para quem olha. `list-style-type: none` é o estado que o preflight
      deixa, e foi exatamente ele que fez a lista parecer que não aplicava.
    */
    const lista = corpoDoPost(page).locator("ul");
    expect(await lista.evaluate((no) => getComputedStyle(no).listStyleType)).toBe("disc");
    expect(
      await lista.evaluate((no) => Number.parseFloat(getComputedStyle(no).paddingLeft)),
      "a lista saiu sem recuo",
    ).toBeGreaterThan(0);
  });

  /**
   * **Aceso é estado, não enfeite.** O botão de Link é um componente à parte
   * dos outros sete, e nasceu com um fundo próprio no estado desligado: numa
   * barra em que ninguém tem fundo, ele parecia pressionado o tempo todo, e
   * dizia que havia um link onde não havia nenhum.
   *
   * A medida é o `background-color` computado dos oito, com o cursor numa
   * caixa vazia — aí nenhum deles está ativo, e qualquer fundo é mentira.
   * `toBeVisible` passa com o defeito em pé; a cor, não.
   */
  /**
   * **O link é sublinhado e na cor da ação** (PO, 10 de dezembro de 2026) —
   * roxo no claro, amarelo da logo no escuro, o mesmo `acao` do botão
   * principal.
   *
   * A medida é a cor computada contra a do parágrafo ao lado. Afirmar o
   * valor "rgb(108, 92, 224)" seria uma segunda fonte da mesma verdade, e
   * foi assim que seis jornadas caíram quando o tema escuro mudou — o
   * invariante é **ser diferente do texto comum**, nos dois temas.
   *
   * E o sublinhado fica **além** da cor: cor sozinha não distingue link
   * para quem não a enxerga.
   */
  test("o link sai sublinhado e na cor da ação, e não na cor do texto", async ({ page }) => {
    const handle = await entrarNoApp(page, "linkcor");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Com um link");
    await escrever(page, "o endereço está aqui");

    // Seleciona o texto todo e aplica o link.
    await page.keyboard.press("ControlOrMeta+a");
    page.once("dialog", (dialogo) => dialogo.accept("https://exemplo.test/a"));
    await page.getByRole("button", { name: "Inserir link" }).click();

    // Positivo antes de medir: sem a âncora, não há cor a comparar.
    const ancora = corpoDoPost(page).locator("a");
    await expect(ancora).toHaveText("o endereço está aqui");

    const estilo = async (alvo: ReturnType<typeof corpoDoPost>) =>
      alvo.evaluate((no) => {
        const c = getComputedStyle(no);
        return { cor: c.color, linha: c.textDecorationLine };
      });

    const doLink = await estilo(ancora);
    const doTexto = await estilo(corpoDoPost(page).locator("p").first());

    expect(doLink.cor, "o link saiu da cor do texto comum").not.toBe(doTexto.cor);
    expect(doLink.linha, "o link saiu sem sublinhado").toContain("underline");
  });

  test("sem formatação aplicada, nenhum botão da barra parece aceso", async ({ page }) => {
    const handle = await entrarNoApp(page, "barra");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await corpoDoPost(page).click();

    const barra = page.getByRole("toolbar", { name: "Formatação do texto" });
    const botoes = barra.getByRole("button");

    // Positivo antes de medir: uma barra vazia passaria o laço calada.
    await expect(botoes).toHaveCount(8);

    for (const botao of await botoes.all()) {
      const rotulo = await botao.getAttribute("aria-label");
      expect(await botao.getAttribute("aria-pressed"), `${rotulo} nasceu pressionado`).toBe(
        "false",
      );
      const fundo = await botao.evaluate((no) => getComputedStyle(no).backgroundColor);
      expect(fundo, `${rotulo} tem fundo sem estar aceso`).toMatch(
        /rgba\(0, 0, 0, 0\)|transparent/,
      );
    }
  });

  /**
   * **As fotos saem do texto e viram uma faixa**, com a primeira de capa
   * (PO, 10 de dezembro de 2026). O campo "Foto de capa" saiu junto.
   *
   * A jornada mexe pelas **setas**, e não pelo arrasto: arrastar é o gesto
   * que o PO pediu, e é o único que não serve a todo mundo — não existe no
   * teclado nem num leitor de tela. As setas fazem a mesma coisa, são o
   * caminho de quem tecla, e são o que dá para medir sem simular ponteiro.
   */
  test("RN39: as fotos ficam numa faixa, e a primeira é a capa", async ({ page }) => {
    const handle = await entrarNoApp(page, "galeria");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Com fotos");
    await escrever(page, "o texto vem antes das fotos");

    await expect(page.getByLabel("Foto de capa do post")).toHaveCount(0);

    const faixa = page.getByRole("list", { name: "Fotos do post" });
    await expect(faixa).toHaveCount(0);

    for (const nome of ["primeira.png", "segunda.png"]) {
      await page.setInputFiles('input[type="file"]', {
        name: nome,
        mimeType: "image/png",
        buffer: PNG_DE_UM_PIXEL,
      });
    }

    const itens = faixa.getByRole("listitem");
    await expect(itens).toHaveCount(2);
    await expect(faixa.getByText("capa")).toHaveCount(1);
    await expect(itens.first().getByText("capa")).toBeVisible();

    /*
      **Pelo endereço da prévia, não pelo selo.** O selo vive na primeira
      posição, então "o selo está na primeira" é verdade antes e depois de
      qualquer troca — a asserção passaria com a ordem intacta. O `src` é um
      blob por arquivo (`useMemo`), então ele identifica a foto, e é a única
      coisa na tela que distingue uma da outra.
    */
    const endereco = (n: number) => itens.nth(n).locator("img").getAttribute("src");
    const antes = (await endereco(1)) ?? "";
    expect(antes).not.toBe("");

    /*
      **Pelo teclado**, porque o arrasto não existe nele e as setas na tela
      saíram a pedido do PO. É o caminho de quem tecla, e é o único dos dois
      que dá para medir sem simular ponteiro.
    */
    await itens.nth(1).focus();
    await page.keyboard.press("ArrowLeft");

    await expect(async () => {
      expect(await endereco(0)).toBe(antes);
    }).toPass();
    await expect(itens.first().getByText("capa")).toBeVisible();

    // E o × mora dentro da miniatura.
    await itens.nth(1).getByRole("button", { name: "Tirar a foto 2" }).click();
    await expect(itens).toHaveCount(1);
    await expect(itens.first().locator("img")).toHaveAttribute("src", antes);
  });

  /**
   * **Várias fotos de uma vez** (PO, 10 de dezembro de 2026), com teto de 10.
   *
   * O teto nasceu junto com o `multiple`: até ali era um arquivo por ida ao
   * seletor, e ninguém mandava vinte sem querer. Escolher uma pasta inteira
   * põe duzentos arquivos numa requisição só.
   *
   * E uma foto ruim não derruba as boas — com uma por vez isso nem se
   * colocava.
   */
  test("RN39: dá para escolher várias fotos de uma vez, até 10", async ({ page }) => {
    const handle = await entrarNoApp(page, "varias");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Com muitas fotos");
    await escrever(page, "o texto vem antes das fotos");

    const campo = page.locator('input[type="file"]');
    const foto = (n: number) => ({
      name: `foto-${n}.png`,
      mimeType: "image/png",
      buffer: PNG_DE_UM_PIXEL,
    });

    // Três de uma vez, numa seleção só.
    await campo.setInputFiles([foto(1), foto(2), foto(3)]);

    const faixa = page.getByRole("list", { name: "Fotos do post" });
    const itens = faixa.getByRole("listitem");
    await expect(itens).toHaveCount(3);
    await expect(itens.first().getByText("capa")).toBeVisible();

    /*
      Mais nove, com sete vagas: entram sete, e a frase diz quantas ficaram
      de fora. O positivo (10) vem antes do negativo, senão a contagem
      passaria com a faixa parada em três.
    */
    await campo.setInputFiles([4, 5, 6, 7, 8, 9, 10, 11, 12].map(foto));
    await expect(itens).toHaveCount(10);
    /*
      **Dentro do diálogo**, e não na página: o Next mantém um
      `role="alert"` próprio para anunciar mudança de rota, e um seletor
      solto casa os dois.
    */
    await expect(page.getByRole("dialog", { name: "Novo post" }).getByRole("alert")).toContainText(
      "máximo 10 fotos",
    );

    // No teto, o botão de inserir não convida mais.
    await expect(page.getByRole("button", { name: "Inserir imagem" })).toBeDisabled();
  });

  test("as formatações sobrevivem a publicar e reabrir", async ({ page }) => {
    const handle = await entrarNoApp(page, "formato");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Com tudo que dá");
    await corpoDoPost(page).click();

    await aplicar(page, "Negrito");
    await page.keyboard.type("forte");
    await desaplicar(page, "Negrito");
    await page.keyboard.press("Enter");

    await aplicar(page, "Itálico");
    await page.keyboard.type("torto");
    await desaplicar(page, "Itálico");
    await page.keyboard.press("Enter");

    await aplicar(page, "Lista com marcadores");
    await page.keyboard.type("um item");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");

    await aplicar(page, "Citação");
    await page.keyboard.type("alguém disse");
    await page.keyboard.press("Enter");

    /*
      **Os dois degraus, e pelo nível.** O desenho passou a respeitar
      `attrs.level` em 10 de dezembro de 2026; antes ele achatava tudo em
      `h2`. Um nível achatado não some — volta com a cara do outro, sem erro
      nenhum —, então a asserção tem de ser sobre a tag, nunca sobre o texto.
    */
    await aplicar(page, "Título");
    await page.keyboard.type("uma seção");
    await page.keyboard.press("Enter");
    await aplicar(page, "Subtítulo");
    await page.keyboard.type("uma subseção");

    await page.getByRole("button", { name: "Publicar" }).click();
    await page.waitForURL(/post=com-tudo-que-da/);

    /*
     * **Pelas tags, e não pelo texto.** "forte" aparece na tela de
     * qualquer jeito; o que esta jornada precisa saber é se ele voltou
     * dentro de um `<strong>` — é exatamente aí que a formatação some
     * quando o editor oferece algo que o desenho não desenha.
     */
    const modal = page.getByRole("dialog", { name: "Post Com tudo que dá" });
    await expect(modal.locator("strong", { hasText: "forte" })).toBeVisible();
    await expect(modal.locator("em", { hasText: "torto" })).toBeVisible();
    await expect(modal.locator("li", { hasText: "um item" })).toBeVisible();
    await expect(modal.locator("blockquote", { hasText: "alguém disse" })).toBeVisible();
    await expect(modal.locator("h2", { hasText: "uma seção" })).toBeVisible();
    await expect(modal.locator("h3", { hasText: "uma subseção" })).toBeVisible();
  });

  test("a barra não oferece o que o desenho não sabe desenhar", async ({ page }) => {
    const handle = await entrarNoApp(page, "podado");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();

    const barra = page.getByRole("toolbar", { name: "Formatação do texto" });
    // O positivo primeiro: a barra chegou. Sem isto, as ausências abaixo
    // passariam com a janela ainda vazia.
    await expect(barra.getByRole("button", { name: "Negrito" })).toBeVisible();

    for (const proibido of ["Tachado", "Código", "Linha divisória"]) {
      await expect(barra.getByRole("button", { name: proibido })).toHaveCount(0);
    }
  });

  test("dois posts com o mesmo título ganham endereços diferentes", async ({ page }) => {
    const handle = await entrarNoApp(page, "mesmotitulo");

    for (let vez = 0; vez < 2; vez++) {
      await page.goto("/perfil");
      await perfilCarregado(page, handle);
      await page.getByRole("button", { name: "Novo post" }).click();
      await titulo(page).fill("Teoria do set");
      await escrever(page, "Uma faixa que ninguém reconhece.");
      await page.getByRole("button", { name: "Publicar" }).click();
      await expect(page).toHaveURL(/post=teoria-do-set/);
    }

    const slugs = await consultar<{ slug: string }>(
      `SELECT slug FROM posts
        WHERE author_id = (SELECT id FROM profiles WHERE handle = '${handle}')
        ORDER BY created_at`,
    );

    // O nome continua valendo; só o endereço ganha um número.
    expect(slugs.map((l) => l.slug)).toEqual(["teoria-do-set", "teoria-do-set-2"]);
  });

  test("o visitante não tem como escrever no blog de outra pessoa", async ({ page }) => {
    const dona = await entrarNoApp(page, "donaescreve");

    await trocarDePessoa(page, "visitaescreve");
    await page.goto(`/${dona}`);
    await perfilCarregado(page, dona);

    await expect(page.getByText("Nenhum post ainda")).toBeVisible();
    await expect(page.getByRole("button", { name: "Novo post" })).toHaveCount(0);
  });
});

/**
 * A CSP exige nonce em todo script, e o Next só o injeta em rota que
 * renderiza por requisição. As rotas abertas são cobertas em
 * `design-system.spec.ts`; estas precisam de sessão.
 *
 * O perfil **com o modal aberto** entra aqui porque é a montagem nova: um
 * Server Component dentro de `<Suspense>`, irmão da coluna. Sem nonce, o
 * navegador bloqueia todos os scripts — sem erro no build e sem teste
 * vermelho em lugar nenhum.
 */
test.describe("nonce nas telas do blog", () => {
  test("todo script leva nonce, com e sem o modal aberto", async ({ page }) => {
    const handle = await entrarNoApp(page, "nonceblog");
    await criarPost(handle, "Com nonce");

    for (const rota of ["/perfil", "/perfil?post=com-nonce", "/perfil?aba=colecao"]) {
      await page.goto(rota);
      await perfilCarregado(page, handle);

      const semNonce = await page.evaluate(() =>
        [...document.querySelectorAll("script")]
          .filter((script) => !script.hasAttribute("nonce"))
          .map((script) => script.src || "(inline)"),
      );

      expect(semNonce, `scripts sem nonce em ${rota}`).toEqual([]);
    }
  });
});

/**
 * **O post do PDF "Correções global"**, item 9 (PO, 12 de dezembro de 2026):
 * "não é necessário o tempo de leitura, a ordem deve ser Titulo, texto do
 * post, data. As imagens devem ser organizadas lado a lado ocupando todo o
 * quadro do post, chegando ao limite pode ir para baixo, deve ser possível
 * encaixar 3 thumbs por linha".
 */
test.describe("a ordem e as fotos do post", () => {
  test("título, texto e data, sem tempo de leitura", async ({ page }) => {
    const handle = await entrarNoApp(page, "ordempost");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("A ordem certa");
    await escrever(page, "o corpo do post fica no meio");
    await page.getByRole("button", { name: "Publicar" }).click();
    await page.waitForURL(/post=/);

    const modal = page.getByRole("dialog", { name: "Post A ordem certa" });
    await expect(modal.getByRole("heading", { name: "A ordem certa" })).toBeVisible();

    // O tempo de leitura sai da **tela**; a coluna no banco fica.
    await expect(modal.getByText(/min de leitura/)).toHaveCount(0);

    /*
     * A ordem é medida pela posição vertical, não pela ordem do HTML: um
     * `order` do CSS mudaria o que a pessoa lê sem mudar o DOM, e é a tela
     * que o PO está olhando.
     */
    const titulos = (await modal.getByRole("heading", { name: "A ordem certa" }).boundingBox())!;
    const corpo = (await modal.getByText("o corpo do post fica no meio").boundingBox())!;
    const data = (await modal
      .getByText(/há |agora/)
      .first()
      .boundingBox())!;

    expect(titulos.y, "o título deveria vir antes do texto").toBeLessThan(corpo.y);
    expect(corpo.y, "a data deveria vir depois do texto").toBeLessThan(data.y);
  });

  test("quatro fotos: três por linha, e a quarta desce", async ({ page }) => {
    const handle = await entrarNoApp(page, "gradepost");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Quatro retratos");
    await escrever(page, "e as fotos embaixo");
    await page.setInputFiles(
      'input[type="file"]',
      [1, 2, 3, 4].map((n) => ({
        name: `foto-${n}.png`,
        mimeType: "image/png",
        buffer: PNG_DE_UM_PIXEL,
      })),
    );
    await expect(
      page.getByRole("list", { name: "Fotos do post" }).getByRole("listitem"),
    ).toHaveCount(4);
    await page.getByRole("button", { name: "Publicar" }).click();
    await page.waitForURL(/post=/);

    const modal = page.getByRole("dialog", { name: "Post Quatro retratos" });
    const fotos = modal.getByRole("button", { name: /Abrir a imagem/ });
    await expect(fotos).toHaveCount(4);

    /*
     * **Três por linha** é afirmação sobre a posição, e é por isso que ela
     * se mede: `toBeVisible` nas quatro passa com elas empilhadas, que é
     * exatamente o desenho de antes.
     */
    const caixas = await fotos.evaluateAll((elementos) =>
      elementos.map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y })),
    );
    const primeiraLinha = caixas.filter((c) => Math.abs(c.y - caixas[0]!.y) < 4);
    expect(primeiraLinha, "as três primeiras deveriam estar na mesma linha").toHaveLength(3);
    expect(caixas[3]!.y, "a quarta deveria descer").toBeGreaterThan(caixas[0]!.y);
    expect(caixas[3]!.x, "a quarta deveria começar na esquerda").toBeCloseTo(caixas[0]!.x, 0);
  });
});

/**
 * Uma foto **grande de verdade**, em torno de 1,9 MB.
 *
 * Ruído, e não cor chapada: JPEG comprime cor chapada a quase nada, e um
 * arquivo de 3 KB não prova nada sobre limite de tamanho.
 */
async function fotoGrande(): Promise<Buffer> {
  const lado = 1200;
  const bytes = Buffer.alloc(lado * lado * 3);
  for (let i = 0; i < bytes.length; i++) bytes[i] = (Math.random() * 256) | 0;
  return sharp(bytes, { raw: { width: lado, height: lado, channels: 3 } })
    .jpeg({ quality: 100 })
    .toBuffer();
}

test.describe("o post com fotos grandes", () => {
  test("quatro fotos grandes publicam — o 413 morreu", async ({ page }) => {
    /*
     * **O defeito que o PO achou em 13 de dezembro de 2026.** Ele pôs quatro
     * fotos num post e recebeu `413 Content Too Large`: todas viajavam
     * juntas no envio, e a plataforma corta a requisição em 4,5 MB. Nenhuma
     * frase na tela, nada no servidor.
     *
     * **Esta jornada não teria pegado o defeito sozinha**, e é importante
     * dizer: o corte de 4,5 MB é da plataforma e não existe no servidor
     * local. O que ela guarda é o invariante que vale nos dois lugares —
     * **uma requisição por foto** —, contado abaixo.
     */
    const handle = await entrarNoApp(page, "quatrograndes");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    const posts: string[] = [];
    page.on("request", (requisicao) => {
      if (requisicao.method() === "POST") posts.push(requisicao.url());
    });

    const grandes = await Promise.all([fotoGrande(), fotoGrande(), fotoGrande(), fotoGrande()]);
    const total = grandes.reduce((soma, foto) => soma + foto.length, 0);
    expect(total, "as fotos do teste ficaram pequenas demais para provar algo").toBeGreaterThan(
      4.5 * 1024 * 1024,
    );

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Quatro fotos grandes");
    await escrever(page, "e elas são pesadas");
    await page.setInputFiles(
      'input[type="file"]',
      grandes.map((buffer, i) => ({ name: `grande-${i}.jpg`, mimeType: "image/jpeg", buffer })),
    );

    await expect(
      page.getByRole("list", { name: "Fotos do post" }).getByRole("listitem"),
    ).toHaveCount(4);

    /*
     * Enquanto alguma estiver subindo, Publicar fica travado dizendo isso —
     * esperar o botão habilitar é esperar os quatro recibos.
     */
    const publicar = page.getByRole("button", { name: "Publicar" });
    await expect(publicar).toBeEnabled({ timeout: 30_000 });
    await publicar.click();
    await page.waitForURL(/post=/);

    const modal = page.getByRole("dialog", { name: "Post Quatro fotos grandes" });
    await expect(modal.getByRole("button", { name: /Abrir a imagem/ })).toHaveCount(4);

    /*
     * Quatro subidas e uma publicação: cinco requisições, no mínimo. Com as
     * fotos viajando no envio seriam duas — e é essa a conta que devolvia
     * 413.
     */
    expect(
      posts.length,
      "as fotos voltaram a viajar juntas no envio — é o 413 de volta",
    ).toBeGreaterThanOrEqual(5);
  });

  test("o limite do post novo é 1.000 caracteres", async ({ page }) => {
    const handle = await entrarNoApp(page, "millimite");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill("Texto comprido");
    await escrever(page, "a".repeat(1001));

    // O contador diz o número novo, e Publicar trava.
    await expect(page.getByText(/de 1.000/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Publicar" })).toBeDisabled();
  });
});

/**
 * **As fotos de um post que já existe** — o recado do PO de 11 de dezembro
 * de 2026: "ao editar um post que já tem foto, elas não abrem em thumb e não
 * é possível remover as fotos. Após enviar uma foto ela deve manter-se em
 * thumb ao finalizar o post e caso o usuário clique em cima abrir ela".
 *
 * Eram **dois** defeitos, e o primeiro travava tudo: o documento guardado
 * tem `src`, o editor não declara esse campo e devolvia um nó de imagem sem
 * atributo nenhum — que o Zod do servidor recusa. Salvar um post com foto
 * respondia "Confira o post" e não gravava nada. Editar qualquer post com
 * foto estava impossível.
 */
test.describe("as fotos de um post que já existe", () => {
  /** Publica um post com uma foto e devolve o endereço dele. */
  async function postComFoto(page: Page, nome: string) {
    await page.getByRole("button", { name: "Novo post" }).click();
    await titulo(page).fill(nome);
    await escrever(page, "um texto antes da foto");
    await page.setInputFiles('input[type="file"]', {
      name: "foto.png",
      mimeType: "image/png",
      buffer: PNG_DE_UM_PIXEL,
    });
    await expect(
      page.getByRole("list", { name: "Fotos do post" }).getByRole("listitem"),
    ).toHaveCount(1);
    await page.getByRole("button", { name: "Publicar" }).click();
    await page.waitForURL(/post=/);
  }

  test("RN39: a foto do post publicado é miniatura, e o clique amplia", async ({ page }) => {
    const handle = await entrarNoApp(page, "thumbpost");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await postComFoto(page, "Post com retrato");

    const modal = page.getByRole("dialog", { name: "Post Post com retrato" });
    await expect(modal).toBeVisible();

    /*
      É o **mesmo** componente da contribuição: ele nomeia o botão e deixa o
      `alt` vazio, porque o navegador funde o conteúdo de um botão num nó só.
      Procurar pelo botão é o que prova que a foto virou controle.
    */
    const foto = modal.getByRole("button", { name: /Abrir a imagem/ });
    await expect(foto).toBeVisible();

    const caixa = (await foto.boundingBox())!;
    const colunaDoPost = (await modal.boundingBox())!;
    expect(caixa.width, "a foto do post voltou a ocupar a coluna inteira").toBeLessThan(
      colunaDoPost.width / 2,
    );

    await foto.click();
    const ampliada = page.getByRole("dialog", { name: /Abrir a imagem|imagem de/ }).last();
    await expect(ampliada).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(ampliada).toBeHidden();
  });

  test("RN39: editar preserva a foto, e dá para tirá-la", async ({ page }) => {
    const handle = await entrarNoApp(page, "editarfoto");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await postComFoto(page, "Post editável");

    const modal = page.getByRole("dialog", { name: "Post Post editável" });
    await modal.getByRole("button", { name: "Opções do post" }).click();
    await page.getByRole("button", { name: "Editar post" }).click();

    const editor = page.getByRole("dialog", { name: "Editar post" });
    await expect(editor).toBeVisible();

    /*
      **A foto guardada abre na faixa.** Era o que faltava: sem ela não
      havia como tirar a foto, e salvar nem chegava ao banco.
    */
    const itens = editor.getByRole("list", { name: "Fotos do post" }).getByRole("listitem");
    await expect(itens).toHaveCount(1);

    // Salvar sem mexer na foto: ela sobrevive.
    /*
      **O endereço não muda com o título** (11 de dezembro de 2026): o slug
      é escrito uma vez, no INSERT. Era o contrário, e custava o post na
      tela — o modal estava em `?post=post-editavel`, o servidor revalidava
      o perfil antes de o navegador navegar, e o post desaparecia ao
      publicar a correção. Está no `vacilos.md`.
    */
    await titulo(page).fill("Post editado");
    await editor.getByRole("button", { name: "Publicar" }).click();
    await expect(editor).toBeHidden();
    await expect(page).toHaveURL(/post=post-editavel/);

    const depois = page.getByRole("dialog", { name: "Post Post editado" });
    await expect(depois).toBeVisible();
    await expect(depois.getByRole("button", { name: /Abrir a imagem/ })).toBeVisible();

    // E agora tirá-la de verdade.
    await depois.getByRole("button", { name: "Opções do post" }).click();
    await page.getByRole("button", { name: "Editar post" }).click();

    const editorDeNovo = page.getByRole("dialog", { name: "Editar post" });
    await expect(editorDeNovo).toBeVisible();
    await editorDeNovo.getByRole("button", { name: "Tirar a foto 1" }).click();
    await expect(
      editorDeNovo.getByRole("list", { name: "Fotos do post" }).getByRole("listitem"),
    ).toHaveCount(0);

    await editorDeNovo.getByRole("button", { name: "Publicar" }).click();
    await expect(editorDeNovo).toBeHidden();

    const semFoto = page.getByRole("dialog", { name: "Post Post editado" });
    await expect(semFoto.getByRole("heading", { name: "Post editado" })).toBeVisible();
    await expect(semFoto.getByRole("button", { name: /Abrir a imagem/ })).toHaveCount(0);
  });

  /**
   * **O menu do post abre para a direita** (PO, 11 de dezembro de 2026).
   *
   * É a única exceção do Hub ao alinhamento à direita do botão: aqui o botão
   * fica no meio da tela, e o balão crescia por cima do texto do post.
   */
  test("o menu de três pontos do post abre para a direita", async ({ page }) => {
    const handle = await entrarNoApp(page, "menupost");
    await page.goto("/perfil");
    await perfilCarregado(page, handle);

    await postComFoto(page, "Post do menu");

    const modal = page.getByRole("dialog", { name: "Post Post do menu" });
    const botao = modal.getByRole("button", { name: "Opções do post" });
    await botao.click();

    const balao = page.getByRole("dialog", { name: "Opções do post" });
    await expect(balao).toBeVisible();

    const caixaDoBotao = (await botao.boundingBox())!;
    const caixaDoBalao = (await balao.boundingBox())!;

    expect(Math.round(caixaDoBalao.x), "o balão voltou a crescer para a esquerda do botão").toBe(
      Math.round(caixaDoBotao.x),
    );

    // E a frase de apoio saiu: a regra continua, a explicação não ocupa o menu.
    await expect(balao.getByText(/Posts fixados aparecem/)).toHaveCount(0);
  });
});
