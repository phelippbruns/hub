"use client";

import { useTransition } from "react";
import { CloseIcon } from "@/design/icons";
import { cn } from "@/design/cn";
import { dispensar } from "./actions";
import type { ItemDoFeedDeDados } from "@/lib/data/inicio";

/**
 * O × que tira um cartão do Início sem abri-lo (F25).
 *
 * **Dispensar e ler significam a mesma coisa para o feed** — "estou em dia
 * com isto" — então as regras de volta valem iguais: um tópico dispensado
 * volta se outra pessoa contribuir, um encontro volta a cada confirmação
 * nova, e um post não volta.
 *
 * `useTransition` e não um `form`: o cartão inteiro é um link esticado, e um
 * `<form>` aqui dentro aninharia formulário em âncora. O botão chama a ação e
 * deixa o React revalidar a rota.
 *
 * **O nome diz o que sai, não "fechar".** "Fechar" é o que o Esc faz num
 * painel; aqui a pessoa está dizendo "já vi isto", e o leitor de tela precisa
 * da diferença.
 */
export function BotaoDeDispensar({
  tipo,
  objetoId,
  oQue,
  tom = "padrao",
}: {
  tipo: ItemDoFeedDeDados["tipo"];
  objetoId: string;
  /** O nome do item, para o rótulo dizer o que está saindo. */
  oQue: string;
  /**
   * Em que fundo ele está.
   *
   * `destaque` é o cartão escuro do ciclo, onde `inkMuted` é quase invisível.
   * Lá o × vive em `onDestaqueMuted` e acende em `onDestaque` — 9,5:1 e
   * 8,9:1, o mesmo par que a contagem do cartão já usa.
   */
  tom?: "padrao" | "destaque";
}) {
  const [saindo, iniciar] = useTransition();

  return (
    <button
      type="button"
      disabled={saindo}
      aria-label={`Dispensar ${oQue}`}
      onClick={() => iniciar(() => void dispensar(tipo, objetoId))}
      /*
        `after:-inset-2` dá 44 px de alvo com 16 px de desenho, que é o que a
        WCAG pede para toque. O pseudo-elemento não entra na caixa do botão,
        então ele cresce a área sem empurrar o "há 8 min" ao lado.
      */
      className={cn(
        "size-iconSm rounded-pill relative inline-grid cursor-pointer place-items-center after:absolute after:-inset-2 after:content-[''] disabled:opacity-50",
        tom === "destaque"
          ? "text-onDestaqueMuted hover:text-onDestaque"
          : "text-inkMuted hover:text-ink",
      )}
    >
      <CloseIcon decorative className="size-iconSm" />
    </button>
  );
}
