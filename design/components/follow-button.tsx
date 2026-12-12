"use client";

import { FollowIcon } from "../icons";
import { useDica } from "./dica";
import { cn } from "../cn";

/**
 * O olho que segue pessoas e tópicos (RN18).
 *
 * O mesmo desenho nos dois casos, como manda o design system. Inativo em
 * contorno `inkMuted`; ativo sobre fundo lavanda.
 *
 * Lavanda contra o fundo da página tem só 2,1:1, então a cor **não pode** ser
 * o único sinal: o estado vai em `aria-pressed` e o rótulo muda de "Seguir"
 * para "Seguindo".
 */
export function FollowButton({
  seguindo,
  onToggle,
  oQue,
  tom = "claro",
  dica: textoDaDica,
  tituloDaDica,
  className,
}: {
  seguindo: boolean;
  onToggle?: () => void;
  /** O que está sendo seguido, para o rótulo dizer o que o clique faz. */
  oQue: string;
  /**
   * `escuro` é o olho dentro do cartão do tópico, sobre `destaque`: contorno
   * `onDestaque` quando não segue, `sun` quando segue. As cores de `claro`
   * (`inkMuted` e lavanda) somem ali — `inkMuted` sobre `destaque` dá 1,8:1.
   *
   * `onDestaque` e não `onVeu`: o único uso é dentro do cartão do tópico, e
   * é o cartão que decide a cor do que vive nele.
   */
  tom?: "claro" | "escuro";
  /**
   * A dica, quando a tela tem o que explicar.
   *
   * Sem ela o botão não ganha dica nenhuma — e isso é melhor do que um texto
   * genérico, que no perfil de uma pessoa diria algo sobre tópicos.
   */
  dica?: string;
  tituloDaDica?: string;
  className?: string;
}) {
  /*
    **A dica vem de quem usa, e não daqui.**

    Este olho segue três coisas diferentes (RN18): tópico, pessoa e
    comunidade. A primeira versão tinha o texto do tópico escrito aqui — "o
    tópico fica salvo na sua Coleção" — e ele aparecia no perfil de uma
    pessoa, dizendo uma coisa que não é verdade sobre seguir gente.

    O componente não sabe o que está sendo seguido: ele recebe o nome e o
    `oQue` é só um rótulo. Então o texto é prop, e quem o escreve é a tela que
    sabe do que se trata.
  */
  const dica = useDica({ texto: textoDaDica ?? "", titulo: tituloDaDica });

  return (
    <button
      type="button"
      aria-pressed={seguindo}
      aria-label={seguindo ? `Seguindo ${oQue}. Toque para deixar de seguir` : `Seguir ${oQue}`}
      {...(textoDaDica ? dica : {})}
      onClick={onToggle}
      className={cn(
        // 44 px: o tamanho único dos controles redondos (PO, 11/12/2026).
        "size-btnRound rounded-pill box-border grid shrink-0 cursor-pointer place-items-center border-2",
        /*
          Seguindo, no escuro, o círculo fica **cheio** em `sun` com o
          desenho em `ink` (pedido do PO, 5 de novembro). Era contorno
          amarelo com olho amarelo, e à distância de um cartão escuro os
          dois estados se pareciam demais. Ink sobre sun: 12,3:1.
        */
        tom === "escuro"
          ? seguindo
            ? "bg-sun border-sun text-onAccent"
            : "border-onDestaque text-onDestaque"
          : seguindo
            ? "bg-lavender border-lavender text-onAccent"
            : "border-inkMuted text-inkMuted",
        className,
      )}
    >
      <FollowIcon decorative className="size-iconSm" />
    </button>
  );
}
