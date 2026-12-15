import { CartaoDoFeed, HotTopicCard } from "@/design/components";
import type { EventoEmAlta, TopicoEmAlta } from "@/lib/data/descoberta";
import type { DestaqueDoInicio } from "@/lib/data/inicio";
import { enderecoDeConversaDaqui } from "@/lib/rotas";
import { blocoDeData, haQuantoTempo } from "@/lib/tempo";

/**
 * As Recomendações do Hub: o que se mexe **fora** da sua rede.
 *
 * Nasceu em 15 de dezembro de 2026, com o PDF "Início adições". Até aqui esta
 * seção era uma lista de comunidades para entrar; ela continua existindo, no
 * fim de "Tudo", e ganhou três vizinhas — o destaque da rede, os tópicos mais
 * movimentados e os encontros mais movimentados.
 *
 * **Componente de servidor**, como o `Feed`: ele não tem estado nem evento, só
 * decide endereço e texto a partir do que a camada de dados trouxe. O pedaço
 * de cliente é a barra de chips.
 *
 * E ele mora em `features/inicio/` e não em `design/` pelo mesmo motivo que o
 * `Feed`: compõe três features escolhendo endereços e montando frases, e isso
 * é decisão de produto. O que é visual está no `CartaoDoFeed` e no
 * `HotTopicCard` — **nenhuma forma nova de cartão nasce aqui**, de propósito:
 * uma vitrine com cartão próprio ensinaria a pessoa a ler duas listas, e o
 * Hub tem uma.
 */

/** RN28: a tela diz contribuição, nunca resposta. */
function contagem(pessoas: number, respostas: number) {
  return `${pessoas.toLocaleString("pt-BR")} ${pessoas === 1 ? "pessoa" : "pessoas"} · ${respostas.toLocaleString("pt-BR")} ${respostas === 1 ? "contribuição" : "contribuições"}`;
}

/** A linha de dados do encontro (RN38): quando e onde. */
function linhaDoEvento(evento: EventoEmAlta) {
  const quando = evento.comeca.toLocaleDateString("pt-BR", {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
  return evento.formato === "presencial" && evento.local
    ? `${quando} · ${evento.local}`
    : `${quando} · Online`;
}

/**
 * O destaque da rede, no mesmo cartão escuro do feed e da comunidade.
 *
 * **Sem `aoDispensar`**: dispensar é da fila do Início (RN42), e esta seção
 * não é fila — ela não se consome, e um × aqui prometeria uma memória que não
 * existe.
 */
function DestaqueDaRede({ destaque, daqui }: { destaque: DestaqueDoInicio; daqui: string }) {
  return (
    <HotTopicCard
      href={enderecoDeConversaDaqui(daqui, destaque.comunidade.slug, {
        slug: destaque.topicoSlug,
        eventoId: destaque.eventoId,
      })}
      topic={destaque.nome}
      comunidade={destaque.comunidade.nome}
      opening={destaque.abertura}
      people={destaque.pessoas}
      answers={destaque.respostas}
      ultima={null}
      rostos={[]}
    />
  );
}

export function Recomendacoes({
  filtro,
  destaque,
  topicos,
  eventos,
  daqui,
}: {
  filtro: "todos" | "topico" | "evento";
  destaque: DestaqueDoInicio | null;
  topicos: TopicoEmAlta[];
  eventos: EventoEmAlta[];
  /** O endereço desta tela, com busca: a conversa abre por cima do Início. */
  daqui: string;
}) {
  return (
    <>
      {/*
        O destaque é de "Tudo", como a sua tabela diz ("Destaques na rede
        neste ciclo"). Nos outros dois a pessoa pediu uma lista, e um cartão
        escuro no topo dela seria um quarto item fora do filtro escolhido.
      */}
      {filtro === "todos" && destaque ? <DestaqueDaRede destaque={destaque} daqui={daqui} /> : null}

      {/*
        **A posição é contínua entre as duas listas**, e é por isso que os
        encontros somam o tamanho da lista de tópicos: contadas em separado,
        o último tópico e o primeiro encontro cairiam no mesmo tom sempre
        que a primeira lista tivesse tamanho ímpar — dois cartões iguais
        colados, sem nada quebrar.
      */}
      {filtro !== "evento"
        ? topicos.map((t, i) => (
            <CartaoDoFeed
              key={t.id}
              posicao={i}
              href={enderecoDeConversaDaqui(daqui, t.comunidade.slug, {
                slug: t.slug,
                eventoId: null,
              })}
              tipo="topico"
              comunidade={t.comunidade.name}
              titulo={t.name}
              quando={haQuantoTempo(t.ultimaAtividade)}
              rodape={contagem(t.pessoas, t.respostas)}
            />
          ))
        : null}

      {filtro !== "topico"
        ? eventos.map((e, i) => (
            <CartaoDoFeed
              key={e.id}
              posicao={(filtro === "evento" ? 0 : topicos.length) + i}
              href={enderecoDeConversaDaqui(daqui, e.comunidade.slug, {
                slug: "",
                eventoId: e.id,
              })}
              tipo="evento"
              comunidade={e.comunidade.nome}
              titulo={e.titulo}
              data={blocoDeData(e.comeca)}
              linha={linhaDoEvento(e)}
              quando={haQuantoTempo(e.criadoEm)}
              gatilho={`${e.confirmados} ${e.confirmados === 1 ? "confirmado" : "confirmados"}`}
            />
          ))
        : null}
    </>
  );
}
