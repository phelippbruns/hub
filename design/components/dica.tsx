"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { InfoIcon } from "../icons";
import { cn } from "../cn";

/**
 * A Dica: a explicação de uma função, no lugar em que ela aparece.
 *
 * O Hub tinha oito `title=` nativos fazendo esse papel, e o `title` do
 * navegador é ruim de três formas: ele não é lido por leitor de tela em boa
 * parte dos casos, não aparece no toque de jeito nenhum, e demora um segundo
 * e meio com estilo que não é nosso.
 *
 * ## Uma visível por vez, e é o provedor que garante
 *
 * Existe **um** balão no documento inteiro, desenhado por este provedor. Não é
 * um balão por gatilho com coordenação entre eles: com N balões, "só uma
 * visível" seria uma regra a cumprir, e bastaria um caminho esquecido para
 * duas aparecerem. Com um balão é impossível por construção.
 *
 * ## No topo do `<body>`, e sem portal
 *
 * O balão é `position: fixed`, e precisa de um ancestral que não crie bloco de
 * contenção: `backdrop-filter` cria um, e a barra lateral e a barra de abas da
 * comunidade têm. Desenhado ao lado do gatilho, uma dica num item da barra
 * ficaria recortada dentro dela.
 *
 * Isso se resolve sozinho porque **este provedor mora no layout raiz**: o
 * balão sai como irmão do conteúdo, no topo do `<body>`, sem nenhum ancestral
 * com filtro.
 *
 * A primeira versão usava `createPortal` para `document.body`, e isso
 * **quebrou a hidratação** — erro 418 do React: o portal existe no cliente e
 * não no HTML do servidor. Com a hidratação falhando, o React descarta a
 * árvore e re-renderiza, o que é lento, visível e silencioso: a dica não
 * abria, e o único sinal era uma linha minificada no console. O portal não
 * resolvia nada que a posição no layout raiz já não resolva.
 *
 * ## O que cada caminho de entrada faz (WCAG 1.4.13)
 *
 * | Entrada | Abre | Fecha |
 * | --- | --- | --- |
 * | Mouse parado | 400 ms — ou **na hora**, se outra já estiver aberta | 150 ms depois de sair |
 * | Tab | na hora, no foco visível | Esc, ou ao sair do foco |
 * | Toque longo em botão de ação | 500 ms | tocar fora |
 * | Toque no ícone ⓘ | um toque | outro toque, ou fora |
 *
 * Os 400 ms existem para a dica não piscar enquanto o mouse atravessa a tela;
 * o **zero quando outra está aberta** existe porque, lendo dica por dica, a
 * espera deixa de ser proteção e vira atrito.
 *
 * **O mouse pode entrar no balão sem que ele feche** — é requisito explícito
 * do 1.4.13 ("hoverable"), e é o que permite ler uma dica comprida sem ela
 * desaparecer debaixo do cursor.
 *
 * O toque longo em botão de ação é a única opção possível ali: um toque tem de
 * executar a ação. E é por isso que **a dica nunca guarda informação
 * essencial** — quase ninguém descobre o toque longo. Quando a explicação é
 * necessária, ela vem num ⓘ, que é o caminho do celular.
 */

type Conteudo = { titulo?: string; texto: string; lado: "cima" | "baixo"; info: boolean };

/**
 * **Dois contextos, e a separação não é estilo: é conserto de um defeito.**
 *
 * `Registro` nunca muda de identidade; `Aberta` muda a cada abrir e fechar.
 *
 * Na primeira versão era um contexto só, com as duas coisas juntas — e a dica
 * **abria e se fechava no mesmo instante**. O encadeamento: abrir muda o
 * estado do provedor, o provedor re-renderiza, o objeto do contexto é novo,
 * então o efeito de registro de **toda** dica da tela roda de novo — e a
 * limpeza dele chama `esquecer`, que zera o alvo que acabou de abrir.
 *
 * Levei quatro medidas para achar: o balão existia, os nove gatilhos estavam
 * registrados, o `pointerover` chegava, e `data-visivel` continuava `"nao"`.
 * Nenhum erro em lugar nenhum.
 *
 * A lição é mais larga que a dica: **um contexto que muda de identidade faz o
 * efeito de todo consumidor rodar de novo** — e se a limpeza desse efeito
 * mexe em estado compartilhado, a mudança se desfaz sozinha. O que é estável
 * mora separado do que muda.
 */
type Registro = {
  registrar: (elemento: HTMLElement, conteudo: Conteudo) => void;
  esquecer: (elemento: HTMLElement) => void;
};

const ContextoDeRegistro = createContext<Registro | null>(null);
const ContextoDaAberta = createContext<HTMLElement | null>(null);

/** O id do balão, para o `aria-describedby` dos alvos apontar para ele. */
export const ID_DA_DICA = "hub-dica";

const ATRASO_DO_MOUSE = 400;
const ATRASO_PARA_FECHAR = 150;
const TOQUE_LONGO = 500;
/** Margem mínima entre o balão e a borda da tela. */
const MARGEM = 8;
/** Distância entre o balão e o alvo. */
const FOLGA = 10;

export function DicaProvider({ children }: { children: ReactNode }) {
  const [alvo, setAlvo] = useState<HTMLElement | null>(null);
  /**
   * De onde veio a abertura — e ela decide se rolar fecha.
   *
   * **Dica aberta pelo teclado acompanha o foco, não a rolagem.** Chegar num
   * controle com Tab **rola a tela até ele**, e a primeira versão fechava na
   * rolagem: a dica abria no foco e se fechava um quadro depois, sozinha. Em
   * tela longa, quem navega por teclado nunca via dica nenhuma — e o sintoma
   * era um teste reprovando com "Tab não abriu", quando o que acontecia era
   * abrir e fechar.
   *
   * Com mouse e com toque, rolar é a pessoa indo embora do alvo. Com teclado,
   * a rolagem **é** o alvo chegando.
   */
  const origem = useRef<"mouse" | "teclado" | "toque">("mouse");
  const [conteudo, setConteudo] = useState<Conteudo | null>(null);

  const balao = useRef<HTMLDivElement>(null);
  const registro = useRef(new Map<HTMLElement, Conteudo>());
  const relogios = useRef<{ abrir?: number; fechar?: number; longo?: number }>({});

  const registrar = useCallback((elemento: HTMLElement, novo: Conteudo) => {
    registro.current.set(elemento, novo);
  }, []);

  const esquecer = useCallback((elemento: HTMLElement) => {
    registro.current.delete(elemento);
    setAlvo((atual) => (atual === elemento ? null : atual));
  }, []);

  const limpar = useCallback((qual: keyof typeof relogios.current) => {
    const id = relogios.current[qual];
    if (id !== undefined) window.clearTimeout(id);
    relogios.current[qual] = undefined;
  }, []);

  /**
   * Posiciona o balão: em cima do alvo, ou embaixo se não couber.
   *
   * A medida é feita **depois** de o balão existir com o texto dentro, porque
   * a altura dele depende de quantas linhas o texto deu. Medir antes dá uma
   * altura de balão vazio, e a dica nasce deslocada.
   */
  const posicionar = useCallback((elemento: HTMLElement, pedido: "cima" | "baixo") => {
    const caixa = balao.current;
    if (!caixa) return;

    const r = elemento.getBoundingClientRect();
    const largura = caixa.offsetWidth;
    const altura = caixa.offsetHeight;

    let lado = pedido;
    if (lado === "cima" && r.top - altura - FOLGA < MARGEM) lado = "baixo";
    else if (lado === "baixo" && r.bottom + altura + FOLGA > window.innerHeight - MARGEM)
      lado = "cima";

    const topo = lado === "cima" ? r.top - altura - FOLGA : r.bottom + FOLGA;
    const centro = r.left + r.width / 2;
    /*
      A esquerda é limitada às duas margens: perto da borda da tela, o balão
      para em vez de sair. E é por isso que a seta precisa de posição própria —
      com o balão deslocado, o meio dele deixa de estar sobre o alvo.
    */
    const esquerda = Math.min(
      Math.max(centro - largura / 2, MARGEM),
      window.innerWidth - largura - MARGEM,
    );

    caixa.dataset.lado = lado;
    caixa.style.left = `${Math.round(esquerda)}px`;
    caixa.style.top = `${Math.round(topo)}px`;
    // 14 px das pontas: a seta tem 10 px e o balão tem raio — mais perto que
    // isso ela aparece fora da curva.
    caixa.style.setProperty(
      "--seta-x",
      `${Math.round(Math.min(Math.max(centro - esquerda, 14), largura - 14))}px`,
    );
  }, []);

  const abrir = useCallback(
    (elemento: HTMLElement, de: "mouse" | "teclado" | "toque") => {
      const novo = registro.current.get(elemento);
      if (!novo) return;

      limpar("abrir");
      limpar("fechar");
      origem.current = de;
      setConteudo(novo);
      setAlvo(elemento);
    },
    [limpar],
  );

  const fechar = useCallback(
    (agora: boolean) => {
      limpar("abrir");
      limpar("longo");
      if (agora) {
        limpar("fechar");
        setAlvo(null);
        return;
      }
      limpar("fechar");
      relogios.current.fechar = window.setTimeout(() => setAlvo(null), ATRASO_PARA_FECHAR);
    },
    [limpar],
  );

  /*
   * A entrada em dois passos: primeiro o balão existe com o texto e é
   * posicionado, **depois** ele ganha a marca de visível.
   *
   * Num passo só a transição de opacidade não acontece — o navegador calcula
   * o estado final antes de pintar o inicial, e a dica aparece pronta. É o
   * mesmo motivo do `offsetWidth` forçado no protótipo de referência.
   *
   * `data-visivel` é escrito **no nó**, e não guardado em estado do React.
   * Não é para contornar a regra de hooks: é porque ele é da mesma natureza
   * do `left`, do `top` e do `--seta-x`, que já são escritos aqui. Os quatro
   * dependem de medir o balão depois de ele existir, e nenhum deles tem
   * sentido fora do DOM — em estado, eles seriam um render a mais para
   * produzir exatamente o mesmo nó.
   */
  useEffect(() => {
    const caixa = balao.current;
    if (!caixa) return;

    if (!alvo || !conteudo) {
      caixa.dataset.visivel = "nao";
      return;
    }

    posicionar(alvo, conteudo.lado);
    const quadro = requestAnimationFrame(() => {
      caixa.dataset.visivel = "sim";
    });
    return () => cancelAnimationFrame(quadro);
  }, [alvo, conteudo, posicionar]);

  /*
   * Os ouvintes moram **no documento**, não em cada gatilho.
   *
   * São seis eventos, e por gatilho seriam seis por dica — numa tela com dez
   * dicas, sessenta. Delegados, o alvo é achado por `closest`, que é como o
   * protótipo faz e como o navegador foi feito para ser usado.
   */
  useEffect(() => {
    const alvoDe = (no: EventTarget | null): HTMLElement | null =>
      no instanceof Element ? (no.closest<HTMLElement>("[data-dica]") ?? null) : null;

    const dentroDoBalao = (no: EventTarget | null) =>
      no instanceof Node && (balao.current?.contains(no) ?? false);

    function aoEntrar(evento: PointerEvent) {
      if (evento.pointerType !== "mouse") return;

      // Entrar no próprio balão cancela o fechamento: é o "hoverable" da
      // WCAG 1.4.13, e é o que deixa ler uma dica comprida.
      if (dentroDoBalao(evento.target)) {
        limpar("fechar");
        return;
      }

      const elemento = alvoDe(evento.target);
      if (!elemento) return;

      limpar("fechar");
      if (alvo === elemento) return;

      limpar("abrir");
      // Zero quando outra já está aberta: lendo dica por dica, a espera vira
      // atrito em vez de proteção.
      relogios.current.abrir = window.setTimeout(
        () => abrir(elemento, "mouse"),
        alvo ? 0 : ATRASO_DO_MOUSE,
      );
    }

    function aoSair(evento: PointerEvent) {
      if (evento.pointerType !== "mouse") return;

      const de = alvoDe(evento.target) ?? (dentroDoBalao(evento.target) ? balao.current : null);
      if (!de) return;

      // Sair para dentro do próprio alvo, ou do alvo para o balão, não fecha.
      const para = evento.relatedTarget;
      if (
        para instanceof Node &&
        (de.contains(para) || dentroDoBalao(para) || alvoDe(para) === alvo)
      )
        return;

      limpar("abrir");
      fechar(false);
    }

    function aoFocar(evento: FocusEvent) {
      const elemento = alvoDe(evento.target);
      /*
        Só com `:focus-visible`: o clique num botão também dá foco, e abrir a
        dica aí explicaria algo que a pessoa acabou de fazer.

        **E isso não dá para medir com uma jornada.** Eu escrevi uma — "foco
        por código não abre" — e ela reprovou: medido em 30 de novembro de
        2026, o Chromium faz `elemento.focus()` casar com `:focus-visible`
        numa página sem interação anterior. O critério é uma heurística do
        navegador sobre a *modalidade* da interação, não uma regra estável que
        um teste possa afirmar pelo lado negativo. A jornada saiu em vez de
        virar uma afirmação falsa.

        A condição fica porque é a certa: é o que a WCAG 1.4.13 pressupõe, e é
        o que separa "cheguei aqui" de "estou usando isto".
      */
      if (elemento && elemento.matches(":focus-visible")) abrir(elemento, "teclado");
    }

    function aoDesfocar(evento: FocusEvent) {
      if (alvoDe(evento.target) === alvo) fechar(true);
    }

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === "Escape" && alvo) fechar(true);
    }

    function aoApertar(evento: PointerEvent) {
      const elemento = alvoDe(evento.target);

      if (evento.pointerType === "mouse") {
        // Clicar fora fecha. Clicar no alvo também: a pessoa já agiu.
        if (!elemento && !dentroDoBalao(evento.target)) fechar(true);
        return;
      }

      // O ⓘ abre no toque simples, e isso é tratado no `click`.
      if (elemento?.hasAttribute("data-dica-info")) return;

      limpar("longo");
      if (!elemento) {
        fechar(true);
        return;
      }
      relogios.current.longo = window.setTimeout(() => abrir(elemento, "toque"), TOQUE_LONGO);
    }

    function aoSoltar() {
      limpar("longo");
    }

    function aoClicar(evento: MouseEvent) {
      const elemento = alvoDe(evento.target);
      if (!elemento?.hasAttribute("data-dica-info")) return;

      /*
        `preventDefault` porque o ⓘ costuma viver dentro de um rótulo ou de
        uma linha clicável, e o toque nele não deve disparar o que está em
        volta — ele só explica.
      */
      evento.preventDefault();
      if (alvo === elemento) fechar(true);
      else abrir(elemento, "toque");
    }

    /*
      Rolar e redimensionar **fecham**, em vez de reposicionar.

      Reposicionar a cada quadro de rolagem é trabalho por nada: a dica foi
      aberta sobre um alvo, e se o alvo saiu de onde estava a pessoa já mudou
      de assunto. `capture` porque a rolagem pode acontecer num elemento
      interno — o painel do tópico rola sozinho — e evento de rolagem não
      sobe.
    */
    /*
      **E só o que está aberto.**

      A primeira versão chamava `fechar(true)` direto, que também cancela uma
      abertura **pendente** — e isso quebrou a dica de um jeito que eu não
      tinha previsto: levar o mouse a um alvo fora da tela rola a página até
      ele, a rolagem cancela o relógio de 400 ms, e a dica nunca abre. Na
      prática, nenhuma dica abaixo da primeira dobra funcionava, e o teste
      disso reprovava de forma intermitente — dependia de quanto a página
      precisava rolar.

      Uma abertura pendente não tem nada a perder com a rolagem: a posição é
      calculada quando ela abre, não quando foi agendada.
    */
    const aoRolar = () => {
      /*
        E **não** o que o teclado abriu: chegar num controle com Tab também
        rola, e aí a dica abria no foco e se fechava um quadro depois. Quem
        navega por teclado nunca veria dica em tela longa.
      */
      if (alvo && origem.current !== "teclado") fechar(true);
    };

    document.addEventListener("pointerover", aoEntrar);
    document.addEventListener("pointerout", aoSair);
    document.addEventListener("focusin", aoFocar);
    document.addEventListener("focusout", aoDesfocar);
    document.addEventListener("keydown", aoTeclar);
    document.addEventListener("pointerdown", aoApertar);
    document.addEventListener("pointerup", aoSoltar);
    document.addEventListener("click", aoClicar);
    window.addEventListener("scroll", aoRolar, true);
    window.addEventListener("resize", aoRolar);

    return () => {
      document.removeEventListener("pointerover", aoEntrar);
      document.removeEventListener("pointerout", aoSair);
      document.removeEventListener("focusin", aoFocar);
      document.removeEventListener("focusout", aoDesfocar);
      document.removeEventListener("keydown", aoTeclar);
      document.removeEventListener("pointerdown", aoApertar);
      document.removeEventListener("pointerup", aoSoltar);
      document.removeEventListener("click", aoClicar);
      window.removeEventListener("scroll", aoRolar, true);
      window.removeEventListener("resize", aoRolar);
    };
  }, [abrir, alvo, fechar, limpar]);

  // Nunca muda: `registrar` e `esquecer` são `useCallback` sem dependências.
  const registroEstavel = useMemo<Registro>(() => ({ registrar, esquecer }), [registrar, esquecer]);

  return (
    <ContextoDeRegistro.Provider value={registroEstavel}>
      <ContextoDaAberta.Provider value={alvo}>
        {children}
        <div
          ref={balao}
          id={ID_DA_DICA}
          role="tooltip"
          className="hub-dica"
          data-lado="cima"
          data-visivel="nao"
          hidden={!alvo}
        >
          <p className="hub-dica-titulo">{conteudo?.titulo ?? ""}</p>
          <p className="hub-dica-texto">{conteudo?.texto ?? ""}</p>
          <span className="hub-dica-seta" aria-hidden="true" />
        </div>
      </ContextoDaAberta.Provider>
    </ContextoDeRegistro.Provider>
  );
}

/**
 * Os atributos que transformam um controle em gatilho de dica.
 *
 * Espalhados no próprio controle, e não num `<span>` em volta: um invólucro
 * muda o layout — vira item de flex, ganha caixa de linha — e já derrubou o
 * posicionamento de menu neste projeto. Aqui o alvo da medida é o controle
 * mesmo, que é o que a pessoa vê.
 *
 * ```tsx
 * const dica = useDica({ texto: "Uma por pessoa em cada contribuição." });
 * <button {...dica}>…</button>
 * ```
 */
export function useDica({
  texto,
  titulo,
  lado = "cima",
  info = false,
}: {
  /** Até duas frases curtas. A regra de uso está em `docs/design-system/dicas.md`. */
  texto: string;
  /** Só quando a dica explica uma **regra**, não quando ela nomeia a ação. */
  titulo?: string;
  lado?: "cima" | "baixo";
  /** Marque no ⓘ: ele abre com um toque, em vez de exigir toque longo. */
  info?: boolean;
}) {
  const registro = useContext(ContextoDeRegistro);
  const aberto = useContext(ContextoDaAberta);

  /*
   * O elemento vai para **estado**, posto pelo callback do `ref`.
   *
   * A primeira versão guardava num `useRef` e comparava no render. O lint de
   * hooks reprovou — "cannot access refs during render" —, e está certo: o
   * valor de um ref não é parte do render, então o React não re-renderiza
   * quando ele muda e a comparação pode ler o de antes. Com estado, pôr o
   * elemento **é** o que agenda o render que precisa dele.
   *
   * Chamar `setState` dentro de um callback de `ref` é permitido: ele é
   * disparado pelo React ao anexar o nó, como um evento — não durante o
   * render nem num efeito.
   */
  const [elemento, setElemento] = useState<HTMLElement | null>(null);

  const conteudo = useMemo<Conteudo>(
    () => ({ texto, titulo, lado, info }),
    [texto, titulo, lado, info],
  );

  /*
   * O efeito depende só de coisas estáveis, e é isso que o mantém rodando uma
   * vez por gatilho em vez de uma vez por abertura de dica na tela.
   */
  useEffect(() => {
    if (!registro || !elemento) return;
    registro.registrar(elemento, conteudo);
    return () => registro.esquecer(elemento);
  }, [registro, elemento, conteudo]);

  const aberta = elemento !== null && aberto === elemento;

  return {
    ref: setElemento,
    "data-dica": texto,
    "data-dica-info": info ? "" : undefined,
    /*
      `aria-describedby` só **enquanto aberta**.

      Fixo, o leitor de tela anunciaria a dica em todo foco, e o controle
      passaria a ter duas frases em vez de um nome. A WCAG 1.4.13 pede que o
      conteúdo seja alcançável, não que seja lido sempre.
    */
    "aria-describedby": aberta ? ID_DA_DICA : undefined,
  } as const;
}

/**
 * O ⓘ: o caminho da dica no celular.
 *
 * Existe porque toque longo não é descoberto por quase ninguém. Onde a
 * explicação é **necessária**, ela não pode depender de um gesto que a pessoa
 * não sabe que existe — então ali entra este ícone, que abre com um toque.
 *
 * 22 px de desenho e 44 de alvo: o `after` estende a área sem crescer o
 * ícone, que ao lado de um rótulo de 13 px já é o maior elemento da linha.
 */
export function BotaoDeDica({
  texto,
  titulo,
  oQue,
  lado = "cima",
  className,
}: {
  texto: string;
  titulo?: string;
  /** O que está sendo explicado, para o leitor de tela: "Sobre a estrela". */
  oQue: string;
  lado?: "cima" | "baixo";
  className?: string;
}) {
  const dica = useDica({ texto, titulo, lado, info: true });

  return (
    <button
      type="button"
      aria-label={`Sobre ${oQue}`}
      {...dica}
      className={cn(
        "text-inkMuted hover:text-ink size-icon rounded-pill relative inline-grid shrink-0 cursor-pointer place-items-center align-middle",
        "after:absolute after:-inset-3 after:content-['']",
        className,
      )}
    >
      <InfoIcon decorative className="size-iconSm" />
    </button>
  );
}
