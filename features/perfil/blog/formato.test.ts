import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MARCAS_DO_POST, NOS_DO_POST } from "./shared";

/**
 * **As três listas do post concordam.**
 *
 * O editor oferece, o servidor aceita e o desenho desenha. Se o editor
 * oferecer algo que o desenho não sabe desenhar, a pessoa formata, publica,
 * e o texto volta **sem a formatação** — sem erro na tela, sem teste
 * vermelho, sem nada. Nó desconhecido cai no `default: return null` do
 * `switch` e some em silêncio.
 *
 * Esta varredura é o alarme. Ela lê os três arquivos e compara, porque
 * importar o `StarterKit` aqui traria o ProseMirror inteiro para o Vitest
 * de regras, que roda sem navegador.
 */

const raiz = join(import.meta.dirname, "..", "..", "..");
const ler = (...caminho: string[]) => readFileSync(join(raiz, ...caminho), "utf8");

/**
 * Os nós que o desenho sabe desenhar: os `case "x":` do `switch` de
 * `desenhar()` **mais** os que `filhos()` desvia antes de chegar lá.
 *
 * O desvio existe desde 12 de dezembro de 2026: imagens vizinhas se juntam
 * numa grade de três por linha, e um nó não vê os vizinhos dele, então quem
 * as desenha é `grade()` — o `case "image"` saiu do `switch`. Lendo só o
 * `switch`, esta varredura passou a acusar `image` como nó sem desenho, o
 * que é o contrário da verdade. A saída é ela conhecer os dois caminhos:
 * fingir que a imagem ainda está no `switch` seria pedir código morto para
 * satisfazer um teste.
 */
function nosQueODesenhoFaz(): Set<string> {
  const fonte = ler("features", "perfil", "blog", "documento.tsx");
  const miolo = fonte.slice(fonte.indexOf("switch (no.type)"));
  return new Set([
    ...[...miolo.matchAll(/case "([A-Za-z]+)":/g)].map((achado) => achado[1]!),
    ...[...fonte.matchAll(/filho\.type === "([A-Za-z]+)"/g)].map((achado) => achado[1]!),
  ]);
}

/** Os `nomes.has("x")` e o `m.type === "x"` do aplicador de marcas. */
function marcasQueODesenhoFaz(): Set<string> {
  const fonte = ler("features", "perfil", "blog", "documento.tsx");
  return new Set([
    ...[...fonte.matchAll(/nomes\.has\("([a-z]+)"\)/g)].map((achado) => achado[1]!),
    ...[...fonte.matchAll(/m\.type === "([a-z]+)"/g)].map((achado) => achado[1]!),
  ]);
}

describe("o editor não oferece o que o desenho não sabe desenhar", () => {
  it("todo nó da lista fechada tem um caso no desenho", () => {
    const desenhados = nosQueODesenhoFaz();
    const faltando = NOS_DO_POST.filter((no) => !desenhados.has(no));

    expect(faltando, `nós sem desenho: ${faltando.join(", ")}`).toEqual([]);
  });

  it("toda marca da lista fechada é aplicada pelo desenho", () => {
    const desenhadas = marcasQueODesenhoFaz();
    const faltando = MARCAS_DO_POST.filter((marca) => !desenhadas.has(marca));

    expect(faltando, `marcas sem desenho: ${faltando.join(", ")}`).toEqual([]);
  });

  /**
   * **O outro sentido**, que é o que pega o erro de verdade: o `StarterKit`
   * vem com tachado, código e linha divisória, e quem o configurar sem
   * desligá-los põe botões na barra que produzem texto invisível.
   */
  it("o StarterKit desliga tudo que o desenho não faz", () => {
    const fonte = ler("features", "perfil", "blog", "tiptap.ts");
    const configuracao = fonte.slice(fonte.indexOf("StarterKit.configure"));

    for (const proibido of ["strike", "code", "codeBlock", "horizontalRule"]) {
      expect(configuracao, `${proibido} precisa de \`${proibido}: false\``).toContain(
        `${proibido}: false`,
      );
    }
  });

  /**
   * **Os níveis de cabeçalho são a quarta lista**, e ela tem os mesmos três
   * lados: o que o editor oferece, o que o desenho desenha e o que o
   * servidor aceita.
   *
   * Até 10 de dezembro de 2026 havia um nível só, e esta regra dizia o
   * contrário — que o desenho **não** podia ler `attrs.level`, porque
   * desenhava todo cabeçalho como `h2`. A mensagem dela já previa o dia:
   * "o desenho passou a respeitar attrs.level — revise esta regra".
   *
   * O perigo mudou de forma, não de natureza. Um nível que o editor
   * oferecesse e o desenho não distinguisse não sumiria — voltaria
   * **achatado**, com a cara de outro nível, sem erro e sem teste vermelho.
   * É o mesmo silêncio que a lista de nós existe para impedir.
   */
  it("todo nível de cabeçalho que o editor oferece, o desenho e o servidor conhecem", () => {
    const fonte = ler("features", "perfil", "blog", "tiptap.ts");
    const achado = /heading:\s*\{\s*levels:\s*\[([0-9,\s]+)\]/.exec(fonte);

    expect(achado, "não achei `heading: { levels: [...] }` em tiptap.ts").not.toBeNull();
    const niveis = achado![1]!
      .split(",")
      .map((n) => Number(n.trim()))
      .filter((n) => !Number.isNaN(n));

    // Varredura que não acha nada passa vazia e não guarda coisa nenhuma.
    expect(niveis.length).toBeGreaterThan(0);

    const desenho = ler("features", "perfil", "blog", "documento.tsx");
    const schema = ler("lib", "data", "documento-do-post.ts");

    for (const nivel of niveis) {
      expect(desenho, `o desenho não tem um <h${nivel}> para o nível ${nivel}`).toContain(
        `<h${nivel}`,
      );
      expect(schema, `o schema do servidor não aceita o nível ${nivel}`).toContain(
        `z.literal(${nivel})`,
      );
    }

    /*
      E o contrário: um `<h4>` no desenho sem o editor oferecer nível 4 é
      código morto que parece regra. O `h1` fica de fora de propósito — ele
      é o título do post, que é campo, e não texto do corpo.
    */
    for (const nivel of [1, 4, 5, 6]) {
      if (niveis.includes(nivel)) continue;
      expect(desenho, `o desenho faz <h${nivel}>, que o editor não oferece`).not.toContain(
        `<h${nivel}`,
      );
    }
  });

  /**
   * O schema do servidor é a terceira lista, e a mais importante: é ela que
   * vale contra um formulário forjado. Se um nó entra na lista sem entrar
   * no schema, o editor o produz e o servidor recusa o post inteiro.
   */
  it("todo nó e toda marca da lista fechada existem no schema do servidor", () => {
    const schema = ler("lib", "data", "documento-do-post.ts");

    for (const no of NOS_DO_POST) {
      expect(schema, `o schema não declara o nó ${no}`).toContain(`z.literal("${no}")`);
    }
    for (const marca of MARCAS_DO_POST) {
      expect(schema, `o schema não declara a marca ${marca}`).toContain(`z.literal("${marca}")`);
    }
  });
});
