import type { Metadata } from "next";
import Link from "next/link";
import { ContentColumn, EmptyState, EndOfList, PageTitle, SectionTitle } from "@/design/components";
import { getViewer } from "@/lib/auth/session";
import { feedDoInicio, marcarInicioComoVisto, quandoVisitouOInicio } from "@/lib/data/inicio";
import { minhasComunidades } from "@/lib/data/comunidades";
import {
  comunidadesNovas,
  destaqueDaRede,
  eventosEmAlta,
  paraVoce,
  topicosEmAlta,
} from "@/lib/data/descoberta";
import { RecomendacoesEstaveis } from "./recomendacoes-estaveis";
import { FiltrosDasRecomendacoes, FiltrosDoFeed } from "@/features/inicio/filtros";
import { Recomendacoes } from "@/features/inicio/recomendacoes";
import { Feed } from "@/features/inicio/feed";
import { enderecoDaTela } from "@/lib/rotas";
import { AbridorDeConversa } from "../abridor-de-conversa";
import {
  filtroDeRecomendacao,
  filtroDoFeed,
  FRASE_DAS_RECOMENDACOES,
  SUBTITULO_DO_INICIO,
  vazioDoFiltro,
  VAZIO_DO_FEED,
} from "@/features/inicio/shared";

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
    rec?: string;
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
   * O menu das Recomendações mora em `rec`, e **não** em `filtro`: os dois
   * convivem na mesma URL, e num parâmetro só escolher embaixo apagaria a
   * escolha de cima — calado, porque a tela continuaria desenhando.
   */
  const recomendacao = filtroDeRecomendacao(busca.rec);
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
        A linha que explica a tela, **só com conteúdo** — pedido do PO em 15
        de dezembro de 2026. Ela fica entre o título e os chips, e some pela
        mesma condição deles: com o feed vazio quem fala é o estado vazio,
        que já diz o que fazer.
      */}
      {feedVazio ? null : <p className="text-caption text-inkMuted">{SUBTITULO_DO_INICIO}</p>}

      {/*
        Os chips só aparecem com feed. Filtrar o nada é oferecer quatro botões
        que não fazem diferença nenhuma — e com o feed vazio o que a pessoa
        precisa é das Recomendações, não de um filtro.
      */}
      {feedVazio ? null : <FiltrosDoFeed filtro={filtro} />}

      {feedVazio ? (
        /*
          **Um texto só para os dois casos**, desde 15 de dezembro de 2026.
          Eram dois — um para quem não segue nada, outro para a semana
          quieta de quem segue —, e o texto novo serve aos dois porque fala
          do Hub, não do estado da pessoa. O motivo inteiro está no
          `shared.ts`.
        */
        <EmptyState title={VAZIO_DO_FEED.titulo} description={VAZIO_DO_FEED.texto} />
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
      {feedVazio && semComunidade ? null : <EndOfList selo />}

      <RecomendacoesDoHub
        semComunidade={semComunidade}
        novas={novas}
        viewer={viewer}
        filtro={recomendacao}
        daqui={daqui}
      />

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
  filtro,
  daqui,
}: {
  semComunidade: boolean;
  novas: Awaited<ReturnType<typeof comunidadesNovas>>;
  viewer: Awaited<ReturnType<typeof getViewer>>;
  filtro: ReturnType<typeof filtroDeRecomendacao>;
  daqui: string;
}) {
  /*
   * As três fontes novas, **de uma vez**: três consultas em série custariam
   * três idas ao banco empilhadas em toda abertura do Início, e o banco está
   * em São Paulo mas a conta de ida e volta aparece em qualquer lugar.
   *
   * Elas são buscadas **sempre**, e não só quando o filtro as mostra: trocar
   * de chip é uma volta ao servidor, e buscar só o escolhido não economiza
   * nada numa tela que já busca o feed inteiro — em troca, a condição
   * nasceria repetida aqui e no desenho.
   */
  const [lista, destaque, topicos, eventos] = await Promise.all([
    semComunidade ? paraVoce(viewer, 5) : Promise.resolve(novas),
    destaqueDaRede(viewer),
    /*
     * `foraDasMinhas`: as duas listas pulam as comunidades de que você é
     * membro. Sem isso o Início desenhava o **mesmo** tópico duas vezes na
     * mesma rolagem — uma no feed, outra na vitrine —, porque o feed já
     * traz o que se mexe nas suas comunidades. O Explorar continua sem o
     * recorte: lá, esconder a conversa mais viva porque você é membro seria
     * esconder o melhor.
     */
    topicosEmAlta(viewer, 5, true),
    eventosEmAlta(viewer, 5, true),
  ]);

  /*
   * A seção some inteira quando **nada** há para recomendar — e isso passou
   * a ser quatro coisas, não uma. Antes bastava a lista de comunidades estar
   * vazia; hoje um Hub sem comunidade nova mas com tópico em alta tem o que
   * mostrar, e sumir seria esconder a única janela para fora da rede da
   * pessoa.
   */
  if (lista.length === 0 && !destaque && topicos.length === 0 && eventos.length === 0) return null;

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
        A frase que diz o que separa esta seção do feed de cima, e o menu
        logo abaixo — PDF "Início adições", 15 de dezembro de 2026.
      */}
      <p className="text-caption text-inkMuted">{FRASE_DAS_RECOMENDACOES}</p>
      <FiltrosDasRecomendacoes filtro={filtro} />

      <Recomendacoes
        filtro={filtro}
        destaque={destaque}
        topicos={topicos}
        eventos={eventos}
        daqui={daqui}
      />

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
      {/*
        **A lista de comunidades é de "Tudo"**, e não dos outros dois chips:
        quem escolheu Tópicos pediu tópicos. Ela fica no fim porque entrar
        numa comunidade é a ação mais cara da seção — as duas listas acima
        só pedem um clique para ler.
      */}
      {filtro === "todos" ? <RecomendacoesEstaveis lista={lista} /> : null}
    </>
  );
}
