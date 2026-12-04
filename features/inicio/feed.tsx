import Link from "next/link";
import { CartaoDoFeed, HotTopicCard } from "@/design/components";
import { StarIcon } from "@/design/icons";
import { BotaoDeDispensar } from "./dispensar";
import type { ItemDoFeedDeDados } from "@/lib/data/inicio";
import { enderecoDeConversa, enderecoDoEvento, enderecoDoPost } from "@/lib/rotas";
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
function enderecoDoItem(item: ItemDoFeedDeDados): string {
  if (item.tipo === "evento") return enderecoDoEvento(item.comunidade.slug, item.id);
  if (item.tipo === "post") return enderecoDoPost(item.autor.handle, item.postSlug);
  return enderecoDeConversa(item.comunidade.slug, {
    slug: item.topicoSlug,
    eventoId: item.eventoId,
  });
}

/**
 * **O destaque da janela, no cartão escuro** (RN09).
 *
 * É o `HotTopicCard`, o mesmo da comunidade, e não um cartão de feed com
 * outra cor: o cartão escuro é o que o Hub já usa para dizer "este é o do
 * ciclo", e quem lê a comunidade reconhece a forma. Ele entra **na posição
 * cronológica**, nunca fixo no topo — é a fonte do feed que decide a posição,
 * não a tela.
 *
 * O cartão recebe agora o **fragmento da última contribuição**, que o Início
 * nunca passou: a prop existe no componente desde o protótipo v6 e ficava
 * nula aqui. É o que diz **o que** está sendo falado, e não só que há
 * movimento.
 */
function CartaoDeDestaque({ item }: { item: Extract<ItemDoFeedDeDados, { tipo: "topico" }> }) {
  /*
    **O destaque continua envolvido num `<Link>`**, e não com link esticado.
    O `HotTopicCard` tem teste proibindo `<a>` e `<button>` dentro dele, e com
    razão — ele é desenhado para ser o cartão inteiro clicável. O × fica
    **fora** do cartão, logo abaixo, junto da linha explicativa.
  */
  return (
    <Link href={enderecoDoItem(item)} className="block">
      <HotTopicCard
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
    </Link>
  );
}

function dispensador(item: ItemDoFeedDeDados) {
  const oQue = item.tipo === "post" ? item.titulo : item.tipo === "evento" ? item.nome : item.nome;
  return <BotaoDeDispensar tipo={item.tipo} objetoId={item.id} oQue={oQue} />;
}

function Cartao({ item }: { item: ItemDoFeedDeDados }) {
  if (item.tipo === "topico" && item.destaque) return <CartaoDeDestaque item={item} />;

  if (item.tipo === "evento") {
    return (
      <CartaoDoFeed
        href={enderecoDoItem(item)}
        aoDispensar={dispensador(item)}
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
        href={enderecoDoItem(item)}
        aoDispensar={dispensador(item)}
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
      href={enderecoDoItem(item)}
      aoDispensar={dispensador(item)}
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

export function Feed({ itens, vistoEm }: { itens: ItemDoFeedDeDados[]; vistoEm: Date | null }) {
  /*
   * O divisor separa o que chegou **desde a última visita**. Como o feed vem
   * em ordem decrescente, basta achar o primeiro item mais antigo que a
   * visita — dali para baixo é "mais cedo nesta semana".
   *
   * Sem visita (primeiro acesso) não há divisor: tudo é novo, e um divisor no
   * topo ou no fim não separa nada.
   */
  const corte = vistoEm ? itens.findIndex((i) => i.ocorridoEm <= vistoEm) : -1;

  return (
    <>
      {itens.map((item, i) => (
        <div key={`${item.tipo}-${item.id}`} className="flex flex-col gap-2">
          {i === corte && i > 0 ? (
            <p className="text-caption text-inkMuted flex items-center gap-2 py-1">
              <span aria-hidden="true" className="bg-line h-px flex-1" />
              Mais cedo nesta semana
              <span aria-hidden="true" className="bg-line h-px flex-1" />
            </p>
          ) : null}
          <Cartao item={item} />
          {item.tipo === "topico" && item.destaque ? (
            /*
              A linha explicativa, **fora do link**: ela explica o cartão, e
              dentro dele viraria parte da área clicável — quem tocasse na
              explicação abriria o tópico.

              O texto diz "pessoas", não "contribuições". O pedido dizia
              contribuições em dois lugares e a proteção dizia pessoas
              diferentes; a RN09 decide, e ela conta pessoas de propósito,
              para uma pessoa só não inflar o destaque respondendo muitas
              vezes. E diz "4 horas" porque é o que o ciclo virou.
            */
            <p className="text-caption text-inkMuted flex items-center gap-2 px-1">
              <span className="min-w-0 flex-1">
                O tópico com mais pessoas contribuindo nas suas comunidades nas últimas 4 horas.
              </span>
              {dispensador(item)}
            </p>
          ) : null}
        </div>
      ))}
    </>
  );
}
