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
        /*
          **44 px e nenhum disco** — o tamanho é de 11 de dezembro de 2026, e
          o disco saiu em 12, com o resto do sistema.

          Este botão é o que o PO circulou duas vezes no PDF "Correções
          global": sobre o cartão escuro ele era um contorno **branco** de
          2 px (`onDestaque`), e seguindo virava um disco **amarelo cheio**.
          Eram os dois sinais mais pesados da tela para o estado mais leve
          que ela tem.

          O que distingue seguir de não seguir passa a ser a **cor do
          glifo** — e `aria-pressed` continua carregando o estado para quem
          não vê cor nenhuma, que é o que torna a troca segura.
        */
        "size-btnRound rounded-pill grid shrink-0 cursor-pointer place-items-center",
        tom === "escuro"
          ? seguindo
            ? "text-sun"
            : "text-onDestaque hover:text-sun"
          : seguindo
            ? "text-acao"
            : "text-inkMuted hover:text-acao",
        className,
      )}
    >
      <FollowIcon decorative className="size-icon" />
    </button>
  );
}
