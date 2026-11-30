"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import {
  Button,
  CommunityChip,
  ConfirmSheet,
  MenuSuspenso,
  RoundIconButton,
} from "@/design/components";
import { CloseIcon, MoreOptionsIcon, ShareIcon } from "@/design/icons";
import { AlcaDoPainel } from "@/design/components";
import { COOKIE_DA_LARGURA, LARGURA_MINIMA } from "./shared";
import { apagarTopico } from "./actions";
import { Compartilhar, type PessoaParaCompartilhar } from "@/features/convite/compartilhar";

/**
 * O tópico aberto ao lado da lista da comunidade (protótipo v6).
 *
 * **Coluna no fluxo, grudada no topo**, desenhada pela própria página da
 * comunidade quando há `?t=<endereço>` na URL.
 *
 * Antes isto era uma rota interceptada num encaixe paralelo, para o
 * endereço virar `/c/<comunidade>/<topico>`. Funcionava — e atropelava as
 * rotas irmãs: a interceptação casa **qualquer** segmento abaixo de
 * `/c/<comunidade>/`, então clicar em "Criar tópico" mantinha a comunidade
 * na tela com o endereço de `/novo`. Não dá para excluir rotas no nível do
 * sistema de arquivos, e o PO escolheu o endereço com parâmetro.
 *
 * O conteúdo vem de fora, por `children`: quem o monta é o servidor, e é o
 * **mesmo** componente que a página inteira usa. Duas cópias divergiriam na
 * primeira correção feita só de um lado.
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
export function PainelDoTopico({
  nome,
  rotulo,
  parametro = "t",
  apagavel = true,
  compartilhavel = true,
  topicId,
  enderecoCanonico,
  comunidadeSlug,
  nomeDaComunidade,
  larguraInicial,
  podeApagar,
  respostasDeOutros,
  limite,
  paraCompartilhar,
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
  /** A largura guardada no cookie, já dentro dos limites. */
  larguraInicial: number;
  souAutor: boolean;
  podeApagar: boolean;
  respostasDeOutros: number;
  limite: number;
  paraCompartilhar: PessoaParaCompartilhar[];
  children: ReactNode;
}) {
  const router = useRouter();
  const parametros = useSearchParams();
  const [aberto, setAberto] = useState<"nenhum" | "compartilhar" | "menu" | "apagar">("nenhum");
  const [largura, setLargura] = useState(larguraInicial);
  const [pendente, iniciar] = useTransition();
  const painel = useRef<HTMLElement>(null);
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

  /**
   * Fechar tira o parâmetro **deste** painel e deixa o resto como estava.
   *
   * `ordem` e `ate` saem junto porque pertencem à conversa que está fechando:
   * carregá-los para a lista não significa nada, e para a conversa seguinte
   * significaria a escolha errada.
   */
  function fechar() {
    const novos = new URLSearchParams(parametros.toString());
    novos.delete(parametro);
    novos.delete("ordem");
    novos.delete("ate");
    const busca = novos.toString();
    router.push(busca ? `/c/${comunidadeSlug}?${busca}` : `/c/${comunidadeSlug}`);
  }

  // Esc fecha o painel, como fecha as folhas e os menus. Só quando não há
  // nada aberto por cima: senão um Esc fecharia os dois de uma vez.
  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return;
      if (aberto !== "nenhum") return;
      fechar();
    }
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
    // `fechar` é estável o bastante: ela só usa `router` e o slug.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, comunidadeSlug, parametro, parametros]);

  // O foco entra no painel ao abrir: sem isso quem usa teclado continuaria
  // navegando a lista atrás dele, sem sinal de que algo apareceu.
  useEffect(() => {
    painel.current?.focus();
  }, [topicId]);

  /*
   * Enquanto o painel existe, a coluna de resumo da comunidade sai da tela.
   *
   * A marca vai no `<body>` porque quem sabe do painel é ele mesmo, e quem
   * desenha o resumo é a página — que é Server Component. Com os dois na
   * tela, o conteúdo ficava espremido em três faixas estreitas; o
   * protótipo esconde a coluna pelo mesmo motivo.
   */
  useEffect(() => {
    document.body.dataset.painel = "aberto";
    return () => {
      delete document.body.dataset.painel;
    };
  }, []);

  return (
    <aside
      ref={painel}
      tabIndex={-1}
      aria-label={`${rotulo ?? "Tópico"} ${nome}`}
      /*
        A largura é inline porque ela é um número que muda, não um degrau
        da escala — e o teto fica no `max-width`, em `vw`: assim ele já
        vale na primeira pintura, antes de o JavaScript existir.
      */
      style={{ width: `${largura}px`, maxWidth: "50vw" }}
      /*
        `z-20` não é enfeite: a barra de abas da comunidade é `sticky` em
        `z-10`, e sem camada própria o painel pintava **abaixo** dela. O
        menu de três pontos do tópico ficava coberto pelas abas e não
        aceitava clique.

        O defeito é antigo — o painel sempre foi assim —, mas só apareceu
        quando a tela cheia do tópico saiu e o painel virou o único
        caminho até esse menu. Antes havia uma segunda porta, e era ela
        que os testes usavam.
      */
      className="bg-paper border-line sticky top-0 z-20 flex max-h-screen shrink-0 flex-col gap-3 overflow-y-auto border-l p-3"
    >
      <AlcaDoPainel
        largura={largura}
        onLargura={setLargura}
        minimo={LARGURA_MINIMA}
        cookie={COOKIE_DA_LARGURA}
        rotulo={`Largura do ${(rotulo ?? "Tópico").toLowerCase()}`}
      />

      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1">
          <CommunityChip nome={nomeDaComunidade} href={`/c/${comunidadeSlug}`} />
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

        <RoundIconButton label={`Fechar ${(rotulo ?? "Tópico").toLowerCase()}`} onClick={fechar}>
          <CloseIcon decorative className="size-icon" />
        </RoundIconButton>
      </div>

      {children}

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
        onConfirm={() => iniciar(() => apagarTopico(topicId, comunidadeSlug))}
        onCancel={() => setAberto("nenhum")}
      />
    </aside>
  );
}
