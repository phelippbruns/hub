import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  enderecoDaComunidade,
  enderecoDeConversa,
  enderecoDoEvento,
  enderecoDoPerfil,
  enderecoDoPost,
  enderecoDoTopico,
  enderecoParaCompartilharPost,
  enderecoParaCompartilharTopico,
} from "./rotas";

/**
 * **Ninguém monta o endereço de tópico à mão.**
 *
 * Em 6 de novembro de 2026 a tela cheia do tópico deixou de existir: todo
 * clique dentro do Hub abre o painel, em `/c/<com>?t=<topico>`. Eram
 * **catorze** lugares montando o endereço antigo — cinco no Início, a
 * comunidade, o perfil, a Coleção, Explorar, a busca, as notificações duas
 * vezes, a Cabine e o redirecionamento depois de criar.
 *
 * O que torna essa mudança perigosa não é trocar catorze strings: é a
 * décima quinta, que nasce na feature seguinte. **Um link para o endereço
 * errado não quebra nada** — ele redireciona, custa uma volta ao servidor,
 * e leva a pessoa para a tela certa pelo caminho longo. Nenhum teste de
 * jornada reprova por isso, e nenhum build reclama.
 *
 * Por isso a barreira é uma varredura, e não uma jornada.
 */

/** Onde procurar: todo código de aplicação, menos o que é teste. */
const PASTAS = ["app", "features", "lib", "design"];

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

/**
 * `/c/${algo}/${algo}` escrito à mão, em template literal.
 *
 * Só com **duas** interpolações: `/c/${slug}` é a comunidade e é legítimo
 * em dezenas de lugares, inclusive em `revalidatePath`.
 */
const MONTAGEM_A_MAO = /`\/c\/\$\{[^}]+\}\/\$\{[^}]+\}/;

/**
 * **E o endereço do encontro, que escapava.**
 *
 * A varredura de cima só vê o tópico no **caminho**, com duas
 * interpolações. O endereço do encontro mora na **busca**
 * (`?aba=eventos&evento=<id>`), e por um ano inteiro
 * `features/comunidades/resumo.tsx` o montou à mão sem nada reclamar —
 * achado em 11 de dezembro de 2026, ao trocar o painel pelo modal.
 *
 * O que um link assim custa é exatamente o que o `lib/rotas.ts` avisa que
 * custa: ele **não quebra**. Abre a comunidade, mostra a aba, e o dia em
 * que o parâmetro mudar de nome ele passa a abrir a aba sem o encontro —
 * sem erro no servidor, sem jornada vermelha, só um link que deixou de
 * levar a algum lugar.
 */
const EVENTO_A_MAO = /[?&]evento=\$\{/;

/**
 * Quem pode montar à mão, e por quê.
 *
 * - `lib/rotas.ts` é o lugar onde isto mora.
 * - A rota do tópico recebe os dois slugs do próprio endereço, e o que
 *   ela monta é o destino do redirecionamento, pela função.
 */
const PERMITIDOS = new Set(["lib/rotas.ts"]);

describe("o endereço de tópico vem de lib/rotas.ts", () => {
  const todos = PASTAS.flatMap(arquivos);

  it("acha código para varrer", () => {
    // Se a varredura olhar o lugar errado, ela passa vazia e não guarda nada.
    expect(todos.length).toBeGreaterThan(100);
  });

  it.each(todos.filter((a) => !PERMITIDOS.has(a)))("%s não monta /c/<com>/<top>", (arquivo) => {
    const linhas = readFileSync(arquivo, "utf8").split("\n");
    const culpadas = linhas
      .map((linha, i) => ({ linha, numero: i + 1 }))
      .filter(({ linha }) => MONTAGEM_A_MAO.test(linha));

    expect(
      culpadas.map((c) => `${arquivo}:${c.numero} ${c.linha.trim()}`),
      "use enderecoDoTopico() para navegar, ou enderecoParaCompartilharTopico() para o link canônico",
    ).toEqual([]);
  });

  it.each(todos.filter((a) => !PERMITIDOS.has(a)))("%s não monta ?evento=", (arquivo) => {
    const linhas = readFileSync(arquivo, "utf8").split("\n");
    const culpadas = linhas
      .map((linha, i) => ({ linha, numero: i + 1 }))
      .filter(({ linha }) => EVENTO_A_MAO.test(linha));

    expect(
      culpadas.map((c) => `${arquivo}:${c.numero} ${c.linha.trim()}`),
      "use enderecoDoEvento(), ou enderecoDeConversa() quando pode ser tópico ou encontro",
    ).toEqual([]);
  });
});

describe("as duas formas do endereço de tópico", () => {
  it("navegar abre o painel na comunidade", () => {
    expect(enderecoDoTopico("vinil", "primeiro-disco")).toBe("/c/vinil?t=primeiro-disco");
  });

  it("compartilhar continua com o tópico no caminho", () => {
    // É este que carrega a prévia do link e a tela de convite. Se um dia
    // ele virar `?t=`, quem abre sem conta cai numa tela de dentro.
    expect(enderecoParaCompartilharTopico("vinil", "primeiro-disco")).toBe(
      "/c/vinil/primeiro-disco",
    );
  });

  it("a comunidade é só a comunidade", () => {
    expect(enderecoDaComunidade("vinil")).toBe("/c/vinil");
  });

  it("escapa o que o endereço não aceita", () => {
    // Slug vem do banco e é sempre limpo — mas a função é pública, e um
    // `&` no parâmetro viraria outro parâmetro na URL.
    expect(enderecoDoTopico("vinil", "a&b")).toBe("/c/vinil?t=a%26b");
  });
});

describe("RN38: o endereço de uma conversa, tópico ou encontro", () => {
  it("o encontro leva a aba junto", () => {
    // Sem a aba, a pílula acesa seria o Início enquanto o centro mostra um
    // encontro — e voltar à lista deixaria de ser um clique.
    expect(enderecoDoEvento("vinil", "e1")).toBe("/c/vinil?aba=eventos&evento=e1");
  });

  it("conversa sem evento é tópico, e abre o painel", () => {
    expect(enderecoDeConversa("vinil", { slug: "primeiro-disco", eventoId: null })).toBe(
      "/c/vinil?t=primeiro-disco",
    );
  });

  it("conversa de encontro leva ao encontro, e não ao painel", () => {
    /*
     * **A barreira que importa deste PR.**
     *
     * O slug da conversa é `evento:<id>`, e `topicoPorEndereco` o recusa de
     * propósito: há um caminho só para ela. Um cartão apontando para
     * `?t=evento:<id>` **não quebra nada** — abre a comunidade sem painel
     * nenhum, sem erro no servidor e sem jornada vermelha. O destaque
     * simplesmente deixaria de levar a lugar algum.
     */
    expect(enderecoDeConversa("vinil", { slug: "evento:e1", eventoId: "e1" })).toBe(
      "/c/vinil?aba=eventos&evento=e1",
    );
  });

  it("o endereço de tópico **recusa** o slug de uma conversa de encontro", () => {
    /*
     * A barreira para a classe de defeito, não só para o caso.
     *
     * O cartão de encontro compartilhado numa Cabine montava
     * `?t=evento:<id>` por um PR inteiro: um link que abre a comunidade sem
     * painel nenhum, sem erro e sem jornada vermelha. A varredura deste
     * arquivo não pegava — `cabins.ts` chamava uma função de verdade, só a
     * errada.
     *
     * Nenhum slug de tópico contém `:` (o `hub_slug()` do banco não gera),
     * então chegar aqui com um é sempre defeito de quem chamou.
     */
    expect(() => enderecoDoTopico("vinil", "evento:abc")).toThrow(/enderecoDeConversa/);
  });

  it("o id do encontro é escapado", () => {
    expect(enderecoDeConversa("vinil", { slug: "x", eventoId: "a&b" })).toBe(
      "/c/vinil?aba=eventos&evento=a%26b",
    );
  });
});

describe("as duas formas do endereço de post", () => {
  it("navegar abre o painel no perfil", () => {
    expect(enderecoDoPost(enderecoDoPerfil("lia", false), "uma-noite-no-galpao")).toBe(
      "/lia?post=uma-noite-no-galpao",
    );
  });

  /**
   * **O dono tem dois endereços de perfil, e só um deles funciona com
   * parâmetro.** `/<meu handle>` redireciona para `/perfil`, e um link do
   * dono para `/<handle>?post=x` passava por esse redirecionamento e
   * chegava sem o parâmetro — o painel ficava fechado, sem explicação.
   */
  it("o post do dono abre em /perfil, não no @ dele", () => {
    expect(enderecoDoPerfil("lia", true)).toBe("/perfil");
    expect(enderecoDoPost(enderecoDoPerfil("lia", true), "meu-post")).toBe("/perfil?post=meu-post");
  });

  it("compartilhar põe o post no caminho", () => {
    // É este que se cola numa conversa, e que leva quem não tem conta ao
    // convite. Virar `?post=` faria o link de fora cair numa tela de
    // dentro.
    expect(enderecoParaCompartilharPost("lia", "uma-noite-no-galpao")).toBe(
      "/lia/uma-noite-no-galpao",
    );
  });

  it("escapa o que o endereço não aceita", () => {
    expect(enderecoDoPost("/lia", "a&b")).toBe("/lia?post=a%26b");
  });

  /**
   * As duas formas existem porque **são destinos diferentes**, e colapsá-las
   * quebraria o compartilhamento — a mesma lição do tópico, que já custou
   * uma rodada.
   */
  it("navegar e compartilhar não são a mesma coisa", () => {
    expect(enderecoDoPost("/lia", "x")).not.toBe(enderecoParaCompartilharPost("lia", "x"));
  });
});
