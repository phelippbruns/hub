"use client";

import { Janela } from "./janela";
import { Button } from "./button";

/**
 * Confirmação de uma ação que a pessoa pode se arrepender.
 *
 * O texto diz o que ela perde **e o que continua** — "seus tópicos e
 * respostas continuam na comunidade" é o que impede a saída de parecer
 * apagar tudo.
 *
 * O botão de continuar vem primeiro na ordem de foco: quem abriu sem
 * querer sai do caminho com um Tab, não com um clique no botão destrutivo.
 *
 * **Desenhada sobre a [Janela](./janela.tsx)**, e não mais como folha no
 * fluxo da página. A folha não tinha véu, não prendia o foco e não fechava
 * com `Esc`: ela pedia uma decisão sem suspender nada, e quem navegava por
 * teclado continuava tabulando na página atrás. O nome `ConfirmSheet`
 * ficou por ora para não renomear oito telas de uma vez.
 */
export function ConfirmSheet({
  open,
  titulo,
  descricao,
  confirmar,
  cancelar = "Cancelar",
  onConfirm,
  onCancel,
  pendente = false,
  id,
}: {
  open: boolean;
  titulo: string;
  descricao: string;
  confirmar: string;
  cancelar?: string;
  onConfirm: () => void;
  onCancel: () => void;
  pendente?: boolean;
  id?: string;
}) {
  return (
    <div id={id}>
      <Janela titulo={titulo} aberta={open} onFechar={onCancel} className="max-w-authColumn">
        <p className="text-body text-inkMuted">{descricao}</p>
        {/*
          **Lado a lado, à direita** — pedido do PO em 11 de dezembro de 2026
          ("botões muito grandes"). Empilhados e de ponta a ponta eles eram
          duas barras do tamanho da janela, e a decisão parecia maior do que
          é.

          A ordem no HTML não mudou: o cancelar vem primeiro, e por isso é
          ele que o primeiro Tab encontra — quem abriu sem querer sai do
          caminho sem passar pelo botão destrutivo.
        */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            {cancelar}
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={pendente}>
            {confirmar}
          </Button>
        </div>
      </Janela>
    </div>
  );
}
