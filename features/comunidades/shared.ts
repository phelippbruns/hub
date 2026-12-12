/**
 * O que a tela e o servidor da comunidade compartilham.
 *
 * Sem `"use client"` de propósito: a página é Server Component e precisa
 * ler a aba da URL antes de desenhar qualquer coisa. Exportar isto de
 * [abas.tsx](./abas.tsx), que é cliente, derrubava a página inteira com
 * "Attempted to call abaDaComunidade() from the server" — e nem o
 * `typecheck` nem o `lint` viam o problema.
 */
import type { ConversaAberta } from "@/lib/rotas";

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
 * O que a tela da comunidade mostra no centro: a **aba**.
 *
 * Quem decide o que abre **por cima** é `conversaAberta`
 * ([lib/rotas.ts](../../lib/rotas.ts)), e desde o item 11 isso vale para as
 * seis telas que abrem conversa, não só para esta — a precedência entre
 * tópico e encontro saiu daqui para lá, porque duas cópias dela
 * divergiriam na primeira edição, em silêncio.
 *
 * O que sobrou aqui é a regra que **é** da comunidade: **o encontro acende
 * a aba Eventos**, mesmo sem `?aba=`. O centro continua sendo a lista, e é
 * dela que a pessoa pula de um encontro para o outro, igual à lista de
 * tópicos. Sem isso, um `?evento=` colado sem a aba mostraria a lista de
 * tópicos com um encontro aberto por cima.
 */
export function abaComAConversa(
  busca: { aba?: string },
  conversa: ConversaAberta | null,
): AbaDaComunidade {
  return conversa?.tipo === "evento" ? "eventos" : abaDaComunidade(busca.aba);
}
