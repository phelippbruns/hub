"use client";

import { Chip } from "./chip";
import { useDica } from "./dica";
import type { ComponentProps } from "react";

/**
 * O chip de filtro com a explicação do conceito, por `Dica`.
 *
 * Nasceu em 15 de dezembro de 2026, com as tabelas de tooltip do PDF "Início
 * adições": os filtros do feed e os das Recomendações precisam da mesma
 * explicação ao passar o mouse, e duas cópias do par chip+dica divergiriam na
 * primeira correção feita só de um lado.
 *
 * **Sem `dica`, nenhum gatilho é registrado.** O hook é chamado sempre — ele
 * não pode ser condicional —, mas quem registra o alvo é o `ref`, e sem texto
 * ele não é espalhado. É o que faz o "Tudo" ficar sem balão, como o PO
 * escreveu ("N/A"), em vez de abrir um retângulo vazio.
 *
 * A dica abre **para baixo**: os dois menus ficam presos no topo da tela, e um
 * balão acima deles sairia pela borda de cima. O `Dica` corrige sozinho quando
 * não cabe, mas pedir o lado certo evita o salto na primeira abertura.
 */
export function ChipComDica({ dica, ...props }: ComponentProps<typeof Chip> & { dica?: string }) {
  const atributos = useDica({ texto: dica ?? "", lado: "baixo" });

  return <Chip {...props} {...(dica ? atributos : {})} />;
}
