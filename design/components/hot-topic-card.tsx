import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "./avatar";
import { cn } from "../cn";

/**
 * Cartão do destaque: o tópico em destaque na comunidade (RN09).
 *
 * Fundo `destaque`, texto `onDestaque`, e o Contribuir em sun — a cor do
 * destaque do ciclo. O fundo era `ink` até 4 de dezembro de 2026, quando
 * `destaque` deixou de ser um apelido de preto e virou uma lavanda funda
 * própria: um cartão preto no meio de uma página lavanda lia como buraco.
 *
 * **O rótulo "EM DESTAQUE" mora dentro do cartão**, e não como título de
 * seção acima dele. Era fora, e o PO corrigiu em 31 de outubro: um título de
 * seção promete uma lista, e aqui é um cartão só.
 *
 * Ele dizia "DESTAQUE DO DIA" até 3 de dezembro de 2026, e passou a mentir
 * quando o ciclo virou de 4 em 4 horas (RN09 reescrita): o mesmo cartão
 * troca seis vezes por dia, e nenhuma delas é "o dia". "EM DESTAQUE" é
 * verdade em qualquer hora, e foi a escolha do PO.
 *
 * O modelo visual de 4 de dezembro pedia "DESTAQUE DO DIA" de volta, e o PO
 * recusou no mesmo dia: a legenda que o Início desenha logo abaixo do cartão
 * diz "nas últimas 4 horas", então o rótulo contradiria a própria tela. É o
 * único pedaço daquele modelo que não entrou.
 *
 * E o cartão mostra **o que está sendo dito agora**: a última contribuição,
 * com a cara e o @ de quem escreveu, e um rodapé com as caras de quem
 * participou. Era só título, abertura e dois números — o que diz que há
 * movimento, mas não diz qual, e é o qual que faz alguém entrar.
 *
 * Contadores: pessoas e contribuições. Nunca a estrela (RN15): ela é de
 * uma contribuição, e o destaque do ciclo é do tópico. Nunca contador por
 * contribuição.
 *
 * ## Dois jeitos de ficar clicável, e o motivo de serem dois
 *
 * **Sem `href`**, o cartão não tem âncora nenhuma por dentro: quem o envolve
 * é o `LinkDoTopico` da comunidade, que é componente de cliente e monta o
 * endereço a partir dos parâmetros de busca de agora — o cartão não teria
 * como montá-lo. É o caso da página da comunidade, e é o de sempre.
 *
 * **Com `href`**, ele desenha a âncora esticada por dentro, `absolute
 * inset-0` e **irmã** dos controles, como o `CartaoDoFeed`. É o que permite
 * o × de dispensar morar dentro dele, no Início: âncora envolvendo um
 * `<button>` é HTML inválido, e o navegador desfaz do jeito dele.
 *
 * O × leva `relative`, e sem isso o clique nele **abre o tópico em
 * silêncio** — nada quebra, a pessoa só deixa de conseguir dispensar.
 */
export function HotTopicCard({
  topic,
  comunidade,
  opening,
  people,
  answers,
  autor,
  ultima,
  rostos = [],
  action,
  icone,
  href,
  aoDispensar,
}: {
  topic: string;
  opening: string;
  people: number;
  answers: number;
  /**
   * O **`@`** de quem abriu o tópico, sem o arroba: o rodapé escreve
   * "Criado por @fulano".
   *
   * Era o nome real até 12 de novembro de 2026, e o PO trocou — o @ é como
   * se encontra alguém no Hub, e o nome não é endereço de nada.
   */
  autor?: string;
  /**
   * A última contribuição. Nula no tópico que ainda só tem a abertura — e aí
   * o cartão volta a ser título, abertura e números, que é o que existe.
   */
  ultima?: {
    texto: string;
    autorNome: string;
    autorHandle: string;
    quando: string;
  } | null;
  /** As primeiras caras de quem participou, para o rodapé. */
  rostos?: { nome: string; avatarUrl: string | null }[];
  /**
   * A comunidade de onde o destaque veio, para o cartão do Início.
   *
   * Fica de fora na página da comunidade: lá a informação é redundante e o
   * rótulo ganharia uma repetição do nome que está na capa, dois dedos acima.
   */
  comunidade?: string;
  /** Ação extra à direita do rodapé, como seguir ou compartilhar. */
  action?: ReactNode;
  /**
   * Ícone decorativo antes do rótulo, na cor dele. A estrela cheia, no
   * Início: ali o cartão disputa o olho com os cartões comuns do feed, e o
   * fundo escuro sozinho não diz o que ele é.
   *
   * Na página da comunidade não vem nenhum. O cartão está sozinho no topo,
   * e ali o rótulo já é a única coisa em `sun` na tela.
   */
  icone?: ReactNode;
  /**
   * O endereço do tópico. Vira a **âncora esticada** por dentro do cartão.
   *
   * Só quem precisa de um controle aqui dentro passa: hoje o Início, por
   * causa do ×. A comunidade continua envolvendo o cartão por fora.
   */
  href?: string;
  /**
   * O × que dispensa o item sem abri-lo (RN42), no canto do rótulo.
   *
   * Quem compõe passa o botão pronto, porque dispensar é Server Action e o
   * design system não fala com a camada de dados.
   */
  aoDispensar?: ReactNode;
}) {
  return (
    <article className="hub-destaque bg-destaque text-onDestaque hover:bg-destaqueRealce relative flex flex-col gap-2 rounded-md p-3">
      {/*
        A âncora esticada vem **primeiro no HTML** e cobre o cartão inteiro.
        Quem precisa continuar clicável — hoje só o × — ganha `relative` e
        pinta por cima dela.
      */}
      {href ? (
        <Link href={href} className="absolute inset-0 rounded-md" aria-label={topic} />
      ) : null}
      {/*
        O rótulo em sun, dentro do cartão: é ele que diz o que este cartão é,
        agora que não há título de seção acima.

        **E o nome da comunidade entra aqui, pequeno.** No Início o cartão vem
        de uma comunidade qualquer entre as suas, então sem o nome ele não diz
        de onde veio. Decisão do PO em 30 de novembro de 2026: ele fica em
        `label`, não em `question` — o destaque do cartão é a pergunta, e dois
        textos de 22 px disputariam o olho.

        Na página da comunidade ele não vem: você já está nela.
      */}
      {/*
        **A linha do rótulo só vira linha quando há ×.** Sem ele o rótulo é o
        `<p>` de sempre, e a página da comunidade sai byte a byte igual — um
        embrulho a mais ali não mudaria nada na tela, mas mudaria o snapshot
        da tela mais usada do Hub por uma razão que não é dela.

        Com o ×, ele encosta na quina por margem negativa e **continua no
        fluxo**. Em `absolute` sairia do fluxo e passaria por cima do nome da
        comunidade, que é o texto mais longo da linha — é o mesmo desenho do
        `CartaoDoFeed`, e o motivo está escrito lá também.
      */}
      {aoDispensar ? (
        <div className="flex items-start gap-2">
          <Rotulo icone={icone} comunidade={comunidade} className="min-w-0 flex-1" />
          <span className="relative -mt-1 -mr-1 grid">{aoDispensar}</span>
        </div>
      ) : (
        <Rotulo icone={icone} comunidade={comunidade} />
      )}

      <h3 className="text-question wrap-anywhere">{topic}</h3>
      <p className="text-body wrap-anywhere">{opening}</p>

      {ultima ? (
        /*
         * A última contribuição, recuada e com a cara de quem escreveu.
         * `border-l` em vez de fundo: dentro de um cartão escuro, um
         * segundo fundo escuro não se distingue, e um claro viraria um
         * cartão dentro do cartão.
         */
        <div className="border-sun flex min-w-0 flex-col border-l-2 pl-2">
          {/*
            **Sem a foto de quem escreveu** (pedido do PO, 12 de novembro de
            2026). Ela vinha antes do @, e o cartão já tem os rostos no
            rodapé — duas fotos da mesma pessoa, em dois tamanhos, a dois
            centímetros uma da outra.

            O `@` aqui **não é link**: o cartão inteiro já é o link que abre
            o tópico, e âncora dentro de âncora é HTML inválido.
          */}
          <p className="text-caption">
            @{ultima.autorHandle} · {ultima.quando}
          </p>
          <p className="text-body line-clamp-2 wrap-anywhere">{ultima.texto}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {/* As caras são a textura de "tem gente aqui", não um crachá: o
              nome de cada um não cabe nem interessa, e por isso o bloco é
              decorativo — o texto ao lado carrega a informação. */}
          {rostos.length > 0 ? (
            <span aria-hidden="true" className="flex shrink-0">
              {rostos.map((rosto, i) => (
                /*
                  `tom="claro"` porque estes avatares vivem **dentro do
                  cartão de destaque**. Sem ele o padrão é `avatar`, que no
                  claro vale exatamente `destaque`: quem não tem foto
                  aparecia como iniciais soltas, sem disco, no meio do
                  cartão. É um defeito que já existia no claro e que a
                  camada de papel tornou visível — `avatar` sobre `destaque`
                  é 1,0:1 nos dois temas, e nenhum valor novo conserta isso.

                  Em `sun` com `onAccent` dá 12,3:1, e o amarelo aqui não
                  briga com a regra de um `sun` por tela: é o cartão do
                  ciclo, e o `sun` dele é o do ciclo.
                */
                <Avatar
                  key={i}
                  nome={rosto.nome}
                  url={rosto.avatarUrl}
                  tamanho="sm"
                  tom="claro"
                  className={i > 0 ? "-ml-2" : undefined}
                />
              ))}
            </span>
          ) : null}
          {/*
            "Criado por @fulano" e não "Tópico de Fulano Silva": o @ é como
            se encontra alguém no Hub, e o nome real não é endereço de nada.
            Pedido do PO em 12 de novembro de 2026.
          */}
          <p className="text-caption">
            {people} {people === 1 ? "pessoa" : "pessoas"} · {answers}{" "}
            {answers === 1 ? "contribuição" : "contribuições"}
            {autor ? `. Criado por @${autor}` : ""}
          </p>
        </div>

        {/*
          **O botão "Contribuir" saiu**, e com ele o `href` e o `onAnswer`.

          Até 12 de novembro de 2026 ele era a **única** parte clicável do
          cartão: clicar no título ou na pergunta não fazia nada, e o PO
          relatou isso como "o tópico em destaque não abre em um clique".

          Agora quem abre é o cartão inteiro, envolvido pelo mesmo
          `LinkDoTopico` dos outros — e aí o botão não podia ficar, porque
          âncora dentro de âncora é HTML inválido. Não se perde caminho
          nenhum: abrir o tópico é exatamente onde se contribui.
        */}
        {action ? <span className="flex shrink-0 items-center gap-2">{action}</span> : null}
      </div>
    </article>
  );
}

/**
 * O rótulo "EM DESTAQUE", com o ícone opcional e o nome da comunidade.
 *
 * Extraído porque ele é desenhado em dois lugares — solto, e dentro da linha
 * que carrega o ×. Duas cópias do mesmo rótulo divergiriam na primeira
 * correção feita só de um lado, e a diferença apareceria em uma das duas
 * telas, que é o jeito mais caro de descobrir.
 */
function Rotulo({
  icone,
  comunidade,
  className,
}: {
  icone?: ReactNode;
  comunidade?: string;
  className?: string;
}) {
  return (
    <p className={cn("text-label text-sun", className)}>
      {icone ? (
        <span aria-hidden="true" className="mr-1 inline-flex align-[-0.15em]">
          {icone}
        </span>
      ) : null}
      EM DESTAQUE
      {comunidade ? <span className="text-onDestaqueMuted"> · {comunidade}</span> : null}
    </p>
  );
}
