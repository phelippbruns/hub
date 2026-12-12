import { describe, expect, it } from "vitest";
import { abaComAConversa, abaDaComunidade, filtroDeTopicos } from "./shared";

/**
 * **O que a aba faz com a conversa aberta.**
 *
 * A precedência entre tópico e encontro **saiu daqui** com o item 11: ela
 * vale para as seis telas que abrem conversa, e mora em `conversaAberta`
 * ([lib/rotas.ts](../../lib/rotas.ts)), com teste em
 * `lib/rotas-daqui.test.ts`. O que ficou é a regra que é desta tela.
 */
describe("o encontro acende a aba Eventos", () => {
  const encontro = { tipo: "evento", comunidade: "fotos", evento: "9" } as const;
  const topico = { tipo: "topico", comunidade: "fotos", topico: "a-festa" } as const;

  it("sem nada, é o Início", () => {
    expect(abaComAConversa({}, null)).toBe("inicio");
  });

  it("a aba manda, quando o que abre é tópico", () => {
    expect(abaComAConversa({ aba: "membros" }, topico)).toBe("membros");
    expect(abaComAConversa({}, topico)).toBe("inicio");
  });

  /*
   * O centro continua sendo a lista, e é dela que se pula de um encontro
   * para o outro. Sem isto, um `?evento=` colado sem a aba mostraria a
   * lista de **tópicos** com um encontro aberto por cima. E uma aba que
   * discorda do encontro perde: o encontro é mais específico.
   */
  it("o encontro acende Eventos mesmo sem `?aba=`, e vence a aba que discorda", () => {
    expect(abaComAConversa({}, encontro)).toBe("eventos");
    expect(abaComAConversa({ aba: "membros" }, encontro)).toBe("eventos");
  });

  it("aba lixo cai no Início", () => {
    expect(abaComAConversa({ aba: "voando" }, null)).toBe("inicio");
  });
});

describe("as outras leituras da URL continuam valendo", () => {
  it("abaDaComunidade aceita as quatro e recusa o resto", () => {
    expect(abaDaComunidade("membros")).toBe("membros");
    expect(abaDaComunidade("enquetes")).toBe("enquetes");
    expect(abaDaComunidade("eventos")).toBe("eventos");
    expect(abaDaComunidade("inicio")).toBe("inicio");
    expect(abaDaComunidade("qualquer")).toBe("inicio");
    expect(abaDaComunidade(undefined)).toBe("inicio");
  });

  it("filtroDeTopicos tem Em alta como padrão", () => {
    expect(filtroDeTopicos(undefined)).toBe("alta");
    expect(filtroDeTopicos("seguindo")).toBe("seguindo");
  });
});
