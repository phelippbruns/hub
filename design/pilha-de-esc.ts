"use client";

import { useEffect, useRef } from "react";

/**
 * A pilha do que `Esc` fecha, para a tecla fechar **um** por vez.
 *
 * Mora aqui, e não dentro da `Janela`, porque o que se sobrepõe na tela não
 * é só janela: um `MenuSuspenso` aberto dentro de um modal está por cima
 * dele, e o `Esc` de quem está com o menu aberto é sobre o menu. Sem uma
 * pilha só, os dois ouvintes recebem a mesma tecla e **os dois fecham**.
 *
 * E não é contexto do React de propósito: o que se sobrepõe na tela não é
 * necessariamente filho na árvore — a confirmação de apagar e o diálogo que
 * ela interrompe podem ser irmãos. Quem decide quem responde à tecla é a
 * **ordem de abertura**, e é isso que uma pilha guarda.
 *
 * Isto cobrou duas vezes. Em 11 de dezembro de 2026, no Bloco 1 desta
 * rodada: com a confirmação por cima de "Novo post", um `Esc` fechava as
 * duas e o post escrito se perdia calado. E no mesmo dia, no Bloco 2: com o
 * menu de três pontos de uma contribuição aberto, um `Esc` fechava o menu
 * **e o tópico**. Esse segundo já existia no painel lateral e passava
 * escondido por temporização — o painel saía por navegação, que leva alguns
 * quadros, e a asserção seguinte chegava antes. O modal sai na hora, e o
 * defeito apareceu.
 *
 * **A `Dica` fica fora, de propósito.** Ela é dica de passar o mouse, e a
 * WCAG 1.4.13 manda `Esc` dispensá-la — mas ela aparece sem ninguém pedir,
 * só por o cursor estar parado sobre um botão. Na pilha, um cursor esquecido
 * em cima de um ícone engoliria o `Esc` que fecharia o modal.
 */
const pilha: symbol[] = [];

/**
 * Enquanto `ativo`, responde ao `Esc` — mas só se for o último a abrir.
 *
 * `aoFechar` é lido por referência: função nova a cada renderização do pai
 * remontaria o efeito, e o efeito faz mais do que escutar tecla.
 */
export function useEscDaPilha(ativo: boolean, aoFechar: () => void) {
  const fechar = useRef(aoFechar);
  useEffect(() => {
    fechar.current = aoFechar;
  });

  const eu = useRef<symbol | null>(null);
  if (eu.current === null) eu.current = Symbol("esc");

  useEffect(() => {
    if (!ativo) return;
    const meu = eu.current!;
    pilha.push(meu);

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return;
      if (pilha.at(-1) !== meu) return;
      fechar.current();
    }

    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      const onde = pilha.lastIndexOf(meu);
      if (onde !== -1) pilha.splice(onde, 1);
    };
  }, [ativo]);
}
