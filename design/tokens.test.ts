import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { color, fundoDePerfil, radius, size, spacing, typography } from "./tokens";

/**
 * A regra "nenhuma cor ou tamanho fora dos tokens" tem duas defesas.
 *
 * A primeira é estrutural: design/tokens.css zera as escalas padrão do Tailwind
 * com `--color-*: initial`, então `bg-red-500` e `p-7` nem existem.
 *
 * A segunda é este teste, que pega o que escapa por fora do Tailwind: hex solto,
 * rgb(), e valor arbitrário em px ou rem.
 */

const SOURCE_DIRS = ["design", "app"];
const GENERATED = ["design/tokens.ts", "design/tokens.css"];

/**
 * **O que esta varredura não varre, e por quê.**
 *
 * `design/paginas-de-referencia/` é retrato, não código: o `app.css` ali é a
 * **saída do compilador do Tailwind**, copiada pela captura, e por definição
 * cheia dos hex dos tokens. Varrê-la transformaria este teste num teste do
 * Tailwind.
 *
 * `design/referencia/indice.ts` escreve a folha de contato da pasta, e ela
 * tem estilo próprio **de propósito**: se o índice usasse os tokens do Hub,
 * um redesenho em andamento o deixaria ilegível exatamente no momento em que
 * ele é mais necessário. É a única tela do projeto que precisa continuar
 * legível enquanto o design está quebrado.
 *
 * As duas isenções são trancadas pelo teste "a isenção não abre a porta",
 * abaixo: nada além delas sai da varredura.
 */
const FORA_DA_VARREDURA = [
  join("design", "paginas-de-referencia"),
  join("design", "referencia", "indice.ts"),
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (FORA_DA_VARREDURA.some((fora) => path === fora || path.startsWith(fora + "/"))) return [];
    if (statSync(path).isDirectory()) return sourceFiles(path);
    if (!/\.(ts|tsx|css)$/.test(path)) return [];
    // Arquivo começando com ponto nunca é código de verdade. Pular evita uma
    // corrida com o teste de fronteira, que escreve fixtures temporários em
    // app/ e features/ enquanto esta varredura acontece.
    if (entry.startsWith(".")) return [];
    if (GENERATED.includes(path)) return [];
    if (path.endsWith(".test.ts") || path.endsWith(".test.tsx")) return [];
    return [path];
  });
}

const files = SOURCE_DIRS.flatMap(sourceFiles);

describe("nenhuma cor fora dos tokens", () => {
  it("encontra os arquivos de origem", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  /**
   * #fff e #000 dentro de uma máscara SVG não são cor: são os canais da
   * máscara — branco mostra, preto vaza. Trocá-los por um token quebraria o
   * desenho. A exceção vale só para os ícones, para não vazar aos componentes.
   */
  const maskChannels = new Set(["#fff", "#000"]);

  it.each(files)("%s não tem cor escrita à mão", (file) => {
    const source = readFileSync(file, "utf8");
    const isIcon = file.startsWith("design/icons/");

    const hex = (source.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).filter(
      (value) => !(isIcon && maskChannels.has(value.toLowerCase())),
    );
    const functional = source.match(/\b(rgba?|hsla?|oklch|color-mix)\s*\(/g) ?? [];

    expect({ file, hex, functional }).toEqual({ file, hex: [], functional: [] });
  });

  /**
   * **`var(--color-X)` só existe quando alguma utilidade usa X.**
   *
   * Esta é a parte que eu errei antes de medir. A primeira versão do
   * comentário dizia que o `@theme inline` não declara `--color-*` nenhum —
   * e o CSS compilado em 30 de novembro de 2026 desmente: `--color-ink`
   * **está** em `@layer theme { :root }`, porque `bg-ink` é usado.
   *
   * O que é verdade é mais estreito e mais perigoso: o Tailwind descarta o
   * token de tema que nenhuma utilidade referencia. `--color-surfaceOwn`,
   * `--color-vidroPage` e `--color-onDica` não aparecem no CSS compilado
   * hoje, e vão aparecer e desaparecer conforme as telas usem ou deixem de
   * usar cada um. Escrever `var(--color-onDica)` numa regra à mão funciona
   * ou não funciona pelo que **outro arquivo** faz.
   *
   * `--c-*` é declarado sempre, no `:root` do `tokens.css`, para as 36 cores.
   * É esse o nome para CSS escrito à mão — e foi medido que o descarte é
   * real: as três sombras do design novo desapareceram do CSS compilado
   * enquanto estavam dentro do `@theme`, e um `box-shadow` com valor vazio é
   * descartado pelo navegador sem uma linha de aviso.
   *
   * As 49 ocorrências de `app/globals.css` passaram a `var(--c-*)` nessa
   * mesma rodada. Este teste é o que impede a 50ª de nascer no nome antigo.
   */
  it.each(files)("%s não usa var(--color-*), que o Tailwind pode descartar", (file) => {
    const source = readFileSync(file, "utf8");
    const antigas = source.match(/var\(--color-[A-Za-z]/g) ?? [];

    expect({ file, antigas }).toEqual({ file, antigas: [] });
  });
});

describe("nenhum tamanho fora dos tokens", () => {
  it.each(files)("%s não usa valor arbitrário em px ou rem", (file) => {
    const source = readFileSync(file, "utf8");

    // Valor arbitrário do Tailwind: classe-[...]. Relativo (em, %, calc com var)
    // é permitido: não inventa um degrau novo da escala, só acompanha o contexto.
    const arbitrary = (source.match(/-\[[^\]]+\]/g) ?? []).filter((value) =>
      /\d(px|rem)\b/.test(value),
    );

    expect({ file, arbitrary }).toEqual({ file, arbitrary: [] });
  });
});

describe("os tokens vieram do JSON", () => {
  const json = JSON.parse(readFileSync("docs/design-system/tokens.json", "utf8")) as {
    color: { tokens: { name: string; value: string }[] };
    fundoDePerfil: { tokens: { name: string; value: string }[] };
    spacing: { tokens: { name: string; value: string }[] };
    radius: { tokens: { name: string; value: string }[] };
    size: { tokens: { name: string; value: string }[] };
    type: { groups: { styles: { name: string; fontSize: string }[] }[] };
  };

  it("tem exatamente as cores do design system", () => {
    expect(Object.keys(color)).toEqual(json.color.tokens.map((t) => t.name));
  });

  it.each(json.color.tokens)("$name vale $value", ({ name, value }) => {
    expect(color[name as keyof typeof color]).toBe(value);
  });

  it("tem a escala tipográfica inteira", () => {
    const expected = json.type.groups.flatMap((g) => g.styles.map((s) => s.name));
    expect(Object.keys(typography)).toEqual(expected);
  });

  it("tem as cores de fundo do perfil, fora da paleta principal", () => {
    expect(Object.keys(fundoDePerfil)).toEqual(json.fundoDePerfil.tokens.map((t) => t.name));
    // A paleta do Hub continua com 9 cores: as de fundo não entram nela.
    expect(Object.keys(color)).not.toContain("fundoVerde");
  });

  it.each(json.fundoDePerfil.tokens)("$name vale $value", ({ name, value }) => {
    expect(fundoDePerfil[name as keyof typeof fundoDePerfil]).toBe(value);
  });

  it("tem os espaçamentos, os raios e as medidas de controle", () => {
    expect(Object.keys(spacing)).toEqual(json.spacing.tokens.map((t) => t.name));
    expect(Object.keys(radius)).toEqual(json.radius.tokens.map((t) => t.name));
    expect(Object.keys(size)).toEqual(json.size.tokens.map((t) => t.name));
  });

  it("não sobrou nenhum arquivo de medida fora do gerado", () => {
    // As medidas de controle moravam em design/sizes.css até virarem token.
    expect(files).not.toContain("design/sizes.css");
  });
});

/**
 * **A isenção não abre a porta.**
 *
 * Isentar uma pasta é cômodo e perigoso: basta alguém mover um componente
 * para dentro dela e a regra "nenhuma cor fora dos tokens" para de valer
 * sem ninguém notar. Este teste mede os dois lados — que o código de verdade
 * continua varrido, e que só o que foi isentado está de fora.
 */
describe("a isenção da pasta de referência não abre a porta", () => {
  it("o código de verdade continua varrido", () => {
    // Positivo primeiro: a lista não está vazia nem perdeu os componentes.
    expect(files).toContain(join("design", "components", "button.tsx"));
    expect(files).toContain(join("design", "contrast.ts"));
    expect(files).toContain(join("app", "globals.css"));
  });

  it("nada da pasta de referência entrou na varredura", () => {
    const vazaram = files.filter((f) => f.startsWith(join("design", "paginas-de-referencia")));
    expect(vazaram).toEqual([]);
  });

  it("a ferramenta continua varrida, menos o índice", () => {
    // `inventario.ts` e `mapa.ts` são código normal e obedecem à regra.
    expect(files).toContain(join("design", "referencia", "inventario.ts"));
    expect(files).toContain(join("design", "referencia", "mapa.ts"));
    expect(files).not.toContain(join("design", "referencia", "indice.ts"));
  });
});

/**
 * **Estilo de texto novo nasce sem amostra na galeria.**
 *
 * A seção Tipografia de `/design` percorre os tokens e veste cada amostra com
 * `CLASSE_DO_ESTILO[nome]`. Token que não está no mapa recebe `undefined`: a
 * amostra aparece, no tamanho herdado, mentindo sobre o token — e a classe
 * `.text-<nome>` não existe em lugar nenhum da página. Quem pegava isso era a
 * varredura de famílias em `e2e/design-system.spec.ts`, que custa uma rodada
 * de jornada inteira; aqui custa três segundos. Foi assim que `postTitle`,
 * `postSubtitle` e `postBody` reprovaram a CI em 10 de dezembro de 2026 — e
 * foi assim que se descobriu que `bodySm` estava fora do mapa desde sempre.
 */
describe("todo estilo da escala tem amostra na galeria", () => {
  const galeria = readFileSync(join("design", "gallery.tsx"), "utf8");

  const mapa = (nome: string) => {
    const abre = galeria.indexOf(`const ${nome} = {`);
    const fecha = galeria.indexOf("\n} as const;", abre);
    if (abre === -1 || fecha === -1) {
      throw new Error(`${nome} não foi encontrado em design/gallery.tsx`);
    }
    return galeria
      .slice(abre, fecha)
      .split("\n")
      .map((linha) => linha.trim().match(/^(\w+):/)?.[1])
      .filter((chave): chave is string => Boolean(chave));
  };

  it("nenhum estilo ficou fora de CLASSE_DO_ESTILO nem de FAMILIA_DO_ESTILO", () => {
    const estilos = Object.keys(typography);
    expect(estilos.length).toBeGreaterThan(10); // positivo primeiro
    expect(estilos.filter((e) => !mapa("CLASSE_DO_ESTILO").includes(e))).toEqual([]);
    expect(estilos.filter((e) => !mapa("FAMILIA_DO_ESTILO").includes(e))).toEqual([]);
  });
});
