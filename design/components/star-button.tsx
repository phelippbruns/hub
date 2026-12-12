"use client";

import { StarIcon } from "../icons";
import { useDica } from "./dica";
import { cn } from "../cn";

/**
 * A estrela de uma contribuição (RN15, protótipo v6).
 *
 * **Só o ícone e o número**, sem borda e sem fundo, no rodapé do cartão à
 * direita. O botão tem 48 px de altura e cobre os dois: a estrela sozinha
 * é um alvo de 22 px, e errar a mira num controle que alterna é pior do
 * que num que só abre algo — o clique seguinte desfaz o anterior.
 *
 * **Zero não aparece como número.** Uma lista de vinte contribuições
 * novas seria uma coluna de zeros, e zero não é informação: é a ausência
 * dela. Só o contorno da estrela, convidando.
 *
 * A cor não é o único sinal: `aria-pressed` carrega o estado e o rótulo
 * diz o que o clique faz **e** quantas estrelas há, porque quem ouve não
 * vê o número ao lado.
 */
export function StarButton({
  estrelada,
  total,
  onToggle,
  className,
}: {
  estrelada: boolean;
  total: number;
  onToggle?: () => void;
  className?: string;
}) {
  const rotulo = estrelada
    ? `Tirar sua estrela. ${total} ${total === 1 ? "estrela" : "estrelas"}.`
    : `Dar estrela. ${total} ${total === 1 ? "estrela" : "estrelas"}.`;

  /*
    A dica explica a **regra**, e o `aria-label` nomeia a ação — por isso ela
    tem título. O `title=` do navegador saiu: ele não é lido por leitor de
    tela em boa parte dos casos, não aparece no toque de jeito nenhum, e
    demora um segundo e meio com estilo que não é nosso.

    O texto sai da RN15, inteiro: uma por pessoa por contribuição, **inclusive
    na própria**, e dar de novo retira. O toque duplo no cartão existe e está
    em `features/respostas/linha.tsx`.

    O que a RN15 diz e a dica **não** diz: que a estrela não entra no ciclo
    e não gera notificação. São duas ausências, e ausência não se
    explica num balão de duas frases — quem precisa saber é quem procura o
    placar que não existe, e isso é documentação, não dica.
  */
  const dica = useDica({
    titulo: "Uma por pessoa",
    texto:
      "Uma estrela por contribuição, inclusive na sua. Toque de novo para retirar — dois toques no cartão também dão.",
  });

  return (
    <button
      type="button"
      aria-pressed={estrelada}
      aria-label={rotulo}
      {...dica}
      onClick={onToggle}
      className={cn(
        /*
          **44 px de altura, o tamanho único dos controles redondos** (PO,
          11 de dezembro de 2026). Eram 48, a maior medida da tela, e o PO
          apontou a estrela entre os botões "muito grandes".

          A largura cresce com o número ao lado, e é por isso que a classe
          é `h-` e não `size-`: quando não há estrela nenhuma o número não
          aparece, e aí o botão é o quadrado de 44 como os irmãos.
        */
        "h-btnRound min-w-btnRound inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm px-2",
        // O hover acende o fundo e a estrela cresce; o clique a encolhe por
        // um instante, que é o que faz o toque parecer ter chegado.
        "hover:bg-lavenderSoft [&>svg]:transition-transform hover:[&>svg]:scale-110 active:[&>svg]:scale-90",
        estrelada ? "text-sun" : "text-inkMuted",
        className,
      )}
    >
      <StarIcon decorative preenchida={estrelada} className="size-icon" />
      {total > 0 ? <span className="text-bodyStrong text-ink">{total}</span> : null}
    </button>
  );
}
