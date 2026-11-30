"use client";

import { CommunityHash } from "../icons/marks";
import { cn } from "../cn";

/**
 * Entrar e sair da comunidade **numa lista**.
 *
 * Na capa da comunidade quem faz isso é a `CommunityDoor`: a marca `#` grande,
 * ao lado do nome, que é o próprio botão. Numa lista aquilo não serve — dez
 * quadrados lavanda em coluna não dizem o que fazem, e o rótulo de
 * acessibilidade resolvia para quem usa leitor de tela e para mais ninguém.
 *
 * Aqui a marca vem acompanhada de **texto**: "Entrar" ou "Membro". O texto é o
 * que torna os dois estados distinguíveis sem depender de cor — e é por isso
 * que a cápsula pode ser discreta.
 *
 * ## Por que o membro não é amarelo
 *
 * A revisão do design system propõe cápsula `sun` para o estado membro. Numa
 * lista isso quebra a regra de **um `sun` por tela**: quem é membro de seis
 * comunidades numa lista de dez vê seis amarelos, e o amarelo deixa de
 * significar "olhe aqui". Decisão do PO em 30 de novembro de 2026: em lista, o
 * membro é discreto.
 *
 * O que distingue os dois estados, então, são **três sinais e nenhum deles é
 * só cor**: o texto muda, o disco da marca passa de cheio a contornado — "faça
 * isto" contra "isto está feito" —, e `aria-pressed` carrega o estado para quem
 * não vê nenhum dos dois.
 *
 * O `#` é o **traçado real** de `marks.tsx`, nunca a letra: a letra depende da
 * fonte que carregou, e a marca do Hub não é um caractere — é um desenho. É a
 * mesma marca que a `LevelMark` usa.
 */
export function BotaoDeEntrar({
  membro,
  oQue,
  onToggle,
  className,
}: {
  membro: boolean;
  /** Nome da comunidade: dez botões "Entrar" não ajudam ninguém a escolher. */
  oQue: string;
  onToggle?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={membro}
      aria-label={membro ? `Membro de ${oQue}. Toque para sair` : `Entrar em ${oQue}`}
      onClick={onToggle}
      className={cn(
        "bg-fillGray text-ink hover:bg-lavenderSoft text-label rounded-pill h-controlXs relative inline-flex shrink-0 cursor-pointer items-center gap-2 pr-3 pl-1 font-semibold",
        /*
          36 px de cápsula, 44 de alvo: o `after` estende a área de toque para
          além do desenho, como a `CommunityDoor` já faz. Crescer a cápsula até
          44 a deixaria mais alta que o nome da comunidade ao lado.
        */
        "after:absolute after:-inset-1 after:content-['']",
        /*
          `active:scale-95` dá o retorno do toque sem mudar de cor — e sai com
          movimento reduzido, porque é enfeite, não informação.
        */
        "transition-transform duration-150 active:scale-95 motion-reduce:transition-none",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "rounded-pill size-avatar grid place-items-center",
          membro
            ? // Contornado: "isto está feito". A borda é de 2 px como as
              // outras marcas do sistema, onde a borda é o corpo e não a
              // moldura.
              "border-lavender text-lavender box-border border-2"
            : "bg-lavender text-onAccent",
        )}
      >
        <CommunityHash encaixe="marca" className="size-iconSm" />
      </span>
      {membro ? "Membro" : "Entrar"}
    </button>
  );
}
