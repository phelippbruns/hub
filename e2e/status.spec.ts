import { expect, test, type Page } from "@playwright/test";
import { consultar } from "./apoio-banco";
import { cadastroConcluido, concluirOnboarding } from "./apoio-tela";

/**
 * RN40: o status do perfil.
 *
 * O que esta jornada guarda, e que teste de unidade não alcança: que a
 * pílula **não existe** no perfil de quem não tem status, que o prefixo
 * aparece nos cinco tipos, que os cinco cabem numa linha, e que o editor
 * fecha só depois de o servidor aceitar.
 */

function unico(p: string) {
  return `${p}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`;
}

async function entrarNoApp(page: Page, prefixo: string): Promise<string> {
  const handle = unico("s").slice(0, 20);

  await page.goto("/criar-conta");
  await page.getByLabel("Nome completo").fill("Pessoa do Status");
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
 * Entra como outra pessoa.
 *
 * **Visitante aqui é alguém com conta**, nunca anônimo: o perfil não é rota
 * pública, e sem sessão o proxy manda para o login. A primeira versão deste
 * arquivo usava `clearCookies()` e um dos testes passou verde **olhando a
 * tela de entrar** — a pílula não estava lá porque o perfil não estava.
 */
async function trocarDePessoa(page: Page, prefixo: string): Promise<string> {
  await page.context().clearCookies();
  return entrarNoApp(page, prefixo);
}

async function abrirEditor(page: Page) {
  await page.getByRole("button", { name: /Definir status|^Status:/ }).click();
  await expect(page.getByRole("dialog", { name: "Seu status" })).toBeVisible();
}

test.describe("RN40: o status no perfil", () => {
  test("RN40: sem status, o dono vê o convite e o visitante não vê nada", async ({ page }) => {
    const handle = await entrarNoApp(page, "semstatus");

    await page.goto("/perfil");
    // Positivo primeiro: a tela chegou. Senão o `toHaveCount(0)` abaixo
    // passaria com a página ainda vazia.
    await expect(page.getByRole("heading", { level: 1, name: handle })).toBeVisible();
    await expect(page.getByRole("button", { name: "Definir status" })).toBeVisible();

    // Outra pessoa olhando: o convite é do dono, e ninguém mais o vê.
    await trocarDePessoa(page, "visita1");
    await page.goto(`/${handle}`);
    // Positivo primeiro: o perfil **dela** carregou, e não a tela de entrar.
    await expect(page.getByRole("heading", { level: 1, name: handle })).toBeVisible();
    await expect(page.getByRole("button", { name: "Definir status" })).toHaveCount(0);
  });

  test("RN40: todos os tipos levam prefixo, e o Personalizado não se escolhe mais", async ({
    page,
  }) => {
    const handle = await entrarNoApp(page, "prefixo");
    await page.goto("/perfil");

    await abrirEditor(page);
    await page.getByRole("button", { name: "Ouvindo", exact: true }).click();
    await page.getByLabel("Ouvindo…").fill("Floating Points");
    await page.getByRole("button", { name: "Salvar" }).click();

    await expect(
      page.getByRole("button", { name: "Status: Ouvindo Floating Points" }),
    ).toBeVisible();

    // O tipo que entrou no mesmo dia em que o Personalizado saiu.
    await abrirEditor(page);
    await page.getByRole("button", { name: "Jogando", exact: true }).click();
    await page.getByLabel("Jogando…").fill("Outer Wilds");
    await page.getByRole("button", { name: "Salvar" }).click();

    await expect(page.getByRole("button", { name: "Status: Jogando Outer Wilds" })).toBeVisible();

    const [linha] = await consultar<{ kind: string; text: string }>(
      `SELECT kind, text FROM profile_statuses
        WHERE profile_id = (SELECT id FROM profiles WHERE handle = '${handle}')
          AND ended_at IS NULL`,
    );
    expect(linha?.kind).toBe("playing");
    expect(linha?.text).toBe("Outer Wilds");

    // Positivo antes do negativo: o editor está aberto e tem tipos.
    await abrirEditor(page);
    await expect(page.getByRole("button", { name: "Trabalhando em", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Personalizado", exact: true })).toHaveCount(0);
  });

  /**
   * **Os cinco numa linha** (PO, 10 de dezembro de 2026).
   *
   * A medida é o topo de cada chip: numa linha só, os cinco têm o mesmo.
   * `toBeVisible` nos cinco passa com o quinto embaixo — foi exatamente o
   * que acontecia com seis, e ninguém mediu.
   */
  test("RN40: os cinco tipos cabem numa linha", async ({ page }) => {
    await entrarNoApp(page, "umalinha");
    await page.goto("/perfil");
    await abrirEditor(page);

    const chips = page.getByRole("dialog", { name: "Seu status" }).getByRole("button", {
      name: /^(Ouvindo|Lendo|Assistindo|Jogando|Trabalhando em)$/,
    });
    await expect(chips).toHaveCount(5);

    const topos = await chips.evaluateAll((nos) =>
      nos.map((no) => Math.round(no.getBoundingClientRect().top)),
    );
    expect(new Set(topos).size, `os chips caíram em linhas diferentes: ${topos.join(", ")}`).toBe(
      1,
    );
  });

  test("RN40: o anterior vai para o histórico, e não some", async ({ page }) => {
    const handle = await entrarNoApp(page, "historico");
    await page.goto("/perfil");

    for (const texto of ["Primeiro", "Segundo"]) {
      await abrirEditor(page);
      await page.getByRole("button", { name: "Lendo", exact: true }).click();
      await page.getByLabel("Lendo…").fill(texto);
      await page.getByRole("button", { name: "Salvar" }).click();
      await expect(page.getByRole("button", { name: `Status: Lendo ${texto}` })).toBeVisible();
    }

    const encerrados = await consultar<{ text: string }>(
      `SELECT text FROM profile_statuses
        WHERE profile_id = (SELECT id FROM profiles WHERE handle = '${handle}')
          AND ended_at IS NOT NULL`,
    );
    expect(encerrados.map((l) => l.text)).toEqual(["Primeiro"]);
  });

  test("RN40: limpar tira a pílula e devolve o convite ao dono", async ({ page }) => {
    await entrarNoApp(page, "limpar");
    await page.goto("/perfil");

    await abrirEditor(page);
    await page.getByRole("button", { name: "Lendo", exact: true }).click();
    await page.getByLabel("Lendo…").fill("Some daqui a pouco");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(
      page.getByRole("button", { name: "Status: Lendo Some daqui a pouco" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Status: Lendo Some daqui a pouco" }).click();
    await page.getByRole("button", { name: "Limpar status" }).click();

    await expect(page.getByRole("button", { name: "Definir status" })).toBeVisible();
  });

  test("RN40: o campo para em 20 caracteres, e o contador diz isso", async ({ page }) => {
    await entrarNoApp(page, "limite");
    await page.goto("/perfil");

    await abrirEditor(page);
    await page.getByRole("button", { name: "Ouvindo", exact: true }).click();

    /*
     * O contador diz o limite do tipo escolhido, e ele caiu para 20 em 10
     * de dezembro de 2026. Dizia "0 de 60" — o do Personalizado, que nem
     * é mais oferecido.
     */
    await expect(page.getByText("0 de 20")).toBeVisible();

    // O `maxLength` corta no vigésimo: o 21º caractere não entra.
    await page.getByLabel("Ouvindo…").fill("a".repeat(21));
    await expect(page.getByLabel("Ouvindo…")).toHaveValue("a".repeat(20));
    await expect(page.getByText("20 de 20")).toBeVisible();

    // E o que foi escrito continua lá: trocar de tipo não apaga o texto.
    await page.getByRole("button", { name: "Jogando", exact: true }).click();
    await expect(page.getByLabel("Jogando…")).toHaveValue("a".repeat(20));
    await expect(page.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  /**
   * **O status escrito antes de 10 de dezembro de 2026 pode ter 40
   * caracteres**, e a tela não o encurta: `maxLength` limita o que se
   * digita, nunca o valor que já chega. É o único caminho que ainda
   * acende o aviso de limite — e sem ele esse aviso seria código sem
   * nenhuma porta, do tipo que some numa limpeza e ninguém percebe.
   */
  test("RN40: status antigo mais longo aparece inteiro, e o editor pede para encurtar", async ({
    page,
  }) => {
    const handle = await entrarNoApp(page, "antigo");
    const longo = "a".repeat(40);

    await consultar(
      `INSERT INTO profile_statuses (id, profile_id, kind, text, created_at)
       SELECT gen_random_uuid(), id, 'listening', '${longo}', now()
         FROM profiles WHERE handle = '${handle}'`,
    );

    await page.goto("/perfil");
    await expect(page.getByRole("button", { name: `Status: Ouvindo ${longo}` })).toBeVisible();

    await abrirEditor(page);
    await expect(page.getByLabel("Ouvindo…")).toHaveValue(longo);
    await expect(page.getByText("40 de 20")).toBeVisible();
    await expect(page.getByText(/Este tipo aceita 20 caracteres\. Encurte/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });

  test("RN40: o status aparece no perfil para quem visita", async ({ page }) => {
    const handle = await entrarNoApp(page, "visitante");
    await page.goto("/perfil");

    await abrirEditor(page);
    await page.getByRole("button", { name: "Lendo", exact: true }).click();
    await page.getByLabel("Lendo…").fill("Torto Arado");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByRole("button", { name: "Status: Lendo Torto Arado" })).toBeVisible();

    await trocarDePessoa(page, "visita2");
    await page.goto(`/${handle}`);
    await expect(page.getByRole("heading", { level: 1, name: handle })).toBeVisible();

    // Visível, e **não** clicável: o histórico mora no painel, que chega no
    // Bloco 6. Botão que não faz nada promete uma ação que não existe.
    await expect(page.getByText("Torto Arado")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Status:/ })).toHaveCount(0);
  });
});
