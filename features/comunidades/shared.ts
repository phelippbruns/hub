/**
 * O que a tela e o servidor da comunidade compartilham.
 *
 * Sem `"use client"` de propósito: a página é Server Component e precisa
 * ler a aba da URL antes de desenhar qualquer coisa. Exportar isto de
 * [abas.tsx](./abas.tsx), que é cliente, derrubava a página inteira com
 * "Attempted to call abaDaComunidade() from the server" — e nem o
 * `typecheck` nem o `lint` viam o problema.
 */
export type AbaDaComunidade = "inicio" | "enquetes" | "eventos" | "membros";

/** Qualquer lixo na URL cai no Início, que é a aba de sempre. */
export function abaDaComunidade(valor: string | undefined): AbaDaComunidade {
  return valor === "membros" || valor === "enquetes" || valor === "eventos" ? valor : "inicio";
}

/**
 * O filtro da lista de tópicos, lido da URL.
 *
 * Mora aqui, e não em [controles-de-topicos.tsx](./controles-de-topicos.tsx),
 * porque a página é Server Component e precisa do valor antes de desenhar.
 * O `"use client"` contamina o arquivo inteiro: uma função utilitária
 * pendurada num arquivo de cliente derruba a página com 500, e nem o
 * typecheck nem o lint avisam. Já aconteceu, e está no Faustão.
 */
export type FiltroDeTopicos = "alta" | "recentes" | "seguindo" | "novas";

export function filtroDeTopicos(valor: string | undefined): FiltroDeTopicos {
  return valor === "recentes" || valor === "seguindo" || valor === "novas" ? valor : "alta";
}

/**
 * O que a tela da comunidade mostra: a aba no centro, e o painel ao lado.
 *
 * Três coisas disputam a tela — a aba, o tópico (`?t=`) e o encontro
 * (`?evento=`) — e a ordem entre elas é regra de produto, não detalhe. Ela
 * mora aqui, numa função pura, porque **é a parte que erraria calada**: uma
 * precedência trocada não quebra nada, só mostra a tela errada.
 *
 * **O encontro abre no painel, como o tópico** (decisão do PO em 29 de
 * novembro de 2026). Até então ele ocupava o centro, com um título "Evento" e
 * uma seção "Comentários" — uma terceira forma de abrir conversa, que nenhuma
 * outra tela do Hub usa. A reversão está no `vacilos.md`.
 *
 * As regras, e o porquê de cada uma:
 *
 * - **há no máximo um painel.** Os dois abertos ao mesmo tempo dariam duas
 *   conversas na tela, que é o "conteúdo espremido em três faixas estreitas"
 *   já tentado e revertido (ver `app/globals.css`, o bloco do `data-painel`);
 * - **o encontro ganha do tópico**, por ser o mais específico dos dois
 *   endereços — quem clica num encontro acabou de escolher o encontro;
 * - **o encontro acende a aba Eventos**, mesmo sem `?aba=`. O centro continua
 *   sendo a lista, e é dela que a pessoa pula de um encontro para o outro,
 *   igual à lista de tópicos. Sem isso, um `?evento=` colado sem a aba
 *   mostraria a lista de tópicos com um encontro aberto ao lado;
 * - **lixo não derruba a página.** Um `?evento=` que não é identificador cai
 *   na aba, como `?aba=` lixo já cai no Início.
 */
export type PainelDaComunidade =
  { tipo: "topico"; topico: string } | { tipo: "evento"; evento: string };

export type TelaDaComunidade = {
  aba: AbaDaComunidade;
  /** O painel da direita, ou nada. Nunca dois. */
  painel: PainelDaComunidade | null;
};

/** Identificador de evento: é o uuid da linha, e nada além disso entra. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function telaDaComunidade(busca: {
  aba?: string;
  t?: string;
  evento?: string;
}): TelaDaComunidade {
  const evento = busca.evento?.trim() ?? "";

  if (UUID.test(evento)) {
    return { aba: "eventos", painel: { tipo: "evento", evento } };
  }

  const topico = busca.t?.trim() || null;

  return {
    aba: abaDaComunidade(busca.aba),
    painel: topico ? { tipo: "topico", topico } : null,
  };
}
