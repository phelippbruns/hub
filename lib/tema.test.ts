import { beforeEach, describe, expect, it } from "vitest";
import {
  CHAVE_DO_TEMA,
  CLASSE_DO_ESCURO,
  COR_DA_BARRA,
  scriptDoTema,
  TEMAS,
  temaEfetivo,
  type Tema,
  type TemaGuardado,
} from "./tema";

/**
 * **O script e o código têm de concordar, e este teste é o que garante.**
 *
 * O tema vive em dois lugares por necessidade, não por escolha: o script que
 * roda antes da primeira pintura é **texto**, porque precisa executar enquanto
 * o navegador ainda está lendo o HTML; o resto é TypeScript, que só existe
 * depois de o React carregar.
 *
 * Os dois leem a mesma chave e escrevem a mesma classe — isso é garantido por
 * construção, porque o texto é montado a partir das mesmas constantes. O que
 * **não** é garantido por construção é a lógica: o script decide "escuro" com
 * uma expressão de uma linha, e `temaEfetivo` com um `if`. Uma discordância
 * aqui não dá erro em lugar nenhum — dá uma tela que pisca de um tema para o
 * outro, ou um interruptor marcado ao contrário do que a tela mostra.
 *
 * Então o teste **executa o script de verdade**, num DOM de mentira, e compara
 * com o que o código diria. Oito casos: as três escolhas mais um valor
 * estragado, contra as duas preferências de sistema.
 */

type Janela = {
  localStorage: { getItem: (k: string) => string | null };
  matchMedia: (consulta: string) => { matches: boolean };
  document: { documentElement: { classList: { toggle: (c: string, ligar: boolean) => void } } };
};

/**
 * Um DOM de mentira, pequeno de propósito.
 *
 * Só o que o script toca: `localStorage.getItem`, `matchMedia` e
 * `classList.toggle`. Um jsdom inteiro daria a impressão de que o script usa
 * mais do que usa — e a lista curta aqui **é** a especificação do que ele pode
 * tocar. Script que bloqueia a pintura não cresce sem alguém notar.
 */
function rodarScript(guardado: string | null, sistemaEscuro: boolean): boolean {
  let temClasse = false;

  const janela: Janela = {
    localStorage: { getItem: (chave) => (chave === CHAVE_DO_TEMA ? guardado : null) },
    matchMedia: (consulta) => ({
      matches: consulta === "(prefers-color-scheme: dark)" && sistemaEscuro,
    }),
    document: {
      documentElement: {
        classList: {
          toggle: (classe, ligar) => {
            expect(classe, "o script escreveu outra classe").toBe(CLASSE_DO_ESCURO);
            temClasse = ligar;
          },
        },
      },
    },
  };

  // O script é escrito para rodar no escopo global do navegador. Aqui ele roda
  // com os globais que ele espera passados como argumento, o que é o mais
  // perto de "como no navegador" sem subir um navegador.
  const executar = new Function("localStorage", "matchMedia", "document", scriptDoTema()) as (
    localStorage: Janela["localStorage"],
    matchMedia: Janela["matchMedia"],
    document: Janela["document"],
  ) => void;

  executar(janela.localStorage, janela.matchMedia, janela.document);
  return temClasse;
}

const GUARDADOS: { nome: string; valor: string | null; tema: Tema }[] = [
  { nome: "nada guardado (Sistema)", valor: null, tema: "sistema" },
  { nome: "claro guardado", valor: "claro", tema: "claro" },
  { nome: "escuro guardado", valor: "escuro", tema: "escuro" },
  /*
   * Valor estragado conta como Sistema, e isso **tem** de valer nos dois
   * lados. `localStorage` é do navegador de quem usa: uma extensão, uma
   * versão antiga do Hub ou a própria pessoa podem deixar outra coisa ali. Se
   * o script e o código discordassem sobre o lixo, a tela e o interruptor
   * discordariam só para quem tem lixo guardado — e ninguém reproduz isso.
   */
  { nome: "valor estragado conta como Sistema", valor: "dark", tema: "sistema" },
];

describe("o script antes da pintura e o código decidem igual", () => {
  for (const { nome, valor, tema } of GUARDADOS) {
    for (const sistemaEscuro of [false, true]) {
      it(`${nome}, com o sistema no ${sistemaEscuro ? "escuro" : "claro"}`, () => {
        const doScript = rodarScript(valor, sistemaEscuro);

        /*
         * `temaEfetivo` lê o sistema por `window.matchMedia`, que não existe
         * no ambiente de teste. Em vez de empurrar um `window` falso para o
         * global — que vazaria para os outros 2000 testes —, o esperado é
         * calculado da mesma regra que a função declara: escolha explícita
         * ganha, e "sistema" cai no que o sistema diz.
         */
        const doCodigo =
          tema === "sistema" ? (sistemaEscuro ? "escuro" : "claro") : temaEfetivo(tema);

        expect(doScript, "o script e o código discordam, e a tela piscaria").toBe(
          doCodigo === "escuro",
        );
      });
    }
  }
});

describe("o script é curto e não cresce sem alguém notar", () => {
  /*
   * Ele **bloqueia a primeira pintura**: tudo que estiver aqui é tela branca
   * para todo mundo, em toda navegação dura. 300 caracteres é folgado para o
   * que ele faz hoje (cerca de 230) e aperta antes de alguém pôr uma segunda
   * responsabilidade aqui dentro.
   */
  it("cabe em 300 caracteres", () => {
    expect(scriptDoTema().length).toBeLessThan(300);
  });

  /*
   * O `try/catch` não é zelo: `localStorage` **estoura** numa janela anônima
   * ou com dados do site bloqueados. Sem ele a exceção acontece no `<head>`,
   * antes de qualquer coisa, e o resto do script nunca roda — o Hub abriria
   * sempre claro para essas pessoas, sem nenhum sinal de por quê.
   */
  it("protege a leitura do localStorage", () => {
    expect(scriptDoTema()).toContain("try{");
    expect(scriptDoTema()).toContain("catch");
  });

  it("não guarda nada: ele só lê e aplica", () => {
    expect(scriptDoTema()).not.toContain("setItem");
    expect(scriptDoTema()).not.toContain("removeItem");
  });
});

describe("as três opções, e o que o navegador guarda", () => {
  it('são Sistema, Claro e Escuro — e "sistema" nunca é guardado', () => {
    expect([...TEMAS]).toEqual(["sistema", "claro", "escuro"]);
    expect(scriptDoTema()).not.toContain("sistema");
  });

  it.each(["claro", "escuro"] as TemaGuardado[])(
    "o tema %s tem cor de barra do navegador",
    (tema) => {
      expect(COR_DA_BARRA[tema]).toMatch(/^#[0-9a-fA-F]{6}$/);
    },
  );

  /*
   * As duas cores da barra são as duas cores de página, e não dois hex
   * escritos aqui. Escritos à mão, elas sobreviveriam a uma troca de paleta —
   * e a barra do navegador ficaria de uma cor que não existe mais no Hub.
   */
  it("a cor da barra é a cor da página, nos dois temas", async () => {
    const { color, colorDark } = await import("@/design/tokens");
    expect(COR_DA_BARRA.claro).toBe(color.surfacePage);
    expect(COR_DA_BARRA.escuro).toBe(colorDark.surfacePage);
  });
});

describe("a classe é a que o CSS gerado espera", () => {
  let css = "";
  beforeEach(async () => {
    const { readFileSync } = await import("node:fs");
    css ||= readFileSync("design/tokens.css", "utf8");
  });

  /*
   * O elo mais frágil da corrente, e o que erraria mais calado: o nome da
   * classe aqui e o seletor no CSS gerado são escritos em lugares diferentes —
   * este arquivo e o `tokens.json` pelo gerador. Trocar um sem o outro deixa
   * o interruptor funcionando, o `aria-pressed` certo, o `localStorage`
   * gravado, e **nada muda de cor**.
   */
  it(`o CSS tem o bloco html.${CLASSE_DO_ESCURO}`, () => {
    expect(css).toContain(`html.${CLASSE_DO_ESCURO} {`);
  });

  /*
   * E não tem `prefers-color-scheme`, de propósito: quem lê a preferência do
   * sistema é o script, que a resolve numa classe. Com os dois gatilhos no
   * CSS, toda regra escura teria de ser escrita duas vezes — e o tema escuro
   * do Hub não é só cor: tem o filete do cartão de destaque, o anel da sua
   * contribuição e o brilho reduzido das imagens. A primeira esquecida sumiria
   * em silêncio, justamente para quem configurou o computador no escuro.
   */
  it("o CSS não lê a preferência do sistema: isso é trabalho do script", () => {
    /*
      A asserção olha a **regra**, não a palavra: o comentário do próprio
      `tokens.css` explica por que a media query não está lá, e uma busca pelo
      nome dela reprovava o arquivo por causa da explicação. É a mesma
      armadilha que `design/tokens.test.ts` abriu com `rgb(` num comentário —
      varredura por texto não distingue código de prosa.
    */
    const consultas = css.match(/@media\s*\([^)]*prefers-color-scheme[^)]*\)/g) ?? [];
    expect(consultas).toEqual([]);
  });

  /*
   * A outra media query **continua** lá, e é de acessibilidade: quem pediu
   * menos transparência no sistema recebe `vidro` e `vidroPage` opacos. Essa
   * não tem alternativa por classe — é preferência que o CSS atende direto.
   */
  it("mas a de transparência reduzida continua, e troca vidro por sólido", () => {
    const bloco = /@media \(prefers-reduced-transparency: reduce\) \{([\s\S]*?)\n\}/.exec(css);
    expect(bloco, "o bloco de transparência reduzida sumiu do CSS gerado").not.toBeNull();

    /*
     * **Esta conferência mora aqui porque o navegador não a deixa medir.**
     *
     * O Playwright 1.65 aceita `emulateMedia({ reducedTransparency: "reduce" })`
     * e **ignora** — medido em 30 de novembro de 2026: a consulta continua
     * `false` depois da chamada, embora o Chromium a entenda. Uma jornada
     * escrita assim passaria verde sem exercitar nada, que é pior do que não
     * ter jornada.
     *
     * O que dá para garantir é o que o CSS diz: dentro do bloco, os dois
     * materiais trocam de valor e os valores novos são **opacos** — hex de 6
     * dígitos, sem canal alfa. É a propriedade que importa: quem pediu menos
     * transparência não pode receber 72% de nada.
     */
    const valores = [...(bloco?.[1] ?? "").matchAll(/--c-(vidro|vidroPage):\s*([^;]+);/g)];
    expect(valores.length, "os dois materiais precisam de valor sólido nos dois temas").toBe(4);
    for (const [, nome, valor] of valores)
      expect(valor?.trim(), `--c-${nome} continua translúcido com transparência reduzida`).toMatch(
        /^#[0-9a-fA-F]{6}$/,
      );
  });
});
