"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { cn } from "../cn";
import { useEscDaPilha } from "../pilha-de-esc";

/**
 * Menu que abre **sobre** a tela, ancorado em quem o abriu.
 *
 * É o irmão do `BottomSheet` para quando a folha não serve: a folha é
 * desenhada no fluxo da página, então abrir empurra tudo que está embaixo
 * — na Cabine, a conversa inteira se reorganizava a cada clique no "...".
 *
 * Fecha com `Esc` e com clique fora, que é o que qualquer pessoa já tenta.
 * O foco vai para dentro ao abrir e volta para o botão ao fechar: sem isso,
 * quem usa teclado abre o menu e continua tabulando na página atrás dele.
 */
export function MenuSuspenso({
  titulo,
  aberto,
  onFechar,
  ancora,
  lado = "esquerda",
  children,
  className,
}: {
  /** Nome do menu para o leitor de tela. Não aparece na tela. */
  titulo: string;
  aberto: boolean;
  onFechar: () => void;
  /**
   * O botão que abriu o menu, quando ele existe.
   *
   * Sem ele, **clicar no botão de novo nunca fechava**: o `mousedown`
   * caía fora da caixa, o menu fechava, e o `click` do próprio botão
   * chegava depois e o reabria na mesma batida. Parecia que o clique não
   * fazia nada. Com a âncora, o `mousedown` no botão não conta como
   * fora, e quem fecha é o alternador do botão — um só caminho.
   */
  ancora?: RefObject<HTMLElement | null>;
  /**
   * De que lado o balão cresce. `esquerda` é o padrão do Hub.
   *
   * O nome diz **para onde ele abre**, não a que borda ele se alinha: o
   * padrão é `absolute right-0`, que alinha as bordas direitas e faz o balão
   * crescer para a esquerda. Isso é o certo nos quatro menus que já existem,
   * porque em todos o botão encosta na borda direita da janela — alinhá-los
   * à esquerda os jogaria para fora da tela.
   *
   * `direita` existe para o menu do post, onde o botão fica no meio da tela
   * e o balão cobria o texto. O PO pediu em 11 de dezembro de 2026, e
   * decidiu na mesma conversa que a troca vale **só ali**: duas regras para
   * a mesma coisa é o começo de uma divergência, e esta está cercada pela
   * varredura em `menu-suspenso.test.ts`.
   */
  lado?: "esquerda" | "direita";
  children: ReactNode;
  className?: string;
}) {
  const tituloId = useId();
  const caixa = useRef<HTMLDivElement>(null);

  /*
   * `Esc` fecha o menu — e **só** o menu, pela pilha compartilhada de
   * `design/pilha-de-esc.ts`. O menu mora dentro de outras coisas que
   * também fecham com `Esc`: aberto no cabeçalho do modal do tópico, a
   * tecla chegava aos dois ouvintes e fechava o menu **e o tópico**. O
   * motivo inteiro está lá.
   */
  useEscDaPilha(aberto, onFechar);

  useEffect(() => {
    if (!aberto) return;

    /*
     * `mousedown` e não `click`: com `click`, o botão que abriu receberia o
     * evento depois do fechamento e abriria de novo na mesma batida.
     */
    const aoClicarFora = (evento: MouseEvent) => {
      const alvo = evento.target as Node;
      if (ancora?.current?.contains(alvo)) return;
      if (caixa.current && !caixa.current.contains(alvo)) onFechar();
    };

    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, [aberto, onFechar, ancora]);

  if (!aberto) return null;

  return (
    <div
      ref={caixa}
      role="dialog"
      aria-modal="false"
      aria-labelledby={tituloId}
      /*
       * `absolute` com `z-30`: acima do conteúdo e acima da barra lateral
       * aberta, que fica em 20. Quem põe o menu em posição é o pai, que
       * precisa ser `relative` — é ele que sabe onde o botão está.
       */
      className={cn(
        /*
          `mt-0` e não `mt-1`: o menu encosta no botão. O vão de 4 px era
          espaço sem ninguém, e com o fechamento por saída de mouse ele
          vira um buraco — o ponteiro atravessa e o menu some no caminho.
        */
        "bg-paper border-line w-contextPanel absolute z-30 flex flex-col gap-1 rounded-sm border p-2 shadow-none",
        lado === "direita" ? "left-0" : "right-0",
        className,
      )}
    >
      <h2 id={tituloId} className="sr-only">
        {titulo}
      </h2>
      {children}
    </div>
  );
}
