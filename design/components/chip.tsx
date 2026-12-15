import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "../cn";

/*
 * `ComponentPropsWithRef` e não `ButtonHTMLAttributes`: desde 15 de dezembro
 * de 2026 os filtros do Início espalham os atributos de uma `Dica` no chip, e
 * um deles é o `ref`. No React 19 o `ref` é prop como qualquer outra, mas o
 * tipo antigo não o declarava — o spread reprovava no `typecheck`, que é
 * exatamente onde se quer descobrir isso.
 *
 * A Dica espalha no **próprio controle**, nunca num `<span>` em volta:
 * invólucro em controle muda o layout (vira item de flex, ganha caixa de
 * linha) e já derrubou o posicionamento de menu neste projeto.
 */
type ChipProps = ComponentPropsWithRef<"button"> & {
  selected?: boolean;
  /**
   * Cor do chip selecionado. `lavender` é o padrão; `sun` serve aos chips de
   * Universo, porque a cor de cada nível é fixa em toda a rede.
   */
  tone?: "lavender" | "sun";
  /**
   * `traco` é o chip de interesse do onboarding; `pilula` é o filtro de
   * lista do protótipo v6, que inverte para fundo escuro quando escolhido.
   */
  formato?: "traco" | "pilula";
  label: string;
  /**
   * Ícone decorativo antes do rótulo. Nos filtros do Início ele é o mesmo
   * desenho da pastilha do cartão — é o que liga o filtro ao que ele filtra
   * antes de alguém tocar nele.
   *
   * Decorativo porque o rótulo ao lado já diz tudo: um ícone com nome faria o
   * leitor de tela anunciar "Eventos, eventos".
   */
  icone?: ReactNode;
  /**
   * Fundo da pílula **não** selecionada. `cinza` é o padrão, `fillGray`.
   *
   * `papel` existe para chip que fica sobre `surfacePage` com uma barra de
   * vidro por baixo, como os filtros do Início: ali `fillGray` e a página são
   * duas lavandas quase iguais, e a pílula desaparecia enquanto o chip
   * escolhido continuava saltando — a pessoa via um chip onde há quatro.
   */
  fundo?: "cinza" | "papel";
};

/**
 * Chip de filtro ou de interesse.
 *
 * Lavender contra surfacePage tem só 2,1:1, então o estado selecionado não pode
 * depender só da cor: o ✓ é o segundo sinal, como manda o design system.
 *
 * No formato `pilula` o ✓ não entra, e não é descuido: ali o selecionado
 * **inverte** — fundo ink, texto paper. A diferença não é de matiz, é de
 * claro para escuro, que se lê sem distinguir cor nenhuma. O `aria-pressed`
 * continua dizendo o estado para quem usa leitor de tela.
 */
export function Chip({
  selected = false,
  tone = "lavender",
  formato = "traco",
  label,
  icone,
  fundo = "cinza",
  className,
  ...props
}: ChipProps) {
  const pilula = formato === "pilula";
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "text-label box-border inline-flex cursor-pointer items-center gap-1 font-semibold",
        pilula
          ? cn(
              "rounded-pill min-h-controlSm px-3 py-1",
              selected
                ? "bg-fillPrimary text-onPrimary"
                : fundo === "papel"
                  ? "bg-paper text-ink"
                  : "bg-fillGray text-ink",
            )
          : cn(
              "rounded-sm px-2 py-1",
              selected
                ? tone === "sun"
                  ? "border-sun bg-sun text-onAccent border-2"
                  : "border-lavender bg-lavender text-onAccent border-2"
                : "border-inkMuted text-ink bg-paper border-2",
            ),
        className,
      )}
      {...props}
    >
      {selected && !pilula ? <span aria-hidden="true">✓</span> : null}
      {icone ? (
        <span aria-hidden="true" className="inline-flex">
          {icone}
        </span>
      ) : null}
      {label}
    </button>
  );
}
