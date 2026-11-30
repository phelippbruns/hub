"use client";

import { useEffect, useRef, type InputHTMLAttributes } from "react";
import { SearchIcon } from "../icons";
import { cn } from "../cn";

/**
 * A pílula de busca: lupa à esquerda, campo sem contorno próprio dentro.
 *
 * Existe porque estava copiada em cinco telas — Explorar, minhas
 * comunidades, seguindo, GIF e tópicos da comunidade. Cinco cópias da mesma
 * pílula é como uma fica para trás no dia em que a borda muda; foi
 * exatamente o que aconteceu.
 *
 * **Preenchida e sem contorno** desde 30 de novembro de 2026. Ela era uma
 * pílula de contorno de 1 px; hoje o preenchimento diz "aqui se escreve" sem
 * desenhar uma caixa. A busca é campo de **navegação**: não recusa nada, não
 * tem erro e não guarda valor — então o limite visível que a WCAG 1.4.11 pede
 * para controle de entrada não se aplica a ela. `Input`, `TextField`, senha e
 * código **mantêm** o contorno, e isso está escrito no README.
 *
 * O foco aparece na pílula inteira, como halo, não no `<input>` dentro dela: o
 * contorno de 3 px do Hub caía num retângulo cortando o desenho arredondado,
 * que é o mesmo defeito que a Cabine já tinha tido. `box-shadow` segue o
 * `border-radius`; `outline` não.
 *
 * Com `atalho`, a tecla `/` foca o campo — é o que o protótipo v6 faz e o
 * que quem usa a web tenta. Mora aqui, e não em cada tela, porque cinco
 * telas usam esta pílula e cinco cópias do mesmo `useEffect` divergiriam
 * na primeira mudança.
 */
export function CampoDeBusca({
  rotulo,
  atalho = false,
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & {
  /** Fica só para o leitor de tela: a lupa já diz o que é na tela. */
  rotulo: string;
  /**
   * A tecla `/` foca este campo.
   *
   * Só para o campo que é **a** busca da tela: dois campos com o mesmo
   * atalho fariam a tecla escolher um por sorteio da ordem do HTML.
   */
  atalho?: boolean;
  className?: string;
}) {
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!atalho) return;

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key !== "/" || evento.metaKey || evento.ctrlKey || evento.altKey) return;

      /*
       * Não rouba o cursor de quem está escrevendo. Sem isto, digitar uma
       * barra numa contribuição — ou num "e/ou" — jogaria o cursor para a
       * busca e comeria o caractere.
       */
      const onde = document.activeElement;
      if (
        onde instanceof HTMLInputElement ||
        onde instanceof HTMLTextAreaElement ||
        (onde instanceof HTMLElement && onde.isContentEditable)
      ) {
        return;
      }

      // `preventDefault` para a barra não aparecer no campo que acabou de
      // receber o foco, e para não abrir a busca do próprio navegador.
      evento.preventDefault();
      campo.current?.focus();
    }

    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [atalho]);

  return (
    <div
      className={cn(
        /*
          **Preenchida, sem contorno.**

          A busca é um campo de navegação, não de formulário: ela não recusa
          nada, não tem erro e não guarda valor. O contorno existia para dizer
          "aqui se escreve", e o preenchimento diz o mesmo sem desenhar uma
          caixa.

          **Campo de formulário mantém o contorno**, e isso não é inconsistência
          — é a WCAG 1.4.11: controle que aceita ou recusa entrada precisa de
          limite visível contra o fundo. `Input`, `TextField`, senha e código
          continuam com borda.

          O foco aparece como halo (`--s-haloBusca`), em `app/globals.css`: o
          contorno de 3 px do Hub cai no `<input>` retangular dentro da pílula
          e aparece como um retângulo cortando o desenho. É a mesma razão de a
          classe `.hub-campo-busca` existir desde antes disto.
        */
        "hub-campo-busca bg-fillGray box-border flex items-center gap-2 rounded-sm px-2",
        className,
      )}
    >
      <SearchIcon decorative className="size-iconSm text-inkMuted shrink-0" />
      <input
        ref={campo}
        type="search"
        aria-label={rotulo}
        placeholder={rotulo}
        className="text-body text-ink min-w-0 flex-1 border-0 bg-transparent py-2 outline-none"
        {...props}
      />
    </div>
  );
}
