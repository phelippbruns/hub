import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  botaoDeContribuir,
  cadastroConcluido,
  campoDeContribuicao,
  concluirOnboarding,
  criarTopico,
  enderecoAtual,
  esperarTopicoNoPainel,
  preencherNovaComunidade,
  respostaPublicada,
} from "./apoio-tela";

/**
 * **Contribuir sem participar da comunidade.**
 *
 * O estado que nenhuma das jornadas de contribuição exercitava: todas
 * respondem como membro, e por isso a CI ficou verde enquanto a tela
 * convidava quem estava fora a escrever — o envio chegava ao servidor, que
 * recusava certíssimo, e o Next devolvia **500**. O PO encontrou isso em
 * produção em 10 de dezembro de 2026.
 *
 * A decisão é a do protótipo v6, que a enquete e o encontro já seguiam: o
 * clique de quem está fora vira **convite**, não recusa.
 */

function unico(p: string) {
  return `${p}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`;
}

async function entrarNoApp(page: Page, prefixo: string): Promise<string> {
  const handle = unico("semm").slice(0, 20);

  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa de Fora");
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

/**
 * Uma comunidade de outra pessoa, com um tópico aberto.
 *
 * Dois contextos e não `sair()`: o tópico tem de existir numa comunidade de
 * que a **minha** conta nunca participou, e o onboarding entra em três
 * comunidades da plataforma — reusar a sessão deixaria "é membro?" ao acaso
 * de qual comunidade o onboarding escolheu.
 */
async function comunidadeDeOutraPessoa(
  browser: Browser,
): Promise<{ nome: string; topico: string; fechar: () => Promise<void> }> {
  const contexto = await browser.newContext();
  const page = await contexto.newPage();
  await entrarNoApp(page, "dona");

  const nome = `Comunidade Alheia ${Date.now()}`;
  await preencherNovaComunidade(page, nome);
  await page.waitForURL(/\/c\/[^/]+$/);
  const comunidade = new URL(page.url()).pathname;

  await criarTopico(page, comunidade, "assunto de fora");
  await esperarTopicoNoPainel(page, "assunto-de-fora");

  // Uma contribuição da dona, para a estrela ter onde ser clicada.
  await campoDeContribuicao(page).fill("A primeira contribuição, da dona.");
  await botaoDeContribuir(page).click();
  await expect(respostaPublicada(page, "A primeira contribuição, da dona.")).toBeVisible({
    timeout: 15000,
  });

  return { nome, topico: enderecoAtual(page), fechar: () => contexto.close() };
}

function janelaDeEntrar(page: Page, nome: string) {
  return page.getByRole("dialog", { name: `Entrar em ${nome}` });
}

test.describe("contribuir sem participar", () => {
  test("o envio abre a janela de entrar, e nada é publicado", async ({ page, browser }) => {
    const alheia = await comunidadeDeOutraPessoa(browser);
    await entrarNoApp(page, "defora");

    await page.goto(alheia.topico);

    /*
      Positivo primeiro: a contribuição da dona está na tela. Sem isto, o
      `toHaveCount(0)` do fim seria satisfeito por uma página que ainda não
      carregou — a única asserção do Playwright que o **nada** satisfaz.
    */
    await expect(respostaPublicada(page, "A primeira contribuição, da dona.")).toBeVisible();

    await campoDeContribuicao(page).fill("Posso escrever aqui?");
    await botaoDeContribuir(page).click();

    await expect(janelaDeEntrar(page, alheia.nome)).toBeVisible();
    await expect(respostaPublicada(page, "Posso escrever aqui?")).toHaveCount(0);

    await alheia.fechar();
  });

  test("o texto sobrevive à entrada, e a contribuição seguinte vai", async ({ page, browser }) => {
    const alheia = await comunidadeDeOutraPessoa(browser);
    await entrarNoApp(page, "entrando");

    await page.goto(alheia.topico);
    await campoDeContribuicao(page).fill("Escrevi antes de entrar.");
    await botaoDeContribuir(page).click();

    const janela = janelaDeEntrar(page, alheia.nome);
    await expect(janela).toBeVisible();
    await janela.getByRole("button", { name: /Entrar na comunidade|Li e quero entrar/ }).click();
    await expect(janela).toBeHidden();

    /*
      **Esperar a entrada chegar do servidor, e não só a janela fechar.**
      `JanelaDeEntrada` fecha e então pede `router.refresh()`; até a volta,
      a tela ainda é a de quem está fora, e o clique seguinte abriria a
      janela de novo. A marca da comunidade no cabeçalho é o sinal: ela só
      diz "Membro de" depois que o servidor redesenhou.
    */
    await expect(
      page.getByRole("button", { name: `Membro de ${alheia.nome}. Toque para sair` }),
    ).toBeVisible();

    /*
      **O texto continua na caixa.** Entrar recarrega a tela pelo servidor
      (`router.refresh()`), e perder o que a pessoa escreveu aqui seria
      cobrar duas vezes pelo mesmo parágrafo — ela acabou de atravessar uma
      janela por causa dele.
    */
    await expect(campoDeContribuicao(page)).toHaveValue("Escrevi antes de entrar.");

    await botaoDeContribuir(page).click();
    await expect(respostaPublicada(page, "Escrevi antes de entrar.")).toBeVisible({
      timeout: 15000,
    });

    await alheia.fechar();
  });

  test("a estrela de quem está fora abre a mesma janela", async ({ page, browser }) => {
    const alheia = await comunidadeDeOutraPessoa(browser);
    await entrarNoApp(page, "estrela");

    await page.goto(alheia.topico);
    const cartao = respostaPublicada(page, "A primeira contribuição, da dona.");
    await expect(cartao).toBeVisible();

    await cartao.getByRole("button", { name: /^Dar estrela\./ }).click();

    await expect(janelaDeEntrar(page, alheia.nome)).toBeVisible();

    await alheia.fechar();
  });

  test("quem participa não vê janela nenhuma", async ({ page }) => {
    // O controle positivo: na própria comunidade, o caminho é o de sempre.
    await entrarNoApp(page, "membro");

    const nome = `Minha Comunidade ${Date.now()}`;
    await preencherNovaComunidade(page, nome);
    await page.waitForURL(/\/c\/[^/]+$/);
    const comunidade = new URL(page.url()).pathname;

    await criarTopico(page, comunidade, "assunto meu");
    await esperarTopicoNoPainel(page, "assunto-meu");

    await campoDeContribuicao(page).fill("Aqui eu participo.");
    await botaoDeContribuir(page).click();

    await expect(respostaPublicada(page, "Aqui eu participo.")).toBeVisible({ timeout: 15000 });
    await expect(janelaDeEntrar(page, nome)).toHaveCount(0);
  });
});
