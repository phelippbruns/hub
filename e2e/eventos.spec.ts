import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { consultar, esperarNoBanco } from "./apoio-banco";
import {
  alerta,
  botaoDeContribuir,
  cadastroConcluido,
  campoDeContribuicao,
  concluirOnboarding,
  criarTopico,
  esperarTopicoNoPainel,
  quemRecebeOClique,
  preencherNovaComunidade,
  seguirNoPerfil,
} from "./apoio-tela";

/**
 * Eventos (RN38).
 *
 * As regras do banco — presencial com local, uma presença por pessoa, o
 * teto de vagas — têm teste em `lib/data/eventos.db.test.ts`. Aqui é a
 * tela, e sobretudo a promessa que ela faz: **o link da sala não está na
 * página antes de confirmar presença**. Conferir só o que se vê não
 * bastaria; o endereço poderia estar no HTML, invisível.
 */

const SALA = "https://meet.exemplo.com/sala-do-teste";

function novoEmail(prefixo: string) {
  return `${prefixo}-${Date.now()}-${Math.floor(Math.random() * 10_000)}@teste.hub`;
}
function novoHandle(prefixo: string) {
  return `${prefixo}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`.slice(0, 20);
}
function novoNome(prefixo: string) {
  return `${prefixo} ${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

/** Uma data no futuro, em `AAAA-MM-DD`. */
function daquiASemanas(semanas: number) {
  return new Date(Date.now() + semanas * 7 * 864e5).toISOString().slice(0, 10);
}

/** Cria a conta e devolve o `@`, que a jornada da marcação precisa. */
async function entrarNoApp(page: Page, prefixo: string): Promise<string> {
  const handle = novoHandle("ev");

  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa dos Eventos");
  await page.getByLabel("Email").fill(novoEmail(prefixo));
  await page.getByLabel("@").fill(handle);
  await page.getByLabel("Senha", { exact: true }).fill("senhaboa123");
  await page.getByLabel("Data de nascimento").fill(`${new Date().getUTCFullYear() - 25}-03-10`);

  const caixa = page.getByRole("checkbox");
  await caixa.click();
  await expect(caixa).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Continuar" }).click();

  await cadastroConcluido(page);
  await concluirOnboarding(page);

  return handle;
}

async function minhaComunidade(page: Page, prefixo: string): Promise<string> {
  await preencherNovaComunidade(page, novoNome(prefixo));
  await page.waitForURL(/\/c\/[^/]+$/);
  return new URL(page.url()).pathname;
}

/**
 * A janela de criar evento.
 *
 * O botão da aba e o de enviar **se chamam igual** — "Criar evento", como o
 * protótipo pede —, então o de enviar só pode ser procurado dentro da
 * janela. Sem escopo, `getByRole` acha dois e reprova com "strict mode
 * violation", que não diz nada sobre a causa.
 */
function janelaDeEvento(page: Page) {
  return page.getByRole("dialog", { name: "Novo evento" });
}

/** Cria um evento online com sala, e espera o banco confirmar. */
async function criarEncontroOnline(page: Page, comunidade: string, titulo: string) {
  await page.goto(`${comunidade}?aba=eventos`);
  await page.getByRole("button", { name: "Criar evento" }).click();

  const janela = janelaDeEvento(page);
  await janela.getByLabel("Nome do evento").fill(titulo);
  await janela.getByLabel("Data").fill(daquiASemanas(1));
  await janela.getByLabel("Hora").fill("16:00");
  await janela.getByLabel("Link do evento").fill(SALA);
  await janela.getByRole("button", { name: "Criar evento" }).click();
  await esperarNoBanco(
    `SELECT 1 FROM events WHERE title = '${titulo.replace(/'/g, "''")}' AND deleted_at IS NULL`,
  );
}

/**
 * O id do encontro, pelo título.
 *
 * **O mais recente**, e isso não é zelo: havia três cópias desta função neste
 * arquivo, e duas pegavam `linhas[0]` de uma consulta **sem ordem**. Dois
 * testes usaram o mesmo título ("Mutirão de capa"), e o segundo passou a
 * eleger o destaque da conversa do encontro **do outro** — a jornada
 * reprovava dizendo "o destaque não apareceu", que não aponta para nada.
 *
 * A primeira correção exigia **exatamente uma linha**, e estava errada: a CI
 * repete o teste que falha, a repetição cria o mesmo encontro de novo, e a
 * segunda tentativa reprovava com "achei 2 — título repetido entre testes?".
 * A resposta errada para a pergunta certa. Pegar o mais recente resolve os
 * dois casos: é sempre o que este teste acabou de criar.
 *
 * É a mesma correção que `e2e/ciclo.spec.ts` já carrega escrita, por um
 * motivo idêntico — e eu não a tinha lido.
 */
async function idDoEvento(titulo: string) {
  const linhas = await consultar<{ id: string }>(
    `SELECT id FROM events
      WHERE title = '${titulo.replace(/'/g, "''")}' AND deleted_at IS NULL
      ORDER BY created_at DESC LIMIT 1`,
  );
  expect(linhas, `nenhum encontro chamado "${titulo}" chegou ao banco`).toHaveLength(1);
  return linhas[0]!.id;
}

async function outraPessoa(context: BrowserContext, prefixo: string) {
  const contexto = await context.browser()!.newContext({
    baseURL: test.info().project.use.baseURL,
  });
  const visita = await contexto.newPage();
  // O `@` volta junto: a jornada de compartilhar precisa dele para seguir de
  // volta, e raspá-lo da tela devolvia `string | null`.
  const handle = await entrarNoApp(visita, prefixo);
  return { contexto, visita, handle };
}

test.describe("RN38: o link da sala só vai para quem confirmou", () => {
  test("antes de confirmar, o endereço não está nem no HTML da página", async ({ page }) => {
    await entrarNoApp(page, "sala");
    const comunidade = await minhaComunidade(page, "Com Sala");
    await criarEncontroOnline(page, comunidade, "Crítica de portfólio");

    await page.goto(`${comunidade}?aba=eventos`);
    await expect(page.getByText("Crítica de portfólio")).toBeVisible();

    /*
      O ponto inteiro da feature. Esconder com CSS deixaria o endereço no
      código-fonte, e um link de sala aberta numa comunidade pública é um
      convite para quem a comunidade não chamou.
    */
    const html = await page.content();
    expect(html).not.toContain(SALA);
    await expect(page.getByText(/aparece aqui para quem confirmar/)).toBeVisible();
  });

  test("depois de confirmar o link chega, e cancelar o tira de volta", async ({ page }) => {
    await entrarNoApp(page, "confirma");
    const comunidade = await minhaComunidade(page, "Com Confirma");
    await criarEncontroOnline(page, comunidade, "Crítica de portfólio");

    await page.goto(`${comunidade}?aba=eventos`);
    await page.getByRole("button", { name: "Confirmar presença" }).click();

    await expect(page.getByRole("link", { name: SALA })).toBeVisible();
    await expect(page.getByText("1 confirmado")).toBeVisible();
    await esperarNoBanco(`SELECT 1 FROM event_attendances`);

    await page.getByRole("button", { name: "Você vai" }).click();
    await expect(page.getByRole("link", { name: SALA })).toHaveCount(0);
    await esperarNoBanco(`SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM event_attendances)`);
  });
});

test.describe("vagas", () => {
  test("lotado: o botão desaparece e o servidor recusa a vaga que não existe", async ({
    page,
    context,
  }) => {
    await entrarNoApp(page, "lotado");
    const comunidade = await minhaComunidade(page, "Com Lotado");

    // Um encontro presencial com uma vaga só — o mínimo do formulário é 2,
    // então o teste usa 2 e preenche as duas.
    await page.goto(`${comunidade}?aba=eventos`);
    await page.getByRole("button", { name: "Criar evento" }).click();
    const janela = janelaDeEvento(page);
    await janela.getByLabel("Nome do evento").fill("Oficina de massinha");
    await janela.getByLabel("Data").fill(daquiASemanas(1));
    await janela.getByLabel("Hora").fill("14:00");
    await janela.getByRole("button", { name: "Presencial" }).click();
    await janela.getByLabel("Local").fill("Vila Madalena, São Paulo");
    await janela.getByLabel("Vagas (opcional)").fill("2");
    await janela.getByRole("button", { name: "Criar evento" }).click();
    await esperarNoBanco(`SELECT 1 FROM events WHERE title = 'Oficina de massinha'`);

    await page.goto(`${comunidade}?aba=eventos`);
    await page.getByRole("button", { name: "Confirmar presença" }).click();
    await expect(page.getByText("1 vaga")).toBeVisible();

    // Duas outras pessoas: a primeira pega a última vaga, a segunda vê "Lotado".
    const primeira = await outraPessoa(context, "lotado2");
    await primeira.visita.goto(comunidade);
    await primeira.visita.getByRole("button", { name: /^Entrar em/ }).click();
    await esperarNoBanco(`SELECT 1 FROM memberships m JOIN communities c ON c.id = m.community_id
      WHERE c.slug = '${comunidade.replace("/c/", "")}' AND m.profile_id <> c.created_by_id`);
    await primeira.visita.goto(`${comunidade}?aba=eventos`);
    await primeira.visita.getByRole("button", { name: "Confirmar presença" }).click();
    await expect(primeira.visita.getByText("2 confirmados")).toBeVisible();

    const segunda = await outraPessoa(context, "lotado3");
    await segunda.visita.goto(comunidade);
    await segunda.visita.getByRole("button", { name: /^Entrar em/ }).click();
    /*
      Esperar a entrada firmar antes de abrir a aba, como a primeira pessoa
      já fazia. Sem isto a aba podia carregar com a pessoa ainda de fora, e
      quem está de fora vê "Confirmar presença" — o botão que abre a janela
      de entrar — em vez de "Lotado". Antes da correção de 1º de novembro
      visitante não via botão nenhum, e a corrida ficava escondida.
    */
    await expect(segunda.visita.getByRole("button", { name: /^Membro de/ })).toBeVisible();
    await segunda.visita.goto(`${comunidade}?aba=eventos`);
    const cartao = segunda.visita.locator("article");
    await expect(cartao.getByRole("button", { name: "Lotado" })).toBeVisible();
    await expect(cartao.getByRole("button", { name: "Confirmar presença" })).toHaveCount(0);

    // E o banco não ganhou uma terceira linha.
    const linhas = await consultar<{ n: string }>(`SELECT count(*) AS n FROM event_attendances`);
    expect(linhas[0]?.n).toBe("2");

    await primeira.contexto.close();
    await segunda.contexto.close();
  });
});

test.describe("criar o evento", () => {
  test("presencial pede local; online oferece a sala no lugar dele", async ({ page }) => {
    await entrarNoApp(page, "formato");
    const comunidade = await minhaComunidade(page, "Com Formato");

    await page.goto(`${comunidade}?aba=eventos`);
    await page.getByRole("button", { name: "Criar evento" }).click();
    const janela = janelaDeEvento(page);

    // Online, de saída: o campo é o da sala.
    await expect(janela.getByLabel("Link do evento")).toBeVisible();
    await expect(janela.getByLabel("Local")).toHaveCount(0);

    await janela.getByRole("button", { name: "Presencial" }).click();
    await expect(janela.getByLabel("Local")).toBeVisible();
    await expect(janela.getByLabel("Link do evento")).toHaveCount(0);
  });

  test("data no passado é recusada, com a mensagem à vista", async ({ page }) => {
    await entrarNoApp(page, "passado");
    const comunidade = await minhaComunidade(page, "Com Passado");

    await page.goto(`${comunidade}?aba=eventos`);
    await page.getByRole("button", { name: "Criar evento" }).click();
    const janela = janelaDeEvento(page);
    await janela.getByLabel("Nome do evento").fill("Ontem");
    /*
      O campo tem `min` com o dia de hoje, então o navegador já barraria —
      por isso o teste preenche pelo DOM, que é o caminho de quem manda o
      formulário por fora. O servidor é quem precisa recusar.
    */
    await janela.getByLabel("Data").evaluate((campo: HTMLInputElement) => {
      // Sem tirar o `min`, o próprio navegador barra o envio e o servidor
      // nunca é chamado — e é o servidor que precisa recusar.
      campo.removeAttribute("min");
      campo.value = "2020-01-01";
      campo.dispatchEvent(new Event("input", { bubbles: true }));
      campo.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await janela.getByLabel("Hora").fill("10:00");
    await janela.getByRole("button", { name: "Criar evento" }).click();

    await expect(alerta(page)).toContainText(/futuro/i);
  });

  test("a aba conta os eventos que ainda vão acontecer", async ({ page }) => {
    await entrarNoApp(page, "contaev");
    const comunidade = await minhaComunidade(page, "Com Conta");
    await criarEncontroOnline(page, comunidade, "Crítica de portfólio");

    await page.goto(comunidade);
    await expect(page.getByRole("tab", { name: /Eventos/ })).toContainText("1");
  });
});

/**
 * **O evento aberto no centro da comunidade** (pedido do PO, 25 de novembro
 * de 2026).
 *
 * O que ele reclamou: clicar em "Ver evento" na coluna da direita abria a aba
 * Eventos inteira, a coluna desaparecia e a pessoa tinha de procurar de novo,
 * na lista, o encontro que ela acabou de escolher.
 *
 * Agora o evento ocupa o centro por `?evento=<id>`, e a coluna fica ao lado —
 * o que só é possível porque o painel do tópico **não monta** junto. A
 * precedência entre aba, tópico e evento é função pura, com teste de unidade
 * próprio (`features/comunidades/shared.test.ts`); aqui se mede a tela.
 */
/**
 * **O encontro abre no painel, exatamente como o tópico.**
 *
 * Correção do PO em 29 de novembro de 2026. Até então o encontro ocupava o
 * centro, com um título "Evento", um link "Todos os eventos" e uma seção
 * "Comentários" — uma **terceira** forma de abrir conversa, que nenhuma outra
 * tela do Hub usa. A reversão está no `vacilos.md`.
 *
 * O que estas jornadas medem é a forma: o painel, a lista que fica no centro,
 * a coluna que sai, os controles do cartão que continuam funcionando, e o que
 * o painel do encontro **não** tem.
 */
test.describe("o encontro abre no modal", () => {
  /**
   * A coluna da direita, que sai de cena quando o painel abre.
   *
   * `.first()` não é desleixo: a coluna chega num `<Suspense>`, e durante o
   * fluxo da resposta o espaço reservado e a versão resolvida **coexistem no
   * HTML**. Sem isto o `toBeVisible` acha dois elementos e reprova com
   * "strict mode violation", que fala do seletor e não do que se quer saber.
   * Qualquer uma delas visível quer dizer "a coluna está na tela", e o CSS
   * que a esconde com o painel aberto (`body[data-painel]`) esconde as duas.
   */
  function coluna(page: Page) {
    return page.locator("[data-resumo]").first();
  }

  /** Espera o fluxo da resposta terminar: uma coluna só no HTML. */
  async function colunaAssentada(page: Page) {
    await expect(page.locator("[data-resumo]")).toHaveCount(1);
  }

  /**
   * **O ajudante `painelHidratado` deixou de ser necessário, e isto conta
   * por quê — porque trocá-lo por nada, calado, seria perder a barreira.**
   *
   * Ele esperava a coluna de resumo sumir. O painel lateral vinha no HTML do
   * servidor, então `toBeVisible` ficava verde antes de o JavaScript existir
   * — e aí Esc não fechava nada, porque o ouvinte do teclado não estava
   * registrado. O sinal era a coluna sumir, porque quem a escondia era um
   * `useEffect`, e efeito não roda antes da hidratação.
   *
   * Desde 11 de dezembro de 2026 o encontro abre numa `Janela`, que é
   * **portal e só existe depois da hidratação**: ela devolve `null` no
   * servidor e no primeiro desenho do navegador. Então o diálogo estar
   * visível **é** o diálogo estar hidratado — a espera passou a ser a
   * própria asserção que já estava escrita em cada teste.
   *
   * E a coluna de resumo não sai mais da tela, então o sinal antigo ficaria
   * **verde na hora**, sem esperar nada: um ajudante que não espera é pior
   * do que nenhum, porque dá a impressão de que alguém está olhando.
   */

  /** O encontro aberto, pelo nome que o leitor de tela anuncia. */
  function painel(page: Page, titulo: string) {
    return page.getByRole("dialog", { name: `Encontro ${titulo}` });
  }

  const cartaoDe = (page: Page, texto: string) =>
    page.locator("article").filter({ hasText: texto }).first();

  test("clicar no cartão abre o modal por cima, e a página atrás fica inteira", async ({
    page,
  }) => {
    await entrarNoApp(page, "painel");
    const comunidade = await minhaComunidade(page, "Com Painel");
    await criarEncontroOnline(page, comunidade, "Leitura coletiva");
    await criarEncontroOnline(page, comunidade, "Mutirão de capa");

    await page.goto(`${comunidade}?aba=eventos`);
    // A coluna está lá antes de abrir: é com este estado que o depois é
    // comparado, e é o positivo que torna qualquer zero medível.
    await colunaAssentada(page);
    await expect(coluna(page)).toBeVisible();

    await cartaoDe(page, "Leitura coletiva").click();

    await expect(painel(page, "Leitura coletiva")).toBeVisible();
    await expect(page).toHaveURL(/[?&]evento=/);

    // **A lista continua no centro**, e é dela que se pula de um para o outro.
    await expect(page.getByRole("main").getByText("Mutirão de capa")).toBeVisible();

    /*
      **A coluna fica**, e isto era o contrário até 11 de dezembro de 2026.

      Ela saía porque o painel lateral dividia a largura com a página, e
      painel mais coluna mais lista davam três faixas estreitas. Um modal
      não divide nada: esconder a coluna agora faria a página **atrás do
      véu** reflowar ao abrir e ao fechar — a pessoa voltaria para uma tela
      diferente da que deixou, que é o contrário do que o PO pediu.
    */
    await expect(coluna(page)).toBeVisible();

    /*
      E a terceira forma de abrir conversa não existe mais. O zero vem
      **depois** do painel visível, que é o positivo — `toHaveCount(0)` é a
      única asserção do Playwright satisfeita pelo nada.
    */
    await expect(page.getByRole("heading", { name: "Comentários" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Todos os eventos" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Evento", exact: true })).toHaveCount(0);
  });

  /**
   * **Pular de um encontro para o outro passa por fechar, e isso é a troca.**
   *
   * Com o painel lateral era um clique: a lista ficava ao lado, clicável.
   * Com o modal há um véu por cima, e véu que escurece é véu que intercepta
   * o clique — é o preço do "fundo escurecido" que o PO pediu em 11 de
   * dezembro de 2026, e está no `vacilos.md`.
   *
   * O teste mede as duas metades, porque as duas podem errar caladas: que o
   * véu de fato está por cima da lista (um `pointer-events: none` esquecido
   * deixaria a lista clicável e o Hub com duas conversas abertas), e que o
   * caminho de dois passos funciona.
   */
  test("pular de um encontro para o outro passa por fechar", async ({ page }) => {
    await entrarNoApp(page, "pular");
    const comunidade = await minhaComunidade(page, "Com Pular");
    await criarEncontroOnline(page, comunidade, "Primeiro encontro");
    await criarEncontroOnline(page, comunidade, "Segundo encontro");

    /*
      **Uma janela alta o bastante para os dois cartões**, porque a medida do
      véu só existe para o que está na tela: `quemRecebeOClique` usa
      `elementFromPoint`, que é coordenada de janela.

      Rolar até o segundo antes de abrir o primeiro não resolve — clicar no
      primeiro rola de volta para ele, e o segundo sai da tela outra vez. A
      correção de 11 de dezembro escondia isso atrás de alguns pixels de
      sorte: na suíte inteira ela devolveu "fora da janela", que é a resposta
      honesta de uma medida impossível.
    */
    await page.setViewportSize({ width: 1280, height: 1400 });
    await page.goto(`${comunidade}?aba=eventos`);

    const outro = page
      .getByRole("main")
      .locator("article")
      .filter({ hasText: "Segundo encontro" })
      .first();

    await cartaoDe(page, "Primeiro encontro").click();
    await expect(painel(page, "Primeiro encontro")).toBeVisible();

    /*
      O cartão continua visível atrás — e o clique não chega nele: quem
      está no ponto é o véu. `toBeVisible` ficaria verde com a lista
      clicável.

      A janela alta acima é o que torna esta medida possível: o ponto medido
      é coordenada de janela, e o que está fora dela não tem ponto para
      medir.
    */
    expect(await quemRecebeOClique(page, outro)).toBe("modal");

    /*
     * E o caminho de dois passos leva ao outro encontro.
     *
     * A espera pela URL sem `evento=` não é zelo. Fechar é navegação de
     * cliente: o diálogo sai da tela na hora (estado local, para o véu não
     * ficar preso esperando o servidor), e a navegação continua atrás.
     * Clicar no segundo cartão nesse meio tempo manda o clique para uma
     * lista que vai ser substituída — o segundo encontro não abria, e o
     * teste acusava o cartão.
     */
    await page.getByRole("button", { name: "Fechar encontro" }).click();
    await expect(painel(page, "Primeiro encontro")).toHaveCount(0);
    await expect.poll(() => new URL(page.url()).searchParams.get("evento")).toBeNull();

    await outro.click();
    await expect(painel(page, "Segundo encontro")).toBeVisible();
  });

  test("o endereço colado abre o modal, e a aba acende sozinha", async ({ page }) => {
    await entrarNoApp(page, "colado");
    const comunidade = await minhaComunidade(page, "Com Colado");
    await criarEncontroOnline(page, comunidade, "Encontro por link");
    const evento = await idDoEvento("Encontro por link");

    // Sem `aba=` de propósito: a aba Eventos tem de acender pelo encontro,
    // senão o centro mostraria a lista de tópicos com um encontro ao lado.
    await page.goto(`${comunidade}?evento=${evento}`);

    await expect(painel(page, "Encontro por link")).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Eventos/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("com `?t=` junto, abre só o modal do encontro", async ({ page }) => {
    await entrarNoApp(page, "disputa");
    const comunidade = await minhaComunidade(page, "Com Disputa");
    await criarEncontroOnline(page, comunidade, "Mesa de abertura");
    await criarTopico(page, comunidade, "Tópico que não deve abrir");
    await esperarTopicoNoPainel(page);
    const topico = new URL(page.url()).searchParams.get("t")!;

    const evento = await idDoEvento("Mesa de abertura");
    await page.goto(`${comunidade}?aba=eventos&t=${topico}&evento=${evento}`);

    await expect(painel(page, "Mesa de abertura")).toBeVisible();
    // Um painel, nunca dois.
    await expect(page.getByRole("dialog", { name: /^Tópico / })).toHaveCount(0);
  });

  /**
   * **Trocar de aba passou a exigir fechar, e isto reescreveu o teste.**
   *
   * Com o painel lateral as abas ficavam ao lado e aceitavam clique: dava
   * para pular para Membros com o encontro aberto, e o painel fechava
   * junto. O véu do modal cobre **toda** a página — e isso inclui a barra
   * de abas, a busca e os filtros, não só a lista.
   *
   * É a consequência mais larga da troca, e a mais fácil de descobrir por
   * acidente: a primeira versão deste teste continuou clicando na aba e
   * **expirou em um minuto**, reprovando com "timeout" em vez de dizer que
   * havia um véu na frente. Por isso a medida é `elementFromPoint`, e a
   * jornada afirma as duas metades — fechado, a aba volta a ser uma aba.
   */
  test("com o modal aberto a aba não aceita clique; fechado, ela troca", async ({ page }) => {
    await entrarNoApp(page, "troca");
    const comunidade = await minhaComunidade(page, "Com Troca");
    await criarEncontroOnline(page, comunidade, "Encontro que sai da tela");
    const evento = await idDoEvento("Encontro que sai da tela");

    await page.goto(`${comunidade}?aba=eventos&evento=${evento}`);
    await expect(painel(page, "Encontro que sai da tela")).toBeVisible();

    // A aba está na tela, e o clique não chega nela.
    const abaMembros = page.getByRole("tab", { name: "Membros" });
    expect(await quemRecebeOClique(page, abaMembros)).toBe("modal");

    // Fechado, ela volta a ser uma aba.
    await page.getByRole("button", { name: "Fechar encontro" }).click();
    await expect(painel(page, "Encontro que sai da tela")).toHaveCount(0);
    await expect.poll(() => new URL(page.url()).searchParams.get("evento")).toBeNull();

    await abaMembros.click();
    // Positivo primeiro: a aba carregada é o sinal de que a navegação acabou.
    await expect(page.getByRole("heading", { name: "Membros" })).toBeVisible();
    await expect(page).not.toHaveURL(/evento=/);
  });

  test("encontro que não existe mostra a lista, não 404", async ({ page }) => {
    await entrarNoApp(page, "fantasma");
    const comunidade = await minhaComunidade(page, "Com Fantasma");
    await criarEncontroOnline(page, comunidade, "Encontro de verdade");

    const resposta = await page.goto(
      `${comunidade}?aba=eventos&evento=ffffffff-ffff-4fff-8fff-ffffffffffff`,
    );

    /*
      **O código importa tanto quanto a tela.** Um 404 aqui diria que a
      comunidade não existe, por causa de um id velho num link colado — e o
      404 desta rota pertence à comunidade, não ao encontro.
    */
    expect(resposta?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Eventos" })).toBeVisible();
    await expect(page.getByText("Encontro de verdade")).toBeVisible();
    await expect(page.getByRole("dialog", { name: /^Encontro / })).toHaveCount(0);
  });

  test("fechar e Esc mantêm a aba Eventos", async ({ page }) => {
    await entrarNoApp(page, "fechar");
    const comunidade = await minhaComunidade(page, "Com Fechar");
    await criarEncontroOnline(page, comunidade, "Encontro que fecha");
    const evento = await idDoEvento("Encontro que fecha");

    await page.goto(`${comunidade}?aba=eventos&evento=${evento}`);
    await expect(painel(page, "Encontro que fecha")).toBeVisible();

    await page.getByRole("button", { name: "Fechar encontro" }).click();

    /*
      `expect.poll` e não `waitForURL`: fechar é navegação do cliente, sem
      recarregar documento, e o `waitForURL` espera um "load" que não vem.

      **A aba fica.** Antes o fechar montava `/c/<slug>` do zero e apagava a
      aba junto — fechar um encontro devolvia a lista de tópicos, que não é de
      onde a pessoa veio.
    */
    await expect.poll(() => new URL(page.url()).search).toContain("aba=eventos");
    await expect.poll(() => new URL(page.url()).search).not.toContain("evento=");
    await expect(coluna(page)).toBeVisible();

    // Esc faz o mesmo.
    await page.goto(`${comunidade}?aba=eventos&evento=${evento}`);
    await expect(painel(page, "Encontro que fecha")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect.poll(() => new URL(page.url()).search).toContain("aba=eventos");
    await expect.poll(() => new URL(page.url()).search).not.toContain("evento=");
  });

  /**
   * **A alça do encontro saiu, junto com a do tópico.**
   *
   * Aqui havia uma jornada que arrastava a largura do painel e exigia que
   * ela sobrevivesse a recarregar — o cookie era o mesmo do tópico. Ela
   * deixou de ter objeto em 11 de dezembro de 2026: o PO trocou o painel
   * lateral por um modal de largura fixa, e a alça, o cookie e a conta de
   * largura saíram do Hub.
   *
   * O que ela guardava continua guardado, e dizer onde importa porque
   * apagar barreira sem olhar o que ela segurava é o jeito mais barato de
   * perder uma: a largura do modal é a do fluxo de criação, medida em
   * `e2e/janela.spec.ts` ("em 1280 px é cartão centrado").
   */

  test("o painel do encontro não oferece apagar a conversa", async ({ page }) => {
    /*
      Quem organiza é o autor da conversa, e autor apaga tópico (RN08) — então
      sem esta ausência quem marcou o encontro apagaria a área de comentários
      dele num clique. A recusa também está na camada de dados
      (`lib/data/conversa-do-evento.db.test.ts`), porque trava só na tela é
      trava que a próxima ação ignora.
    */
    await entrarNoApp(page, "semapagar");
    const comunidade = await minhaComunidade(page, "Com SemApagar");
    await criarEncontroOnline(page, comunidade, "Encontro sem apagar");
    const evento = await idDoEvento("Encontro sem apagar");

    await page.goto(`${comunidade}?aba=eventos&evento=${evento}`);
    const aside = painel(page, "Encontro sem apagar");
    await expect(aside).toBeVisible();

    // O positivo: compartilhar e fechar estão lá, então o cabeçalho carregou.
    await expect(aside.getByRole("button", { name: /^Compartilhar / })).toBeVisible();
    await expect(aside.getByRole("button", { name: "Fechar encontro" })).toBeVisible();

    await expect(aside.getByRole("button", { name: "Mais opções" })).toHaveCount(0);
  });
});

/**
 * **Os controles do cartão continuam funcionando com o cartão clicável.**
 *
 * O cartão inteiro virou um link esticado, e um link esticado cobre tudo que
 * não for levantado acima dele. Cada um destes botões era um clique que
 * passaria a abrir o painel em silêncio — nada quebraria, a pessoa só
 * deixaria de conseguir confirmar presença.
 */
test.describe("o cartão abre, e os controles dele não", () => {
  test("confirmar presença confirma, e não abre o painel", async ({ page }) => {
    await entrarNoApp(page, "confirma");
    const comunidade = await minhaComunidade(page, "Com Confirma");
    await criarEncontroOnline(page, comunidade, "Encontro de confirmar");

    await page.goto(`${comunidade}?aba=eventos`);
    await page.getByRole("button", { name: "Confirmar presença" }).click();

    await esperarNoBanco(`
      SELECT 1 FROM event_attendances a JOIN events e ON e.id = a.event_id
       WHERE e.title = 'Encontro de confirmar'`);
    // Confirmado, o botão passa a dizer "Você vai" — e é por ele que se cancela.
    await expect(page.getByRole("button", { name: "Você vai" })).toBeVisible();
    expect(new URL(page.url()).searchParams.get("evento"), "o clique abriu o painel").toBeNull();
  });

  test("copiar o link da sala não abre o painel", async ({ page }) => {
    await entrarNoApp(page, "copia");
    const comunidade = await minhaComunidade(page, "Com Copia");
    await criarEncontroOnline(page, comunidade, "Encontro com sala");

    await page.goto(`${comunidade}?aba=eventos`);
    await page.getByRole("button", { name: "Confirmar presença" }).click();
    // O endereço da sala só chega depois de confirmar (RN38).
    await expect(page.getByRole("button", { name: "Copiar" })).toBeVisible();

    await page.getByRole("button", { name: "Copiar" }).click();

    /*
      **Não confiro o "Copiado".** `navigator.clipboard` exige permissão que o
      navegador da jornada não concede, então o botão não troca de texto — e
      medir isso seria medir a permissão, não o Hub. O que esta jornada existe
      para provar é outra coisa: o clique **não** abriu o painel. O botão
      continua na tela, que é o positivo antes da contagem zero.
    */
    await expect(page.getByRole("button", { name: /^Copi/ })).toBeVisible();
    expect(new URL(page.url()).searchParams.get("evento"), "o clique abriu o painel").toBeNull();
  });

  test("o `@` de quem organiza leva ao perfil, e não ao painel", async ({ page }) => {
    const handle = await entrarNoApp(page, "arroba");
    const comunidade = await minhaComunidade(page, "Com Arroba");
    await criarEncontroOnline(page, comunidade, "Encontro do anfitrião");

    await page.goto(`${comunidade}?aba=eventos`);
    await page
      .getByRole("main")
      .getByRole("link", { name: `@${handle}` })
      .first()
      .click();

    // O dono cai em /perfil, não em /<handle> — é o endereço próprio dele.
    await page.waitForURL(/\/perfil$/);
    expect(new URL(page.url()).searchParams.get("evento")).toBeNull();
  });

  test("o endereço da sala abre em aba nova, e não o painel", async ({ page }) => {
    await entrarNoApp(page, "sala");
    const comunidade = await minhaComunidade(page, "Com Sala");
    await criarEncontroOnline(page, comunidade, "Encontro da sala");

    await page.goto(`${comunidade}?aba=eventos`);
    await page.getByRole("button", { name: "Confirmar presença" }).click();

    const link = page.getByRole("link", { name: SALA });
    await expect(link).toBeVisible();
    // `target="_blank"`: abre fora, então a medida é o atributo, não o clique.
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("href", SALA);
    expect(new URL(page.url()).searchParams.get("evento")).toBeNull();
  });

  test("o número de contribuições fica no cartão, como texto", async ({ page }) => {
    await entrarNoApp(page, "conta");
    const comunidade = await minhaComunidade(page, "Com Conta");
    await criarEncontroOnline(page, comunidade, "Encontro que conta");
    const evento = await idDoEvento("Encontro que conta");

    await page.goto(`${comunidade}?aba=eventos&evento=${evento}`);
    await expect(page.getByRole("dialog", { name: "Encontro Encontro que conta" })).toBeVisible();

    await campoDeContribuicao(page).fill("Eu levo o café");
    await botaoDeContribuir(page).click();
    await esperarNoBanco(
      `SELECT 1 FROM answers WHERE text = 'Eu levo o café' AND deleted_at IS NULL`,
    );

    await page.goto(`${comunidade}?aba=eventos`);

    /*
      Escopo no cartão do encontro, e não na página: "1 contribuição" aparece
      em seis lugares da comunidade — a linha sob a capa, a coluna da direita,
      o contador de 24 horas. Sem escopo o `getByText` acha todos e reprova
      com "strict mode violation", que fala do seletor e não do defeito.
    */
    const cartao = page
      .getByRole("main")
      .locator("article")
      .filter({ hasText: "Encontro que conta" });
    await expect(cartao.getByText(/1 contribuição/)).toBeVisible();

    // E não é link: o cartão todo já é o clique.
    await expect(cartao.getByRole("link", { name: /contribuiç/ })).toHaveCount(0);
  });
});

/**
 * **Contribuir no encontro é contribuir num tópico.**
 *
 * O compositor, a estrela (RN15), a marcação `@` e o atalho de enviar são os
 * mesmos objetos — é o ganho de o encontro ter um tópico por baixo. Estas
 * jornadas medem que nada disso precisou de regra nova.
 */
test.describe("contribuir no encontro", () => {
  const cartaoDe = (page: Page, texto: string) =>
    page.locator("article").filter({ hasText: texto }).first();

  test("contribuir funciona, com estrela e com `@`", async ({ page }) => {
    const handle = await entrarNoApp(page, "coment");
    const comunidade = await minhaComunidade(page, "Com Coment");
    await criarEncontroOnline(page, comunidade, "Oficina de roteiro");
    const evento = await idDoEvento("Oficina de roteiro");

    await page.goto(`${comunidade}?aba=eventos&evento=${evento}`);
    await expect(page.getByRole("dialog", { name: "Encontro Oficina de roteiro" })).toBeVisible();

    const texto = `Levo o primeiro ato @${handle}`;
    await campoDeContribuicao(page).fill(texto);
    await botaoDeContribuir(page).click();
    await esperarNoBanco(
      `SELECT 1 FROM answers WHERE text LIKE 'Levo o primeiro ato%' AND deleted_at IS NULL`,
    );

    const cartao = cartaoDe(page, "Levo o primeiro ato");
    await expect(cartao).toBeVisible();

    /*
      **A marcação é o que prova que não há regra nova aqui.** O `@` virou
      link porque a contribuição passou pelo mesmo analisador de marcações de
      qualquer outra — ninguém escreveu uma linha para isso valer no encontro.

      Procurado **dentro do parágrafo escrito**: o cartão também traz o `@` de
      quem assina, com o mesmo texto, e um `getByRole` no cartão inteiro acha
      os dois e reprova com "strict mode violation".
    */
    const escrito = cartao.locator("p").filter({ hasText: "Levo o primeiro ato" });
    await expect(escrito.getByRole("link", { name: `@${handle}` })).toBeVisible();

    // E a estrela (RN15), pelo mesmo motivo.
    const estrela = cartao.getByRole("button", { name: /estrela/ });
    await estrela.click();
    await expect(estrela).toHaveText("1");
    await esperarNoBanco(`
      SELECT 1 FROM answer_stars s JOIN answers a ON a.id = s.answer_id
       WHERE a.text LIKE 'Levo o primeiro ato%'`);

    await page.reload();
    await expect(cartaoDe(page, "Levo o primeiro ato")).toBeVisible();
  });

  test("Enter não publica; Ctrl+Enter publica", async ({ page }) => {
    // A mesma regra do tópico, e ela vale aqui **porque é o mesmo compositor**.
    await entrarNoApp(page, "atalho");
    const comunidade = await minhaComunidade(page, "Com Atalho");
    await criarEncontroOnline(page, comunidade, "Ensaio geral");
    const evento = await idDoEvento("Ensaio geral");

    await page.goto(`${comunidade}?aba=eventos&evento=${evento}`);
    const campo = campoDeContribuicao(page);
    await expect(campo).toBeVisible();

    await campo.fill("Primeira linha");
    await campo.press("Enter");
    await expect(campo).toHaveValue("Primeira linha\n");

    await campo.fill("Fica combinado então");
    await campo.press("ControlOrMeta+Enter");
    await esperarNoBanco(
      `SELECT 1 FROM answers WHERE text = 'Fica combinado então' AND deleted_at IS NULL`,
    );
    await expect(cartaoDe(page, "Fica combinado então")).toBeVisible();
  });

  /**
   * Movimento de ontem **na conversa do encontro**, e o ciclo vira.
   *
   * Direto no banco porque nenhum caminho do produto deixa escolher quando
   * uma contribuição aconteceu. Sem acento grave nos comentários do SQL — ele
   * fecharia este template, e já fechou três vezes neste projeto.
   */
  async function aConversaVenceuOCiclo(eventoId: string) {
    await consultar(`
      WITH alvo AS (
        SELECT id, author_id FROM topics
         WHERE event_id = '${eventoId}' AND deleted_at IS NULL
      )
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), alvo.id, alvo.author_id, 'comentario da janela',
             hub_ciclo_anterior(now()) + interval '1 minute'
        FROM alvo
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
        SELECT id, author_id FROM topics
         WHERE event_id = '${eventoId}' AND deleted_at IS NULL
      )
      INSERT INTO answers (id, topic_id, author_id, text, created_at)
      SELECT gen_random_uuid(), alvo.id, alvo.author_id, 'comentario da janela', greatest(hub_ciclo_atual(now()), now() - interval '1 minute')
        FROM alvo
    `);
    await consultar(`SELECT hub_virar_ciclo(hub_ciclo_atual(now()))`);
  }

  test("o destaque do encontro abre o painel do encontro", async ({ page }) => {
    await entrarNoApp(page, "destaque");
    const comunidade = await minhaComunidade(page, "Com Destaque");
    await criarEncontroOnline(page, comunidade, "Mutirão do destaque");
    const evento = await idDoEvento("Mutirão do destaque");

    await aConversaVenceuOCiclo(evento);

    await page.goto(comunidade);

    const destaque = page.getByRole("link").filter({ hasText: "Mutirão do destaque" }).first();
    await expect(destaque, "o destaque do dia não apareceu na comunidade").toBeVisible();

    /*
      **O endereço é medido, e não só clicado.** Um destaque apontando para
      `?t=evento:<id>` abriria a comunidade sem painel nenhum — sem erro, sem
      404, e com a jornada passando se ela só conferisse que algo aparece.
    */
    await expect(destaque).toHaveAttribute("href", /[?&]evento=/);
    await expect(destaque).not.toHaveAttribute("href", /[?&]t=/);
    expect(await destaque.getAttribute("href")).toContain(`evento=${evento}`);

    await destaque.click();
    await expect(page.getByRole("dialog", { name: "Encontro Mutirão do destaque" })).toBeVisible();
    await expect(page.getByText("comentario da janela").first()).toBeVisible();
  });

  test("e o destaque do Início também abre o encontro", async ({ page }) => {
    await entrarNoApp(page, "ini");
    const comunidade = await minhaComunidade(page, "Com Ini");
    await criarEncontroOnline(page, comunidade, "Leitura de madrugada");
    const evento = await idDoEvento("Leitura de madrugada");

    await aConversaVenceuOCiclo(evento);

    await page.goto("/inicio");
    /*
      **Sem título de seção desde o feed** (3 de dezembro de 2026): o Início
      é uma lista só, e o destaque é um cartão dentro dela. Quem prova que ele
      está ali é o cartão escuro, pelo rótulo que ele carrega.

      Esta jornada pegou uma regressão de verdade: a consulta do feed nasceu
      filtrando `event_id IS NULL` no destaque, e com isso a conversa de um
      encontro deixava de concorrer — contra a decisão do PO de 29 de
      novembro. O filtro saiu, e o motivo está escrito na consulta.
    */
    /*
      **No feed, e só nele.** Desde 15 de dezembro de 2026 as Recomendações
      têm um cartão escuro próprio — o destaque da **rede** —, e os dois
      convivem na mesma tela de propósito: um é das suas comunidades, no
      topo do feed; o outro é do Hub inteiro, depois de "Você está em dia".
      Sem o recorte, esta jornada reprova por achar dois onde espera um.
    */
    const feed = page.getByRole("region", { name: "Feed do Início" });
    await expect(feed.locator("article", { hasText: "EM DESTAQUE" })).toBeVisible();

    /*
      **A âncora do destaque é vazia**, desde que o × passou para dentro do
      cartão (5 de dezembro de 2026): ela é `absolute inset-0`, irmã dos
      controles, e não envolve mais o conteúdo. Então ela não se acha por
      `hasText` — acha-se pelo nome acessível, que é o nome da conversa.
    */
    const destaque = feed.getByRole("link", { name: "Leitura de madrugada" });
    await expect(destaque).toHaveAttribute("href", /[?&]evento=/);

    /*
      **O endereço abre o encontro aqui, no Início** (item 11, 11 de dezembro
      de 2026): o parâmetro leva a comunidade junto, porque fora de
      `/c/<com>` não há de onde tirá-la, e a barra chega codificada.
    */
    const href = await destaque.getAttribute("href");
    expect(href).toContain(`%2F${evento}`);
    expect(new URL(href!, "http://local").pathname).toBe("/inicio");

    await destaque.click();
    await expect(page.getByRole("dialog", { name: "Encontro Leitura de madrugada" })).toBeVisible();
    expect(new URL(page.url()).pathname, "saiu do Início").toBe("/inicio");
  });
});

/**
 * **Compartilhar o encontro, e o cartão que chega abrir o encontro.**
 *
 * Esta jornada mede o que eu teria suposto: o botão de compartilhar do painel
 * é o do tópico, sem nenhuma linha nova, e o cartão que chega na Cabine
 * resolve o endereço pela função que o PR 3 ensinou a traduzir. Supor que
 * funciona era barato; o cartão apontar para um painel que não abre também
 * seria — ninguém reclamaria, a conversa só não abriria.
 */
test.describe("compartilhar o encontro", () => {
  test("o cartão chega na Cabine e abre o encontro no painel", async ({ page, context }) => {
    const anfitria = await entrarNoApp(page, "share");
    const comunidade = await minhaComunidade(page, "Com Share");
    await criarEncontroOnline(page, comunidade, "Encontro compartilhado");
    const evento = await idDoEvento("Encontro compartilhado");

    /*
      Compartilhar lista **quem me segue** (RN18), então a outra pessoa
      precisa seguir primeiro. E com o laço mútuo a Cabine começa na hora, sem
      convite (RN20) — por isso as duas se seguem.
    */
    const outra = await outraPessoa(context, "share2");
    await seguirNoPerfil(outra.visita, anfitria);
    await seguirNoPerfil(page, outra.handle);

    await page.goto(`${comunidade}?aba=eventos&evento=${evento}`);
    const painel = page.getByRole("dialog", { name: "Encontro Encontro compartilhado" });
    await expect(painel).toBeVisible();

    await painel.getByRole("button", { name: /^Compartilhar / }).click();

    /*
      Os mesmos passos da jornada que compartilha um tópico
      (`e2e/cabines.spec.ts`), de propósito: é o **mesmo** botão e a mesma
      folha, e é isso que esta jornada existe para provar.

      O nome não distingue — `entrarNoApp` chama todo mundo de "Pessoa dos
      Eventos" —, então a busca estreita a lista e o grupo dá o escopo.
    */
    await page.getByLabel("Buscar pessoas").fill("Pessoa dos Eventos");
    await page.getByRole("group", { name: "Pessoas" }).getByRole("button").first().click();
    await page.getByRole("button", { name: /^Enviar para 1 pessoa/ }).click();
    await expect(page.getByText(/Enviado para 1 pessoa/)).toBeVisible();

    /*
      A Cabine é aberta pelo endereço, e não procurada na lista: as duas
      contas se chamam igual, e caçar a linha certa numa lista de homônimos é
      caçar por sorte. O id vem do banco, que é quem sabe.
    */
    const cabines = await consultar<{ id: string }>(
      `SELECT c.id FROM cabins c ORDER BY c.created_at DESC LIMIT 1`,
    );
    expect(cabines, "a Cabine não foi aberta pelo compartilhamento").toHaveLength(1);

    await outra.visita.goto(`/cabines/${cabines[0]!.id}`);

    const cartao = outra.visita.getByRole("link", { name: /Encontro compartilhado/ });
    await expect(cartao, "o cartão do encontro não chegou na Cabine").toBeVisible();

    /*
      **O endereço é medido antes do clique.** Um cartão apontando para
      `?t=evento:<id>` abriria a comunidade sem painel nenhum — e a jornada
      passaria se só conferisse que algo aparece depois do clique.
    */
    expect(await cartao.getAttribute("href")).toContain(`evento=${evento}`);

    await cartao.click();
    await expect(
      outra.visita.getByRole("dialog", { name: "Encontro Encontro compartilhado" }),
    ).toBeVisible();

    await outra.contexto.close();
  });
});
