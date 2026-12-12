/**
 * O que a tela e o servidor compartilham sobre o post.
 *
 * **Sem `"use client"`, de propósito**: estas constantes são lidas pela
 * página do perfil, que é Server Component, e pelo editor, que é cliente.
 * Exportá-las de um arquivo com `"use client"` contamina o arquivo inteiro
 * e derruba a página com 500, sem o `typecheck` nem o `lint` verem.
 *
 * A largura mínima do painel e o cookie que a guardava moravam aqui, e
 * saíram em 11 de dezembro de 2026 com o painel lateral: o modal tem
 * largura fixa, igual ao fluxo de criação.
 */

/**
 * O que um post pode conter (RN39).
 *
 * **É uma lista fechada, e os três lados do Hub concordam com ela:** o
 * editor (Tiptap, podado a isto), o schema do servidor
 * (`lib/data/documento-do-post.ts`) e o desenho
 * (`features/perfil/blog/documento.tsx`). Um nó que o editor oferecesse e
 * o desenho não soubesse desenhar sumiria depois de publicado — texto que
 * desaparece sem erro é pior que texto recusado na hora.
 *
 * O editor era de blocos até 15 de novembro de 2026, por decisão do PO de
 * 12 de novembro. O formato guardado não mudou com a troca: nenhum post
 * existente migrou.
 */
export const NOS_DO_POST = [
  "paragraph",
  "heading",
  "blockquote",
  "bulletList",
  "orderedList",
  "listItem",
  "image",
  "hardBreak",
  "text",
] as const;

/** As marcas de texto aceitas. `link` é a exceção da RN41 à RN16. */
export const MARCAS_DO_POST = ["bold", "italic", "link"] as const;

/**
 * O limite do corpo do post: **1.000 caracteres**.
 *
 * Decidido pelo PO em 13 de dezembro de 2026, no PDF "Correções entrega":
 * "o limite de dígitos do post deve ser de 1000 caracteres". Eram 5.000
 * desde que o blog nasceu.
 */
export const LIMITE_DO_CORPO = 1000;

/**
 * O teto que o schema do servidor nunca deixa passar.
 *
 * É o limite antigo, e ele continua existindo por uma razão: o PO escolheu
 * que **o limite novo vale só para post novo** — um post de 3.200 caracteres
 * escrito antes continua editável. Sem um teto absoluto isso viraria porta
 * aberta: bastaria mandar `postId` de um post longo para publicar texto de
 * qualquer tamanho.
 */
export const TETO_DO_CORPO = 5000;

/**
 * O limite deste post: 1.000, ou o tamanho que ele já tem.
 *
 * "Vale só para post novo" (PO, 13 de dezembro de 2026). Post antigo longo
 * **não perde texto e continua editável** — só não cresce além do que já
 * era, senão o limite não valeria para ninguém que tivesse um post grande.
 */
export function limiteDoCorpo(tamanhoAtual: number): number {
  return Math.min(Math.max(LIMITE_DO_CORPO, tamanhoAtual), TETO_DO_CORPO);
}

/** O limite do título. */
export const LIMITE_DO_TITULO = 100;

/** Um subtítulo é uma linha, não um parágrafo. */
export const LIMITE_DO_SUBTITULO = 120;

/**
 * Quantos nós cabem num post. Teto de sanidade, não de produto.
 *
 * Conta a árvore inteira, não só o primeiro nível: com listas e citações,
 * um documento raso de dez itens tem trinta nós. O teto existe para o
 * schema recursivo não virar porta de entrada — uma árvore enorme custa
 * memória antes de qualquer regra rodar.
 */
export const MAXIMO_DE_NOS = 400;

/**
 * Quantas fotos cabem na faixa de um post.
 *
 * **Teto de sanidade, não de produto.** Ele nasceu junto com a escolha de
 * várias fotos de uma vez (PO, 10 de dezembro de 2026): até ali era um
 * arquivo por ida ao seletor, e ninguém mandava vinte sem querer. Com
 * `multiple`, selecionar uma pasta inteira põe duzentos arquivos numa
 * requisição só.
 *
 * Dez é bem mais do que a faixa mostra sem rolar, e bem menos do que
 * derruba um envio.
 */
export const MAXIMO_DE_FOTOS = 10;
