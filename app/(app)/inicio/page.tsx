import type { Metadata } from "next";
import Link from "next/link";
import { ContentColumn, EmptyState, EndOfList, PageTitle, SectionTitle } from "@/design/components";
import { getViewer } from "@/lib/auth/session";
import { feedDoInicio, marcarInicioComoVisto, quandoVisitouOInicio } from "@/lib/data/inicio";
import { minhasComunidades } from "@/lib/data/comunidades";
import { comunidadesNovas, paraVoce } from "@/lib/data/descoberta";
import { RecomendacoesEstaveis } from "./recomendacoes-estaveis";
import { FiltrosDoFeed } from "@/features/inicio/filtros";
import { Feed } from "@/features/inicio/feed";
import { enderecoDaTela } from "@/lib/rotas";
import { AbridorDeConversa } from "../abridor-de-conversa";
import { filtroDoFeed, vazioDoFiltro, VAZIO_DO_FEED } from "@/features/inicio/shared";

export const metadata: Metadata = { title: "Início · Hub" };

/**
 * Tela 6: o Início, como feed.
 *
 * Era quatro seções com teto — Hot Topics, Tópicos que você segue, Pessoas que
 * você segue e Suas últimas interações. Virou **uma lista cronológica** com um
 * item por objeto, por decisão do PO em 3 de dezembro de 2026.
 *
 * O que **não** mudou é o que o Hub promete:
 *
 * - **Princípio 3: a lista termina.** O feed tem teto de 40 itens e janela de
 *   no máximo 30 dias, e acaba em "Você está em dia". Não há "carregar mais".
 * - **Recomendação nunca vem antes do fim.** O que a pessoa escolheu seguir e
 *   o que o Hub sugere são coisas diferentes, e misturá-las é o começo de um
 *   feed que não acaba.
 *
 * Na web não há painel lateral, e a coluna fica nos 720 px de sempre.
 */
export default async function InicioPage({
  searchParams,
}: {
  searchParams: Promise<{
    filtro?: string;
    t?: string;
    evento?: string;
    ordem?: string;
    ate?: string;
  }>;
}) {
  const viewer = await getViewer();
  const busca = await searchParams;
  const filtro = filtroDoFeed(busca.filtro);
  /*
   * Item 11: a conversa abre **por cima** do Início, e o endereço desta
   * tela vai junto com o filtro escolhido — senão abrir um tópico apagaria
   * o filtro, e fechar devolveria outro feed.
   */
  const daqui = enderecoDaTela("/inicio", busca);

  /*
   * **A última visita é lida antes de qualquer coisa, e marcada depois.**
   *
   * Marcar primeiro faria esta leitura devolver "agora": a janela viraria
   * zero e o divisor "Mais cedo nesta semana" nunca apareceria. É a mesma
   * ordem — e o mesmo erro evitado — do painel do tópico.
   */
  const vistoEm = await quandoVisitouOInicio(viewer);

  const [itens, comunidades, novas] = await Promise.all([
    feedDoInicio(viewer, vistoEm),
    minhasComunidades(viewer),
    comunidadesNovas(viewer),
  ]);

  /*
   * `void` sem `await`: a marca não precisa estar gravada para a tela sair, e
   * esperar por ela atrasaria a resposta por nada.
   */
  void marcarInicioComoVisto(viewer);

  const doFiltro =
    filtro === "todos"
      ? itens
      : itens.filter((item) => (filtro === "blog" ? item.tipo === "post" : item.tipo === filtro));

  const semComunidade = comunidades.length === 0;
  const feedVazio = itens.length === 0;

  return (
    <ContentColumn>
      <PageTitle>Início</PageTitle>

      {/*
        Os chips só aparecem com feed. Filtrar o nada é oferecer quatro botões
        que não fazem diferença nenhuma — e com o feed vazio o que a pessoa
        precisa é das Recomendações, não de um filtro.
      */}
      {feedVazio ? null : <FiltrosDoFeed filtro={filtro} />}

      {feedVazio ? (
        <EmptyState
          title={
            semComunidade ? VAZIO_DO_FEED.semComunidade.titulo : VAZIO_DO_FEED.semanaQuieta.titulo
          }
          description={
            semComunidade ? VAZIO_DO_FEED.semComunidade.texto : VAZIO_DO_FEED.semanaQuieta.texto
          }
        />
      ) : doFiltro.length === 0 ? (
        /*
          Filtro sem resultado tem a frase **dele**. "Nada aqui" não diz o que
          fazer: quem filtrou Eventos precisa saber que o feed depende de
          alguém que ela segue confirmar presença (RN38), não que o Hub está
          parado.
        */
        <EmptyState title="Nada neste filtro, por enquanto" description={vazioDoFiltro(filtro)} />
      ) : (
        <Feed itens={doFiltro} vistoEm={vistoEm} daqui={daqui} />
      )}

      {/*
        Princípio 3: a lista termina.

        **Menos para quem não acompanha nada**, e a decisão é antiga: não há
        o que estar em dia quando não se segue nem comunidade nem pessoa, e a
        frase ali soaria como deboche. Quem tem comunidade e teve uma semana
        quieta **está** em dia, e lê a frase com razão.
      */}
      {feedVazio && semComunidade ? null : (
        <EndOfList nota="A próxima descoberta pode estar aqui embaixo. Ou em algum lugar bem longe da tela." />
      )}

      <RecomendacoesDoHub semComunidade={semComunidade} novas={novas} viewer={viewer} />

      {/* Item 11: o tópico e o encontro abrem aqui, sem sair do Início. */}
      <AbridorDeConversa
        daqui={daqui}
        busca={{ t: busca.t, evento: busca.evento }}
        ordem={busca.ordem}
        ate={busca.ate}
      />
    </ContentColumn>
  );
}

/**
 * As Recomendações do Hub, **sempre depois do fim do feed**.
 *
 * É a única janela para fora do que a pessoa segue, e é por isso que ela fica
 * atrás de "Você está em dia": o feed é o que ela escolheu, isto é o que o Hub
 * oferece, e a ordem diz qual dos dois manda.
 *
 * Quem não tem comunidade nenhuma recebe sugestões de verdade (`paraVoce`,
 * com o corte de 20 membros da RN05) em vez das comunidades recém-criadas —
 * para quem está começando, "nova no Hub" não é recomendação, é novidade.
 */
async function RecomendacoesDoHub({
  semComunidade,
  novas,
  viewer,
}: {
  semComunidade: boolean;
  novas: Awaited<ReturnType<typeof comunidadesNovas>>;
  viewer: Awaited<ReturnType<typeof getViewer>>;
}) {
  const lista = semComunidade ? await paraVoce(viewer, 5) : novas;
  if (lista.length === 0) return null;

  return (
    <>
      <SectionTitle
        acao={
          <Link href="/comunidades" className="text-caption text-inkMuted underline">
            Explorar
          </Link>
        }
      >
        Recomendações do Hub
      </SectionTitle>

      {/*
        **Lista agrupada, no padrão dos Ajustes.**

        As linhas aqui são irmãs — comunidade, membros, botão de entrar, e nada
        mais. Em cartões soltos cada uma dizia "eu sou uma coisa"; num bloco
        só, com filete recuado até o texto, elas dizem "corra o olho".
      */}
      {/*
        **A lista é de cliente, e não encolhe enquanto esta página estiver
        aberta** — o motivo inteiro está em `recomendacoes-estaveis.tsx`. Em
        resumo: entrar numa comunidade é Server Action, Server Action
        redesenha a rota atual, e a consulta daqui exclui quem já é membro,
        então a linha sumia debaixo do cursor.
      */}
      <RecomendacoesEstaveis lista={lista} />
    </>
  );
}
