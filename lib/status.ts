/**
 * RN40: os cinco tipos de status do perfil, e o que cada um vale.
 *
 * **Sem `"use client"` e sem import nenhum**, de propósito — como
 * `lib/rotas.ts`. Este arquivo atravessa as três camadas: a pílula e o
 * editor são componentes de cliente, o schema Zod é servidor, e a camada de
 * dados fica no meio. Um componente de cliente **não pode** importar de
 * `lib/data/`, porque um reexport inocente arrasta o Prisma para o pacote do
 * navegador — então os limites que a tela mostra moram aqui, e
 * `lib/data/validation.ts` lê daqui também.
 *
 * Duas listas diriam números diferentes no dia em que uma mudasse.
 */

/*
 * **Todos os tipos que o Hub sabe ler**, incluindo os que ele não oferece
 * mais. O banco guarda o que foi escolhido no dia em que foi escolhido, e
 * apagar um valor daqui quebraria a leitura de uma linha antiga.
 */
export const TIPOS_DE_STATUS_CONHECIDOS = [
  "listening",
  "reading",
  "watching",
  "playing",
  "working",
  "custom",
] as const;
export type TipoDeStatus = (typeof TIPOS_DE_STATUS_CONHECIDOS)[number];

/*
 * **Os que o editor oferece**, na ordem da tela: os quatro primeiros são
 * lazer e o trabalho fecha.
 *
 * `playing` entrou em 10 de dezembro de 2026, e **`custom` saiu no mesmo
 * dia**, a pedido do PO — ele queria os tipos numa linha só, e o
 * Personalizado era o sexto, o que quebrava a linha. Ele era também o único
 * sem prefixo e o único que ia a 60 caracteres: sair dele é sair da exceção.
 *
 * Duas listas, e não uma, porque elas dizem coisas diferentes: esta é o que
 * se pode escolher **hoje**, a de cima é o que se pode **ler**. Um teste
 * exige que esta seja subconjunto daquela — senão o editor ofereceria um
 * tipo que a pílula não sabe desenhar.
 */
export const TIPOS_DE_STATUS = ["listening", "reading", "watching", "playing", "working"] as const;

/**
 * O prefixo que a tela põe antes do texto, ou `null` no Personalizado.
 *
 * "Ouvindo Floating Points" é uma frase; o Personalizado já era a frase
 * inteira ("De férias até segunda") e um prefixo a quebraria. Ele não é
 * mais oferecido, mas linhas antigas continuam existindo e continuam sendo
 * desenhadas.
 */
export function prefixoDoStatus(tipo: TipoDeStatus): string | null {
  // `switch` e não objeto indexado: o lint do Hub barra indexar por variável.
  switch (tipo) {
    case "listening":
      return "Ouvindo";
    case "reading":
      return "Lendo";
    case "watching":
      return "Assistindo";
    case "playing":
      return "Jogando";
    case "working":
      return "Trabalhando em";
    case "custom":
      return null;
  }
}

/** O nome do tipo na lista de escolha do editor. */
export function nomeDoStatus(tipo: TipoDeStatus): string {
  return prefixoDoStatus(tipo) ?? "Personalizado";
}

/**
 * O limite de caracteres de cada tipo.
 *
 * Diferentes de propósito: nos cinco com prefixo, o que a pessoa escreve é
 * só o complemento. Eram 40 e passaram a **20** em 10 de dezembro de 2026,
 * a pedido do PO — "Ouvindo " mais 40 caracteres já era frase, e a pílula
 * fica ao lado do nome, não embaixo dele.
 *
 * O Personalizado fica em 60. Ele não é mais oferecido e não pode ser
 * salvo (o Zod só aceita `TIPOS_DE_STATUS`), mas o banco guarda linhas
 * antigas dele e elas continuam sendo desenhadas: baixar o número aqui não
 * encurtaria nenhuma, só mentiria sobre o que existe.
 *
 * **E o limite vale na escrita, nunca na leitura.** Status salvo com 40
 * caracteres continua aparecendo inteiro — truncar o que já está lá mudaria
 * calado o que alguém escreveu.
 */
export function limiteDoStatus(tipo: TipoDeStatus): number {
  return tipo === "custom" ? 60 : 20;
}
