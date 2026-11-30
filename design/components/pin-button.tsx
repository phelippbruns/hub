"use client";

import { PinIcon } from "../icons";
import { useDica } from "./dica";
import { cn } from "../cn";

/**
 * Fixar uma comunidade no topo de Minhas Comunidades.
 *
 * O estado vai em `aria-pressed` e o rótulo diz **qual** comunidade: numa
 * lista, dez botões chamados "Fixar" não ajudam ninguém a escolher.
 */
export function PinButton({
  fixada,
  oQue,
  onToggle,
  className,
}: {
  fixada: boolean;
  oQue: string;
  onToggle?: () => void;
  className?: string;
}) {
  /*
    O texto saiu de `alternarFixada` e da ordenação de `comunidadesDaPessoa`
    (`lib/data/comunidades.ts`): fixadas primeiro, e entre elas a mais antiga
    no topo. **Não há limite** — eu fui conferir esperando achar um, como os 3
    posts fixados do blog (RN39), e não existe. Então a dica não inventa um.

    Sem título: ela nomeia o efeito, não explica uma regra.
  */
  const dica = useDica({
    texto: "As fixadas ficam no topo de Minhas Comunidades, na ordem em que você fixou.",
  });

  return (
    <button
      type="button"
      aria-pressed={fixada}
      aria-label={fixada ? `Desafixar ${oQue}` : `Fixar ${oQue} no topo`}
      {...dica}
      onClick={onToggle}
      className={cn(
        "size-iconLg rounded-pill grid cursor-pointer place-items-center",
        fixada ? "bg-sun text-onAccent" : "text-inkMuted",
        className,
      )}
    >
      <PinIcon decorative className="size-iconSm" />
    </button>
  );
}
