"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { enderecoDeConversaDaqui } from "@/lib/rotas";

/**
 * O link de um tópico na lista da comunidade.
 *
 * Ele abre o tópico **no modal sobre a página**, por `?t=<endereço>`, em
 * vez de trocar de tela. O endereço continua compartilhável: quem o recebe
 * abre a comunidade com o tópico aberto. E `/c/<comunidade>/<topico>`
 * continua existindo inteiro, para quem quer só o tópico.
 *
 * E a linha leva `data-topico`: é por ele que o modal acha de volta a linha
 * de onde foi aberto, para devolver o foco ao fechar. Erra calado — nada
 * quebra, quem navega por teclado só recomeça do topo da página.
 */
export function LinkDoTopico({
  slugDaComunidade,
  slug,
  eventoId,
  children,
}: {
  slugDaComunidade: string;
  slug: string;
  /**
   * **Preenchido só quando a conversa é a de um encontro** (RN38).
   *
   * Aí o destino é a conversa do encontro, com o cartão dele no topo do
   * mesmo modal. O endereço é montado por `enderecoDeConversa`, num
   * lugar só — e o `?t=` sai da URL, porque `?evento=` ganha dele
   * (`features/comunidades/shared.ts`) e deixá-lo lá seria estado de antes
   * filtrando a tela de agora.
   */
  eventoId?: string | null;
  children: ReactNode;
}) {
  const params = useSearchParams();
  const caminho = usePathname();
  /*
   * **Isto virou código morto em 11 de dezembro de 2026, e fica.**
   *
   * `replace` existia para pular de tópico em tópico sem encher o histórico:
   * com o painel lateral a lista continuava clicável ao lado da conversa, e
   * cada pulo seria um passo a desfazer no voltar. Com o modal há um véu por
   * cima da lista, e para abrir outro tópico é preciso fechar este — então o
   * caso nunca acontece.
   *
   * Continua escrito porque a condição é verdadeira e barata, e porque
   * apagá-la esconderia o que ela conta: se um dia o véu sair, o pulo volta
   * a existir e isto volta a importar. Está no `vacilos.md`.
   */
  const jaAbertoEmCima = params.get("t") !== null;

  /*
   * **O endereço sai de `enderecoDeConversaDaqui`, como em toda outra tela.**
   *
   * Era `/c/${slugDaComunidade}?...` montado aqui, com uma segunda forma só
   * para o encontro. Desde o item 11 a função é uma, e ela já faz as três
   * coisas que este arquivo fazia à mão: preserva a aba e a busca, troca a
   * conversa aberta pela nova, e deixa `ordem` e `ate` para trás — eles são
   * da conversa anterior.
   *
   * `usePathname()` em vez do caminho escrito: a lista da comunidade é a
   * única tela que usa este link hoje, e um caminho fixo seria uma segunda
   * fonte da verdade esperando a terceira.
   */
  const href = enderecoDeConversaDaqui(
    params.size > 0 ? `${caminho}?${params}` : caminho,
    slugDaComunidade,
    { slug, eventoId: eventoId ?? null },
  );

  return (
    <Link
      href={href}
      data-topico={eventoId ? undefined : slug}
      data-evento={eventoId ?? undefined}
      /*
        Sair da lista para um encontro é um passo de verdade, e voltar tem de
        desfazê-lo; trocar de tópico com o painel aberto não era.
      */
      replace={eventoId ? false : jaAbertoEmCima}
      scroll={false}
      className="block"
    >
      {children}
    </Link>
  );
}
