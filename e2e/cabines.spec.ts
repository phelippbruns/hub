import { execFileSync } from "node:child_process";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { esperarNoBanco } from "./apoio-banco";
import {
  cadastroConcluido,
  concluirOnboarding,
  preencherNovaComunidade,
  seguirNoPerfil,
  abrirConvites,
  criarTopico,
  esperarTopicoNoPainel,
  enderecoAtual,
} from "./apoio-tela";

/**
 * Cabine (F13): a conversa privada que começa por convite.
 *
 * As regras — quantas pessoas cabem, o limite de convites, a recusa
 * silenciosa, o encerramento — têm 24 casos em `lib/data/cabines.db.test.ts`.
 * Aqui fica o que **só a tela prova**: o caminho inteiro de convidar até
 * conversar, e a mensagem chegando sem recarregar.
 */

function unico(p: string) {
  return `${p}${Date.now() % 100000}${Math.floor(Math.random() * 1000)}`;
}

/**
 * O serviço de Realtime está de pé?
 *
 * **A CI roda esta jornada.** `.github/workflows/ci.yml` exclui
 * `imgproxy,studio,edge-runtime,logflare,vector,supavisor,postgres-meta` —
 * e `realtime` **não** está nessa lista. Este comentário dizia o contrário
 * até 24 de novembro de 2026, e a frase errada me fez descartar uma CI
 * vermelha como "o teste nem roda lá": ela rodava, e estava certa.
 *
 * A porteira continua existindo para quem roda sem o serviço de pé — o
 * Supabase local pode subir sem ele —, e é **barulhenta de propósito**: o
 * motivo aparece no relatório, em vez de um teste que some.
 */
function temRealtime(): boolean {
  try {
    const nomes = execFileSync(
      "docker",
      ["ps", "--filter", "name=supabase_realtime", "--format", "{{.Names}}"],
      { encoding: "utf8" },
    );
    return nomes.trim().length > 0;
  } catch {
    return false;
  }
}

/**
 * Cria conta e passa pelo onboarding. Devolve o @ e o nome de quem entrou.
 *
 * O nome é **único**, e não "Pessoa <papel>": a CI repete cada teste que
 * falha, e cada repetição deixava mais uma "Pessoa real" no banco. O clique
 * pelo nome então achava três, quatro, cinco pessoas e reprovava por
 * ambiguidade, não pelo que o teste queria verificar.
 */
async function entrarNoApp(page: Page, prefixo: string): Promise<{ handle: string; nome: string }> {
  const handle = unico("c").slice(0, 20);
  const nome = `Pessoa ${unico(prefixo)}`;

  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill(nome);
  await page.getByLabel("Email").fill(`${unico(prefixo)}@teste.hub`);
  await page.getByLabel("@").fill(handle);
  await page.getByLabel("Senha", { exact: true }).fill("senhaboa123");
  await page.getByLabel("Data de nascimento").fill(`${new Date().getUTCFullYear() - 25}-03-10`);

  const caixa = page.getByRole("checkbox");
  await caixa.click();
  await expect(caixa).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Continuar" }).click();

  await cadastroConcluido(page);

  /*
   * As duas pessoas do teste escolhem pelo mesmo caminho — os primeiros
   * chips da lista — então caem nas mesmas comunidades. É isso que faz a
   * RN21 ser satisfeita: convidar exige comunidade em comum.
   */
  await concluirOnboarding(page);
  await expect(page).toHaveURL(/\/inicio/);

  return { handle, nome };
}

/** Uma segunda pessoa, em sessão própria. */
async function outraSessao(browser: Browser, prefixo: string) {
  const contexto = await browser.newContext();
  const page = await contexto.newPage();
  const { handle, nome } = await entrarNoApp(page, prefixo);
  return { contexto, page, handle, nome };
}

/** Convida pela tela 18 e devolve quando o convite estiver no banco. */
async function convidar(page: Page, nomeDaPessoa: string, mensagem: string) {
  await page.goto("/cabines/nova");

  // Pela busca, e não pela lista: com o Hub cheio a pessoa não está entre
  // os primeiros nomes — foi assim que descobrimos que a busca não buscava.
  await page.getByLabel("Buscar pessoas").fill(nomeDaPessoa);
  await page
    .getByRole("group", { name: "Pessoas" })
    .getByRole("button", { name: nomeDaPessoa })
    .click();
  await page.getByLabel("Mensagem do convite").fill(mensagem);
  await page.getByRole("button", { name: "Enviar convites" }).click();
  await page.waitForURL(/\/cabines$/);
}

test.describe("convidar e aceitar", () => {
  test("RN20: a Cabine só aparece para quem aceitou", async ({ page, browser }) => {
    await entrarNoApp(page, "convida");
    const outra = await outraSessao(browser, "aceita");

    try {
      await convidar(page, outra.nome, "vi sua resposta, bora conversar?");

      // Quem convidou ainda não tem conversa nenhuma: a Cabine não começou.
      await expect(page.getByText("Nenhuma conversa ainda")).toBeVisible();
      // Mas vê que o convite saiu, com a opção de cancelar (RN22).
      await abrirConvites(page);
      await expect(page.getByText(`Convite para ${outra.nome}`)).toBeVisible();

      // Quem recebeu vê o convite, com a mensagem.
      await outra.page.goto("/cabines");
      await abrirConvites(outra.page);
      await expect(outra.page.getByText("vi sua resposta, bora conversar?")).toBeVisible();

      await outra.page.getByRole("link", { name: /^Ver o convite de/ }).click();
      await expect(
        outra.page.getByRole("heading", { name: /quer conversar com você/ }),
      ).toBeVisible();

      // A tela diz por que aquela pessoa pôde convidar (RN21).
      await expect(outra.page.getByText("Comunidades em comum")).toBeVisible();
      // E que recusar é silencioso (RN22).
      await expect(outra.page.getByText(/não é avisado se você recusar/)).toBeVisible();

      await outra.page.getByRole("button", { name: "Aceitar" }).click();
      await outra.page.waitForURL(/\/cabines\/[0-9a-f-]+$/);

      // Agora os dois têm a conversa.
      await page.goto("/cabines");
      await expect(page.getByText("Nenhuma conversa ainda")).toHaveCount(0);
    } finally {
      await outra.contexto.close();
    }
  });

  test("RN22: recusar não deixa rastro para quem convidou", async ({ page, browser }) => {
    await entrarNoApp(page, "recusado");
    const outra = await outraSessao(browser, "recusa");

    try {
      await convidar(page, outra.nome, "oi");

      await outra.page.goto("/cabines");
      await abrirConvites(outra.page);
      await outra.page.getByRole("link", { name: /^Ver o convite de/ }).click();
      await outra.page.getByRole("button", { name: "Recusar" }).click();
      await outra.page.waitForURL(/\/cabines$/);

      await esperarNoBanco(`SELECT 1 FROM cabin_invites WHERE status = 'declined'`);

      /*
       * Nem conversa fantasma, nem aviso. Uma Cabine vazia aparecendo e
       * sumindo da lista contaria que houve recusa — e a recusa é para ser
       * silenciosa.
       */
      await page.goto("/cabines");
      await expect(page.getByText("Nenhuma conversa ainda")).toBeVisible();
      await expect(page.getByRole("link", { name: /^Ver o convite/ })).toHaveCount(0);
    } finally {
      await outra.contexto.close();
    }
  });
});

test.describe("a conversa em tempo real", () => {
  test("a mensagem chega na outra aba sem recarregar", async ({ page, browser }) => {
    /*
     * **O envelope deste teste é maior, e a conta está aqui.**
     *
     * Ele leva 24 s quando tudo corre bem, contra o teto padrão de 60 s — e
     * dentro desse tempo há duas esperas que não são defeito: a **primeira**
     * entrega depois de o serviço de Realtime subir custa cerca de 10 s (ele
     * monta a replicação ao receber o primeiro interessado), com até 30 s de
     * margem, e o atraso de 10 s que este teste **impõe** à revalidação para
     * obrigar o nome a vir da assinatura. Mais dois cadastros, um convite e
     * um aceite.
     *
     * Com a máquina ocupada isso passa de 60 s, e a falha é um "timeout" sem
     * nome — que parece defeito de entrega e é só o envelope. Reprovou duas
     * vezes assim.
     *
     * **O que não muda é o critério do PO:** "menos de 2 segundos, sem
     * recarregar" continua sendo medido com 2 s, na asserção lá embaixo.
     * Aqui só se afrouxa quanto tempo o teste pode levar **inteiro** — nunca
     * quanto a mensagem pode demorar.
     */
    test.setTimeout(120_000);

    test.skip(
      !temRealtime(),
      "o serviço de Realtime não está de pé (a CI sobe o Supabase com -x realtime)",
    );

    await entrarNoApp(page, "tempo");
    const outra = await outraSessao(browser, "real");

    try {
      await convidar(page, outra.nome, "bora");

      await outra.page.goto("/cabines");
      await abrirConvites(outra.page);
      await outra.page.getByRole("link", { name: /^Ver o convite de/ }).click();
      await outra.page.getByRole("button", { name: "Aceitar" }).click();
      await outra.page.waitForURL(/\/cabines\/[0-9a-f-]+$/);

      const endereco = new URL(outra.page.url()).pathname;

      // Quem convidou abre a mesma Cabine e **fica parado**.
      await page.goto(endereco);
      await expect(page.getByRole("button", { name: "Enviar" })).toBeVisible();

      /*
       * Esperar o botão **na aba que envia**, e não só na que recebe.
       *
       * O formulário é cliente: clicar antes de a tela hidratar não envia
       * nada, a mensagem nunca chega a existir, e este teste acusava
       * "a mensagem não chegou pelo Realtime" — culpando a entrega por um
       * envio que não aconteceu. O banco ficava sem a linha.
       */
      // Observa a conversa **antes** do envio: se o nome errado aparecer
      // por um instante e for corrigido, o estado final não contaria.
      /*
       * **Segura a volta do servidor, para o nome ter de vir do tempo real.**
       *
       * O Realtime entrega a linha crua de `messages`, que tem `author_id` e
       * nenhum nome — a tabela não guarda nome. Quando a tela não resolvia
       * esse id, a mensagem aparecia como "Pessoa que saiu do Hub" e só era
       * corrigida quando o servidor mandasse a lista resolvida.
       *
       * Isso torna o defeito **invisível para quem olha o estado final**:
       * escrevi a asserção assim primeiro e ela passou com o defeito em pé.
       * Observar o piscar também não serve — ele dura o que a rede demorar,
       * e aqui a rede é local: o teste virava uma moeda.
       *
       * Segurando a revalidação, a única fonte possível do nome é a
       * assinatura. Se ela não souber dizer quem enviou, isto reprova —
       * sempre, não quando dá sorte. Em produção o servidor está em São
       * Paulo, então o que aqui seria um piscar é um nome parado na tela,
       * que foi como o PO o encontrou.
       */
      /*
       * **Uma mensagem de aquecimento antes da medida.**
       *
       * A **primeira** entrega depois que o serviço de Realtime sobe custa
       * cerca de **dez segundos** — ele monta a replicação ao receber o
       * primeiro interessado. Medido em 25 de novembro de 2026, com a
       * máquina livre: 10.356 ms na primeira, 785 ms na segunda, 282 ms na
       * terceira. E o `globalSetup` reinicia esse serviço antes da suíte,
       * então a primeira entrega da rodada é sempre a cara.
       *
       * Sem isto, o teste media o aquecimento e não a entrega, e reprovava
       * por dez segundos num critério de dois. Eu cheguei a atribuir essa
       * falha a "máquina ocupada" no `faustao.md`; a medida com a máquina
       * livre derrubou a explicação.
       *
       * **O critério do PO não muda:** "menos de 2 segundos, sem
       * recarregar" é sobre uma conversa em andamento, que é o que as
       * pessoas vivem — não sobre a primeira mensagem depois de o servidor
       * reiniciar. O aquecimento é o que faz o teste medir isso.
       */
      const aquecimento = `aquecendo ${Date.now()}`;
      await expect(outra.page.getByRole("button", { name: "Enviar" })).toBeVisible();
      await outra.page.getByRole("textbox", { name: "Mensagem" }).fill(aquecimento);
      await outra.page.getByRole("button", { name: "Enviar" }).click();
      await expect(
        page.getByRole("region", { name: "Conversa" }).getByText(aquecimento),
        "nem a mensagem de aquecimento chegou: o Realtime não está entregando",
      ).toBeVisible({ timeout: 30_000 });

      await page.route(
        (url) => url.searchParams.has("_rsc"),
        async (rota) => {
          await new Promise((pronto) => setTimeout(pronto, 10_000));
          await rota.continue();
        },
      );

      const texto = `mensagem de ${Date.now()}`;
      await expect(outra.page.getByRole("button", { name: "Enviar" })).toBeVisible();
      await outra.page.getByRole("textbox", { name: "Mensagem" }).fill(texto);
      await outra.page.getByRole("button", { name: "Enviar" }).click();

      /*
       * O critério de aceite: menos de 2 segundos, **sem recarregar**. Se o
       * Realtime não estiver publicado, a assinatura conecta, não dá erro
       * nenhum e nada chega — este teste é o que separa os dois casos.
       */
      /*
       * Dentro da conversa, não na tela toda: desde que a lista passou a
       * ficar ao lado, o mesmo texto aparece duas vezes — na prévia da
       * linha e no balão.
       */
      await expect(
        page.getByRole("region", { name: "Conversa" }).getByText(texto),
        "a mensagem não chegou pelo Realtime",
      ).toBeVisible({ timeout: 2000 });

      /*
       * **E de quem ela é.** O Realtime entrega a linha crua de `messages`,
       * que tem o id do autor e nenhum nome — a tabela não guarda nome. Sem
       * resolver esse id a tela caía no texto de reserva, "Pessoa que saiu
       * do Hub", e ficava assim até alguém recarregar: a busca ao servidor
       * acontece **uma vez**, ao assinar o canal, nunca a cada mensagem.
       *
       * A jornada conferia só que a mensagem chegava. Chegava mesmo — com o
       * nome de outra pessoa.
       */
      const balao = page
        .getByRole("region", { name: "Conversa" })
        .locator("div", { hasText: texto })
        .last();
      await expect(balao, "a mensagem chegou com o nome errado").toContainText(outra.nome);

      await expect(page.getByText("Pessoa que saiu do Hub")).toHaveCount(0);
    } finally {
      await outra.contexto.close();
    }
  });

  test("quem não participa não abre a Cabine, e nem descobre que ela existe", async ({
    page,
    browser,
  }) => {
    await entrarNoApp(page, "dentro");
    const outra = await outraSessao(browser, "aceitou");
    const estranha = await outraSessao(browser, "fora");

    try {
      await convidar(page, outra.nome, "oi");
      await outra.page.goto("/cabines");
      await abrirConvites(outra.page);
      await outra.page.getByRole("link", { name: /^Ver o convite de/ }).click();
      await outra.page.getByRole("button", { name: "Aceitar" }).click();
      await outra.page.waitForURL(/\/cabines\/[0-9a-f-]+$/);

      const endereco = new URL(outra.page.url()).pathname;

      // 404, e não 403: "você não tem permissão" confirmaria que a Cabine
      // existe, e a RN20 diz que ela é privada.
      const resposta = await estranha.page.goto(endereco);
      expect(resposta?.status()).toBe(404);
    } finally {
      await outra.contexto.close();
      await estranha.contexto.close();
    }
  });
});

test.describe("compartilhar para a Cabine (F14)", () => {
  test("o cartão do tópico chega na conversa e leva até ele", async ({ page, browser }) => {
    test.slow();
    const { handle: meuHandle } = await entrarNoApp(page, "compartilha");
    const outra = await outraSessao(browser, "recebe");

    try {
      // Primeiro a Cabine, para o cartão ter onde cair.
      await convidar(page, outra.nome, "oi");
      await outra.page.goto("/cabines");
      await abrirConvites(outra.page);
      await outra.page.getByRole("link", { name: /^Ver o convite de/ }).click();
      await outra.page.getByRole("button", { name: "Aceitar" }).click();
      await outra.page.waitForURL(/\/cabines\/[0-9a-f-]+$/);
      const cabine = new URL(outra.page.url()).pathname;

      // Um tópico para compartilhar.
      await preencherNovaComunidade(page, `Para Compartilhar ${Date.now()}`);
      await page.waitForURL(/\/c\/[^/]+$/);
      const comunidade = new URL(page.url()).pathname;

      await criarTopico(page, comunidade, "assunto do teste");
      await esperarTopicoNoPainel(page, "assunto-do-teste");
      const endereco = enderecoAtual(page);

      /*
       * **Quem recebe precisa me seguir** (RN18, desde 5 de novembro).
       *
       * Antes a folha listava quem dividia comunidade comigo, e aceitar o
       * convite da Cabine já bastava. Agora não: a lista é de seguidores,
       * e esta linha é a regra nova aparecendo na jornada.
       */
      await seguirNoPerfil(outra.page, meuHandle);
      await esperarNoBanco(`
        SELECT 1 FROM follows f
          JOIN profiles p ON p.id = f.followed_profile_id
         WHERE p.handle = '${meuHandle}' AND f.target = 'profile'`);

      await page.goto(endereco);
      await page.getByRole("button", { name: /^Compartilhar/ }).click();
      await page.getByLabel("Buscar pessoas").fill(outra.nome);
      await page
        .getByRole("group", { name: "Pessoas" })
        .getByRole("button", { name: outra.nome })
        .click();
      await page.getByRole("button", { name: /^Enviar para 1 pessoa/ }).click();
      await expect(page.getByText(/Enviado para 1 pessoa/)).toBeVisible();

      // O cartão está na conversa que já existia, e leva ao tópico.
      await outra.page.goto(cabine);
      const cartao = outra.page.getByRole("link", { name: /assunto do teste/ });
      await expect(cartao).toBeVisible();
      await cartao.click();
      await outra.page.waitForURL(`**${endereco}`);
    } finally {
      await outra.contexto.close();
    }
  });
});

test.describe("RN23: quem pode te convidar", () => {
  test("desligar nas Configurações tira você da lista de quem convida", async ({
    page,
    browser,
  }) => {
    const eu = await entrarNoApp(page, "fechada");
    const outra = await outraSessao(browser, "tentando");

    try {
      // Antes: ela aparece para ser convidada.
      await outra.page.goto("/cabines/nova");
      await outra.page.getByLabel("Buscar pessoas").fill(eu.nome);
      await expect(
        outra.page.getByRole("group", { name: "Pessoas" }).getByRole("button", { name: eu.nome }),
      ).toBeVisible();

      await page.goto("/configuracoes");
      await page.getByRole("switch", { name: "Aceitar convites de Cabine" }).click();
      await expect(page.getByText("Ninguém pode te convidar.")).toBeVisible();

      // Depois: some da lista, em vez de recusar só na hora de enviar.
      await outra.page.goto("/cabines/nova");
      await outra.page.getByLabel("Buscar pessoas").fill(eu.nome);
      await expect(outra.page.getByText("Nenhuma pessoa com esse nome.")).toBeVisible();
    } finally {
      await outra.contexto.close();
    }
  });
});

/*
 * O visual da Cabine (rodada de acabamento).
 *
 * Três medidas que a tela promete e que só o navegador prova: a lista ao
 * lado da conversa, o contador legível, e o campo alinhado com os botões.
 */
test.describe("a Cabine de duas colunas", () => {
  test("a lista fica ao lado da conversa, com 340 px", async ({ page, browser }) => {
    await entrarNoApp(page, "duas");
    const outra = await outraSessao(browser, "colunas");

    try {
      await convidar(page, outra.nome, "bora");
      await outra.page.goto("/cabines");
      await abrirConvites(outra.page);
      await outra.page.getByRole("link", { name: /^Ver o convite de/ }).click();
      await outra.page.getByRole("button", { name: "Aceitar" }).click();
      await outra.page.waitForURL(/\/cabines\/[0-9a-f-]+$/);

      const lista = outra.page.getByRole("region", { name: "Suas Cabines" });
      const conversa = outra.page.getByRole("region", { name: "Conversa" });

      // As duas ao mesmo tempo: é o que diferencia esta tela da de antes,
      // em que ler uma conversa escondia a lista.
      await expect(lista).toBeVisible();
      await expect(conversa).toBeVisible();

      const caixa = await lista.boundingBox();
      expect(Math.round(caixa!.width)).toBe(340);
    } finally {
      await outra.contexto.close();
    }
  });

  test("o número de não lidas é claro sobre fundo escuro", async ({ page, browser }) => {
    await entrarNoApp(page, "contador");
    const outra = await outraSessao(browser, "naolidas");

    try {
      await convidar(page, outra.nome, "bora");
      await outra.page.goto("/cabines");
      await abrirConvites(outra.page);
      await outra.page.getByRole("link", { name: /^Ver o convite de/ }).click();
      await outra.page.getByRole("button", { name: "Aceitar" }).click();
      await outra.page.waitForURL(/\/cabines\/[0-9a-f-]+$/);

      const caixa = outra.page.getByRole("textbox", { name: "Mensagem" });
      await expect(outra.page.getByRole("button", { name: "Enviar" })).toBeVisible();
      await caixa.fill("chegou mensagem");
      await outra.page.getByRole("button", { name: "Enviar" }).click();
      await expect(caixa).toHaveValue("", { timeout: 15_000 });

      // Quem não abriu a conversa vê o número na lista.
      await page.goto("/cabines");
      const contador = page.getByLabel(/não lida/);
      await expect(contador).toBeVisible({ timeout: 15_000 });

      /*
       * Na referência, uma regra do texto da prévia pintava este número de
       * ink — e ele sumia no próprio fundo. A cor tem de vir da pílula.
       */
      await expect(contador).toHaveCSS("color", "rgb(255, 255, 255)");
      await expect(contador).toHaveCSS("background-color", "rgb(30, 26, 51)");
    } finally {
      await outra.contexto.close();
    }
  });

  test("o campo e os três botões ficam no mesmo eixo", async ({ page, browser }) => {
    await entrarNoApp(page, "eixo");
    const outra = await outraSessao(browser, "campo");

    try {
      await convidar(page, outra.nome, "bora");
      await outra.page.goto("/cabines");
      await abrirConvites(outra.page);
      await outra.page.getByRole("link", { name: /^Ver o convite de/ }).click();
      await outra.page.getByRole("button", { name: "Aceitar" }).click();
      await outra.page.waitForURL(/\/cabines\/[0-9a-f-]+$/);

      /*
       * Os quatro centros na mesma linha.
       *
       * É o que mais escapa num campo que cresce: basta um botão alinhado
       * pelo topo para ele subir sozinho quando o texto vira duas linhas.
       */
      const meio = async (nome: string) => {
        // `exact`: o campo de arquivo escondido se chama "Adicionar imagem
        // à mensagem", e sem isto o seletor pega os dois.
        const caixa = await outra.page
          .getByRole(nome === "Mensagem" ? "textbox" : "button", { name: nome, exact: true })
          .boundingBox();
        return caixa!.y + caixa!.height / 2;
      };

      const campo = await meio("Mensagem");
      for (const botao of ["Adicionar imagem", "Adicionar GIF", "Enviar"]) {
        expect(Math.abs((await meio(botao)) - campo), `${botao} fora do eixo`).toBeLessThan(1);
      }
    } finally {
      await outra.contexto.close();
    }
  });
});

/*
 * Os acertos que você apontou nas telas novas.
 *
 * Cinco medidas, todas de coisas que somem em silêncio: um contorno no
 * lugar errado, um texto fora do centro, um menu que empurra a página, e
 * uma busca que promete o que o servidor recusa.
 */
/**
 * Duas pessoas que se seguem, que é quem pode conversar sem convite.
 *
 * Fora de qualquer `describe`: dois grupos de teste precisam dela, e
 * duplicá-la seria a quarta vez nesta suíte que um passo copiado quebra em
 * vários lugares de uma vez.
 */
async function duasQueSeSeguem(page: Page, browser: Browser, prefixo: string) {
  const eu = await entrarNoApp(page, `${prefixo}a`);
  const outra = await outraSessao(browser, `${prefixo}b`);

  await seguirNoPerfil(page, outra.handle);
  await seguirNoPerfil(outra.page, eu.handle);

  return { eu, outra };
}

test.describe("os acertos da Cabine", () => {
  test("buscar e clicar num nome abre a conversa, na mesma tela", async ({ page, browser }) => {
    const { outra } = await duasQueSeSeguem(page, browser, "busca");

    try {
      await page.goto("/cabines");
      await page.getByLabel("Buscar Cabines").fill(outra.handle);

      const achada = page
        .getByRole("group", { name: "Pessoas para conversar" })
        .getByText(`@${outra.handle}`);
      await expect(achada).toBeVisible({ timeout: 15_000 });

      await achada.click();

      // Sem passar por convite: as duas se seguem, então a conversa começa.
      await page.waitForURL(/\/cabines\/[0-9a-f-]+$/);
      await expect(page.getByRole("region", { name: "Conversa" })).toBeVisible();
    } finally {
      await outra.contexto.close();
    }
  });

  test("quem não te segue de volta não aparece na busca", async ({ page, browser }) => {
    await entrarNoApp(page, "semlaco");
    const outra = await outraSessao(browser, "naosegue");

    try {
      // Só eu sigo: seguir de um lado não abre conversa, e a RN20 recusaria.
      await seguirNoPerfil(page, outra.handle);

      await page.goto("/cabines");
      await page.getByLabel("Buscar Cabines").fill(outra.handle);

      // Dois segundos é mais do que a busca leva; se aparecesse, apareceria.
      await page.waitForTimeout(2000);
      await expect(page.getByText(`@${outra.handle}`)).toHaveCount(0);
    } finally {
      await outra.contexto.close();
    }
  });

  test("o campo de escrever mostra o foco na pílula, não num retângulo", async ({
    page,
    browser,
  }) => {
    const { outra } = await duasQueSeSeguem(page, browser, "foco");

    try {
      await page.goto("/cabines");
      await page.getByLabel("Buscar Cabines").fill(outra.handle);
      await page
        .getByRole("group", { name: "Pessoas para conversar" })
        .getByText(`@${outra.handle}`)
        .click();
      await page.waitForURL(/\/cabines\/[0-9a-f-]+$/);

      const campo = page.getByRole("textbox", { name: "Mensagem" });
      await campo.click();

      // O contorno de 3 px desenhava um retângulo dentro da pílula. Agora
      // ele é da pílula, e o campo não desenha nada.
      await expect(campo).toHaveCSS("outline-style", "none");
      await expect(page.locator(".hub-campo-cabine")).toHaveCSS("outline-width", "3px");
    } finally {
      await outra.contexto.close();
    }
  });

  test("o menu de opções não empurra a conversa", async ({ page, browser }) => {
    const { outra } = await duasQueSeSeguem(page, browser, "menu");

    try {
      await page.goto("/cabines");
      await page.getByLabel("Buscar Cabines").fill(outra.handle);
      await page
        .getByRole("group", { name: "Pessoas para conversar" })
        .getByText(`@${outra.handle}`)
        .click();
      await page.waitForURL(/\/cabines\/[0-9a-f-]+$/);

      const campo = page.getByRole("textbox", { name: "Mensagem" });
      const antes = (await campo.boundingBox())!.y;

      await page.getByRole("button", { name: "Opções da Cabine" }).click();
      await expect(page.getByRole("button", { name: "Convidar pessoas" })).toBeVisible();

      // O menu abre por cima: nada embaixo dele se move.
      expect(Math.round((await campo.boundingBox())!.y)).toBe(Math.round(antes));
    } finally {
      await outra.contexto.close();
    }
  });
});

/**
 * Os acertos depois de usar: Enter, o nome que leva ao perfil, a bolinha
 * da barra e apagar a conversa.
 */
test.describe("acertos de uso da Cabine", () => {
  test("Enter envia, e Shift+Enter quebra linha", async ({ page, browser }) => {
    const { outra } = await duasQueSeSeguem(page, browser, "enter");

    try {
      await page.goto(`/${outra.handle}`);
      await page.getByRole("button", { name: /^Abrir uma Cabine com/ }).click();
      await page.waitForURL(/\/cabines\/[0-9a-f-]+$/, { timeout: 20_000 });

      const campo = page.getByRole("textbox", { name: "Mensagem" });

      // Shift+Enter fica no campo.
      await campo.fill("primeira linha");
      await campo.press("Shift+Enter");
      await expect(campo).toHaveValue(/primeira linha\n/);

      // Enter envia.
      await campo.fill("enviada com Enter");
      await campo.press("Enter");
      await expect(campo).toHaveValue("", { timeout: 15_000 });
      await expect(
        page.getByRole("region", { name: "Conversa" }).getByText("enviada com Enter"),
      ).toBeVisible();
    } finally {
      await outra.contexto.close();
    }
  });

  test("o nome no topo leva ao perfil da pessoa", async ({ page, browser }) => {
    const { outra } = await duasQueSeSeguem(page, browser, "nomeperfil");

    try {
      await page.goto(`/${outra.handle}`);
      await page.getByRole("button", { name: /^Abrir uma Cabine com/ }).click();
      await page.waitForURL(/\/cabines\/[0-9a-f-]+$/, { timeout: 20_000 });

      await page.getByRole("heading", { level: 1 }).getByRole("link").click();
      await page.waitForURL(/\/[a-z0-9_]+$/);
      expect(new URL(page.url()).pathname).toBe(`/${outra.handle}`);
    } finally {
      await outra.contexto.close();
    }
  });

  test("a barra lateral acende a bolinha quando chega mensagem", async ({ page, browser }) => {
    const { outra } = await duasQueSeSeguem(page, browser, "bolinha");

    try {
      await page.goto(`/${outra.handle}`);
      await page.getByRole("button", { name: /^Abrir uma Cabine com/ }).click();
      await page.waitForURL(/\/cabines\/[0-9a-f-]+$/, { timeout: 20_000 });
      const conversa = page.url();

      // Antes: nada novo para mim.
      await page.goto("/inicio");
      await expect(page.getByRole("status", { name: "Há conversa nova" })).toHaveCount(0);

      // A outra pessoa escreve.
      await outra.page.goto(conversa);
      await outra.page.getByRole("textbox", { name: "Mensagem" }).fill("oi");
      await outra.page.getByRole("button", { name: "Enviar" }).click();
      await expect(outra.page.getByRole("textbox", { name: "Mensagem" })).toHaveValue("", {
        timeout: 15_000,
      });

      await page.goto("/inicio");
      await expect(page.getByRole("status", { name: "Há conversa nova" })).toBeVisible();
    } finally {
      await outra.contexto.close();
    }
  });

  test("RN24: apagar limpa o meu lado, e o da outra pessoa fica", async ({ page, browser }) => {
    const { outra } = await duasQueSeSeguem(page, browser, "apagar");

    try {
      await page.goto(`/${outra.handle}`);
      await page.getByRole("button", { name: /^Abrir uma Cabine com/ }).click();
      await page.waitForURL(/\/cabines\/[0-9a-f-]+$/, { timeout: 20_000 });
      const conversa = page.url();

      const campo = page.getByRole("textbox", { name: "Mensagem" });
      await campo.fill("vai sumir do meu lado");
      await campo.press("Enter");
      await expect(campo).toHaveValue("", { timeout: 15_000 });

      // Numa conversa de duas, o menu oferece apagar — não sair.
      await page.getByRole("button", { name: "Opções da Cabine" }).click();
      await expect(page.getByRole("button", { name: "Sair da Cabine" })).toHaveCount(0);
      await page.getByRole("button", { name: "Apagar conversa" }).click();
      await page.getByRole("button", { name: "Apagar conversa" }).last().click();

      await page.waitForURL(/\/cabines$/, { timeout: 20_000 });
      await expect(page.getByText("Nenhuma conversa ainda")).toBeVisible();

      // A outra pessoa continua com tudo.
      await outra.page.goto(conversa);
      await expect(
        outra.page.getByRole("region", { name: "Conversa" }).getByText("vai sumir do meu lado"),
      ).toBeVisible();
    } finally {
      await outra.contexto.close();
    }
  });
});
