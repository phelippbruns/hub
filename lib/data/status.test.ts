import { describe, expect, it } from "vitest";
import { definirStatusSchema } from "./validation";
import { TIPOS_DE_STATUS, TIPOS_DE_STATUS_CONHECIDOS, limiteDoStatus } from "@/lib/status";

/**
 * RN40: os limites do status, conferidos **no servidor**.
 *
 * A tela mostra um contador, e o contador é conveniência. Este arquivo é a
 * regra: um formulário forjado chega direto na Server Action, e é aqui que
 * ele para.
 */

const valido = (tipo: string, texto: string) =>
  definirStatusSchema.safeParse({ tipo, texto }).success;

describe("RN40: o limite depende do tipo", () => {
  /*
   * A lista é `TIPOS_DE_STATUS`, não uma cópia: escrita à mão, ela ficou
   * sem o `playing` no dia em que ele entrou, e o tipo novo atravessou a
   * suíte sem ninguém medir o limite dele.
   *
   * **E o 20 é literal aqui, de propósito.** É o número que o PO decidiu
   * em 10 de dezembro de 2026; derivá-lo de `limiteDoStatus` nos dois
   * lados faria o teste concordar com qualquer valor que o código viesse
   * a ter. Quem confere a ponte entre os dois é o teste logo abaixo.
   */
  it.each(TIPOS_DE_STATUS)("RN40: %s aceita 20 caracteres e recusa 21", (tipo) => {
    expect(limiteDoStatus(tipo)).toBe(20);
    expect(valido(tipo, "a".repeat(20))).toBe(true);
    expect(valido(tipo, "a".repeat(21))).toBe(false);
  });

  /**
   * A armadilha que o `superRefine` existe para evitar: um `max(60)` solto
   * no campo deixaria 60 caracteres passarem em "Ouvindo", e a pílula —
   * que ainda põe o prefixo — estouraria a linha no perfil de todo mundo.
   */
  it("RN40: o tipo com prefixo para em 20 caracteres", () => {
    expect(valido("listening", "a".repeat(20))).toBe(true);
    expect(valido("listening", "a".repeat(21))).toBe(false);
    expect(valido("listening", "a".repeat(40))).toBe(false);
  });

  it("o limite que a tela mostra é o mesmo que o servidor confere", () => {
    for (const tipo of TIPOS_DE_STATUS) {
      const limite = limiteDoStatus(tipo);
      expect(valido(tipo, "a".repeat(limite))).toBe(true);
      expect(valido(tipo, "a".repeat(limite + 1))).toBe(false);
    }
  });
});

describe("RN40: o que não é status", () => {
  it("texto em branco é recusado", () => {
    expect(valido("listening", "")).toBe(false);
    expect(valido("listening", "   ")).toBe(false);
  });

  /**
   * **O Personalizado saiu da escolha e continua legível** (PO, 10 de
   * dezembro de 2026). São duas listas de propósito, e o perigo é elas
   * divergirem na direção errada: oferecer um tipo que a pílula não sabe
   * desenhar some em silêncio — nenhum ícone, nenhum prefixo, nenhum erro.
   */
  it("RN40: tudo que o editor oferece, a tela sabe desenhar", () => {
    expect(TIPOS_DE_STATUS.length).toBeGreaterThan(0);
    for (const tipo of TIPOS_DE_STATUS) {
      expect(TIPOS_DE_STATUS_CONHECIDOS).toContain(tipo);
    }
  });

  it("RN40: o Personalizado não é mais aceito pelo servidor", () => {
    expect(valido("custom", "De férias até segunda")).toBe(false);
  });

  it("tipo inventado é recusado", () => {
    expect(valido("dancando", "forró")).toBe(false);
  });

  it("RN16: link no status é recusado", () => {
    expect(valido("listening", "ouve em https://exemplo.com")).toBe(false);
    expect(valido("listening", "exemplo.com/faixa")).toBe(false);
  });

  it("o espaço das pontas sai antes de medir", () => {
    const comEspaco = `  ${"a".repeat(20)}  `;
    expect(valido("listening", comEspaco)).toBe(true);
  });
});
