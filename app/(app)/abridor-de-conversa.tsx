import { Suspense } from "react";
import { CartaoDoEvento } from "@/features/eventos/cartao";
import { ModalDoTopico } from "@/features/topicos/modal";
import { CompositorDoTopico, CorpoDoTopico } from "@/features/topicos/corpo";
import { OlhoDoTopico } from "@/features/topicos/olho";
import { ateQuantasContribuicoes, ordemDasContribuicoes } from "@/features/respostas/shared";
import { comunidadeDaRota } from "@/features/comunidades/dados";
import { eventosDaComunidade } from "@/lib/data/eventos";
import { getViewer } from "@/lib/auth/session";
import { NotFoundError } from "@/lib/data/errors";
import {
  conversaDoEvento,
  LIMITE_RESPOSTAS_PARA_APAGAR,
  topicoPorEndereco,
} from "@/lib/data/topics";
import {
  marcarItemDoFeedComoLido,
  marcarTopicoComoVisto,
  quandoVisitouOTopico,
} from "@/lib/data/inicio";
import { meusSeguidoresParaCompartilhar } from "@/lib/data/follows";
import {
  caminhoDaTela,
  conversaAberta,
  enderecoDoEvento,
  enderecoParaCompartilharTopico,
} from "@/lib/rotas";

/**
 * **A conversa aberta por cima da tela em que a pessoa está.**
 *
 * O item 11 do PDF do PO, de 11 de dezembro de 2026: "hoje quando um tópico
 * é aberto eu vou para a comunidade, não é esse o comportamento, eu quero
 * ficar na mesma página que estou e o tópico deve abrir acima dela".
 *
 * Esta peça é a resposta, e ela mora em `app/` — não numa feature — porque
 * **compõe duas**: o corpo do tópico (`features/topicos`) e o cartão do
 * encontro (`features/eventos`), e uma feature não importa de outra. É o
 * mesmo motivo do `criar-menu.tsx`, ao lado.
 *
 * **Toda tela que desenha link de conversa monta isto uma vez.** Não dá
 * para pendurar no layout: layout do App Router **não recebe
 * `searchParams`**, e é da busca que sai o que abrir. Por isso é dever de
 * cada página — e por isso há varredura: a tela que ganhar link de conversa
 * sem montar o abridor **não quebra nada**, o link só deixa de abrir e
 * leva a pessoa para a comunidade, exatamente como antes do item 11.
 *
 * `daqui` é o endereço desta tela, com busca. Ele serve a duas coisas, e as
 * duas erram caladas se ele faltar: é o caminho que as actions revalidam
 * (revalidar `/c/<com>` com o modal aberto no Início não refaz o Início, e
 * a contribuição nova não aparece) e é o que o fechar devolve.
 *
 * `comunidade` é a comunidade **da tela**, e só a comunidade tem uma: é ela
 * que faz `?t=<slug>` curto continuar valendo nos endereços já
 * compartilhados.
 */
export function AbridorDeConversa({
  daqui,
  busca,
  comunidade,
  ordem,
  ate,
}: {
  daqui: string;
  busca: { t?: string; evento?: string };
  comunidade?: string;
  ordem: string | undefined;
  ate: string | undefined;
}) {
  const aberta = conversaAberta(busca, comunidade);
  if (!aberta) return null;

  /*
    Em `<Suspense>` como o resto da tela: a conferência de existência da
    página já rodou, e o que chega depois é conteúdo. Conversa que não
    existe some em silêncio em vez de derrubar a tela de quem está lendo —
    o 404 pertence ao endereço canônico, `/c/<com>/<topico>`.
  */
  return (
    <Suspense fallback={null}>
      {aberta.tipo === "evento" ? (
        <ModalDoEncontroAberto
          comunidade={aberta.comunidade}
          evento={aberta.evento}
          daqui={daqui}
          ordem={ordem}
          ate={ate}
        />
      ) : (
        <ModalDoTopicoAberto
          comunidade={aberta.comunidade}
          topico={aberta.topico}
          daqui={daqui}
          ordem={ordem}
          ate={ate}
        />
      )}
    </Suspense>
  );
}

/**
 * O tópico aberto no modal, sobre a lista.
 *
 * Em `<Suspense>` como o resto: a conferência de existência da comunidade
 * já rodou, e o que chega depois é conteúdo. Tópico que não existe some do
 * modal em silêncio em vez de derrubar a tela — o endereço que vale para
 * dizer "não existe" é o do tópico, `/c/<comunidade>/<topico>`, e esse dá
 * 404 como sempre deu.
 */
async function ModalDoTopicoAberto({
  comunidade,
  topico,
  daqui,
  ordem,
  ate: ateQuantas,
}: {
  comunidade: string;
  topico: string;
  daqui: string;
  ordem: string | undefined;
  ate: string | undefined;
}) {
  const viewer = await getViewer();
  if (viewer.kind !== "member") return null;

  let dados;
  try {
    dados = await topicoPorEndereco(viewer, comunidade, topico, { comRespostas: false });
  } catch (erro) {
    if (erro instanceof NotFoundError) return null;
    throw erro;
  }

  /*
   * **Dois endereços, e a diferença importa.**
   *
   * `endereco` é o que as actions revalidam, e é **a tela em que a pessoa
   * está** — desde o item 11 o modal abre sobre qualquer uma das seis.
   * Revalidar `/c/<com>` com o tópico aberto no Início refaria uma tela que
   * ninguém está vendo, e a contribuição recém-enviada não apareceria.
   * (Revalidar `/c/<com>/<topico>` seria pior ainda: aquilo é um
   * redirecionamento desde 6 de novembro.)
   *
   * `enderecoCanonico` é o que o botão de compartilhar copia: aquele sim
   * continua com o tópico no caminho, porque é ele que carrega a prévia
   * do link e a tela de convite para quem não tem conta.
   */
  const endereco = caminhoDaTela(daqui);
  const enderecoCanonico = enderecoParaCompartilharTopico(comunidade, topico);
  const ordemDasRespostas = ordemDasContribuicoes(ordem);
  // Item 10.1: 20 por vez, e o `?ate=` diz quantas já chegaram.
  const ate = ateQuantasContribuicoes(ateQuantas);

  // Lido **antes** de marcar a visita de agora: depois, a marca já seria
  // "agora" e a linha de contribuições novas nunca apareceria.
  const vistoEm = await quandoVisitouOTopico(viewer, dados.id);
  void marcarTopicoComoVisto(viewer, dados.id);

  /*
   * **E o item sai do feed do Início** (F25).
   *
   * Aqui, e não no clique do cartão: clique que não chega a lugar nenhum —
   * conexão ruim, clique do meio, Esc antes de carregar — não pode fazer o
   * item sumir do Início de ninguém. Foi a escolha do PO em 3 de dezembro de
   * 2026, e é a mais cuidadosa das duas.
   *
   * `void` sem `await`: a marca não precisa estar gravada para o modal sair.
   *
   * São duas marcas diferentes e as duas precisam existir: a de cima é a
   * visita ao **tópico**, que desenha a linha de contribuições novas dentro
   * do modal; esta é a de **item do feed**, que decide se o cartão ainda
   * aparece no Início.
   */
  void marcarItemDoFeedComoLido(viewer, "topico", dados.id);

  // Montado uma vez: o corpo e o compositor pedem o mesmo, e duas cópias
  // divergiriam na primeira vez que a comunidade ganhasse um campo.
  const paraEntrar = {
    id: dados.community.id,
    slug: dados.community.slug,
    name: dados.community.name,
    intro: dados.community.intro,
    regras: dados.regrasDaComunidade,
  };

  return (
    <ModalDoTopico
      nome={dados.name}
      topicId={dados.id}
      enderecoCanonico={enderecoCanonico}
      comunidadeSlug={comunidade}
      nomeDaComunidade={dados.community.name}
      podeApagar={dados.podeApagar}
      respostasDeOutros={dados.respostasDeOutros}
      limite={LIMITE_RESPOSTAS_PARA_APAGAR}
      paraCompartilhar={await meusSeguidoresParaCompartilhar(viewer)}
      /*
        A caixa de contribuir vai no rodapé do modal, fora do que rola —
        decisão do PO em 11 de dezembro de 2026: "primeiro ela lê as
        contribuições; o espaço para contribuir fica sempre acessível no
        final". Quem decide se ela existe é o próprio componente, pela RN16,
        e não esta página: as duas páginas que montam este modal copiariam a
        condição, e uma delas a esqueceria.
      */
      rodape={
        <CompositorDoTopico
          topicId={dados.id}
          endereco={endereco}
          podeVerRespostas={dados.podeVerRespostas}
          souMembro={dados.souMembro}
          paraEntrar={paraEntrar}
        />
      }
    >
      <CorpoDoTopico
        topicId={dados.id}
        nome={dados.name}
        endereco={endereco}
        abertura={dados.description}
        autor={
          dados.author ? { nome: dados.author.name, avatarUrl: dados.author.avatarUrl } : undefined
        }
        seguir={
          <OlhoDoTopico
            topicId={dados.id}
            nome={dados.name}
            endereco={endereco}
            seguindoInicial={dados.following}
          />
        }
        midia={
          dados.midiaDaAbertura
            ? {
                url: dados.midiaDaAbertura,
                parado: dados.midiaParadaDaAbertura,
                tipo: dados.tipoDaMidiaDaAbertura,
                medidas: dados.medidasDaMidiaDaAbertura,
              }
            : null
        }
        pessoas={dados.peopleCount}
        respostas={dados.answerCount}
        podeVerRespostas={dados.podeVerRespostas}
        ordem={ordemDasRespostas}
        ate={ate}
        vistoEm={vistoEm}
        /*
          **Quem não participa recebe a janela de entrar, não um 500.**
          Os dois vêm da leitura do tópico, que é quem faz a mesma
          conferência que o servidor fará ao gravar.
        */
        souMembro={dados.souMembro}
        paraEntrar={paraEntrar}
      />
    </ModalDoTopico>
  );
}

/**
 * **O encontro aberto no modal, sobre a lista.**
 *
 * É o `ModalDoTopico` — o mesmo componente, não um irmão — com o cartão do
 * encontro no lugar do cartão de abertura. Correção do PO em 29 de novembro
 * de 2026: "deve abrir e se comportar exatamente igual aos tópicos". Antes o
 * encontro ocupava o centro, com um título "Evento" e uma seção
 * "Comentários", e isso era uma terceira forma de abrir conversa.
 *
 * **A página é quem compõe as duas features.** `features/eventos` não importa
 * `features/topicos`, e vice-versa; o cartão do encontro e o corpo do tópico
 * são duas coisas inteiras, e o que as junta é esta tela.
 *
 * O encontro vem da **mesma** consulta da lista, por id em memória: a regra
 * desta camada — "o link da sala só sai para quem confirmou" (RN38) — mora em
 * `eventosDaComunidade`, e uma segunda consulta teria de repeti-la.
 *
 * **Encontro que não existe não dá 404**: o modal some em silêncio e a lista
 * fica, como o modal do tópico já faz. O 404 desta rota pertence à
 * comunidade, e um id velho num link colado é um endereço para onde voltar.
 *
 * **Não há olho de seguir.** Seguir a conversa de um encontro está fora de
 * escopo: o Início lista tópicos seguidos por `?t=<slug>`, e o slug da
 * conversa não abre painel nenhum. Entra junto com um endereço, não antes.
 */
async function ModalDoEncontroAberto({
  comunidade,
  evento,
  daqui,
  ordem,
  ate: ateQuantas,
}: {
  comunidade: string;
  evento: string;
  daqui: string;
  ordem: string | undefined;
  ate: string | undefined;
}) {
  const { viewer, comunidade: dados } = await comunidadeDaRota(comunidade);
  if (viewer.kind !== "member") return null;

  const eventos = await eventosDaComunidade(viewer, dados.id);
  const aberto = eventos.find((e) => e.id === evento);
  if (!aberto) return null;

  /*
   * A conversa é opcional **de propósito**. O gatilho garante que ela existe
   * para todo encontro criado pelo Hub, mas a moderação pode removê-la (RN33,
   * e denúncia tem de poder agir). Nesse caso o painel mostra o encontro sem
   * o compositor, em vez de derrubar a tela.
   */
  let conversa;
  try {
    conversa = await conversaDoEvento(viewer, evento, { comRespostas: false });
  } catch (erro) {
    if (!(erro instanceof NotFoundError)) throw erro;
    conversa = null;
  }

  /*
   * O endereço que as actions revalidam é o da **tela em que a pessoa
   * está**, igual ao do modal do tópico: `revalidatePath` trabalha no
   * caminho, não na busca.
   */
  const endereco = caminhoDaTela(daqui);

  const cartao = (
    <CartaoDoEvento
      evento={aberto}
      slug={comunidade}
      souMembro={dados.souMembro}
      daqui={daqui}
      paraEntrar={{
        id: dados.id,
        slug: dados.slug,
        name: dados.name,
        intro: dados.intro,
        regras: dados.regras,
      }}
      aberto
    />
  );

  // Lido **antes** de marcar a visita de agora: depois, a marca já seria
  // "agora" e a linha de contribuições novas nunca apareceria.
  const vistoEm = conversa ? await quandoVisitouOTopico(viewer, conversa.id) : null;
  if (conversa) void marcarTopicoComoVisto(viewer, conversa.id);

  /*
   * F25: o item do feed de um encontro é o **encontro**, não a conversa dele
   * — é o id do evento que o cartão carrega, e é por ele que a marca tem de
   * ser gravada. Marcar a conversa aqui tiraria do feed um item que nunca
   * esteve nele, e deixaria o encontro aparecendo para sempre.
   */
  void marcarItemDoFeedComoLido(viewer, "evento", aberto.id);

  // Um só, pelo mesmo motivo do tópico: o corpo e o compositor pedem o
  // mesmo, e duas cópias divergiriam na primeira mudança.
  const paraEntrar = {
    id: dados.id,
    slug: dados.slug,
    name: dados.name,
    intro: dados.intro,
    regras: dados.regras,
  };

  return (
    <ModalDoTopico
      nome={aberto.titulo}
      rotulo="Encontro"
      parametro="evento"
      /*
        **A conversa de um encontro não se apaga.** Quem organiza é o autor
        dela, e autor apaga tópico (RN08) — sem esta trava o encontro perderia
        a área de comentários por um clique de quem o marcou. A recusa também
        está na camada de dados (`deleteTopic`), porque uma trava só na tela é
        uma trava que a próxima ação ignora.
      */
      apagavel={false}
      topicId={conversa?.id ?? aberto.id}
      /*
        conversa-fora-da-tela: este é o endereço de **compartilhar**, o que
        o botão copia — e ele tem de abrir o encontro para quem recebe, em
        qualquer tela que essa pessoa estivesse. Não existe endereço de
        encontro no caminho ainda, então o canônico é o da comunidade.
      */
      enderecoCanonico={enderecoDoEvento(comunidade, aberto.id)}
      comunidadeSlug={comunidade}
      nomeDaComunidade={dados.name}
      podeApagar={false}
      respostasDeOutros={0}
      limite={LIMITE_RESPOSTAS_PARA_APAGAR}
      paraCompartilhar={await meusSeguidoresParaCompartilhar(viewer)}
      /*
        A caixa de contribuir, no rodapé — igual ao tópico, porque comentar
        num encontro é contribuir. Sem conversa (a moderação a removeu,
        RN33) não há nada em que contribuir, e `podeVerRespostas` falso é o
        que faz o compositor não existir.
      */
      rodape={
        conversa ? (
          <CompositorDoTopico
            topicId={conversa.id}
            endereco={endereco}
            podeVerRespostas={conversa.podeVerRespostas}
            souMembro={dados.souMembro}
            paraEntrar={paraEntrar}
          />
        ) : null
      }
    >
      {conversa ? (
        <CorpoDoTopico
          topicId={conversa.id}
          nome={aberto.titulo}
          endereco={endereco}
          abertura={conversa.description}
          pessoas={conversa.peopleCount}
          respostas={conversa.answerCount}
          podeVerRespostas={conversa.podeVerRespostas}
          ordem={ordemDasContribuicoes(ordem)}
          ate={ateQuantasContribuicoes(ateQuantas)}
          vistoEm={vistoEm}
          /*
            O mesmo tratamento da conversa de tópico, porque é o **mesmo
            componente**: comentar num encontro é contribuir, e exige
            participar da comunidade igual.
          */
          souMembro={dados.souMembro}
          paraEntrar={paraEntrar}
          /*
            O cartão do encontro **é** a abertura: data, lugar, vagas, quem
            vai e confirmar presença, no lugar do nome e da pergunta de um
            tópico. É para isto que a prop existe.
          */
          cabecalho={cartao}
        />
      ) : (
        cartao
      )}
    </ModalDoTopico>
  );
}
