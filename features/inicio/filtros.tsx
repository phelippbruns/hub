"use client";

import type { ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Chip } from "@/design/components";
import { CalendarIcon, PostIcon, TopicStar } from "@/design/icons";
import { OPCOES_DO_FEED, type FiltroDoFeed } from "@/features/inicio/shared";

/**
 * Os chips do feed: Tudo, Tópicos, Eventos e Blog.
 *
 * **O filtro vive na busca, como `?filtro=`**, e não em estado de componente:
 * assim o endereço é compartilhável, sobrevive a recarregar e volta certo no
 * botão de voltar do navegador. É a mesma mecânica da lista de tópicos da
 * comunidade.
 *
 * **Tocar no chip ativo volta para Tudo** (pedido do PO). Sem isso, sair de um
 * filtro exige achar o chip "Tudo" — e num conjunto de quatro a pessoa tenta
 * desmarcar o que marcou antes de procurar o outro.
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
const ICONES = new Map<FiltroDoFeed, ReactNode>([
  ["topico", <TopicStar key="topico" className="text-lavenderStrong size-iconSm" />],
  ["evento", <CalendarIcon key="evento" decorative className="text-lavenderStrong size-iconSm" />],
  ["blog", <PostIcon key="blog" decorative className="text-lavenderStrong size-iconSm" />],
]);

export function FiltrosDoFeed({ filtro }: { filtro: FiltroDoFeed }) {
  const router = useRouter();
  const params = useSearchParams();

  function escolher(novo: FiltroDoFeed) {
    /*
     * **Clona a busca e mexe só no parâmetro próprio.**
     *
     * Montar o endereço do zero (`/inicio?filtro=x`) apagaria qualquer outro
     * parâmetro que a URL carregue. Hoje o Início não tem outro, e é
     * exatamente por isso que o atalho tenta: o décimo quinto parâmetro nasce
     * na feature seguinte, e aí o apagão é silencioso.
     */
    const consulta = new URLSearchParams(params.toString());

    // "Tudo" é a ausência do parâmetro, não o valor "todos": endereço limpo
    // para o estado padrão, e nada para interpretar de duas formas.
    if (novo === "todos" || novo === filtro) consulta.delete("filtro");
    else consulta.set("filtro", novo);

    const texto = consulta.toString();
    router.push(texto ? `/inicio?${texto}` : "/inicio");
  }

  return (
    <div
      role="group"
      aria-label="Filtrar o feed"
      /*
        Preso no topo com `vidroPage`, o mesmo material das abas da
        comunidade. `top-0` com `z-10`: os cartões rolam por baixo, e o
        material deixa ver que há conteúdo passando — borda sólida cortaria a
        rolagem em duas telas.
      */
      className="bg-vidroPage sticky top-0 z-10 flex flex-wrap gap-2 py-2 backdrop-blur-xl"
    >
      {OPCOES_DO_FEED.map(({ valor, rotulo }) => (
        <Chip
          key={valor}
          formato="pilula"
          fundo="papel"
          icone={ICONES.get(valor)}
          label={rotulo}
          selected={filtro === valor}
          onClick={() => escolher(valor)}
        />
      ))}
    </div>
  );
}
