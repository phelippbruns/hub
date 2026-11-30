import type { Metadata } from "next";
import Link from "next/link";
import {
  ActivityRow,
  Button,
  ContentColumn,
  EndOfList,
  HomeRow,
  LinhaDoGrupo,
  ListaAgrupada,
  HotTopicCard,
  LevelMark,
  PageTitle,
  SectionTitle,
  SuggestionRow,
} from "@/design/components";
import { getViewer } from "@/lib/auth/session";
import {
  hotTopicsParaMim,
  interacoesDeQuemSigo,
  minhasUltimasInteracoes,
  topicosQueSigoComNovas,
} from "@/lib/data/inicio";
import { minhasComunidades } from "@/lib/data/comunidades";
import { comunidadesNovas, paraVoce } from "@/lib/data/descoberta";
import { LinhaComunidade } from "@/features/descoberta/linhas";
import { haQuantoTempo } from "@/lib/tempo";
import { enderecoDeConversa, enderecoDoTopico } from "@/lib/rotas";

export const metadata: Metadata = { title: "Hoje · Hub" };

/** RN28: contribuição é resposta **ou** tópico criado, e a tela diz isso. */
function contagem(pessoas: number, contribuicoes: number) {
  return `${pessoas.toLocaleString("pt-BR")} ${pessoas === 1 ? "pessoa" : "pessoas"}, ${contribuicoes.toLocaleString("pt-BR")} ${contribuicoes === 1 ? "contribuição" : "contribuições"}`;
}

/**
 * Tela 6: o Início.
 *
 * Princípio 3: **a lista termina.** Nenhuma seção pagina, e a tela acaba em
 * "Você está em dia" — é o contrário de um feed infinito, e é de propósito.
 *
 * Princípio 1: **comunidades são o centro.** Por isso os destaques vêm
 * primeiro e a seção de pessoas é limitada a três: o conteúdo de pessoas
 * acompanha a tela, não a define.
 *
 * Na web não há painel lateral, e a coluna fica nos 720 px de sempre.
 */
export default async function InicioPage() {
  const viewer = await getViewer();

  const [destaques, seguidos, deQuemSigo, minhas, comunidades, novas] = await Promise.all([
    hotTopicsParaMim(viewer),
    topicosQueSigoComNovas(viewer),
    interacoesDeQuemSigo(viewer),
    minhasUltimasInteracoes(viewer),
    minhasComunidades(viewer),
    comunidadesNovas(viewer),
  ]);

  // Tela 7: quem ainda não entrou em nenhuma comunidade não tem o que ver.
  if (comunidades.length === 0) {
    const sugestoes = await paraVoce(viewer, 3);

    return (
      <ContentColumn>
        <PageTitle>Hoje</PageTitle>

        <div className="bg-paper flex flex-col items-center gap-2 rounded-md p-5 text-center">
          <span aria-hidden="true" className="flex gap-1">
            <LevelMark level="community" />
            <LevelMark level="topic" />
          </span>
          <p className="text-subtitle text-ink">Suas comunidades aparecem aqui</p>
          <p className="text-body text-inkMuted">
            Entre em comunidades para acompanhar as discussões em destaque.
          </p>
        </div>

        {sugestoes.length > 0 ? (
          <div className="flex flex-col gap-2">
            {sugestoes.map((comunidade) => (
              <SuggestionRow
                key={comunidade.id}
                nome={comunidade.name}
                membros={comunidade.membersCount}
                href={`/c/${comunidade.slug}`}
              />
            ))}
          </div>
        ) : null}

        <Link href="/comunidades" className="block">
          <Button className="w-full">Explorar comunidades</Button>
        </Link>
      </ContentColumn>
    );
  }

  const [primeiro, ...outros] = destaques;

  /*
   * Um tópico que a pessoa segue **e** respondeu apareceria duas vezes, com
   * dois rótulos diferentes para a mesma coisa. Numa tela que existe para
   * mostrar o que importa e terminar, repetir é o oposto do objetivo.
   *
   * Fica na seção de seguidos, que é a que traz novidade; a outra seção é
   * sobre o que ela já leu.
   */
  const jaListados = new Set(seguidos.map((topico) => topico.topicId));
  const minhasSemRepetir = minhas.filter((topico) => !jaListados.has(topico.topicId));

  return (
    <ContentColumn>
      <PageTitle>Hoje</PageTitle>

      {primeiro ? (
        <>
          <SectionTitle>Hot Topics</SectionTitle>
          {/*
            O cartão inteiro abre o tópico desde 12 de novembro de 2026 —
            antes só o botão "Contribuir" no canto levava a algum lugar.
            Aqui o link é direto, e não `LinkDoTopico`: aquele preserva os
            parâmetros da lista da comunidade, que no Início não existem.
          */}
          <Link
            /*
              **O destaque pode ser a conversa de um encontro** (RN38), e aí o
              endereço é o do evento. `enderecoDeConversa` é quem escolhe, num
              lugar só: um cartão apontando para `?t=evento:<id>` abriria a
              comunidade sem painel nenhum, sem erro e sem teste vermelho.
            */
            href={enderecoDeConversa(primeiro.comunidade.slug, {
              slug: primeiro.topicoSlug,
              eventoId: primeiro.eventoId,
            })}
            className="block"
          >
            {/*
              **O `topic` é o nome do tópico, e não o da comunidade.**

              Ele recebia `primeiro.comunidade.nome` — então o cartão mostrava
              a comunidade em 22 px e **nunca mostrava o nome do tópico**.
              Apareceu nos retratos do tema escuro, em 30 de novembro de 2026:
              "Cinema de Quintal" em destaque, com a abertura embaixo e a
              pergunta em lugar nenhum.

              Não quebrava nada e não reprovava teste nenhum — a prop existe,
              o tipo bate, e um nome de comunidade é um texto como outro
              qualquer. O que denuncia é olhar a tela.

              A comunidade continua aparecendo, em `label`, ao lado de
              "DESTAQUE DO DIA": é a decisão do PO sobre não haver dois textos
              de 22 px no mesmo cartão.
            */}
            <HotTopicCard
              topic={primeiro.nome}
              comunidade={primeiro.comunidade.nome}
              opening={primeiro.abertura}
              people={primeiro.pessoas}
              answers={primeiro.respostas}
            />
          </Link>

          {outros.map((destaque) => (
            <HomeRow
              key={destaque.topicId}
              nome={destaque.nome}
              href={enderecoDeConversa(destaque.comunidade.slug, {
                slug: destaque.topicoSlug,
                eventoId: destaque.eventoId,
              })}
              detalhe={`Destaque em ${destaque.comunidade.nome}. ${contagem(destaque.pessoas, destaque.respostas)}`}
            />
          ))}
        </>
      ) : null}

      {/*
        Item 9 do escopo: na web, os tópicos seguidos vêm logo depois dos
        destaques; só então as pessoas.
      */}
      {seguidos.length > 0 ? (
        <>
          {/*
            **Sem "Ver coleção"** (pedido do PO, 12 de novembro de 2026).
            Ele apontava para `/perfil` puro — nem para a Coleção —, e
            desde 12 de novembro a Coleção nem é mais aba: ela mora no menu
            de três pontos do perfil. O link prometia um destino que não
            existia mais.
          */}
          <SectionTitle>Tópicos que você segue</SectionTitle>
          {seguidos.map((topico) => (
            <HomeRow
              key={topico.topicId}
              nome={topico.nome}
              href={enderecoDoTopico(topico.comunidade.slug, topico.topicoSlug)}
              detalhe={`${topico.comunidade.nome}. ${contagem(topico.pessoas, topico.respostas)}`}
              destaque={
                topico.novas > 0
                  ? `${topico.novas} ${topico.novas === 1 ? "nova" : "novas"}`
                  : undefined
              }
            />
          ))}
        </>
      ) : null}

      {deQuemSigo.length > 0 ? (
        <>
          <SectionTitle
            acao={
              <Link href="/perfil/seguindo" className="text-caption text-inkMuted underline">
                Ver todas
              </Link>
            }
          >
            Pessoas que você segue
          </SectionTitle>
          {deQuemSigo.map((interacao) => (
            <ActivityRow
              key={`${interacao.oQueFez}-${interacao.id}`}
              handle={interacao.quem.handle}
              oQueFez={interacao.oQueFez}
              topico={interacao.topico.nome}
              href={enderecoDoTopico(interacao.comunidade.slug, interacao.topico.slug)}
              comunidade={interacao.comunidade.nome}
              quando={haQuantoTempo(interacao.quando)}
            />
          ))}
        </>
      ) : null}

      {minhasSemRepetir.length > 0 ? (
        <>
          <SectionTitle>Suas últimas interações</SectionTitle>
          {minhasSemRepetir.map((topico) => (
            <HomeRow
              key={topico.topicId}
              nome={topico.nome}
              href={enderecoDoTopico(topico.comunidade.slug, topico.topicoSlug)}
              detalhe={`${topico.comunidade.nome}. ${contagem(topico.pessoas, topico.respostas)}${
                topico.depoisDaMinha > 0 ? `. ${topico.depoisDaMinha} depois da sua` : ""
              }`}
            />
          ))}
        </>
      ) : null}

      {/*
        O que nasceu no Hub.

        O resto do Início é sobre o que você já segue; esta é a única
        janela para fora disso, e por isso fica no fim — depois do que é
        seu, antes do "você está em dia". Some quando não há comunidade
        nova: seção avisando que não há nada é pior do que seção nenhuma.
      */}
      {novas.length > 0 ? (
        <>
          <SectionTitle
            acao={
              <Link href="/comunidades" className="text-caption text-inkMuted underline">
                Explorar
              </Link>
            }
          >
            Novas no Hub
          </SectionTitle>
          {/*
            **Lista agrupada, no padrão dos Ajustes.**

            As linhas aqui são irmãs — comunidade, membros, botão de entrar, e
            nada mais. Em cartões soltos cada uma dizia "eu sou uma coisa";
            num bloco só, com filete recuado até o texto, elas dizem "corra o
            olho". É a única lista do Início em que isso vale: as outras têm
            avatar, prévia e ações próprias por linha.
          */}
          <ListaAgrupada rotulo="Comunidades novas no Hub">
            {novas.map((comunidade) => (
              <LinhaDoGrupo key={comunidade.id}>
                <LinhaComunidade comunidade={comunidade} emGrupo />
              </LinhaDoGrupo>
            ))}
          </ListaAgrupada>
        </>
      ) : null}

      {/* Princípio 3: a lista termina. Sempre. */}
      <EndOfList />
    </ContentColumn>
  );
}
