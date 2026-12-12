import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { conversaAberta, enderecoDeConversaDaqui } from "@/lib/rotas";

describe("item 11: a conversa abre onde a pessoa está", () => {
  const topico = { slug: "a-festa", eventoId: null };
  const encontro = { slug: "evento:123", eventoId: "123" };

  it("na comunidade o valor continua sendo o slug nu", () => {
    expect(enderecoDeConversaDaqui("/c/fotos", "fotos", topico)).toBe("/c/fotos?t=a-festa");
  });

  it("fora da comunidade o valor leva a comunidade", () => {
    expect(enderecoDeConversaDaqui("/inicio", "fotos", topico)).toBe("/inicio?t=fotos%2Fa-festa");
  });

  it("os outros parâmetros da tela ficam", () => {
    expect(enderecoDeConversaDaqui("/c/fotos?aba=enquetes&q=luz", "fotos", topico)).toBe(
      "/c/fotos?aba=enquetes&q=luz&t=a-festa",
    );
  });

  it("a ordem e o quanto já carregou ficam com a conversa anterior", () => {
    /*
      `ordem` e `ate` são da conversa que estava aberta: a ordenação
      escolhida num tópico não decide pela pessoa no seguinte, e "já
      carreguei 40" não significa nada numa conversa que ainda não abriu.
    */
    expect(
      enderecoDeConversaDaqui("/c/fotos?aba=enquetes&t=outra&ordem=novas&ate=40", "fotos", topico),
    ).toBe("/c/fotos?aba=enquetes&t=a-festa");
  });

  it("abrir um tópico tira o encontro que estava aberto", () => {
    expect(enderecoDeConversaDaqui("/inicio?evento=fotos%2F9", "fotos", topico)).toBe(
      "/inicio?t=fotos%2Fa-festa",
    );
  });

  it("o encontro leva a aba só na comunidade", () => {
    expect(enderecoDeConversaDaqui("/c/fotos", "fotos", encontro)).toBe(
      "/c/fotos?aba=eventos&evento=123",
    );
    expect(enderecoDeConversaDaqui("/inicio", "fotos", encontro)).toBe(
      "/inicio?evento=fotos%2F123",
    );
  });

  const UM_EVENTO = "3f2a9c1e-7b4d-4e8a-9f12-5c6d7e8f9a0b";

  it("o abridor lê os dois formatos, e recusa o curto sem comunidade", () => {
    expect(conversaAberta({ t: "fotos/a-festa" })).toEqual({
      tipo: "topico",
      comunidade: "fotos",
      topico: "a-festa",
    });
    expect(conversaAberta({ t: "a-festa" }, "fotos")).toEqual({
      tipo: "topico",
      comunidade: "fotos",
      topico: "a-festa",
    });
    // Formato curto numa tela sem comunidade no caminho: não há de onde
    // tirar a comunidade, então nada abre — e a tela não cai.
    expect(conversaAberta({ t: "a-festa" })).toBeNull();
    expect(conversaAberta({})).toBeNull();
  });

  it("o encontro ganha do tópico, e há uma conversa só", () => {
    expect(conversaAberta({ t: "a-festa", evento: `fotos/${UM_EVENTO}` })).toEqual({
      tipo: "evento",
      comunidade: "fotos",
      evento: UM_EVENTO,
    });
  });

  it.each(["", "   ", "nao-e-uuid", "fotos/nao-e-uuid", `fotos/${UM_EVENTO}x`])(
    "evento inválido (%s) não abre nada, e o tópico do lado continua valendo",
    (lixo) => {
      expect(conversaAberta({ evento: lixo })).toBeNull();
      expect(conversaAberta({ t: "fotos/a-festa", evento: lixo })?.tipo).toBe("topico");
    },
  );
});

/**
 * **A varredura do item 11, e ela guarda o defeito que erra calado.**
 *
 * Uma tela que ganhe link de conversa **sem montar o abridor** não quebra
 * nada: o `?t=` entra na barra de endereço, a página desenha o que sempre
 * desenhou, e a conversa simplesmente não abre. Nenhum erro, nenhum 404,
 * nenhuma jornada vermelha — só um link que não leva a lugar nenhum.
 *
 * Metade disso o compilador já guarda: todo componente que desenha link de
 * conversa pede `daqui`, então a tela nova é obrigada a passá-lo. O que o
 * compilador **não** vê é a outra metade — passar `daqui` e esquecer o
 * abridor. É o que esta varredura mede.
 *
 * E ela afirma o positivo também: as seis telas que o PO listou montam o
 * abridor hoje. Varredura que só proíbe passa verde num Hub em que ninguém
 * abre conversa nenhuma.
 */
describe("item 11: a tela que linka conversa monta o abridor", () => {
  const RAIZ = resolve(process.cwd(), "app/(app)");

  function paginas(pasta: string): string[] {
    return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
      const caminho = join(pasta, item.name);
      if (item.isDirectory()) return paginas(caminho);
      return item.name === "page.tsx" ? [caminho] : [];
    });
  }

  const todas = paginas(RAIZ).map((caminho) => ({
    caminho: caminho.slice(resolve(process.cwd()).length + 1),
    fonte: readFileSync(caminho, "utf8"),
  }));

  it("nenhuma passa `daqui` sem montar o abridor", () => {
    const faltando = todas
      .filter(({ fonte }) => /\bdaqui[=:]/.test(fonte) && !fonte.includes("AbridorDeConversa"))
      .map(({ caminho }) => caminho);

    expect(
      faltando,
      "estas telas desenham link de conversa e não montam <AbridorDeConversa>: " +
        "o link vai para a barra de endereço e nada abre",
    ).toEqual([]);
  });

  it.each([
    "app/(app)/inicio/page.tsx",
    "app/(app)/comunidades/page.tsx",
    "app/(app)/busca/page.tsx",
    "app/(app)/perfil/page.tsx",
    "app/(app)/[handle]/page.tsx",
    "app/(app)/notificacoes/page.tsx",
    "app/(app)/c/[comunidade]/page.tsx",
  ])("%s abre conversa por cima de si", (caminho) => {
    const tela = todas.find((p) => p.caminho === caminho);
    expect(tela, "esta tela sumiu ou mudou de lugar").toBeDefined();
    expect(tela!.fonte).toContain("AbridorDeConversa");
  });
});

/**
 * **E o endereço absoluto de conversa só sobrevive com motivo escrito.**
 *
 * `enderecoDoTopico`, `enderecoDoEvento` e `enderecoDeConversa` levam para
 * a comunidade. Depois do item 11 isso é o **contrário** do que o Hub faz
 * em link de tela: quem clica fica onde está. Mas eles continuam certos em
 * três lugares — redirecionamento, endereço canônico de compartilhar, e a
 * Cabine, cujo endereço nasce na camada de dados.
 *
 * O marcador `conversa-fora-da-tela: <motivo>` fica **no ponto da
 * chamada**, como o `conversa-de-evento:` já faz: lista central com número
 * de linha envelhece na primeira edição, e quem move a chamada move o
 * motivo com ela. Redirecionamento dispensa o marcador — `redirect()` não
 * é link, e a pessoa não estava em tela nenhuma.
 */
describe("item 11: endereço que leva embora pede motivo", () => {
  const PASTAS = ["app", "features", "lib", "design"];
  const ABSOLUTOS = /\b(enderecoDoTopico|enderecoDoEvento|enderecoDeConversa)\(/;

  function arquivos(pasta: string): string[] {
    return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
      const caminho = join(pasta, item.name);
      if (item.isDirectory()) return arquivos(caminho);
      return /\.tsx?$/.test(item.name) && !/\.test\./.test(item.name) ? [caminho] : [];
    });
  }

  it("cada uso está num redirect ou traz o motivo ao lado", () => {
    const semMotivo: string[] = [];

    for (const pasta of PASTAS) {
      for (const caminho of arquivos(resolve(process.cwd(), pasta))) {
        const curto = caminho.slice(resolve(process.cwd()).length + 1);
        // `lib/rotas.ts` é quem as define; medi-las lá seria medir a fonte.
        if (curto === "lib/rotas.ts") continue;

        const linhas = readFileSync(caminho, "utf8").split("\n");
        linhas.forEach((linha, i) => {
          if (!ABSOLUTOS.test(linha)) return;
          // A declaração de uma função homônima não é uso dela.
          if (/export (async )?function/.test(linha)) return;
          if (/redirect\(|permanentRedirect\(/.test(linha)) return;

          const perto = linhas.slice(Math.max(0, i - 10), i + 1).join("\n");
          if (!perto.includes("conversa-fora-da-tela:")) {
            semMotivo.push(`${curto}:${i + 1}`);
          }
        });
      }
    }

    expect(
      semMotivo,
      "estes usos levam a pessoa para a comunidade sem dizer por quê: " +
        "em link de tela o certo é enderecoDeConversaDaqui(daqui, …)",
    ).toEqual([]);
  });
});
