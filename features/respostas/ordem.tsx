"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useDica } from "@/design/components/dica";
import { ChronologicalIcon, StarIcon } from "@/design/icons";
import type { OrdemDasContribuicoes } from "./shared";

/**
 * A ordem das contribuições (tela 15, protótipo v6).
 *
 * Pílula com dois botões: estrela e relógio. **O relógio alterna** a cada
 * clique entre mais novas e mais antigas — são dois destinos num controle
 * só porque "por data" é uma escolha, e "para que lado" é o ajuste dela.
 *
 * O rótulo acessível **diz a ordem atual**, não só o que o clique faz:
 * quem não vê qual dos dois está aceso precisa dessa frase para saber em
 * que ordem está lendo.
 *
 * A escolha vai na URL, como as abas da comunidade: o endereço fica
 * compartilhável e o botão voltar funciona. O valor padrão (`estrelas`)
 * é omitido, para o endereço limpo ser o endereço normal.
 */
export function OrdemDasRespostas({
  endereco,
  atual,
}: {
  endereco: string;
  atual: OrdemDasContribuicoes;
}) {
  const router = useRouter();
  const parametros = useSearchParams();

  /*
   * **Preserva o que já está na URL**, e isso não é detalhe.
   *
   * O tópico vive em `/c/<comunidade>?t=<topico>` desde que a tela cheia
   * saiu. Montar o endereço do zero — `${endereco}?ordem=...` — apagava o
   * `?t=` junto: clicar no relógio **fechava o tópico** e devolvia a
   * lista da comunidade. O padrão certo é o de
   * `features/comunidades/controles-de-topicos.tsx`: copiar os
   * parâmetros, mexer só no seu, e apagá-lo no valor padrão para o
   * endereço limpo ser o endereço normal.
   */
  function ir(ordem: OrdemDasContribuicoes) {
    const novos = new URLSearchParams(parametros.toString());
    if (ordem === "estrelas") novos.delete("ordem");
    else novos.set("ordem", ordem);

    const busca = novos.toString();
    router.push(busca ? `${endereco}?${busca}` : endereco, { scroll: false });
  }

  const porData = atual !== "estrelas";

  const rotuloDoRelogio = !porData
    ? "Ordenar por data, mais novas primeiro"
    : atual === "novas"
      ? "Mais novas primeiro. Toque para ver as mais antigas."
      : "Mais antigas primeiro. Toque para ver as mais novas.";

  return (
    <div
      role="group"
      aria-label="Ordem das contribuições"
      className="bg-surfacePage rounded-pill inline-flex items-center gap-1 p-1"
    >
      {/*
        Dois botões só de ícone, e por isso os dois levam dica de **rótulo
        curto, sem título**: aqui ela não explica regra nenhuma, ela diz o que
        o ícone quer dizer. Era `title=` do navegador, que não aparece no
        toque e não é lido por leitor de tela.

        O texto do relógio é o mesmo do `aria-label`, de propósito: ele já
        dizia para onde o próximo toque leva, que é a informação que falta
        quando se olha dois ícones iguais.
      */}
      <Opcao
        ativo={!porData}
        rotulo="Ordenar por mais estrelas"
        dica="Contribuições com mais estrelas primeiro."
        onClick={() => ir("estrelas")}
      >
        <StarIcon decorative className="size-icon" />
      </Opcao>

      <Opcao
        ativo={porData}
        rotulo={rotuloDoRelogio}
        dica={rotuloDoRelogio}
        // Primeiro clique: mais novas. Depois, alterna.
        onClick={() => ir(atual === "novas" ? "antigas" : "novas")}
      >
        <ChronologicalIcon decorative className="size-icon" />
      </Opcao>
    </div>
  );
}

function Opcao({
  ativo,
  rotulo,
  dica: texto,
  onClick,
  children,
}: {
  ativo: boolean;
  rotulo: string;
  /** O que o ícone quer dizer, em uma frase. Sem título: não é regra. */
  dica: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const dica = useDica({ texto });

  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={rotulo}
      {...dica}
      onClick={onClick}
      /*
        44 px, o tamanho único dos controles redondos — decisão do PO em 11
        de dezembro de 2026. Eram 40, e a pílula de ordenar aparecia na lista
        dos botões "desproporcionais" junto com a estrela e o avião.

        **E sem disco**, como o resto do Hub desde 12 de dezembro. A escolhida
        era `bg-fillPrimary` — um círculo branco cheio, que é o que o PO
        circulou no primeiro recorte do PDF "Correções global". Com os discos
        fora de todo lugar, ele seria o único círculo da tela.

        A escolhida passa a ser a **cor da ação**, e quem carrega o estado sem
        depender de cor é o `aria-pressed` de cada opção, que já existia. A
        pílula em volta fica: ela é o **grupo**, não um disco atrás de um
        ícone — é ela que diz que as duas opções são a mesma pergunta.
      */
      className={`size-btnRound rounded-pill grid cursor-pointer place-items-center ${
        ativo ? "text-acao" : "text-inkMuted hover:text-acao"
      }`}
    >
      {children}
    </button>
  );
}
