import { describe, expect, it } from "vitest";
import { abaDaComunidade, filtroDeTopicos, telaDaComunidade } from "./shared";

const UM_EVENTO = "3f2a9c1e-7b4d-4e8a-9f12-5c6d7e8f9a0b";

/**
 * **A precedência entre aba, tópico e evento.**
 *
 * É a parte que erraria calada: uma ordem trocada não quebra nada — não dá
 * erro, não dá 404, não deixa teste vermelho. Ela só mostra a tela errada, e
 * quem abriu acha que clicou no lugar errado.
 *
 * Por isso a decisão é função pura e tem teste próprio, em vez de viver
 * espalhada em ternários dentro do JSX da página.
 */
describe("o que a comunidade mostra, e o que abre ao lado", () => {
  it("sem nada na busca, é o Início sem painel", () => {
    expect(telaDaComunidade({})).toEqual({ aba: "inicio", painel: null });
  });

  it("a aba manda, quando não há painel", () => {
    expect(telaDaComunidade({ aba: "eventos" })).toEqual({ aba: "eventos", painel: null });
  });

  it("o tópico abre no painel, com a aba Início por baixo", () => {
    expect(telaDaComunidade({ t: "primeiro-disco" })).toEqual({
      aba: "inicio",
      painel: { tipo: "topico", topico: "primeiro-disco" },
    });
  });

  it("**o encontro abre no painel, como o tópico**", () => {
    /*
     * A correção de 29 de novembro de 2026. Antes ele ocupava o centro, com
     * um título "Evento" e uma seção "Comentários" — uma terceira forma de
     * abrir conversa, que nenhuma outra tela do Hub usa.
     */
    expect(telaDaComunidade({ aba: "eventos", evento: UM_EVENTO })).toEqual({
      aba: "eventos",
      painel: { tipo: "evento", evento: UM_EVENTO },
    });
  });

  it("**o encontro ganha do tópico**, e há um painel só", () => {
    /*
     * Os dois juntos dariam duas conversas na tela — o "conteúdo espremido em
     * três faixas estreitas" que já foi tentado e revertido. O encontro ganha
     * por ser o mais específico: quem clica num encontro acabou de escolhê-lo.
     */
    const tela = telaDaComunidade({ aba: "eventos", t: "primeiro-disco", evento: UM_EVENTO });

    expect(tela.painel, "o painel do tópico venceu o do encontro").toEqual({
      tipo: "evento",
      evento: UM_EVENTO,
    });
  });

  it("o encontro acende a aba Eventos mesmo sem `?aba=`", () => {
    /*
     * O centro continua sendo a lista, e é dela que se pula de um encontro
     * para o outro. Sem isto, um `?evento=` colado sem a aba mostraria a
     * lista de **tópicos** com um encontro aberto ao lado.
     */
    expect(telaDaComunidade({ evento: UM_EVENTO }).aba).toBe("eventos");
    // E uma aba que discorda do encontro perde: o encontro é mais específico.
    expect(telaDaComunidade({ aba: "membros", evento: UM_EVENTO }).aba).toBe("eventos");
  });

  it.each(["", "   ", "nao-e-uuid", "1", "3f2a9c1e-7b4d-4e8a-9f12", `${UM_EVENTO}x`])(
    "evento inválido (%s) não abre painel nenhum, sem derrubar a página",
    (lixo) => {
      expect(telaDaComunidade({ aba: "eventos", evento: lixo }).painel).toBeNull();
    },
  );

  it("aba lixo cai no Início", () => {
    expect(telaDaComunidade({ aba: "voando" }).aba).toBe("inicio");
  });

  it("tópico vazio é nenhum painel", () => {
    // `?t=` sem valor viria como string vazia e abriria um painel de nada.
    expect(telaDaComunidade({ t: "" }).painel).toBeNull();
    expect(telaDaComunidade({ t: "   " }).painel).toBeNull();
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
