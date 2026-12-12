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
  tom = "padrao",
  destacarEntrada = false,
  className,
}: {
  membro: boolean;
  /** Nome da comunidade: dez botões "Entrar" não ajudam ninguém a escolher. */
  oQue: string;
  onToggle?: () => void;
  /** `destaque`: dentro do cartão escuro do destaque, o fundo vira um véu claro. */
  tom?: "padrao" | "destaque";
  /**
   * **O amarelo que diz "você acabou de entrar"**, e não "você é membro".
   *
   * O PO pediu em 12 de dezembro de 2026, no item 1 do PDF "Correções
   * global": "o ícone de entrar deve ser alterado para membro, o roxo deve
   * se tornar o amarelo". A regra de **um `sun` por tela** continua de pé —
   * e é por isso que isto é prop, e não o padrão de membro em lista.
   *
   * Quem a passa é a lista de **Recomendações do Hub**, e só ela. Ali a
   * consulta só traz comunidades de que a pessoa **não** é membro, então o
   * amarelo marca exatamente a que ela acabou de tocar: um por tela, por
   * construção. Em Explorar e na Busca, onde membro e não membro convivem na
   * mesma rolagem, o membro continua discreto — seis amarelos numa lista de
   * dez fariam o amarelo parar de significar "olhe aqui".
   */
  destacarEntrada?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={membro}
      aria-label={membro ? `Membro de ${oQue}. Toque para sair` : `Entrar em ${oQue}`}
      onClick={onToggle}
      className={cn(
        tom === "destaque"
          ? "bg-onDestaque/15 text-onDestaque hover:bg-onDestaque/25"
          : "bg-fillGray text-ink hover:bg-lavenderSoft",
        "text-label rounded-pill h-controlXs relative inline-flex shrink-0 cursor-pointer items-center gap-2 pr-3 pl-1 font-semibold",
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
          "rounded-pill size-chipFeed grid place-items-center",
          membro
            ? destacarEntrada
              ? // Cheio em sun: "pronto, você está dentro". Ver a nota da
                // prop — é o estado recém-trocado, não o estado membro.
                "bg-sun text-onAccent"
              : // Contornado: "isto está feito". A borda é de 2 px como as
                // outras marcas do sistema, onde a borda é o corpo e não a
                // moldura.
                "border-lavender text-lavender box-border border-2"
            : "bg-lavender text-onAccent",
        )}
      >
        {/*
          O glifo no encaixe solto, com `1em` do rótulo — a cápsula é
          `text-label`, então ele mede 13 px dentro do disco de 26.

          Relativo, e não o pixel, porque pixel escrito à mão não existe no
          Hub: `design/tokens.test.ts` varre `design/` e reprova valor
          arbitrário em px — **inclusive escrito dentro deste comentário**,
          que foi como a primeira versão dele reprovou. Valor relativo passa
          de propósito: ele não inventa um degrau na escala, acompanha o
          texto ao lado.
        */}
        <CommunityHash className="size-[1em]" />
      </span>
      {membro ? "Membro" : "Entrar"}
    </button>
  );
}
