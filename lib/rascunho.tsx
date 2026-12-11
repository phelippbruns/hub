"use client";

import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";

/**
 * **Nenhum texto digitado se perde sem aviso.**
 *
 * Decisão do PO em 11 de dezembro de 2026, junto com a troca do painel
 * lateral pelo modal. O painel não precisava disso: ele era parte da
 * página, e fechá-lo por engano custava um clique. O modal tem três
 * caminhos de fechar — o X, o `Esc` e o clique no véu —, e os dois últimos
 * são fáceis de acertar sem querer com a mão no teclado ou no mouse. Numa
 * conversa isso é pior do que parece: contribuição **não se edita** (RN14),
 * então o que se perde não se escreve de novo igual.
 *
 * **Por que um registro, e não uma prop.** Quem sabe que há texto é o
 * compositor, que vive em `features/respostas/`; quem precisa saber é o
 * modal, que vive em `features/topicos/` — e **uma feature não importa de
 * outra**. O caminho natural seria subir o estado do texto até o modal, mas
 * aí cada tecla digitada renderizaria a conversa inteira.
 *
 * Então o que sobe é só o **fato** de haver rascunho, por contexto, guardado
 * numa referência: mudar não renderiza nada, e o modal lê no momento em que
 * alguém tenta fechar. O arquivo mora em `lib/` pela mesma razão que
 * `lib/painel.ts` morava: é lógica que duas features compartilham, e
 * nenhuma das duas pode ser a dona.
 *
 * **A chave existe porque um modal pode ter mais de um rascunho.** O
 * compositor da contribuição é um; o editor de post é outro. Sem chave, o
 * segundo a montar apagaria o aviso do primeiro ao ficar limpo.
 */
export type RegistroDeRascunho = {
  /** Há algo escrito e não enviado, em qualquer campo registrado? */
  tem: () => boolean;
  /** Chamado pelos campos, por efeito. */
  registrar: (chave: string, sujo: boolean) => void;
};

const Contexto = createContext<RegistroDeRascunho | null>(null);

/**
 * Para quem **pergunta**: o modal que vai fechar.
 *
 * Devolve o registro para passar ao `AvisoDeRascunho` e para ler no
 * `fechar()`. O dono não usa o contexto — ele o cria.
 */
export function useRegistroDeRascunho(): RegistroDeRascunho {
  const sujos = useRef<Set<string>>(new Set());
  return useMemo(
    () => ({
      tem: () => sujos.current.size > 0,
      registrar: (chave, sujo) => {
        if (sujo) sujos.current.add(chave);
        else sujos.current.delete(chave);
      },
    }),
    [],
  );
}

/** O que põe o registro ao alcance dos campos lá dentro. */
export function AvisoDeRascunho({
  registro,
  children,
}: {
  registro: RegistroDeRascunho;
  children: ReactNode;
}) {
  return <Contexto.Provider value={registro}>{children}</Contexto.Provider>;
}

/**
 * Para quem **avisa**: o campo que tem texto.
 *
 * Fora de um `AvisoDeRascunho` não faz nada, de propósito — o compositor
 * também é desenhado em telas que não são modal, e exigir o provedor ali
 * seria obrigar cada uma a conhecer uma regra que não é dela.
 *
 * E ele limpa a própria chave ao desmontar: sem isso, um campo que sai da
 * tela com texto deixaria o modal pedindo confirmação para sempre.
 */
export function useAvisarDeRascunho(chave: string, sujo: boolean): void {
  const registro = useContext(Contexto);
  useEffect(() => {
    if (!registro) return;
    registro.registrar(chave, sujo);
    return () => registro.registrar(chave, false);
  }, [registro, chave, sujo]);
}
