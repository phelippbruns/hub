import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "./avatar";
import { CommunityChip } from "./community-chip";
import { CalendarIcon, TopicStar } from "../icons";
import { cn } from "../cn";

/**
 * O cartão do feed do Início: um item por objeto, nos três tipos.
 *
 * ## Por que é componente novo, e não o `TopicCard` crescido
 *
 * O `TopicCard` é a lista da comunidade — a tela mais usada do Hub. Ele não
 * tem pastilha de tipo, nem bloco de data, nem foto de post, e as três
 * coisas são exatamente o que distingue um item de feed do outro. Crescer
 * nele seria pôr a lista da comunidade em risco para ganhar três props que
 * ela nunca usa.
 *
 * O que **é** reaproveitado está aqui dentro: `CommunityChip` (a pílula com
 * a marca `#` traçada), `Avatar`, `TopicStar` e `CalendarIcon`.
 *
 * ## Um componente com três formas, e não três componentes
 *
 * Os três dividem a moldura inteira — fundo tingido, pastilha, pílula da
 * comunidade, o "quando" na direita e o rodapé. O que muda é o corpo. Três
 * componentes dividiriam a moldura por herança ou por cópia, e cópia de
 * moldura é a coisa que diverge na primeira correção de espaçamento.
 *
 * ## Nenhuma âncora aqui dentro
 *
 * Quem compõe o feed envolve o cartão num `<Link>`, como a comunidade já faz
 * com o `TopicCard`. Então o `@` é texto, não `HandleLink`, e a pílula da
 * comunidade vem sem `href`: âncora dentro de âncora é HTML inválido, o
 * navegador desfaz do jeito dele, e há teste contando profundidade de `<a>`.
 *
 * ## O fundo alterna por posição, e não diz o tipo
 *
 * Desde 15 de dezembro de 2026, por pedido do PO: "os cards devem ter cores
 * alternadas para facilitar a visualização". `cartaoUm` e `cartaoDois` se
 * revezam conforme a `posicao` que quem compõe a lista passa.
 *
 * Até aqui eram **três** tons, um por tipo. A troca é segura porque o tipo
 * nunca dependeu da cor: já estava escrito aqui que **a pastilha com o ícone
 * é o sinal**, e a medida de 3 de dezembro dizia por quê — contra a página,
 * no claro, os três degraus davam 1,14 → 1,11 → 1,09, diferenças que
 * ninguém distingue. No escuro eles separavam mais (1,10 → 1,20 → 1,32), e é
 * por isso que a alternância usa os **extremos** da escala antiga: é no
 * escuro que ela tem de se ver, e no claro ela é discreta de propósito.
 *
 * **O cartão de destaque não entra na alternância**: ele tem fundo próprio, e
 * o PO escreveu que o visual dele continua o mesmo.
 */

/** O nome de cada tipo, que é o que o leitor de tela recebe. */
const NOMES = {
  topico: "Tópico",
  evento: "Evento",
  blog: "Post",
} as const;

/*
 * O ícone da pastilha — e o **blog não tem**: ali quem identifica é a cara de
 * quem escreveu.
 *
 * Mapa separado do nome de propósito. Os dois moravam juntos, e quando o selo
 * de blog saiu do avatar o `PostIcon` ficou no mapa sem ninguém desenhar: um
 * desenho guardado que nenhuma tela usa, e a próxima pessoa a abrir o arquivo
 * concluindo que a pastilha existe nos três tipos. A união é discriminada,
 * então o TypeScript só deixa indexar este mapa onde o tipo não é blog.
 */
const PASTILHAS = {
  topico: TopicStar,
  evento: CalendarIcon,
} as const;

/**
 * A pastilha que diz o tipo, em lavanda sobre `lavenderSoft` — e **com a cor
 * certa para isso**, que é a parte que custou.
 *
 * A primeira tentativa usou `lavender` sobre `lavenderSoft` e mediu 1,86:1 no
 * claro contra 6,05:1 no escuro: passava no escuro e reprovava no claro, que é
 * a pior forma de errar contraste, porque metade das revisões não vê. A saída
 * foi um disco sólido em `lavender` com `onAccent`, 7:1 nos dois temas.
 *
 * Em 4 de dezembro de 2026 o PO pediu a pastilha clara de volta, e ela voltou
 * com `lavenderStrong`: token novo, 3,8:1 no claro e 6,0:1 no escuro. Ela
 * carrega o tipo do item (RN38 e RN39 convivem no feed), então é conteúdo
 * não-textual e a WCAG 1.4.11 pede 3:1 — o par está publicado na tabela de
 * contraste como `sinal-grafico`, e é lá que ele é cobrado nos dois temas.
 */
function PastilhaDoTipo({ tipo }: { tipo: "topico" | "evento" }) {
  const Icone = PASTILHAS[tipo];

  return (
    <span
      aria-hidden="true"
      className="bg-lavenderSoft text-lavenderStrong size-chipFeed rounded-control grid shrink-0 place-items-center"
    >
      <Icone decorative className="size-iconSm" />
    </span>
  );
}

/*
 * As classes de fundo são **literais**, uma por tom.
 *
 * `bg-cartao${tom}` não existe: o Tailwind lê o código em busca de classes
 * escritas, e uma montada em tempo de execução nunca entra no CSS gerado. O
 * cartão sairia sem fundo nenhum, sem erro em lugar algum.
 */
const FUNDO = ["bg-cartaoUm", "bg-cartaoDois"] as const;

export type Fragmento = {
  texto: string;
  autorNome: string;
  autorHandle: string;
  avatarUrl: string | null;
  /**
   * "GIF" ou "Imagem", quando a contribuição tem mídia.
   *
   * Vem como etiqueta e não como a imagem: o feed é uma lista para percorrer,
   * e baixar a mídia de vinte itens para mostrar vinte miniaturas custaria
   * vinte idas ao depósito. Quando a contribuição **só** tem mídia, a
   * etiqueta é o item inteiro — e é mais honesto do que subir para uma
   * contribuição mais antiga, que quem escreveu já não vê na tela.
   */
  midia?: "GIF" | "Imagem" | null;
};

type Rosto = { nome: string; avatarUrl: string | null };

type Comum = {
  /** "há 8 min", já formatado por quem compõe. */
  quando: string;
  /**
   * A posição do cartão **na lista desenhada**, que é o que alterna a cor.
   *
   * Contada sobre o que a tela mostra, nunca sobre o que o banco devolveu:
   * no Início o destaque sai da fila e vai para o topo, e um índice contado
   * sobre a lista crua daria dois cartões da mesma cor seguidos sem nada
   * quebrar — o mesmo erro que o corte do divisor "Mais cedo nesta semana"
   * já teve.
   *
   * Sem ela o cartão fica no primeiro tom, que é o que a galeria quer.
   */
  posicao?: number;
  /**
   * O endereço do item. Vira um **link esticado**, irmão dos controles.
   *
   * Não é o cartão envolvido num `<Link>`: desde o × de dispensar há um
   * `<button>` aqui dentro, e botão dentro de âncora é HTML inválido — o
   * navegador desfaz do jeito dele. É o mesmo desenho do cartão de encontro
   * da comunidade, e o motivo está escrito lá também.
   *
   * Sem ele o cartão não é clicável, o que só acontece na galeria.
   */
  href?: string;
  /**
   * O × que dispensa o item sem abri-lo (F25).
   *
   * Quem compõe passa o botão pronto, porque dispensar é Server Action e o
   * design system não fala com a camada de dados. Ele **precisa** de
   * `relative`: entre dois elementos posicionados quem vem depois pinta por
   * cima, e sem isso o clique no × abriria o item **em silêncio** — nada
   * quebra, a pessoa só deixa de conseguir dispensar.
   */
  aoDispensar?: ReactNode;
  /** As caras de quem participou, para o rodapé. Decorativas. */
  rostos?: Rosto[];
  /** "Lia e Davi contribuíram", montado por quem compõe. */
  gatilho?: ReactNode;
  /** A linha de números: "7 pessoas · 23 contribuições". */
  rodape?: string;
};

type DoTopico = Comum & {
  tipo: "topico";
  comunidade: string;
  titulo: string;
  fragmento?: Fragmento | null;
  /** Quantas contribuições chegaram desde a sua última visita. */
  novas?: number;
};

type DoEvento = Comum & {
  tipo: "evento";
  comunidade: string;
  titulo: string;
  /** Já formatado: use `blocoDeData` de `lib/tempo`. */
  data: { semana: string; dia: string; mes: string };
  /** "Sábado, 19h · Joinville". */
  linha: string;
  /** A contribuição citada, quando o gatilho foi uma contribuição. */
  citacao?: string | null;
};

type DoBlog = Comum & {
  tipo: "blog";
  autor: { nome: string; avatarUrl: string | null };
  titulo: string;
  resumo: string;
  /** A prévia da foto do post, à direita. */
  capaUrl?: string | null;
};

export type ItemDoFeed = DoTopico | DoEvento | DoBlog;

export function CartaoDoFeed(item: ItemDoFeed) {
  const nome = NOMES[item.tipo];

  return (
    <article
      className={`${FUNDO[(item.posicao ?? 0) % 2]} hover:bg-realce relative flex flex-col gap-2 rounded-md p-3`}
    >
      {/*
        O link esticado vem **primeiro no HTML** e cobre o cartão inteiro.
        Quem precisa continuar clicável — hoje só o × — ganha `relative` e
        pinta por cima dele.
      */}
      {item.href ? (
        <Link href={item.href} className="absolute inset-0 rounded-md" aria-label={item.titulo} />
      ) : null}
      <div className="flex min-w-0 items-center gap-2">
        {item.tipo === "blog" ? (
          /*
            No post, quem identifica é a **cara de quem escreveu**: a pastilha
            de ícone sozinha diria "post" e esconderia a única coisa que faz
            alguém abrir um texto de autor, que é saber de quem ele é.

            O avatar tinha um selo de blog no canto, e ele saiu em 4 de
            dezembro de 2026 — o fundo tingido, a falta da pílula de
            comunidade e o próprio nome do autor no lugar dela já dizem que
            aquilo é post, e o selo era o quarto a dizer a mesma coisa em
            cima da cara de alguém.
          */
          <Avatar
            nome={item.autor.nome}
            url={item.autor.avatarUrl}
            tamanho="sm"
            className="shrink-0"
          />
        ) : (
          <PastilhaDoTipo tipo={item.tipo} />
        )}

        {item.tipo === "blog" ? (
          <span className="text-label text-ink min-w-0 truncate">{item.autor.nome}</span>
        ) : (
          <CommunityChip nome={item.comunidade} compacto />
        )}

        {/*
          O "quando" vai na direita com `ml-auto`, e o leitor de tela recebe
          o nome do tipo aqui — é o único lugar em que ele cabe sem virar
          texto repetido na tela, já que a pastilha é decorativa.

          **Com o × ele sobe para o canto, por margem negativa, e continua no
          fluxo.** Posicionar o grupo em `absolute` o tiraria do fluxo e ele
          passaria por cima da pílula da comunidade — que é clicável e tem o
          nome mais longo da linha. Margem negativa encosta o grupo na quina
          sem soltá-lo da linha, então a pílula continua encolhendo antes de
          as duas se tocarem.
        */}
        <span
          className={cn(
            "text-caption text-inkMuted ml-auto flex shrink-0 items-center gap-1 self-start",
            Boolean(item.aoDispensar) && "-mt-2 -mr-2",
          )}
        >
          <span>
            <span className="sr-only">{nome}, </span>
            {item.quando}
          </span>
          {item.aoDispensar ? <span className="relative grid">{item.aoDispensar}</span> : null}
        </span>
      </div>

      {item.tipo === "topico" ? (
        <>
          <h3 className="text-bodyStrong text-ink wrap-anywhere">{item.titulo}</h3>
          {item.fragmento ? <TrechoDaContribuicao {...item.fragmento} /> : null}
        </>
      ) : null}

      {item.tipo === "evento" ? (
        <>
          <div className="flex items-center gap-3">
            {/*
              Decorativo: a data completa está escrita na linha ao lado, e um
              leitor de tela lendo "SÁB 6 DEZ" soltos não diria data nenhuma.
              É a mesma decisão do cartão de encontro da comunidade.
            */}
            <div
              aria-hidden="true"
              className="bg-surfacePage w-avatarLg flex shrink-0 flex-col items-center justify-center rounded-sm px-2 py-2"
            >
              <span className="text-subtitle text-ink">{item.data.dia}</span>
              <span className="text-caption text-inkMuted">{item.data.mes}</span>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="text-bodyStrong text-ink wrap-anywhere">{item.titulo}</h3>
              <p className="text-caption text-inkMuted wrap-anywhere">{item.linha}</p>
            </div>
          </div>
          {item.citacao ? (
            <p className="bg-surfacePage text-body text-ink rounded-sm px-3 py-2 wrap-anywhere">
              {item.citacao}
            </p>
          ) : null}
        </>
      ) : null}

      {item.tipo === "blog" ? (
        <div className="flex gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h3 className="text-bodyStrong text-ink wrap-anywhere">{item.titulo}</h3>
            <p className="text-caption text-inkMuted line-clamp-2 wrap-anywhere">{item.resumo}</p>
          </div>
          {item.capaUrl ? (
            /*
              `alt` vazio, e não o título do post: ele está escrito ao lado,
              em texto. Repeti-lo faria o leitor de tela anunciar o mesmo
              título duas vezes seguidas.
            */
            // eslint-disable-next-line @next/next/no-img-element -- endereço assinado de validade curta: o otimizador do Next não o alcança.
            <img
              src={item.capaUrl}
              alt=""
              className="size-postThumb shrink-0 rounded-sm object-cover"
            />
          ) : null}
        </div>
      ) : null}

      {item.gatilho || (item.tipo === "topico" && item.novas) ? (
        <div className="flex flex-wrap items-center gap-2">
          {item.rostos && item.rostos.length > 0 ? (
            <span aria-hidden="true" className="flex shrink-0">
              {item.rostos.map((rosto, i) => (
                <Avatar
                  tamanho="sm"
                  key={i}
                  nome={rosto.nome}
                  url={rosto.avatarUrl}
                  className={i > 0 ? "-ml-2" : undefined}
                />
              ))}
            </span>
          ) : null}
          {item.gatilho ? (
            <span className="text-caption text-inkMuted min-w-0 wrap-anywhere">{item.gatilho}</span>
          ) : null}
          {item.tipo === "topico" && item.novas ? (
            <span className="bg-sun text-onAccent text-caption rounded-pill shrink-0 px-2 py-1">
              {item.novas} {item.novas === 1 ? "nova" : "novas"}
            </span>
          ) : null}
        </div>
      ) : null}

      {item.rodape ? <p className="text-caption text-inkMuted">{item.rodape}</p> : null}
    </article>
  );
}

/**
 * O trecho da última contribuição, com a cara e o `@` de quem escreveu.
 *
 * Duas linhas no máximo: é prévia, não conteúdo. E o `@` aqui **não é
 * link** — o cartão inteiro já é um.
 */
function TrechoDaContribuicao({ texto, autorNome, autorHandle, avatarUrl, midia }: Fragmento) {
  return (
    <div className="bg-surfacePage flex min-w-0 items-start gap-2 rounded-sm px-3 py-2">
      <Avatar nome={autorNome} url={avatarUrl} tamanho="sm" className="shrink-0" />
      <p className="text-bodySm text-ink line-clamp-2 min-w-0 wrap-anywhere">
        <span className="font-semibold">@{autorHandle}</span> {texto}
        {midia ? (
          /*
            A etiqueta é texto, e texto pede 4,5:1. `ink` sobre
            `lavenderSoft` dá 13:1 nos dois temas; a lavanda que estava aqui
            dava 1,86 no claro.
          */
          <span className="bg-lavenderSoft text-ink text-caption ml-1 rounded-sm px-2 py-1">
            {midia}
          </span>
        ) : null}
      </p>
    </div>
  );
}
