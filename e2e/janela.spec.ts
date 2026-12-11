import { expect, test } from "@playwright/test";
import { hidratado } from "./apoio-tela";

/**
 * A `Janela` é o diálogo do Hub, e desde 11 de dezembro de 2026 é também a
 * forma de abrir conteúdo — tópico, encontro e post.
 *
 * O que estas jornadas guardam não é o que ela mostra: é o que ela faz, e
 * que nenhum snapshot de HTML alcança. A galeria `/design` é o alvo porque é
 * a única tela que abre sem conta e tem a variante de conteúdo com texto
 * comprido de propósito — medir isso dentro de um tópico exigiria criar
 * conta, comunidade e vinte contribuições para conferir uma classe de CSS.
 */

const BOTAO = "Abrir a janela de conteúdo";

test.describe("a Janela de conteúdo", () => {
  /**
   * **O cabeçalho não pode sair da tela, e saía.**
   *
   * Até esta rodada o véu era `overflow-y-auto` e a caixa `max-h-screen` —
   * e 100vh ignora o respiro de 12 px do véu. A caixa ficava maior que a
   * área onde cabia, quem rolava era o véu, e o botão de fechar subia para
   * fora da janela: num diálogo comprido não havia como fechar sem teclado.
   *
   * A medida é a do botão contra a janela do navegador, e não a presença
   * dele no HTML: `toBeVisible` fica verde com o botão fora da tela.
   */
  test("rolar o miolo não leva o cabeçalho nem o rodapé embora", async ({ page }) => {
    /*
     * Janela baixa de propósito. Na altura padrão o conteúdo da galeria
     * **caberia**, `scrollTop` ficaria em 0 e a jornada mediria o nada —
     * passando verde com o defeito de pé. A primeira versão deste teste
     * fez exatamente isso.
     *
     * E 420 px de altura é o caso de risco de verdade: janela baixa é
     * quando o cabeçalho tem para onde fugir.
     */
    await page.setViewportSize({ width: 1280, height: 420 });
    await page.goto("/design");
    const abrir = page.getByRole("button", { name: BOTAO });
    await hidratado(abrir);
    await abrir.click();

    const dialogo = page.getByRole("dialog", { name: "Tópico primeira festa" });
    await expect(dialogo).toBeVisible();

    const fechar = dialogo.getByRole("button", { name: "Fechar" });
    const rodape = dialogo.getByRole("button", { name: /rodapé não rola/ });
    // Um miolo, não vários: se a estrutura ganhar outra área rolante, a
    // jornada passa a medir a errada em silêncio.
    const miolo = dialogo.locator("div.overflow-y-auto");
    await expect(miolo).toHaveCount(1);

    const antes = {
      fechar: (await fechar.boundingBox())!,
      rodape: (await rodape.boundingBox())!,
      // A galeria é comprida e o botão de abrir fica no fim dela, então a
      // página já está rolada quando o diálogo abre. O que se mede é a
      // **diferença**: comparar com zero reprovava por motivo errado.
      pagina: await page.evaluate(() => document.scrollingElement!.scrollTop),
    };

    // O miolo tem de ter para onde rolar, senão a jornada não mede nada.
    const rolou = await miolo.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    expect(rolou).toBeGreaterThan(0);

    const depois = {
      fechar: (await fechar.boundingBox())!,
      rodape: (await rodape.boundingBox())!,
    };

    expect(depois.fechar.y).toBeCloseTo(antes.fechar.y, 0);
    expect(depois.rodape.y).toBeCloseTo(antes.rodape.y, 0);

    // E o véu não rolou junto: a página atrás continua exatamente onde
    // estava. Era isto que falhava — quem rolava era o véu, levando a
    // página e o cabeçalho com ele.
    const paginaDepois = await page.evaluate(() => document.scrollingElement!.scrollTop);
    expect(paginaDepois).toBe(antes.pagina);

    const janela = page.viewportSize()!;
    expect(depois.fechar.y + depois.fechar.height).toBeLessThanOrEqual(janela.height);
    expect(depois.rodape.y + depois.rodape.height).toBeLessThanOrEqual(janela.height);
  });

  /**
   * No computador ela continua cartão centrado, com respiro nas bordas.
   *
   * Esta é a metade que prova que a exceção de celular **não** vazou para o
   * tamanho que o Hub suporta hoje.
   */
  test("em 1280 px é cartão centrado, com respiro nas duas bordas", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/design");
    const abrir = page.getByRole("button", { name: BOTAO });
    await hidratado(abrir);
    await abrir.click();

    const caixa = (await page
      .getByRole("dialog", { name: "Tópico primeira festa" })
      .boundingBox())!;

    expect(caixa.x).toBeGreaterThan(0);
    expect(caixa.x + caixa.width).toBeLessThan(1280);
    // Centrada: a sobra da esquerda é igual à da direita.
    expect(caixa.x).toBeCloseTo(1280 - (caixa.x + caixa.width), 0);
  });

  /**
   * No celular ela vira folha, encostada nas duas bordas e no rodapé.
   *
   * É a única exceção à regra "só computador até a F21", autorizada pelo PO
   * em 11 de dezembro de 2026, e `design/breakpoints.test.ts` é quem impede
   * que ela se espalhe. Esta jornada é a outra metade: o teste prova que
   * ninguém mais tem breakpoint, e esta prova que **este** funciona.
   */
  test("em 390 px é folha, encostada nas bordas e no rodapé", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/design");
    const abrir = page.getByRole("button", { name: BOTAO });
    await hidratado(abrir);
    await abrir.click();

    const caixa = (await page
      .getByRole("dialog", { name: "Tópico primeira festa" })
      .boundingBox())!;

    expect(caixa.x).toBe(0);
    expect(caixa.width).toBe(390);
    expect(caixa.y + caixa.height).toBeCloseTo(844, 0);
  });
});
