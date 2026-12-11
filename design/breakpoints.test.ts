import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * **O Hub é só computador até a F21, e a exceção mora num arquivo.**
 *
 * O backlog manda: da F00 à F20, implemente apenas o layout acima de 768 px,
 * sem estilo de celular e sem breakpoint. A versão de celular entra inteira
 * na F21, com a jornada de cada tela medida em 390 px.
 *
 * Em 11 de dezembro de 2026 o PO abriu **uma** exceção: a `Janela`, que
 * passou a abrigar tópico, encontro e post, nasce pronta no celular — até
 * 640 px ela vira folha encostada no rodapé. A razão é que ela é um
 * componente só, e deixá-la para a F21 obrigaria a refazer a mesma peça.
 *
 * **Uma exceção autorizada sem cerca é o fim da regra.** Ela não quebra
 * nada: um `sm:` numa feature funciona, passa no lint, passa nos tipos e
 * fica verde — só cria meia versão de celular, numa tela, que ninguém
 * decidiu construir. Quando a F21 chegar, quem a fizer vai encontrar
 * breakpoints espalhados sem saber quais foram pensados.
 *
 * Então a varredura permite variante responsiva **num arquivo só**.
 */

const PASTAS = ["app", "features", "design"];

/** O único arquivo do Hub que pode ter breakpoint, e por decisão registrada. */
const PERMITIDOS = new Set(["design/components/janela.tsx"]);

/**
 * As variantes que o Tailwind oferece, e que `design/tokens.css` **não**
 * apaga: ele zera `--color-*`, `--text-*`, `--spacing-*`, `--radius-*` e
 * `--font-*`, e a escala de breakpoints sobrevive inteira.
 */
const VARIANTES = ["sm", "md", "lg", "xl", "2xl", "max-sm", "max-md", "max-lg", "max-xl"];

/**
 * A variante tem de vir **colada** no utilitário (`sm:items-center`), e
 * depois de espaço, de abre-aspas ou de começo de linha.
 *
 * Esse detalhe é o teste todo. `sm` e `md` já existem no Hub como **chaves
 * de objeto** — os tamanhos de `avatar.tsx`, `button.tsx` e
 * `level-mark.tsx` —, e lá vem `md: "size-icon"`, com espaço depois dos
 * dois-pontos. Uma varredura que só procurasse `md:` reprovaria três
 * arquivos inocentes no primeiro dia, e quem a herdasse a desligaria.
 *
 * A conferência é feita a dedo, caractere por caractere, e não por uma
 * `RegExp` montada a partir da lista: o lint de segurança do Hub recusa
 * expressão regular construída em tempo de execução, e manter a lista
 * como fonte única vale mais do que a conveniência.
 */
const ANTES = [" ", "\t", '"', "'", "`", "{"];

function temBreakpoint(linha: string): boolean {
  for (const variante of VARIANTES) {
    const marca = `${variante}:`;
    let onde = linha.indexOf(marca);
    while (onde !== -1) {
      const anterior = onde === 0 ? " " : linha[onde - 1]!;
      const seguinte = linha[onde + marca.length] ?? "";
      const colado = /[a-z[-]/.test(seguinte);
      if (ANTES.includes(anterior) && colado) return true;
      onde = linha.indexOf(marca, onde + 1);
    }
  }
  return false;
}

function arquivos(pasta: string): string[] {
  const achados: string[] = [];
  for (const entrada of readdirSync(pasta)) {
    if (entrada.startsWith(".") || entrada === "node_modules" || entrada === "generated") continue;
    const caminho = join(pasta, entrada);
    if (statSync(caminho).isDirectory()) {
      achados.push(...arquivos(caminho));
      continue;
    }
    if (!/\.tsx?$/.test(entrada)) continue;
    if (/\.test\.tsx?$/.test(entrada)) continue;
    achados.push(caminho);
  }
  return achados;
}

const todos = PASTAS.flatMap(arquivos).filter((caminho) => !PERMITIDOS.has(caminho));

describe("só computador até a F21, com uma exceção", () => {
  // Guarda da varredura: se a lista vier vazia por um caminho errado, o
  // teste passaria sem ler arquivo nenhum.
  it("a varredura encontra os arquivos do Hub", () => {
    expect(todos.length).toBeGreaterThan(100);
  });

  it.each(todos)("%s não tem breakpoint de celular", (caminho) => {
    const linhas = readFileSync(caminho, "utf8").split("\n");
    const achado = linhas.findIndex(temBreakpoint);
    expect(
      achado === -1 ? null : `${caminho}:${achado + 1}`,
      "o Hub é só computador até a F21; a única exceção é design/components/janela.tsx, " +
        "decidida pelo PO em 11 de dezembro de 2026",
    ).toBeNull();
  });

  it("e a exceção existe de verdade: a Janela tem o degrau de celular", () => {
    const janela = readFileSync("design/components/janela.tsx", "utf8");
    expect(janela).toMatch(/sm:items-center/);
  });
});
