"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Tabs } from "@/design/components";
import type { AbaDaComunidade } from "./shared";

/**
 * As abas da comunidade, presas no topo ao rolar.
 *
 * **A escolha vai na URL como `?aba=`, e não num segmento de rota.** Um
 * `/c/<slug>/membros` seria irmão estático de `/c/<slug>/[topico]`, e o
 * Next casa estático antes de dinâmico: um tópico chamado "Membros"
 * ficaria inalcançável para sempre, sem erro nenhum. Já existem duas rotas
 * assim (`novo` e `moderar`), e esta rodada fechou o buraco em vez de
 * aumentá-lo.
 *
 * Presa sem animação e sem título entrando, como o PO pediu: o que a barra
 * precisa fazer é continuar alcançável, não se anunciar.
 *
 * Formato pílula, como o protótipo v6: alinhada à esquerda, sem esticar, e
 * com espaço para o contador que Enquetes e Eventos vão trazer.
 */
export function AbasDaComunidade({
  base,
  atual,
  enquetesAbertas,
  eventosFuturos,
}: {
  base: string;
  atual: AbaDaComunidade;
  /** Enquetes abertas que eu ainda não votei. Zero não desenha contador. */
  enquetesAbertas: number;
  /** Encontros que ainda vão acontecer. */
  eventosFuturos: number;
}) {
  const router = useRouter();
  const params = useSearchParams();

  return (
    /*
      `vidroPage` com desfoque: a barra é fixa, então o que passa por baixo
      dela é conteúdo rolando. Em `surfacePage` opaco a lista desaparecia
      atrás de um retângulo; translúcida, ela some embaçada, que é o que diz
      "continua ali embaixo".

      A borda de baixo **fica**: aqui ela não separa a barra do conteúdo — ela
      marca onde a aba termina, e é o que faz a aba selecionada ter um
      sublinhado para interromper. O material resolve a separação; o fio
      resolve a forma.
    */
    <div className="bg-vidroPage border-line sticky top-0 z-10 -mx-1 border-b px-1 py-2 backdrop-blur-xl backdrop-saturate-150">
      <Tabs
        formato="pilula"
        label="Seções da comunidade"
        tabs={[
          { id: "inicio", label: "Início" },
          { id: "enquetes", label: "Enquetes", count: enquetesAbertas },
          { id: "eventos", label: "Eventos", count: eventosFuturos },
          { id: "membros", label: "Membros" },
        ]}
        activeId={atual}
        onSelect={(id) => {
          const novos = new URLSearchParams(params.toString());
          if (id === "inicio") {
            novos.delete("aba");
          } else {
            novos.set("aba", id);
          }
          /*
           * A busca e o filtro da lista de tópicos não sobrevivem à troca
           * de aba: voltar ao Início com um termo antigo filtrando a lista
           * parece tela quebrada.
           */
          novos.delete("q");
          /*
           * **E o evento aberto cai junto.** Ele ocupa o centro, então
           * sobreviver à troca de aba seria a aba nova acender na barra e o
           * conteúdo continuar sendo o de antes — a tela diria "Membros" e
           * mostraria um encontro.
           *
           * O `?t=` **fica**, de propósito: o tópico abre num painel ao
           * lado, não no centro, e ler um tópico enquanto se olha a lista de
           * membros é uso legítimo.
           */
          novos.delete("evento");

          const consulta = novos.toString();
          router.push(consulta ? `${base}?${consulta}` : base);
        }}
      />
    </div>
  );
}
