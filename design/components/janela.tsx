"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "../cn";
import { useEscDaPilha } from "../pilha-de-esc";
import { CloseIcon } from "../icons";

/**
 * Janela: um diálogo centrado, sobre um véu que escurece a tela.
 *
 * É o que o protótipo v6 usa para criar enquete, criar evento, moderar,
 * entrar numa comunidade com regras, sair e apagar — tudo que interrompe
 * para pedir uma decisão. Desde 11 de dezembro de 2026 é também a forma
 * de **abrir conteúdo**: tópico, encontro e post, na variante `conteudo`.
 *
 * **Por que ela precisou existir.** A `BottomSheet` do Hub não é
 * sobreposta: ela é desenhada no fluxo da página, com `role="dialog"` e
 * nada mais — sem véu, sem foco preso, sem `Esc`. Abrir empurrava o
 * conteúdo para baixo, e quem navegava por teclado continuava tabulando na
 * página atrás. Para pedir uma decisão, isso não serve.
 *
 * O que ela faz, e a folha não fazia:
 *
 * - **véu** por cima da tela, que diz que o resto está suspenso;
 * - **`Esc` fecha**, que é o que qualquer pessoa tenta primeiro — e fecha
 *   **uma** janela, a de cima, pela pilha acima;
 * - **clique no véu fecha** — no véu, não em qualquer lugar: um clique
 *   errado dentro da janela não pode desfazer o que se estava preenchendo;
 * - **o foco entra** ao abrir e **volta para quem abriu** ao fechar;
 * - **a rolagem da página trava**, senão rolar dentro da janela arrasta a
 *   página atrás junto;
 * - **o foco não escapa** enquanto ela está aberta: Tab no último volta ao
 *   primeiro, e Shift+Tab no primeiro vai ao último.
 */
export function Janela({
  titulo,
  aberta,
  onFechar,
  rotuloDeFechar = "Fechar",
  aparencia = "cartao",
  acoes,
  rodape,
  devolverFocoPara,
  children,
  className,
}: {
  titulo: string;
  aberta: boolean;
  onFechar: () => void;
  /**
   * O nome do botão de fechar, para quem usa leitor de tela.
   *
   * O padrão "Fechar" basta num diálogo que interrompe — há um só, e ele é
   * o assunto. Numa tela que abriga conteúdo há mais de uma coisa fechável
   * na memória de quem navega por voz, e "Fechar tópico" diz qual.
   */
  rotuloDeFechar?: string;
  /**
   * `cartao` é o diálogo branco de sempre, com título à vista.
   *
   * `midia` é a ampliação de imagem e GIF (item 9.5): véu mais escuro,
   * nada de cartão branco em volta, e o título só para o leitor de
   * tela — na ampliação a imagem **é** o conteúdo, e uma moldura branca
   * em volta dela competiria com o que se foi ver.
   *
   * `conteudo` é tópico, encontro e post: o título também é só para o
   * leitor de tela, porque o nome já aparece dentro — no cartão de
   * abertura do tópico, no do encontro, no cabeçalho do post — e um
   * `<h2>` repetindo-o seria o mesmo nome duas vezes na mesma tela. O
   * cabeçalho dela é faixa de controles (`acoes`), e ela é a única que
   * usa `rodape`.
   *
   * São variantes e não componentes novos porque tudo que importa aqui é
   * o que a `Janela` já resolve: `Esc`, clique no véu, foco preso, foco
   * devolvido a quem abriu e rolagem travada. Reescrever isso para uma
   * tela só seria reescrever os erros também.
   */
  aparencia?: "cartao" | "midia" | "conteudo";
  /**
   * Faixa de controles no cabeçalho, à esquerda do X.
   *
   * É onde moram o chip da comunidade, o compartilhar e o menu de três
   * pontos do tópico. Fica **fora** do miolo que rola, de propósito: um
   * balão de menu suspenso dentro de `overflow-y-auto` é recortado pela
   * borda do que rola, e o menu fica pela metade sem nada quebrar.
   */
  acoes?: ReactNode;
  /**
   * Colado embaixo, abaixo do miolo que rola — e nunca empurrado para
   * fora dele.
   *
   * É o compositor de contribuição do tópico: "o espaço para contribuir
   * fica sempre acessível no final", decidido pelo PO em 11 de dezembro
   * de 2026. `shrink-0` é o que garante o "sempre": sem ele, uma conversa
   * comprida o esmagaria até sumir.
   */
  rodape?: ReactNode;
  /**
   * Para onde o foco volta ao fechar, quando não é para quem abriu.
   *
   * A `Janela` guarda o elemento que tinha o foco no momento de abrir, e
   * isso basta quando quem abre é um botão que continua na tela. Não
   * basta quando quem abre é um **link que navega**: a lista re-renderiza
   * e o nó guardado pode não ser mais o mesmo — e, pulando de um tópico
   * para outro, a janela nem desmonta, então não há captura nova e o nó
   * guardado é o do tópico anterior. Numa carga direta pelo endereço não
   * há quem abriu nenhum: o foco estava no `<body>`.
   *
   * Devolve `null` para cair no comportamento normal.
   */
  devolverFocoPara?: () => HTMLElement | null;
  children: ReactNode;
  className?: string;
}) {
  const tituloId = useId();
  /*
   * "Já hidratou?" sem `useState` num efeito, que o lint recusa por
   * disparar renderização em cascata. `useSyncExternalStore` com um
   * `subscribe` que nada faz devolve `false` no servidor e `true` no
   * navegador, que é exatamente a pergunta.
   */
  const montado = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const caixa = useRef<HTMLDivElement>(null);
  const abriuDaqui = useRef<HTMLElement | null>(null);

  /*
   * **Dois refs, e eles são a correção de um defeito que viveu calado.**
   *
   * O efeito de abertura era um só, com dependências `[aberta, onFechar]`
   * — e `onFechar` é função nova a cada renderização do pai. Resultado: o
   * efeito limpava e montava de novo em **toda** renderização, e montar de
   * novo faz duas coisas ruins: regrava `abriuDaqui` com um nó de dentro
   * da própria janela, e **põe o foco no primeiro campo**.
   *
   * Nas janelas de formulário quase não aparecia, porque elas renderizam
   * pouco. Na janela do tópico o pai tem três menus e uma transição:
   * abrir o menu de três pontos tirava o cursor do meio da frase que
   * alguém estava escrevendo. Nenhum teste olhava onde o foco estava.
   *
   * Os dois valores passam a ser lidos por referência, e o efeito de
   * abertura depende só de `aberta`.
   */
  const fecharRef = useRef(onFechar);
  const devolverRef = useRef(devolverFocoPara);
  useEffect(() => {
    fecharRef.current = onFechar;
    devolverRef.current = devolverFocoPara;
  });

  // Abertura: trava a rolagem, põe o foco — e, ao sair, desfaz as duas
  // coisas. Depende **só** de `aberta`.
  useEffect(() => {
    if (!aberta) return;

    abriuDaqui.current = document.activeElement as HTMLElement | null;

    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // O foco entra na janela. No primeiro campo quando há um, senão na
    // própria caixa — nunca fica para trás, na página suspensa.
    (focaveisDentro(caixa.current).at(0) ?? caixa.current)?.focus();

    return () => {
      document.body.style.overflow = rolagem;
      (devolverRef.current?.() ?? abriuDaqui.current)?.focus();
    };
  }, [aberta]);

  /*
   * `Esc` fecha — **uma** coisa por vez, pela pilha compartilhada de
   * `design/pilha-de-esc.ts`. Ela não é da `Janela`: um `MenuSuspenso`
   * aberto dentro de um modal está por cima dele, e sem pilha única um
   * `Esc` fechava o menu **e** o modal. O motivo inteiro está lá.
   */
  useEscDaPilha(aberta, () => fecharRef.current());

  // Tab não escapa da janela enquanto ela está aberta.
  useEffect(() => {
    if (!aberta) return;

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key !== "Tab") return;

      const lista = focaveisDentro(caixa.current);
      if (lista.length === 0) return;

      const primeiro = lista.at(0)!;
      const ultimo = lista.at(-1)!;
      const atual = document.activeElement;

      if (evento.shiftKey && atual === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && atual === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberta]);

  /*
   * **A janela é desenhada no `body`, por portal.**
   *
   * Ela nasceu onde era usada, e isso funcionou enquanto nada entre ela
   * e a raiz criava contexto de empilhamento. Em 7 de novembro de 2026 o
   * `<main>` ganhou `isolate` — para o conteúdo parar de passar por cima
   * da barra lateral — e com isso a janela ficaria presa lá dentro,
   * **embaixo** da barra. Diálogo tem de estar acima de tudo.
   *
   * O portal também a solta de qualquer `overflow: hidden` ou
   * `transform` de quem a renderizou, que é a mesma armadilha com outro
   * nome.
   *
   * `montado` existe porque o servidor não tem `document`. Nas janelas de
   * formulário isso nunca se nota, porque elas abrem por clique. Na do
   * tópico **nota-se**: com `?t=` no endereço, a comunidade pinta primeiro
   * e a janela chega no desenho seguinte. O conteúdo dela vem na mesma
   * resposta do servidor — não há segunda ida à rede —, e `getServerSnapshot`
   * devolvendo `false` é o que mantém servidor e navegador de acordo na
   * primeira comparação.
   */
  if (!aberta || !montado) return null;

  const semMoldura = aparencia === "midia";
  /*
   * **Quem já tem cabeçalho não ganha outro.**
   *
   * Nas duas primeiras variantes o nome do diálogo é um `<h2>` — visível no
   * `cartao`, `sr-only` na `midia`, onde o conteúdo é uma imagem e não tem
   * cabeçalho nenhum. Na `conteudo` o conteúdo **tem**: o tópico desenha o
   * nome dele num `<h1>`, e o post também.
   *
   * Um `<h2>` invisível ali não é inofensivo. Ele entra na lista de
   * cabeçalhos da página, e quem navega por cabeçalho ouve "Tópico primeira
   * festa" e logo depois "primeira festa" — o mesmo nome duas vezes, um
   * deles num nível que não aparece na tela. Então aqui a janela se nomeia
   * por `aria-label` e não desenha cabeçalho algum.
   *
   * Quem mostrou isto foi uma jornada, não uma revisão: `getByRole("heading")`
   * dentro do diálogo passou a achar dois elementos.
   */
  /** Quem desenha pediu uma largura própria? Ver a nota na caixa. */
  const pediuLargura = /\bmax-w-/.test(className ?? "");
  const tituloComoRotulo = aparencia === "conteudo";
  const tituloEscondido = aparencia === "midia";

  const conteudo = (
    <div
      /*
       * O véu é o alvo do clique de fechar. A comparação é com o próprio
       * elemento, e não `contains`: clicar num filho — qualquer coisa
       * dentro da janela — não pode fechar o que se estava preenchendo.
       */
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onFechar();
      }}
      className={cn(
        /*
         * **Quem rola é a caixa, nunca o véu.**
         *
         * Era `overflow-y-auto` aqui e `max-h-screen` na caixa — e
         * `max-h-screen` são 100vh, que ignoram o `p-3` deste véu. A caixa
         * ficava maior que a área da grade, o véu rolava, e **o cabeçalho
         * com o botão de fechar saía da tela**. Com `overflow-hidden` aqui
         * e `max-h-full` lá, a caixa cabe na área que já desconta o
         * respiro, e o único lugar que rola é o miolo dela.
         *
         * **E o véu é `flex`, não `grid`, por medida.** Com `grid
         * place-items-center` a caixa media 640 px numa janela de 420:
         * `max-h-full` é 100% da célula, e célula de altura automática
         * **cresce com o conteúdo** — então os 100% eram 100% de 640, e
         * não limitavam nada. Num `flex` em linha a porcentagem resolve
         * contra a altura do próprio véu, que é definida (`inset-0`), e o
         * `min-height: auto` automático de item de flex cai no eixo
         * principal, que aqui é o horizontal. O `grid` não passou a estar
         * errado nesta rodada: ele sempre esteve, e nada mostrava porque
         * nenhuma janela do Hub era mais alta que a tela.
         *
         * `items-end` no celular é a exceção que o PO autorizou em 11 de
         * dezembro de 2026, e vale **só para este arquivo**: até 640 px a
         * janela vira folha, encostada no rodapé e nas duas bordas. O
         * degrau é `sm:` porque entre 640 e 768 px o Hub ainda não é
         * suportado — a faixa é de ninguém, e assim não inventa
         * breakpoint novo. Uma varredura em `design/breakpoints.test.ts`
         * reprova quem repetir a exceção noutro arquivo.
         */
        "fixed inset-0 z-50 flex items-end justify-center overflow-hidden p-0",
        "sm:items-center sm:p-3",
        semMoldura ? "bg-veu/90" : "bg-veu/55",
      )}
    >
      <div
        ref={caixa}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloComoRotulo ? undefined : tituloId}
        aria-label={tituloComoRotulo ? titulo : undefined}
        className={cn(
          "flex max-h-full min-h-0 flex-col",
          /*
            **A largura padrão só entra quando ninguém pediu outra.**

            Era incondicional, e o `cn()` do Hub **não desempata classes do
            Tailwind** — ele só cola strings. Uma janela que pedisse
            `max-w-authColumn` ficava com as duas no `class`, e quem vencia
            era a que o CSS listasse por último: as oito telas de confirmação
            do Hub saíam com 720 px em vez de 420. O PO viu no diálogo de
            descartar, em 11 de dezembro de 2026: "modal grande demais".

            Trocar o `cn()` por um que desempate traria uma dependência e
            mexeria em todo componente do sistema. Ler a prop aqui resolve o
            caso que existe, e é explícito.
          */
          !pediuLargura && "max-w-contentColumn",
          semMoldura ? "" : "bg-paper w-full rounded-t-lg p-3 sm:rounded-lg",
          className,
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-start justify-between gap-2",
            // Na ampliação o X flutua sobre o véu, no canto da tela.
            semMoldura && "fixed top-3 right-3 z-10",
          )}
        >
          {tituloComoRotulo ? null : (
            <h2
              id={tituloId}
              className={cn("text-subtitle text-ink", tituloEscondido && "sr-only")}
            >
              {titulo}
            </h2>
          )}
          {acoes ? <div className="flex min-w-0 flex-1 items-center gap-2">{acoes}</div> : null}
          <button
            type="button"
            aria-label={rotuloDeFechar}
            onClick={onFechar}
            className={cn(
              "size-btnRound rounded-pill grid shrink-0 cursor-pointer place-items-center",
              semMoldura ? "text-onVeu" : "text-ink",
            )}
          >
            <CloseIcon decorative className="size-icon" />
          </button>
        </div>

        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto",
            /*
              **A `midia` é a única sem respiro**, e por um motivo: ali o X
              flutua sobre o véu, fora da caixa, então não há cabeçalho de
              que se afastar.

              Na `conteudo` não havia, e o cartão escuro do tópico nascia
              colado na pílula da comunidade — o PO apontou em 11 de dezembro
              de 2026: "os espaçamentos não parecem estar corretos,
              componentes muito colados".
            */
            aparencia !== "midia" && "mt-2",
          )}
        >
          {children}
        </div>

        {rodape ? <div className="shrink-0 pt-3">{rodape}</div> : null}
      </div>
    </div>
  );

  return createPortal(conteudo, document.body);
}

/** O que recebe foco dentro da caixa, na ordem em que o Tab os visita. */
function focaveisDentro(caixa: HTMLElement | null): HTMLElement[] {
  return Array.from(
    caixa?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
    ) ?? [],
  );
}
