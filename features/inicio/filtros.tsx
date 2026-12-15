"use client";

import type { ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChipComDica } from "@/design/components";
import { CalendarIcon, PostIcon, TopicStar } from "@/design/icons";
import {
  OPCOES_DE_RECOMENDACAO,
  OPCOES_DO_FEED,
  type FiltroDeRecomendacao,
  type FiltroDoFeed,
} from "@/features/inicio/shared";

/**
 * Os chips do Início: os do feed (Tudo, Tópicos, Eventos, Blog) e os das
 * Recomendações (Tudo, Tópicos, Eventos).
 *
 * **O filtro vive na busca**, e não em estado de componente: assim o endereço
 * é compartilhável, sobrevive a recarregar e volta certo no botão de voltar do
 * navegador. É a mesma mecânica da lista de tópicos da comunidade.
 *
 * **Tocar no chip ativo volta para Tudo** (pedido do PO). Sem isso, sair de um
 * filtro exige achar o chip "Tudo" — e num conjunto de quatro a pessoa tenta
 * desmarcar o que marcou antes de procurar o outro.
 *
 * **Uma barra para os dois menus**, desde 15 de dezembro de 2026: eles têm o
 * mesmo desenho e a mesma mecânica, e o que muda são as opções e o nome do
 * parâmetro. Duas cópias divergiriam na primeira correção feita só de um lado
 * — e as duas moram na mesma tela, onde a divergência se vê de cara.
 */
/*
 * O ícone de cada filtro — o mesmo desenho que a pastilha do cartão usa, que é
 * o que liga o filtro ao que ele filtra antes de alguém tocar nele. "Tudo" não
 * tem: ele não filtra tipo nenhum.
 *
 * `Map` e não objeto indexado: `ICONES[valor]` é injeção em objeto para o
 * `eslint-plugin-security`, e a regra está certa em princípio mesmo com a
 * chave tipada — um `Record` acessado por variável é o padrão que, com uma
 * chave vinda de fora, devolve `constructor` ou `__proto__`. `Map.get` não
 * tem essa porta, e aqui não custa nada.
 */
const ICONES = new Map<string, ReactNode>([
  ["topico", <TopicStar key="topico" className="text-lavenderStrong size-iconSm" />],
  ["evento", <CalendarIcon key="evento" decorative className="text-lavenderStrong size-iconSm" />],
  ["blog", <PostIcon key="blog" decorative className="text-lavenderStrong size-iconSm" />],
]);

function BarraDeChips({
  parametro,
  opcoes,
  escolhido,
  rotulo,
  presoNoTopo = false,
}: {
  /** O nome do parâmetro na busca: `filtro` no feed, `rec` nas Recomendações. */
  parametro: string;
  opcoes: { valor: string; rotulo: string; dica?: string }[];
  escolhido: string;
  /** O que o leitor de tela anuncia no grupo. */
  rotulo: string;
  presoNoTopo?: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();

  function escolher(novo: string) {
    /*
     * **Clona a busca e mexe só no parâmetro próprio.**
     *
     * Montar o endereço do zero (`/inicio?filtro=x`) apagaria qualquer outro
     * parâmetro que a URL carregue — e desde 15 de dezembro de 2026 isso
     * deixou de ser hipótese: os dois menus desta tela convivem na mesma
     * busca, e o tópico aberto (`?t=`) também.
     */
    const consulta = new URLSearchParams(params.toString());

    // "Tudo" é a ausência do parâmetro, não o valor "todos": endereço limpo
    // para o estado padrão, e nada para interpretar de duas formas.
    if (novo === "todos" || novo === escolhido) consulta.delete(parametro);
    else consulta.set(parametro, novo);

    const texto = consulta.toString();
    router.push(texto ? `/inicio?${texto}` : "/inicio");
  }

  return (
    <div
      role="group"
      aria-label={rotulo}
      /*
        Preso no topo com `vidroPage`, o mesmo material das abas da
        comunidade. `top-0` com `z-10`: os cartões rolam por baixo, e o
        material deixa ver que há conteúdo passando — borda sólida cortaria a
        rolagem em duas telas.

        **Só o do feed fica preso.** O das Recomendações vive no meio da
        página: preso, ele passaria a disputar o topo com o do feed na
        rolagem, e dois grupos de chips colados dizendo coisas diferentes é
        pior do que nenhum.
      */
      className={
        presoNoTopo
          ? "bg-vidroPage sticky top-0 z-10 flex flex-wrap gap-2 py-2 backdrop-blur-xl"
          : "flex flex-wrap gap-2 py-1"
      }
    >
      {opcoes.map(({ valor, rotulo: nome, dica }) => (
        <ChipComDica
          key={valor}
          formato="pilula"
          fundo="papel"
          icone={ICONES.get(valor)}
          label={nome}
          dica={dica}
          selected={escolhido === valor}
          onClick={() => escolher(valor)}
        />
      ))}
    </div>
  );
}

export function FiltrosDoFeed({ filtro }: { filtro: FiltroDoFeed }) {
  return (
    <BarraDeChips
      parametro="filtro"
      opcoes={OPCOES_DO_FEED}
      escolhido={filtro}
      rotulo="Filtrar o feed"
      presoNoTopo
    />
  );
}

export function FiltrosDasRecomendacoes({ filtro }: { filtro: FiltroDeRecomendacao }) {
  return (
    <BarraDeChips
      parametro="rec"
      opcoes={OPCOES_DE_RECOMENDACAO}
      escolhido={filtro}
      rotulo="Filtrar as recomendações"
    />
  );
}
