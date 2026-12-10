import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../cn";

type Variant = "primary" | "secondary" | "highlight" | "danger" | "icon" | "claro";
type Size = "md" | "sm";

/**
 * O design system é plano, sem sombra: o contorno do secundário é borda, não
 * box-shadow. Com `box-border` a borda não muda o tamanho externo do botão.
 */
export const variants: Record<Variant, string> = {
  /**
   * Ação principal: Salvar, Publicar, Entrar.
   *
   * **Roxo no claro, amarelo da logo no escuro** — decisão do PO em 10 de
   * dezembro de 2026, e a mesma cor que o `+` da barra ganhou no dia 5. É
   * por isso que ela é um token só (`acao`): duas decisões iguais com nomes
   * diferentes divergem na primeira vez que uma delas muda.
   *
   * `onAcao` troca de lado junto com o tema — branco sobre o roxo, `ink`
   * sobre o amarelo —, e é o único par do Hub que faz isso. Medido: 4,95:1
   * e 12,3:1.
   *
   * Era `fillPrimary` com `onPrimary`, a tinta do app. Esses dois continuam
   * na paleta e continuam vestindo o chip selecionado, o item ativo da barra
   * e a pílula de status: só o botão saiu deles.
   */
  primary: "bg-acao text-onAcao border-2 border-acao",
  /**
   * Ação secundária: preenchimento neutro, **sem contorno**.
   *
   * Era contorno em `ink`, e ao lado do primário os dois tinham o mesmo peso
   * de desenho — duas caixas de 2 px, uma cheia e uma vazia. O preenchimento
   * tingido diz "também é um botão" sem competir.
   *
   * A borda transparente de 2 px **fica**, e não é resíduo: com `box-border` a
   * borda entra na altura total, então sem ela o secundário ficaria 4 px mais
   * baixo que o primário — e os dois vivem lado a lado em toda janela de
   * confirmação.
   */
  secondary: "bg-fillGray text-ink border-2 border-transparent",
  /**
   * Destaque do ciclo: o Responder do cartão de Hot Topic. Texto sempre em
   * onAccent.
   *
   * **No escuro ele coincide com o primário**, desde 10 de dezembro de 2026
   * — lá `acao` vale `sun` e `onAcao` vale `onAccent`. No claro os dois são
   * cores diferentes (amarelo contra roxo), então a variante continua
   * existindo e continua querendo dizer outra coisa: "isto é do ciclo", e
   * não "isto é a ação principal".
   */
  highlight: "bg-sun text-onAccent border-2 border-sun",
  /**
   * Ação destrutiva: sair da comunidade, excluir conta. Contorno e não
   * preenchimento — a cor de erro nunca é fundo de botão no sistema, e o
   * texto diz o que vai acontecer, então a cor não carrega o sentido sozinha.
   */
  danger: "bg-transparent text-error border-2 border-error",
  /** Botão só de ícone, em lavender. Texto e glifo em onAccent, fixo nos dois temas. */
  icon: "bg-lavender text-onAccent border-2 border-lavender size-control p-0",
  /**
   * Sobre a capa da comunidade — hoje, só o "Moderar".
   *
   * **Vidro**, como os botões redondos ao lado dele. Era `bg-paper`, e eu
   * deixei passar quando os redondos viraram vidro: nos retratos do tema
   * escuro ficou um par estranho — dois discos translúcidos e, na mesma
   * capa, uma pílula opaca.
   *
   * E `paper` ali tinha um problema por baixo: no escuro ele é **escuro**,
   * e a variante existe justamente para ser visível sobre uma foto que pode
   * ser escura. O vidro resolve os dois casos, porque ele toma o tom do que
   * está atrás.
   *
   * A borda transparente de 2 px fica pelo mesmo motivo do `secondary`: com
   * `box-border` ela entra na altura, e sem ela o botão ficaria 4 px mais
   * baixo que os irmãos.
   */
  claro: "bg-vidro text-ink border-2 border-transparent backdrop-blur-xl backdrop-saturate-150",
};

/**
 * As duas alturas de botão.
 *
 * O `sm` era `py-1`, que dava 28 px de altura — abaixo do alvo de toque de
 * qualquer diretriz. Com `py-2` ele chega a 36, a mesma altura dos chips,
 * e a escala continua distinguindo os dois tamanhos pelo texto.
 *
 * Os 44 px que o briefing pede valem para os controles principais, que já
 * os têm: os botões redondos da capa, a marca # e as abas. Levar **todo**
 * controle a 44 muda a densidade de telas que hoje são só de computador —
 * e esse é trabalho da F21, quando o toque entrar de verdade.
 */
export const sizes: Record<Size, string> = {
  md: "px-3 py-2 text-bodyStrong",
  sm: "px-3 py-2 text-caption",
};

/**
 * **O roxo é o sinal de que dá para clicar** — decisão do PO em 10 de
 * dezembro de 2026, depois de duas tentativas minhas no estado errado.
 *
 * A primeira foi `bg-line` com texto apagado: contra o `fillGray` do
 * Cancelar ao lado dá **1,23:1**, a mesma pílula duas vezes, e com a
 * hierarquia invertida, porque só o Cancelar tinha texto escuro. A segunda
 * foi a própria cor a 60% — e aí o botão desligado ficava roxo, que é
 * exatamente o que o PO quer que signifique "clique aqui".
 *
 * O desativado é **vazado**: contorno em `line`, texto em `inkMuted`, sem
 * preenchimento nenhum. Ele não se confunde com o Cancelar, que é cheio, e
 * não empresta a cor da ação a um botão que não age.
 *
 * ## E o que falta vai no `title`, não embaixo do botão
 *
 * Era um `<span>` abaixo, e ele custava duas coisas. A visível: o botão
 * virava uma coluna de duas linhas, e o irmão ao lado **esticava** para a
 * altura dela — o par Cancelar/Publicar saía de tamanhos diferentes sem
 * ninguém ter pedido. A outra: uma frase de erro permanente embaixo de todo
 * formulário vazio, antes de a pessoa ter tentado qualquer coisa.
 *
 * O `title` é anunciado por leitor de tela e aparece ao parar o mouse, então
 * o motivo continua alcançável — só deixou de ocupar a tela.
 */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /**
   * O que falta para habilitar. O design system exige: botão desativado
   * sempre diz o que falta — hoje pelo `title`, que o leitor de tela anuncia
   * e o mouse parado revela, sem ocupar a tela.
   */
  disabledHint?: string;
  children?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  disabled,
  disabledHint,
  className,
  children,
  ...props
}: ButtonProps) {
  const button = (
    <button
      type="button"
      disabled={disabled}
      title={disabled ? disabledHint : undefined}
      className={cn(
        "rounded-pill box-border inline-flex cursor-pointer items-center justify-center gap-1 font-semibold",
        variant === "icon" ? "" : sizes[size],
        disabled
          ? "text-inkMuted border-line cursor-not-allowed border-2 bg-transparent"
          : variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );

  return button;
}
