import { CartaoDoFeed, HotTopicCard } from "@/design/components";
import { StarIcon } from "@/design/icons";
import { BotaoDeDispensar } from "./dispensar";
import type { ItemDoFeedDeDados } from "@/lib/data/inicio";
import { enderecoDeConversaDaqui, enderecoDoPost } from "@/lib/rotas";
import { blocoDeData, haQuantoTempo } from "@/lib/tempo";

/**
 * O feed do Início: os itens em cartões, com o divisor no meio.
 *
 * **Componente de servidor.** Ele não tem estado nem evento — só decide
 * endereço e texto a partir do que a camada de dados trouxe. O único pedaço
 * de cliente da tela são os chips.
 *
 * Fica em `features/inicio/` e não em `design/`: ele **compõe** três features
 * (tópico, encontro e blog) escolhendo endereços e montando frases, e isso é
 * decisão de produto. O que é visual mora no `CartaoDoFeed`.
 */

/**
 * Quem o cartão diz que se mexeu.
 *
 * A frase sai da **origem** do item, porque é ela que diz o que a pessoa
 * precisa saber: quem ela segue contribuindo é notícia, a comunidade ter
 * movimento é contexto. Sem isso o cartão teria números e nenhum motivo.
 */
function gatilhoDoTopico(item: Extract<ItemDoFeedDeDados, { tipo: "topico" }>) {
  const nomes = item.rostos.map((r) => r.nome.split(" ")[0] ?? r.nome);

  if (item.origem === "pessoa_seguida" && nomes.length > 0) {
    const quem =
      nomes.length === 1
        ? nomes[0]
        : `${nomes.slice(0, 2).join(" e ")}${nomes.length > 2 ? ` e mais ${nomes.length - 2}` : ""}`;
    return `${quem} ${nomes.length === 1 ? "contribuiu" : "contribuíram"}`;
  }

  if (item.origem === "topico_seguido") return "Tópico que você segue";
  return `Movimento em ${item.comunidade.nome}`;
}

/** RN28: a tela diz contribuição, nunca resposta. */
function contagem(pessoas: number, contribuicoes: number) {
  return `${pessoas.toLocaleString("pt-BR")} ${pessoas === 1 ? "pessoa" : "pessoas"} · ${contribuicoes.toLocaleString("pt-BR")} ${contribuicoes === 1 ? "contribuição" : "contribuições"}`;
}

/** A linha de dados do encontro (RN38): quando e onde. */
function linhaDoEvento(item: Extract<ItemDoFeedDeDados, { tipo: "evento" }>) {
  const quando = item.comeca.toLocaleDateString("pt-BR", {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
  return item.formato === "presencial" && item.local
    ? `${quando} · ${item.local}`
    : `${quando} · Online`;
}

function rodapeDoEvento(item: Extract<ItemDoFeedDeDados, { tipo: "evento" }>) {
  const base = `${item.confirmados} ${item.confirmados === 1 ? "confirmado" : "confirmados"}`;
  /*
   * "24 confirmados" é estatística; "1 que você segue" é convite. O segundo
   * número é o que transforma o item numa razão para ir, e só aparece quando
   * existe — "0 que você segue" seria uma ausência anunciada.
   */
  return item.confirmadosQueEuSigo > 0
    ? `${base} · ${item.confirmadosQueEuSigo} que você segue`
    : base;
}

/**
 * O endereço de cada item, **sempre por `lib/rotas.ts`**.
 *
 * Um cartão apontando para o endereço errado não quebra nada: ele abre a
 * comunidade sem painel nenhum, sem erro no servidor e sem jornada vermelha.
 * O link só deixa de levar a lugar algum — e foi assim que o cartão de
 * encontro compartilhado numa Cabine ficou errado por um PR inteiro.
 */
function enderecoDoItem(item: ItemDoFeedDeDados, daqui: string): string {
  if (item.tipo === "post") return enderecoDoPost(item.autor.handle, item.postSlug);

  /*
    **Tópico e encontro abrem aqui mesmo**, por cima do Início — item 11 do
    PDF do PO, 11 de dezembro de 2026. `daqui` carrega a busca desta tela,
    então o filtro escolhido sobrevive ao clique.

    O post continua indo para o perfil de quem escreveu: o modal dele é
    desenhado pelo perfil, e o blog é uma aba de lá.
  */
  if (item.tipo === "evento") {
    return enderecoDeConversaDaqui(daqui, item.comunidade.slug, {
      slug: "",
      eventoId: item.id,
    });
  }

  return enderecoDeConversaDaqui(daqui, item.comunidade.slug, {
    slug: item.topicoSlug,
    eventoId: item.eventoId,
  });
}

/**
 * **O destaque da janela, no cartão escuro** (RN09).
 *
 * É o `HotTopicCard`, o mesmo da comunidade, e não um cartão de feed com
 * outra cor: o cartão escuro é o que o Hub já usa para dizer "este é o do
 * ciclo", e quem lê a comunidade reconhece a forma.
 *
 * **Ele fica no topo do feed**, por decisão do PO em 5 de dezembro de 2026 —
 * e isso reverte a decisão de 3 de dezembro, que o queria na posição
 * cronológica. O motivo da volta está no `vacilos.md`; a consequência boa é
 * que a página da comunidade sempre fez assim, com o Hot Topic acima da
 * lista, e agora as duas telas concordam.
 *
 * **Quem o fixa é esta tela, não a consulta.** `feedDoInicio` continua
 * devolvendo o destaque na ordem cronológica, como um item qualquer, e é
 * isso que faz a marca de lido (RN42) e os filtros valerem para ele sem
 * nenhuma regra escrita de novo.
 *
 * O cartão recebe o **fragmento da última contribuição**: é o que diz **o
 * que** está sendo falado, e não só que há movimento.
 */
function CartaoDeDestaque({
  item,
  daqui,
}: {
  item: Extract<ItemDoFeedDeDados, { tipo: "topico" }>;
  daqui: string;
}) {
  /*
    **O × mora dentro do cartão**, no canto do rótulo, como nos outros três
    tipos — pedido do PO em 5 de dezembro de 2026. Ele ficava fora, ao lado
    da linha explicativa, e era o único cartão do Início em que dispensar
    não estava onde a mão procura.

    Isso é o que obriga o link esticado: com um `<button>` aqui dentro, um
    `<Link>` em volta do cartão seria âncora com botão, que o navegador
    desfaz do jeito dele. Quem desenha a âncora agora é o próprio
    `HotTopicCard`, e ela é irmã do ×.
  */
  return (
    <HotTopicCard
      href={enderecoDoItem(item, daqui)}
      aoDispensar={dispensador(item, "destaque")}
      topic={item.nome}
      comunidade={item.comunidade.nome}
      opening={item.abertura}
      people={item.pessoas}
      answers={item.contribuicoes}
      ultima={
        item.ultima
          ? {
              texto: item.ultima.texto,
              autorNome: item.ultima.autorNome,
              autorHandle: item.ultima.autorHandle,
              quando: haQuantoTempo(item.ocorridoEm),
            }
          : null
      }
      rostos={item.rostos.map((r) => ({ nome: r.nome, avatarUrl: r.avatarUrl }))}
      // A estrela cheia antes do rótulo. Só aqui: no feed o cartão escuro
      // disputa o olho com os cartões comuns, e na página da comunidade ele
      // está sozinho no topo.
      icone={<StarIcon preenchida decorative className="size-[1em]" />}
    />
  );
}

function dispensador(item: ItemDoFeedDeDados, tom?: "padrao" | "destaque") {
  const oQue = item.tipo === "post" ? item.titulo : item.tipo === "evento" ? item.nome : item.nome;
  return <BotaoDeDispensar tipo={item.tipo} objetoId={item.id} oQue={oQue} tom={tom} />;
}

function Cartao({
  item,
  daqui,
  posicao,
}: {
  item: ItemDoFeedDeDados;
  daqui: string;
  /** A posição na lista desenhada — é ela que alterna a cor do cartão. */
  posicao: number;
}) {
  if (item.tipo === "topico" && item.destaque)
    return <CartaoDeDestaque item={item} daqui={daqui} />;

  if (item.tipo === "evento") {
    return (
      <CartaoDoFeed
        href={enderecoDoItem(item, daqui)}
        aoDispensar={dispensador(item)}
        posicao={posicao}
        tipo="evento"
        comunidade={item.comunidade.nome}
        titulo={item.nome}
        data={blocoDeData(item.comeca)}
        linha={linhaDoEvento(item)}
        quando={haQuantoTempo(item.ocorridoEm)}
        gatilho={rodapeDoEvento(item)}
      />
    );
  }

  if (item.tipo === "post") {
    return (
      <CartaoDoFeed
        href={enderecoDoItem(item, daqui)}
        aoDispensar={dispensador(item)}
        posicao={posicao}
        tipo="blog"
        autor={{ nome: item.autor.nome, avatarUrl: item.autor.avatarUrl }}
        titulo={item.titulo}
        resumo={item.resumo}
        capaUrl={item.capaUrl}
        quando={haQuantoTempo(item.ocorridoEm)}
      />
    );
  }

  return (
    <CartaoDoFeed
      href={enderecoDoItem(item, daqui)}
      aoDispensar={dispensador(item)}
      posicao={posicao}
      tipo="topico"
      comunidade={item.comunidade.nome}
      titulo={item.nome}
      quando={haQuantoTempo(item.ocorridoEm)}
      fragmento={
        item.ultima
          ? {
              texto: item.ultima.texto,
              autorNome: item.ultima.autorNome,
              autorHandle: item.ultima.autorHandle,
              avatarUrl: item.ultima.autorAvatarUrl,
              /*
                A etiqueta só aparece quando **não há texto**. Com texto e
                mídia juntos, a etiqueta disputaria a prévia com o que a
                pessoa escreveu, que é o que faz alguém abrir.
              */
              midia:
                item.ultima.texto.trim() === "" && item.ultima.tipoDaMidia
                  ? item.ultima.tipoDaMidia === "gif"
                    ? "GIF"
                    : "Imagem"
                  : null,
            }
          : null
      }
      rostos={item.rostos.map((r) => ({ nome: r.nome, avatarUrl: r.avatarUrl }))}
      gatilho={gatilhoDoTopico(item)}
      novas={item.novas}
      rodape={contagem(item.pessoas, item.contribuicoes)}
    />
  );
}

/** O destaque, quando existe — é ele que vai para o topo. */
function ehDestaque(item: ItemDoFeedDeDados) {
  return item.tipo === "topico" && item.destaque;
}

/**
 * Um item do feed: o cartão e, no destaque, a linha que o explica.
 *
 * Existe porque o destaque passou a ser desenhado **fora do laço**, no topo,
 * e a linha explicativa tem de ir com ele. Duas cópias do par cartão+linha
 * divergiriam na primeira correção feita só de um lado.
 */
function ItemDoFeed({
  item,
  daqui,
  posicao,
}: {
  item: ItemDoFeedDeDados;
  daqui: string;
  posicao: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Cartao item={item} daqui={daqui} posicao={posicao} />
      {ehDestaque(item) ? (
        /*
          A linha explicativa, **fora do cartão**: ela explica o cartão, e
          dentro dele viraria parte da área clicável — quem tocasse na
          explicação abriria o tópico.

          **Sem o × desde 5 de dezembro de 2026**, porque ele passou para
          dentro do cartão, no canto, como nos outros três tipos. A frase
          ficou, e é ela que diz de onde o cartão veio e por quanto tempo
          ele fica — sem ela, um cartão escuro no topo não se explica.

          O texto diz "pessoas", não "contribuições". O pedido dizia
          contribuições em dois lugares e a proteção dizia pessoas
          diferentes; a RN09 decide, e ela conta pessoas de propósito,
          para uma pessoa só não inflar o destaque respondendo muitas
          vezes. E diz "4 horas" porque é o que o ciclo virou.
        */
        <p className="text-caption text-inkMuted px-1">
          O tópico com mais pessoas contribuindo nas suas comunidades nas últimas 4 horas.
        </p>
      ) : null}
    </div>
  );
}

export function Feed({
  itens,
  vistoEm,
  daqui,
}: {
  itens: ItemDoFeedDeDados[];
  vistoEm: Date | null;
  /**
   * O endereço do Início, com busca: desde o item 11 o tópico e o encontro
   * abrem **por cima** do feed, e o filtro escolhido sobrevive ao clique.
   */
  daqui: string;
}) {
  /*
   * **O destaque sai da fila e vai para o topo**, e o resto segue
   * cronológico. Separar aqui, e não na consulta, é o que mantém o item
   * sendo um item: a marca de lido, o filtro e o × continuam os mesmos.
   */
  const destaque = itens.find(ehDestaque);
  const demais = itens.filter((i) => !ehDestaque(i));

  /*
   * O divisor separa o que chegou **desde a última visita**. Como o feed vem
   * em ordem decrescente, basta achar o primeiro item mais antigo que a
   * visita — dali para baixo é "mais cedo nesta semana".
   *
   * **Contado sobre `demais`, nunca sobre `itens`.** Com o destaque fora da
   * lista, um índice calculado sobre a lista inteira erraria o divisor em um
   * item — e erraria calado, porque o divisor continuaria aparecendo.
   *
   * Sem visita (primeiro acesso) não há divisor: tudo é novo, e um divisor no
   * topo ou no fim não separa nada.
   */
  const corte = vistoEm ? demais.findIndex((i) => i.ocorridoEm <= vistoEm) : -1;

  /*
   * **O feed é uma região nomeada**, desde 15 de dezembro de 2026.
   *
   * Não é enfeite de acessibilidade: desde que as Recomendações passaram a
   * trazer tópicos e encontros **da rede inteira**, a mesma tela desenha
   * dois conjuntos do mesmo cartão. Um leitor de tela percorria os dois como
   * se fossem uma lista, e quinze jornadas reprovaram de uma vez procurando
   * "o cartão do tópico X" e achando sete — o do feed e os da vitrine.
   *
   * O `gap-3` repete o da `ContentColumn` porque a região vira **um** filho
   * de flex: sem ele os cartões ficariam colados uns nos outros.
   */
  return (
    <section aria-label="Feed do Início" className="flex flex-col gap-3">
      {/*
        O destaque é o cartão escuro, de fundo próprio: ele **não entra na
        alternância**, e por isso não gasta uma posição. A contagem começa
        no primeiro cartão comum, que é onde a alternância se vê.
      */}
      {destaque ? <ItemDoFeed item={destaque} daqui={daqui} posicao={0} /> : null}
      {demais.map((item, i) => (
        <div key={`${item.tipo}-${item.id}`} className="flex flex-col gap-2">
          {i === corte && i > 0 ? (
            <p className="text-caption text-inkMuted flex items-center gap-2 py-1">
              <span aria-hidden="true" className="bg-line h-px flex-1" />
              Mais cedo nesta semana
              <span aria-hidden="true" className="bg-line h-px flex-1" />
            </p>
          ) : null}
          <ItemDoFeed item={item} daqui={daqui} posicao={i} />
        </div>
      ))}
    </section>
  );
}
