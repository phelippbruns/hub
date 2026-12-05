import type { ReactNode } from "react";
import { cn } from "../cn";

/**
 * Uma lista de linhas irmãs, num bloco só — o padrão dos Ajustes do iOS.
 *
 * Em vez de N cartões soltos com fundo próprio, **um** cartão com as linhas
 * dentro e um filete entre elas. A diferença não é estética: cartões soltos
 * dizem "cada um destes é uma coisa"; um bloco com filetes diz "estes são do
 * mesmo tipo, e você vai correr o olho por eles". A lista de comunidades novas
 * do Início é o segundo caso.
 *
 * **O filete é recuado até onde o texto começa**, e é isso que faz o padrão
 * funcionar: alinhado com a miniatura, ele corta a coluna de imagens e o olho
 * lê duas colunas; recuado, ele separa só o texto e a coluna de imagens fica
 * inteira.
 *
 * O recuo **não é um número escrito à mão**: ele sai da geometria da linha —
 * o respiro da esquerda, a miniatura e o espaço depois dela. Escrito à mão,
 * ele descolaria no dia em que a miniatura mudasse de tamanho, e descolaria em
 * silêncio: um filete dois pixels fora de lugar não quebra nada.
 *
 * **Só onde as linhas são irmãs.** A revisão do design system sugere avaliar o
 * padrão em outras listas, e a resposta é não — nas Cabines e nas comunidades
 * de que você é membro, cada linha tem avatar, capa e ações próprias, e o
 * bloco único tiraria a respiração entre elas. Ali o cartão solto está certo.
 */
export function ListaAgrupada({
  rotulo,
  recuo = "comMiniatura",
  children,
  className,
}: {
  /** O que a lista é, para quem usa leitor de tela. */
  rotulo: string;
  /**
   * De onde o filete parte.
   *
   * `comMiniatura` alinha com o início do texto numa linha que tem miniatura;
   * `semMiniatura` recua só o respiro, para listas de texto puro.
   */
  recuo?: "comMiniatura" | "semMiniatura";
  children: ReactNode;
  className?: string;
}) {
  return (
    <ul
      role="group"
      aria-label={rotulo}
      className={cn(
        "hub-grupo bg-paper overflow-hidden rounded-md",
        /*
          `overflow-hidden` recorta as linhas no canto do bloco: sem ele, o
          `hover` da primeira e da última linha pinta um retângulo que escapa
          do raio.
        */
        recuo === "comMiniatura" ? "hub-grupo--miniatura" : "hub-grupo--texto",
        className,
      )}
    >
      {children}
    </ul>
  );
}

/**
 * Uma linha dentro do bloco.
 *
 * Ela **não tem fundo próprio** — quem tem é o bloco. O `hover` em `realce` é
 * o único fundo que ela ganha, e é o que diz "esta linha responde ao clique"
 * num bloco em que nada mais a distingue das vizinhas.
 *
 * **É o mesmo `realce` de todo item do Hub**, desde 5 de dezembro de 2026.
 * Antes ela clareava para `lavenderSoft` enquanto os cartões ganhavam um anel
 * lavanda, e as Recomendações do Início mostram as duas coisas na mesma
 * rolagem: cartão com anel em cima, linha com fundo embaixo. O PO viu, e
 * escolheu o fundo para os dois.
 */
export function LinhaDoGrupo({ children, className }: { children: ReactNode; className?: string }) {
  return <li className={cn("hover:bg-realce", className)}>{children}</li>;
}
