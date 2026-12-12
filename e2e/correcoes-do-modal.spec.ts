import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  cadastroConcluido,
  campoDeContribuicao,
  concluirOnboarding,
  criarTopico,
  esperarTopicoNoPainel,
  preencherNovaComunidade,
  botaoDeContribuir,
  aplicarTemaNaTela,
} from "./apoio-tela";
import { esperarNoBanco } from "./apoio-banco";

/**
 * As onze correções que o PO mandou em 11 de dezembro de 2026, depois de
 * abrir o tópico em modal no ar.
 *
 * O que junta estes testes é a **jornada**: tudo aqui acontece numa passada
 * só por um tópico aberto — a pílula de volta, o cartão da pergunta, os
 * controles, a caixa de escrever e a janela de desistir.
 *
 * **Nada aqui escreve o valor de um token.** O tamanho dos controles vem de
 * `design/tokens.ts`, como as outras jornadas já fazem com `MINIMUM_AGE` e
 * com o fundo da página: um `44` escrito à mão é uma segunda fonte da mesma
 * verdade, e já derrubou seis jornadas quando o tema escuro subiu um degrau.
 */

import { size, typography } from "@/design/tokens";

/** 44 px: o tamanho único de todo controle redondo (PO, 11/12/2026). */
const CONTROLE = Number.parseInt(size.btnRound, 10);
/** 22 px: o nome do tópico tem um tamanho só no Hub. */
const NOME_DO_TOPICO = typography.question.fontSize;

function unico(p: string) {
  return `${p}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`;
}

async function entrarNoApp(page: Page) {
  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa do Modal");
  await page.getByLabel("Email").fill(`${unico("modal")}@teste.hub`);
  await page.getByLabel("@").fill(unico("m").slice(0, 20));
  await page.getByLabel("Senha", { exact: true }).fill("senhaboa123");
  await page.getByLabel("Data de nascimento").fill(`${new Date().getUTCFullYear() - 25}-03-10`);

  const caixa = page.getByRole("checkbox");
  await caixa.click();
  await expect(caixa).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Continuar" }).click();

  await cadastroConcluido(page);
  await concluirOnboarding(page);
}

/** Uma comunidade nova, com um tópico aberto no modal. */
async function topicoAberto(page: Page) {
  const nome = unico("Com modal ");
  await preencherNovaComunidade(page, nome);
  await page.waitForURL(/\/c\/[^/]+$/);
  const comunidade = new URL(page.url()).pathname;

  await criarTopico(page, comunidade, "Primeira corrida");
  await esperarTopicoNoPainel(page, "primeira-corrida");

  const modal = page.getByRole("dialog", { name: "Tópico Primeira corrida" });
  await expect(modal).toBeVisible();
  return { comunidade, nome, modal };
}

/** A altura e a largura pintadas de um controle. */
async function medida(alvo: Locator) {
  await expect(alvo).toBeVisible();
  const caixa = (await alvo.boundingBox())!;
  return { largura: Math.round(caixa.width), altura: Math.round(caixa.height) };
}

test.describe("o padrão de controle do tópico", () => {
  test("todo controle redondo mede o mesmo", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    /*
      Uma contribuição primeiro: a pílula de ordenar e a estrela **só
      existem** com a lista cheia, e medir o que ainda não nasceu reprova
      por ausência em vez de medir coisa alguma.
    */
    const texto = `uma contribuição ${unico("m")}`;
    await campoDeContribuicao(modal).fill(texto);
    await campoDeContribuicao(modal).press("ControlOrMeta+Enter");
    await esperarNoBanco(`SELECT 1 FROM answers WHERE text = '${texto}'`);
    await expect(modal.getByText(texto)).toBeVisible();

    /*
      **Quadrados**, os que são só ícone. A estrela fica de fora desta lista
      porque ela cresce com o número ao lado — ela entra na asserção de
      altura logo abaixo.
    */
    const quadrados: [string, Locator][] = [
      ["fechar", modal.getByRole("button", { name: "Fechar tópico" })],
      ["compartilhar", modal.getByRole("button", { name: /^Compartilhar/ })],
      ["mais opções", modal.getByRole("button", { name: "Mais opções" })],
      ["adicionar imagem", modal.getByRole("button", { name: "Adicionar imagem" })],
      ["contribuir", botaoDeContribuir(modal)],
      ["seguir", modal.getByRole("button", { name: /Seguir o tópico/ })],
      ["ordenar por estrelas", modal.getByRole("button", { name: /Ordenar por mais estrelas/ })],
    ];

    for (const [nome, alvo] of quadrados) {
      const { largura, altura } = await medida(alvo);
      expect(altura, `${nome}: a altura saiu do padrão`).toBe(CONTROLE);
      expect(largura, `${nome}: a largura saiu do padrão`).toBe(CONTROLE);
    }

    /*
      A estrela é a exceção de **largura**, e só dela: o número ao lado faz
      o botão crescer. A altura entra no padrão como todas as outras, e a
      largura nunca fica abaixo dele.
    */
    const estrela = modal.getByRole("button", { name: /estrela/i }).first();
    const caixaDaEstrela = await medida(estrela);
    expect(caixaDaEstrela.altura, "a estrela saiu do padrão de altura").toBe(CONTROLE);
    expect(caixaDaEstrela.largura).toBeGreaterThanOrEqual(CONTROLE);
  });

  test("nenhum botão do tópico tem disco atrás do ícone", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    /*
      **O disco saiu do Hub inteiro** — PO, 12 de dezembro de 2026: "não é
      necessário esse círculo em volta dos ícones (...) e também para todo o
      sistema".

      Mede o fundo **pintado**, e não a classe: a classe some de um jeito e
      volta de outro, e o que a pessoa vê é a cor. Com o menu aberto, porque
      era aí que o disco mais aparecia — ele chegou a ser amarelo.
    */
    const compartilhar = modal.getByRole("button", { name: /^Compartilhar/ });

    // Primeiro o positivo: o menu abriu de verdade. Ler uma cor é satisfeito
    // pelo nada, e nada é o estado inicial de qualquer página.
    await compartilhar.click();
    await expect(compartilhar).toHaveAttribute("aria-expanded", "true");

    const botoes = [
      ["compartilhar, com o menu aberto", compartilhar],
      ["fechar", modal.getByRole("button", { name: "Fechar tópico" })],
      ["mais opções", modal.getByRole("button", { name: "Mais opções" })],
      ["adicionar imagem", modal.getByRole("button", { name: "Adicionar imagem" })],
      ["seguir o tópico", modal.getByRole("button", { name: /Seguir o tópico/ })],
    ] as const;

    for (const [nome, alvo] of botoes) {
      const fundo = await alvo.evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(fundo, `${nome}: voltou a ter disco`).toBe("rgba(0, 0, 0, 0)");
    }
  });

  test("botão não desenha anel de foco, e campo de texto ainda desenha", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    /*
      **Botão não mostra anel de foco** — PO, 12 de dezembro de 2026:
      "contorno dos botões não é necessário, elimine do sistema". O que ele
      viu em dois prints era este anel aparecendo **com o mouse**: o botão
      recebe o foco de volta quando o seletor de arquivo ou o menu fecham.

      O custo está registrado no `vacilos.md` — quem navega por teclado perde
      a pista — e é decisão dele.

      **As duas metades andam juntas de propósito.** Sem a segunda, este teste
      passaria verde com o sistema de foco inteiro apagado, e aí não seria uma
      decisão de produto: seria um defeito.
    */
    const fechar = modal.getByRole("button", { name: "Fechar tópico" });
    await fechar.focus();
    await expect(fechar).toBeFocused();
    await expect(fechar).toHaveCSS("outline-style", "none");

    const campo = campoDeContribuicao(modal);
    await campo.focus();
    await expect(campo).toBeFocused();
    const anel = await campo.evaluate((e) => {
      // O sinal do campo é a borda do embrulho, na cor da ação (PO, 11/12).
      const caixa = e.closest("div");
      return caixa ? getComputedStyle(caixa).borderColor : null;
    });
    const corDaAcao = await page.evaluate(() => {
      const alvo = document.createElement("span");
      alvo.style.color = getComputedStyle(document.documentElement)
        .getPropertyValue("--c-acao")
        .trim();
      document.body.append(alvo);
      const lido = getComputedStyle(alvo).color;
      alvo.remove();
      return lido;
    });
    expect(anel, "o campo de texto perdeu o sinal de foco junto com os botões").toBe(corDaAcao);
  });

  test("o olho de seguir fica a 16 px das bordas do cartão", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    const cartao = modal.locator("article.hub-destaque").first();
    const olho = modal.getByRole("button", { name: /Seguir o tópico/ });

    const caixaDoCartao = (await cartao.boundingBox())!;
    const caixaDoOlho = (await olho.boundingBox())!;

    const acima = Math.round(caixaDoOlho.y - caixaDoCartao.y);
    const direita = Math.round(
      caixaDoCartao.x + caixaDoCartao.width - (caixaDoOlho.x + caixaDoOlho.width),
    );

    expect(acima, "o olho encostou no topo do cartão").toBe(16);
    expect(direita, "o olho encostou na direita do cartão").toBe(16);
  });
});

test.describe("o cabeçalho e o cartão da pergunta", () => {
  test("a pílula da comunidade é a compacta, e leva de volta", async ({ page }) => {
    await entrarNoApp(page);
    const { comunidade, nome, modal } = await topicoAberto(page);

    const pilha = modal.getByRole("link", { name: nome, exact: true });
    const { altura } = await medida(pilha);
    expect(altura, "a pílula do tópico não é a compacta do feed").toBe(
      Number.parseInt(size.chipFeed, 10),
    );

    await pilha.click();
    await page.waitForURL((url) => url.pathname === comunidade);
    await expect(modal).toBeHidden();
  });

  test("há respiro entre a pílula e o cartão escuro", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    const pilha = modal.getByRole("link").first();
    const cartao = modal.locator("article.hub-destaque").first();

    const caixaDaPilha = (await pilha.boundingBox())!;
    const caixaDoCartao = (await cartao.boundingBox())!;

    const vao = caixaDoCartao.y - (caixaDaPilha.y + caixaDaPilha.height);
    expect(vao, "a pílula voltou a encostar no cartão").toBeGreaterThanOrEqual(8);
  });

  test("o nome do tópico aberto tem o mesmo tamanho do cartão da lista", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    const titulo = modal.locator("h1").first();
    await expect(titulo).toBeVisible();

    const tamanho = await titulo.evaluate((e) => getComputedStyle(e).fontSize);
    expect(tamanho).toBe(NOME_DO_TOPICO);
  });

  test("não há filete amarelo em volta do cartão escuro", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);
    await aplicarTemaNaTela(page, "escuro");

    const cartao = modal.locator("article.hub-destaque").first();
    await expect(cartao).toBeVisible();

    const sombra = await cartao.evaluate((e) => getComputedStyle(e).boxShadow);
    const amarelo = await page.evaluate(() => {
      const alvo = document.createElement("span");
      alvo.style.color = getComputedStyle(document.documentElement)
        .getPropertyValue("--c-sun")
        .trim();
      document.body.append(alvo);
      const lido = getComputedStyle(alvo).color;
      alvo.remove();
      return lido;
    });

    expect(sombra, "o filete amarelo voltou ao cartão de destaque").not.toContain(amarelo);
  });
});

test.describe("a caixa de contribuir", () => {
  test("o aviso de limite fica entre a caixa e os botões, e só em 240", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    /*
      **O contador permanente saiu** — PO, 12 de dezembro de 2026: "eliminar
      o contador de dígitos". O que ficou avisa no limite, e ele disse onde:
      "não pode ficar embaixo do botão de enviar onde é hoje, ele deve ficar
      embaixo da caixa de texto, deve haver espaço compatível (...) entre os
      botões de envio e caixa de texto".

      São três asserções porque são três pedidos diferentes, e cada um erra
      calado sozinho: ele pode voltar a existir sempre, pode voltar para a
      linha dos botões, e a folga pode sumir numa troca de `gap`.
    */
    const campo = campoDeContribuicao(modal);
    const aviso = modal.getByText(/ de 240/);

    await campo.fill("a".repeat(239));
    await expect(aviso, "o contador permanente voltou").toHaveCount(0);

    await campo.fill("a".repeat(240));
    await expect(aviso).toBeVisible();

    const caixaDoCampo = (await campo.boundingBox())!;
    const caixaDoAviso = (await aviso.boundingBox())!;
    const fileira = (await modal.getByRole("button", { name: "Adicionar imagem" }).boundingBox())!;

    expect(caixaDoAviso.y, "o aviso não está abaixo da caixa de texto").toBeGreaterThanOrEqual(
      caixaDoCampo.y + caixaDoCampo.height,
    );
    expect(caixaDoAviso.y, "o aviso desceu para a linha dos botões").toBeLessThan(fileira.y);
    expect(
      fileira.y - (caixaDoCampo.y + caixaDoCampo.height),
      "sumiu a folga entre a caixa e os botões",
    ).toBeGreaterThanOrEqual(8);
  });

  test("a caixa nasce com uma linha e cresce até quatro", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    const campo = campoDeContribuicao(modal);
    const vazia = (await campo.boundingBox())!;
    expect(vazia.height, "a caixa voltou a nascer com quatro linhas").toBeLessThanOrEqual(40);

    await campo.fill("a".repeat(240));
    const cheia = (await campo.boundingBox())!;
    expect(cheia.height, "a caixa não cresceu com o texto").toBeGreaterThan(vazia.height);
    expect(cheia.height, "a caixa passou de quatro linhas").toBeLessThanOrEqual(92);
  });

  test("escrever acende o avião com a cor da ação", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    const aviao = botaoDeContribuir(modal);
    const corDaAcao = await page.evaluate(() => {
      const alvo = document.createElement("span");
      alvo.style.backgroundColor = getComputedStyle(document.documentElement)
        .getPropertyValue("--c-acao")
        .trim();
      document.body.append(alvo);
      const lido = getComputedStyle(alvo).backgroundColor;
      alvo.remove();
      return lido;
    });

    /*
      **A cor é do glifo, não de um disco** — o disco saiu de todo botão de
      ícone em 12 de dezembro de 2026. A decisão do PO sobre a *cor*, de 11
      de dezembro, continua de pé: mudou quem a veste.
    */
    const apagado = await aviao.evaluate((e) => getComputedStyle(e).color);
    expect(apagado, "o avião já nascia com a cor da ação").not.toBe(corDaAcao);

    await campoDeContribuicao(modal).fill("a");
    await expect(aviao).toBeEnabled();

    const aceso = await aviao.evaluate((e) => getComputedStyle(e).color);
    expect(aceso, "um caractere não acendeu o avião").toBe(corDaAcao);

    // E não ganhou disco no caminho: nenhum botão de ícone tem fundo.
    const fundo = await aviao.evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(fundo, "o avião voltou a ter disco").toBe("rgba(0, 0, 0, 0)");
  });

  test("e o avião fica sólido, não só colorido", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    /*
      **"O botão de enviar deve ser preenchido com a cor correspondente"**
      (PO, 13 de dezembro de 2026). Perguntado entre o glifo sólido e o
      disco de volta, ele escolheu o glifo — o disco saiu do Hub inteiro em
      12 de dezembro.

      O que se mede é o `fill` do desenho, e não a cor do texto: a cor já
      mudava antes deste pedido, então medir a cor passaria verde com o
      avião continuando vazado. É a diferença entre o pedido novo e o de
      anteontem.
    */
    const desenho = botaoDeContribuir(modal).locator("svg path");
    const vazio = await desenho.evaluate((e) => getComputedStyle(e).fill);
    expect(vazio, "o avião já nascia sólido").toBe("none");

    await campoDeContribuicao(modal).fill("a");
    await expect(botaoDeContribuir(modal)).toBeEnabled();

    const cheio = await desenho.evaluate((e) => getComputedStyle(e).fill);
    expect(cheio, "o avião continuou vazado com texto escrito").not.toBe("none");
    // E o preenchimento é a cor do glifo, que é a da ação.
    const cor = await botaoDeContribuir(modal).evaluate((e) => getComputedStyle(e).color);
    expect(cheio, "o avião encheu de outra cor").toBe(cor);
  });

  test("o foco do campo não é branco", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);
    await aplicarTemaNaTela(page, "escuro");

    const campo = campoDeContribuicao(modal);
    await campo.focus();

    const moldura = modal.locator("form div.focus-within\\:border-acao").first();
    const cor = await moldura.evaluate((e) => getComputedStyle(e).borderTopColor);

    const tinta = await page.evaluate(() => {
      const alvo = document.createElement("span");
      alvo.style.color = getComputedStyle(document.documentElement)
        .getPropertyValue("--c-ink")
        .trim();
      document.body.append(alvo);
      const lido = getComputedStyle(alvo).color;
      alvo.remove();
      return lido;
    });

    expect(cor, "o contorno branco voltou à caixa de texto").not.toBe(tinta);
  });
});

test.describe("a ordem e o descarte", () => {
  test("a contribuição recém-enviada é a última da lista", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    const primeira = `mais antiga ${unico("a")}`;
    await campoDeContribuicao(modal).fill(primeira);
    await campoDeContribuicao(modal).press("ControlOrMeta+Enter");
    await esperarNoBanco(`SELECT 1 FROM answers WHERE text = '${primeira}'`);
    await expect(modal.getByText(primeira)).toBeVisible();

    const segunda = `mais nova ${unico("b")}`;
    await campoDeContribuicao(modal).fill(segunda);
    await campoDeContribuicao(modal).press("ControlOrMeta+Enter");
    await esperarNoBanco(`SELECT 1 FROM answers WHERE text = '${segunda}'`);
    await expect(modal.getByText(segunda)).toBeVisible();

    const caixaDaPrimeira = (await modal.getByText(primeira).boundingBox())!;
    const caixaDaSegunda = (await modal.getByText(segunda).boundingBox())!;

    expect(
      caixaDaSegunda.y,
      "a contribuição nova voltou a entrar no topo da lista",
    ).toBeGreaterThan(caixaDaPrimeira.y);
  });

  test("a janela de descartar é a estreita, com os botões lado a lado", async ({ page }) => {
    await entrarNoApp(page);
    const { modal } = await topicoAberto(page);

    await campoDeContribuicao(modal).fill("texto que não quero perder");
    await modal.getByRole("button", { name: "Fechar tópico" }).click();

    const pergunta = page.getByRole("dialog", { name: "Descartar o que você escreveu?" });
    await expect(pergunta).toBeVisible();

    const caixa = (await pergunta.boundingBox())!;
    expect(
      Math.round(caixa.width),
      "a janela de confirmação voltou à largura da coluna de conteúdo",
    ).toBe(Number.parseInt(size.authColumn, 10));

    const continuar = pergunta.getByRole("button", { name: "Continuar escrevendo" });
    const descartar = pergunta.getByRole("button", { name: "Descartar" });

    const a = (await continuar.boundingBox())!;
    const b = (await descartar.boundingBox())!;
    expect(Math.round(a.y), "os botões voltaram a ficar empilhados").toBe(Math.round(b.y));
    /*
      **Os dois juntos caibam na linha**, e não "cada um mede menos da
      metade". A primeira versão comparava com `caixa.width / 2`, que é um
      palpite sobre a largura de duas palavras: na CI, com outra fonte,
      "Continuar escrevendo" mede 234 px de 420 e reprovava com os botões
      lado a lado na tela. O que se quer afirmar é que nenhum dos dois
      esticou para a linha inteira, e isso a soma diz sem opinar sobre
      fonte.
    */
    expect(a.width + b.width, "o botão voltou a ocupar a largura inteira").toBeLessThan(
      caixa.width,
    );
  });
});
