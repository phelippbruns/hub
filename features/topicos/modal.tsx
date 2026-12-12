"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import {
  Button,
  CommunityChip,
  ConfirmSheet,
  Janela,
  MenuSuspenso,
  RoundIconButton,
} from "@/design/components";
import { MoreOptionsIcon, ShareIcon } from "@/design/icons";
import { AvisoDeRascunho, useRegistroDeRascunho } from "@/lib/rascunho";
import { apagarTopico } from "./actions";
import { Compartilhar, type PessoaParaCompartilhar } from "@/features/convite/compartilhar";

/**
 * O tópico aberto **por cima** da lista da comunidade, num modal.
 *
 * Decisão do PO em 11 de dezembro de 2026. Era um painel lateral desde 6 de
 * novembro, e o encontro voltou para ele em 29 de novembro — esta rodada
 * desfaz as duas, e o motivo está no `vacilos.md`. A `Janela` é a mesma do
 * fluxo de criação, que é o que o PO pediu como referência: "a mesma
 * experiência que o fluxo de criação do Hub já oferece hoje".
 *
 * **Reusar a `Janela` é a decisão, não um detalhe.** Em 29 de novembro eu
 * inventei uma terceira forma de abrir conversa e ele a mandou de volta; a
 * regra que ficou é "quando o pedido diz 'igual a X', a resposta certa é o
 * componente de X". Então `Esc`, clique no véu, foco preso, foco devolvido,
 * rolagem travada e a pilha de diálogos vêm de lá — nada disso é escrito
 * aqui, e nada disso pode divergir da janela de criar tópico.
 *
 * Quem o desenha é a própria página da comunidade, quando há
 * `?t=<endereço>` na URL. **Nenhuma rota mudou** nesta troca: o endereço, o
 * canônico, a aba, a ordem e o `?ate=` são os de antes.
 *
 * Antes do painel isto era uma rota interceptada num encaixe paralelo, para
 * o endereço virar `/c/<comunidade>/<topico>`. Funcionava — e atropelava as
 * rotas irmãs: a interceptação casa **qualquer** segmento abaixo de
 * `/c/<comunidade>/`, então clicar em "Criar tópico" mantinha a comunidade
 * na tela com o endereço de `/novo`. Não dá para excluir rotas no nível do
 * sistema de arquivos, e o PO escolheu o endereço com parâmetro.
 *
 * O conteúdo vem de fora, por `children`: quem o monta é o servidor, e é o
 * **mesmo** componente que a página inteira usa. Duas cópias divergiriam na
 * primeira correção feita só de um lado. Ele continua vindo na **mesma**
 * resposta do servidor — a `Janela` é portal e só aparece depois de a
 * página ganhar vida no navegador, mas o conteúdo dela viaja junto, sem
 * segunda ida à rede.
 *
 * **E ele também é o painel do encontro** (decisão do PO em 29 de novembro de
 * 2026: "deve abrir e se comportar exatamente igual aos tópicos"). Não é um
 * irmão como o painel do post — ali o irmão se justifica porque o conteúdo é
 * outro; aqui é a mesma conversa, com outro cartão no topo. Três props dizem
 * qual dos dois é:
 *
 * - `rotulo`, para quem usa leitor de tela ouvir "Encontro X" e não "Tópico X";
 * - `parametro`, o pedaço da URL que este painel possui — é o que fechar
 *   remove;
 * - `apagavel`, porque **a conversa de um encontro não se apaga**: quem
 *   organiza é o autor dela, e autor apaga tópico (RN08) — sem esta trava, o
 *   encontro perderia a área de comentários por um clique de quem o marcou.
 */
export function ModalDoTopico({
  nome,
  rotulo,
  parametro = "t",
  apagavel = true,
  compartilhavel = true,
  topicId,
  enderecoCanonico,
  comunidadeSlug,
  nomeDaComunidade,
  podeApagar,
  respostasDeOutros,
  limite,
  paraCompartilhar,
  rodape,
  children,
}: {
  nome: string;
  /**
   * O que o leitor de tela anuncia, e o que os botões dizem.
   *
   * "Tópico" para um assunto, "Encontro" para um evento. Vai por fora porque
   * é a única diferença que quem usa teclado ou leitor de tela percebe entre
   * os dois painéis.
   */
  rotulo?: string;
  /**
   * O parâmetro da URL que este painel possui: `t` para o tópico, `evento`
   * para o encontro.
   *
   * **Fechar remove só o dele**, e os dois que pertencem à conversa aberta
   * (`ordem` e `ate`). Antes o fechar montava `/c/<slug>` do zero e apagava a
   * aba junto — fechar um encontro devolvia a lista de tópicos, que não é de
   * onde a pessoa veio. É o mesmo defeito que o painel do post já não tem.
   *
   * `ordem` e `ate` saírem é decisão do PO de 11 de dezembro de 2026: cada
   * conversa começa limpa, e a ordenação escolhida numa não decide pela
   * pessoa na seguinte. O critério "fechar devolve a pessoa ao mesmo lugar"
   * vale para a tela **atrás** do modal, não para dentro da conversa que
   * fechou.
   */
  parametro?: "t" | "evento";
  /** Falso esconde o menu de três pontos inteiro: ver a nota do componente. */
  apagavel?: boolean;
  /**
   * Falso esconde o botão de compartilhar.
   *
   * Existe para um caso só, e estreito: a moderação removeu a conversa de um
   * encontro (RN33). O cartão do encontro continua na tela, mas não há
   * conversa para mandar a ninguém — e um botão que abre uma folha para
   * depois recusar é pior do que botão nenhum.
   */
  compartilhavel?: boolean;
  topicId: string;
  /**
   * O endereço canônico do tópico, só para compartilhar.
   *
   * Continua com o tópico no caminho mesmo depois de a tela cheia sair:
   * é ele que tem a prévia do link e a tela de convite para quem abre
   * sem conta. Quem tem sessão e abre este endereço é trazido para cá.
   */
  enderecoCanonico: string;
  comunidadeSlug: string;
  nomeDaComunidade: string;
  podeApagar: boolean;
  respostasDeOutros: number;
  limite: number;
  paraCompartilhar: PessoaParaCompartilhar[];
  /**
   * A caixa de contribuir, colada no fim do modal.
   *
   * Vai por fora, e não dentro de `children`, porque o `rodape` da `Janela`
   * fica **fora do que rola**: dentro do miolo ela desceria com a conversa,
   * e "sempre acessível no final" deixaria de ser verdade na primeira
   * conversa comprida.
   */
  rodape?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const parametros = useSearchParams();
  const caminho = usePathname();
  const [aberto, setAberto] = useState<"nenhum" | "compartilhar" | "menu" | "apagar" | "descartar">(
    "nenhum",
  );
  /*
   * **O véu sai no clique, não na resposta do servidor.**
   *
   * Fechar é uma ida ao servidor, e a página da comunidade de propósito não
   * tem `loading.tsx` (ela pode dar 404, e o `loading` abriria o fluxo antes
   * do 404). No painel ninguém notava a espera; com véu, meio segundo de
   * tela escurecida depois do clique **parece travamento**. Este estado faz
   * a janela sumir na hora e a navegação seguir atrás.
   */
  const [fechando, setFechando] = useState(false);
  const [pendente, iniciar] = useTransition();
  /*
   * Quem avisa que há texto escrito, e não é esta tela: é o compositor, que
   * vive noutra feature. O registro é lido no momento de fechar — mudar não
   * renderiza nada, senão cada tecla redesenharia a conversa inteira.
   */
  const rascunho = useRegistroDeRascunho();
  /*
   * Um grupo por menu, e cada grupo envolve **o botão e o balão**.
   *
   * É o que faz os três comportamentos do sistema existirem aqui: a
   * `ancora` impede o clique no botão reabrir o menu que ele acabou de
   * fechar, e o `onMouseLeave` no grupo — nunca em cada peça — fecha ao
   * sair, sem disparar no vão entre os dois.
   */
  const grupoDeCompartilhar = useRef<HTMLSpanElement>(null);
  const grupoDoMenu = useRef<HTMLSpanElement>(null);

  const idDoMenu = useId();
  const idDeCompartilhar = useId();

  function abrir(qual: typeof aberto) {
    setAberto((atual) => (atual === qual ? "nenhum" : qual));
  }

  /** Fechar tira o parâmetro **deste** modal e deixa o resto como estava. */
  /**
   * Este mesmo endereço **sem a conversa**: é para onde o fechar devolve, e
   * também para onde o apagar volta.
   *
   * `ordem` e `ate` saem junto porque pertencem à conversa que está
   * fechando: carregá-los para a lista não significa nada, e para a
   * conversa seguinte significaria a escolha errada.
   */
  function semAConversa() {
    const novos = new URLSearchParams(parametros.toString());
    novos.delete(parametro);
    novos.delete("ordem");
    novos.delete("ate");
    const busca = novos.toString();

    return busca ? `${caminho}?${busca}` : caminho;
  }

  function sair() {
    setFechando(true);
    /*
      **Fica onde está.** O caminho era a comunidade, escrito aqui, e desde
      o item 11 o modal abre sobre seis telas: fechar levava quem abriu do
      Início para a comunidade — o contrário do que o PO pediu, e sem nada
      quebrar. `usePathname()` é o caminho de agora.
    */
    router.push(semAConversa());
  }

  /**
   * A única porta de saída, e por isso a única guarda.
   *
   * O X, o `Esc` e o clique no véu passam todos por aqui — é a `Janela` que
   * os encaminha —, então as duas perguntas são feitas uma vez só:
   *
   * 1. **tem menu aberto por cima?** Fecha o menu, não a conversa. Um `Esc`
   *    que fechasse os dois de uma vez derrubaria a tela de quem só queria
   *    desistir do balão. (O `MenuSuspenso` não é `Janela`, então a pilha
   *    de diálogos não o enxerga.)
   * 2. **tem texto escrito?** Pergunta antes de descartar. Contribuição não
   *    se edita (RN14): o que se perde não volta igual.
   */
  function fechar() {
    if (aberto !== "nenhum") {
      setAberto("nenhum");
      return;
    }
    if (rascunho.tem()) {
      setAberto("descartar");
      return;
    }
    sair();
  }

  /*
   * **Os três efeitos daqui saíram, e cada um por um motivo diferente.**
   *
   * O de `Esc` virou da `Janela`, que tem pilha: só o diálogo de cima
   * responde à tecla. O daqui não tinha, e por isso precisava do guarda
   * escrito à mão — que continua existindo, mas agora dentro de `fechar()`,
   * onde vale para os três caminhos e não só para o teclado.
   *
   * O de foco também virou da `Janela`, e ela faz mais: devolve o foco ao
   * sair. Este punha o foco no painel ao abrir e o largava no topo da página
   * ao fechar — era metade da pendência 4.0.1.
   *
   * E o terceiro marcava `document.body.dataset.painel`, para a coluna de
   * resumo da comunidade sair da tela. **Ele não tem mais razão de ser**:
   * ela saía porque o painel *dividia a largura* com a página, e três faixas
   * estreitas não cabiam. Um modal não divide nada — e esconder a coluna
   * faria a página atrás do véu reflowar ao abrir e ao fechar, que é o
   * contrário de "fechar devolve a pessoa ao mesmo lugar". A regra de CSS
   * que lia essa marca saiu de `app/globals.css` junto.
   */

  /**
   * A faixa de controles do cabeçalho: a comunidade, compartilhar e o menu.
   *
   * Ela mora no cabeçalho da `Janela`, que fica **fora do miolo que rola** —
   * e isso não é arrumação. Balão de menu suspenso é `absolute`, e dentro de
   * um `overflow-y-auto` ele é recortado pela borda do que rola: o menu
   * apareceria pela metade, sem nada quebrar e sem teste vermelho.
   *
   * O botão de fechar não está aqui: quem o desenha é a `Janela`, com o
   * rótulo que ela recebe. Dois botões de fechar na mesma faixa é o tipo de
   * coisa que só se vê depois de publicada.
   */
  const controles = (
    <>
      <span className="min-w-0 flex-1">
        <CommunityChip nome={nomeDaComunidade} href={`/c/${comunidadeSlug}`} compacto />
      </span>

      {/*
        `inline-block` junto com `relative`: o balão é `absolute right-0`
        e se pendura na caixa deste `span`, que precisa incluir o botão.
        Aqui ele é item de um `flex`, e isso já o transforma em bloco —
        então a classe é inerte **hoje**. Ela está escrita porque tirar o
        `flex` do pai um dia quebraria o menu calado, como o Chromium 159
        quebrou o da contribuição em 24 de novembro de 2026.
      */}
      {compartilhavel ? (
        <span
          className="relative inline-block"
          ref={grupoDeCompartilhar}
          onMouseLeave={() => setAberto((a) => (a === "compartilhar" ? "nenhum" : a))}
        >
          <RoundIconButton
            label={`Compartilhar ${nome}`}
            ativo={aberto === "compartilhar"}
            controla={idDeCompartilhar}
            onClick={() => abrir("compartilhar")}
          >
            <ShareIcon decorative className="size-icon" />
          </RoundIconButton>

          <span id={idDeCompartilhar}>
            <MenuSuspenso
              titulo={`Compartilhar ${nome}`}
              aberto={aberto === "compartilhar"}
              onFechar={() => setAberto("nenhum")}
              ancora={grupoDeCompartilhar}
            >
              {aberto === "compartilhar" ? (
                <Compartilhar
                  tipo="topico"
                  id={topicId}
                  endereco={enderecoCanonico}
                  pessoas={paraCompartilhar}
                  aoFechar={() => setAberto("nenhum")}
                />
              ) : null}
            </MenuSuspenso>
          </span>
        </span>
      ) : null}

      {/*
        **O menu de três pontos só existe onde há o que escolher.**

        No encontro ele não aparece: a única opção que o painel tem é
        apagar a conversa, e a conversa de um encontro não se apaga — ela é
        a área de comentários dele, e quem organiza é o autor dela. Um menu
        vazio, ou um botão desativado dizendo "Indisponível", faria procurar
        uma opção que não deve existir. Cancelar o encontro é outra coisa, e
        está em `docs/pendencias.md`.
      */}
      {apagavel ? (
        <span
          // `inline-block` pelo mesmo motivo do irmão acima.
          className="relative inline-block"
          /*
            O estado é compartilhado entre os dois menus e a folha de
            apagar, então o handler confere o valor antes de fechar: sem
            isso, tirar o mouse daqui fecharia a confirmação de apagar.
          */
          ref={grupoDoMenu}
          onMouseLeave={() => setAberto((a) => (a === "menu" ? "nenhum" : a))}
        >
          <RoundIconButton
            label="Mais opções"
            ativo={aberto === "menu"}
            controla={idDoMenu}
            onClick={() => abrir("menu")}
          >
            <MoreOptionsIcon decorative className="size-icon" />
          </RoundIconButton>

          <span id={idDoMenu}>
            <MenuSuspenso
              titulo={nome}
              aberto={aberto === "menu"}
              onFechar={() => setAberto("nenhum")}
              ancora={grupoDoMenu}
            >
              {podeApagar ? (
                <Button variant="danger" onClick={() => setAberto("apagar")}>
                  Apagar tópico
                </Button>
              ) : (
                <>
                  {/*
                    Desativado com a razão à vista, e não escondido: sumir
                    com a opção faria procurar onde ela foi parar.
                  */}
                  <Button variant="secondary" disabled disabledHint="Indisponível neste tópico">
                    Apagar tópico · Indisponível
                  </Button>
                  <p className="text-caption text-inkMuted">
                    Tópicos com {limite} contribuições ou mais de outras pessoas não podem ser
                    apagados, para preservar a participação de quem contribuiu. Se houver um
                    problema, denuncie para a moderação.
                  </p>
                </>
              )}
            </MenuSuspenso>
          </span>
        </span>
      ) : null}
    </>
  );

  const alvo = parametros.get(parametro);

  return (
    <Janela
      aparencia="conteudo"
      /*
        O nome que o leitor de tela anuncia é **o mesmo** que o `<aside>`
        dizia: "Tópico X", "Encontro X". Só o papel mudou, de
        `complementary` para `dialog` — e é isso que fez as quarenta e oito
        barreiras das jornadas mudarem de uma linha cada, em vez de de nome.
      */
      titulo={`${rotulo ?? "Tópico"} ${nome}`}
      rotuloDeFechar={`Fechar ${(rotulo ?? "Tópico").toLowerCase()}`}
      aberta={!fechando}
      onFechar={fechar}
      /*
        **Para onde o foco volta, e por que não basta "quem abriu".**

        A `Janela` guarda o elemento que tinha o foco ao abrir, e isso
        resolve quando quem abre é um botão que fica na tela. Aqui quem abre
        é um link que navega: numa carga direta pelo endereço não havia
        ninguém com foco (era o `<body>`), e pulando de um tópico para outro
        a janela **não desmonta** — não há captura nova, e o nó guardado é o
        do tópico anterior.

        Então a lista diz onde cada linha está, e a janela volta para a
        dela. É o mesmo truque que o painel do post já usava, generalizado.
      */
      devolverFocoPara={() =>
        alvo
          ? document.querySelector<HTMLElement>(
              `[data-${parametro === "evento" ? "evento" : "topico"}="${CSS.escape(alvo)}"]`,
            )
          : null
      }
      acoes={controles}
      rodape={<AvisoDeRascunho registro={rascunho}>{rodape}</AvisoDeRascunho>}
    >
      <AvisoDeRascunho registro={rascunho}>{children}</AvisoDeRascunho>

      <ConfirmSheet
        open={aberto === "apagar"}
        titulo="Apagar este tópico?"
        descricao={`Ele tem ${respostasDeOutros} ${
          respostasDeOutros === 1 ? "contribuição" : "contribuições"
        } de outras pessoas, que também ${
          respostasDeOutros === 1 ? "será apagada" : "serão apagadas"
        }. Não dá para desfazer.`}
        confirmar="Apagar tópico"
        pendente={pendente}
        onConfirm={() => iniciar(() => apagarTopico(topicId, comunidadeSlug, semAConversa()))}
        onCancel={() => setAberto("nenhum")}
      />

      {/*
        **Nenhum texto digitado se perde sem aviso** (decisão do PO em 11 de
        dezembro de 2026).

        Uma folha só para os três caminhos de fechar, porque os três passam
        pelo mesmo `fechar()`. "Continuar escrevendo" é o cancelar, e é ele
        que fica em evidência: quem chegou aqui por um `Esc` sem querer quer
        voltar, não confirmar.
      */}
      <ConfirmSheet
        open={aberto === "descartar"}
        titulo="Descartar o que você escreveu?"
        descricao="Contribuição não dá para editar depois de enviada, e também não dá para recuperar o que foi descartado."
        confirmar="Descartar"
        cancelar="Continuar escrevendo"
        onConfirm={sair}
        onCancel={() => setAberto("nenhum")}
      />
    </Janela>
  );
}
