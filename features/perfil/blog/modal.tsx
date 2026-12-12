"use client";

import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, ConfirmSheet, Janela, MenuSuspenso, RoundIconButton } from "@/design/components";
import { MoreOptionsIcon, PinIcon } from "@/design/icons";
import { apagarMeuPost, fixarMeuPost } from "./actions";
import { EditorDePost } from "./editor";

/**
 * O post aberto **no modal**, sobre o perfil.
 *
 * Era um painel à direita, irmão do painel do tópico. Em 11 de dezembro de
 * 2026 o PO trocou os dois pelo modal, "para o Hub ter uma forma de abrir
 * conteúdo" — e com isso a dívida de unificá-los **fecha**: a `Janela` é a
 * mesma, e o que distingue um do outro são as props. A alça, o cookie da
 * largura e a conta de `lib/painel.ts` saíram do Hub.
 *
 * Dos dois defeitos que este corrigia e o do tópico tinha, os dois foram
 * para a `Janela` e valem agora nos três (tópico, encontro e post):
 *
 * 1. **Fechar preserva os outros parâmetros** — só o `?post=` sai. É o
 *    `fechar()` daqui, que sobreviveu à troca por ser o melhor dos dois.
 * 2. **O foco volta para a linha que estava aberta**, pela prop
 *    `devolverFocoPara` da `Janela`, achada pelo `data-post` da lista.
 */
export function ModalDoPost({
  postId,
  slug,
  titulo,
  handle,
  souAutor,
  fixado,
  corpo,
  fotos,
  base,
  children,
}: {
  postId: string;
  slug: string;
  titulo: string;
  /** O @ de quem escreveu: é o caminho de volta ao perfil. */
  handle: string;
  souAutor: boolean;
  fixado: boolean;
  /**
   * O documento do post, para o editor abrir preenchido (RN39).
   *
   * Vem de cima e não de uma busca nova: a tela já carregou o corpo para
   * desenhar o post, e buscar outra vez ao abrir o menu seria pagar duas
   * vezes pela mesma leitura.
   */
  corpo: unknown;
  /**
   * As fotos do post, assinadas, na ordem dos nós — para o editor abrir a
   * faixa preenchida. Vêm da mesma busca que desenha o post.
   */
  fotos: string[];
  /** O endereço desta tela, para o editor voltar ao post depois de salvar. */
  base: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const caminho = usePathname();
  const parametros = useSearchParams();
  const [aberto, setAberto] = useState<"nenhum" | "menu" | "apagar" | "editar">("nenhum");
  /*
   * **O véu sai no clique, não na resposta do servidor.** Fechar é
   * navegação, e o perfil consulta o banco; sem isto a tela ficaria
   * escurecida até a resposta chegar, o que parece travamento. Mesmo
   * motivo do modal do tópico.
   */
  const [fechando, setFechando] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const grupoDoMenu = useRef<HTMLDivElement>(null);

  const idDoMenu = useId();

  /**
   * Fechar tira **só** o `?post=`.
   *
   * Os outros parâmetros são copiados — é a mesma receita de
   * `controles-de-topicos.tsx`, e `usePathname()` não traz a busca, então
   * ela vem de `useSearchParams()`. O modal do tópico navegava para o
   * endereço cru e perdia a busca e os filtros da lista junto; **este
   * `fechar()` é o que sobreviveu da unificação**, e hoje os dois
   * preservam.
   */
  function fechar() {
    const novos = new URLSearchParams(parametros.toString());
    novos.delete("post");
    const consulta = novos.toString();
    setFechando(true);
    router.push(consulta ? `${caminho}?${consulta}` : caminho);
  }

  /*
   * **Os dois efeitos que viviam aqui saíram, e quem os faz é a `Janela`.**
   *
   * O `Esc` era um ouvinte próprio com a guarda `aberto !== "nenhum"`, que
   * cobria o menu e a confirmação deste arquivo e **não** cobria o editor
   * de post — que é outra `Janela`. Hoje quem decide é a pilha de
   * `design/pilha-de-esc.ts`: fecha o de cima, qualquer que ele seja.
   *
   * O foco entrava por `painel.current?.focus()` e voltava num `return` de
   * efeito. A `Janela` faz as duas coisas, e a volta agora é declarada em
   * `devolverFocoPara` — o que importa porque este arquivo **não desmonta**
   * ao trocar de post, então a captura automática de "quem abriu" guardaria
   * a linha do post anterior.
   */

  /*
   * O menu do dono vai no cabeçalho da `Janela`, pelo `acoes` — ao lado do
   * X, na faixa que **não rola**. É onde o balão `absolute` precisa estar:
   * dentro do miolo, a borda do que rola o recortaria pela metade, e nada
   * quebraria.
   */
  const controles = (
    <>
      {souAutor ? (
        <div className="relative inline-block" ref={grupoDoMenu}>
          <RoundIconButton
            label="Mais opções do post"
            nu
            ativo={aberto === "menu"}
            controla={idDoMenu}
            onClick={() => setAberto((a) => (a === "menu" ? "nenhum" : "menu"))}
          >
            <MoreOptionsIcon decorative className="size-icon" />
          </RoundIconButton>

          <div id={idDoMenu}>
            <MenuSuspenso
              titulo="Opções do post"
              aberto={aberto === "menu"}
              onFechar={() => setAberto("nenhum")}
              ancora={grupoDoMenu}
              /*
                **Este abre para a direita, e é o único do Hub que abre.**

                Decisão do PO em 11 de dezembro de 2026: "drop de 3 pontos do
                perfil deve abrir à direita". Aqui o botão fica no meio da
                tela, e o balão alinhado à direita crescia por cima do texto
                do post. Nos outros quatro menus o botão encosta na borda
                direita da janela, e a mesma troca os jogaria para fora — por
                isso a exceção é uma, e está cercada pela varredura.
              */
              lado="direita"
            >
              {/*
                  **Os três itens têm o mesmo peso**, desde 10 de dezembro de
                  2026. "Fixar" era `secondary` (preenchido) e "Apagar" era
                  `danger` (vazado), e o PO relatou isso como "ficou feio
                  apagar post não estar preenchido e fixar no perfil
                  preenchido" — duas formas de botão empilhadas num menu,
                  onde todos os itens fazem a mesma coisa: escolher.

                  Agora só a **cor** distingue o destrutivo. `highlight`
                  continua marcando o estado fixado, que é informação e não
                  hierarquia.
                */}
              <Button
                variant={fixado ? "highlight" : "secondary"}
                size="sm"
                disabled={pendente}
                onClick={() => {
                  setAberto("nenhum");
                  setErro(null);
                  iniciar(async () => {
                    const resultado = await fixarMeuPost(postId, handle, !fixado);
                    // RN39: o quarto fixado volta com a frase, e ela
                    // precisa aparecer — senão o clique não faz nada e
                    // ninguém entende por quê.
                    if (resultado?.erro) setErro(resultado.erro);
                  });
                }}
              >
                <PinIcon decorative className="size-iconSm" />
                {fixado ? "Desafixar" : "Fixar no perfil"}
              </Button>
              {/*
                A frase "Posts fixados aparecem no topo do seu blog. Cabem
                três." saiu em 11 de dezembro de 2026, a pedido do PO. A RN39
                continua inteira: o quarto fixado é recusado, e a recusa volta
                em `resultado.erro` logo acima — que é onde a explicação faz
                falta, e não antes de alguém tentar.
              */}

              {/*
                  **Editar post**, abaixo de Fixar (pedido do PO, 10 de
                  dezembro de 2026). A RN39 sempre disse que post se edita —
                  ao contrário de contribuição, que é fala numa conversa — e
                  `editarPost` já existia na camada de dados. Faltava a porta.

                  A data da lista **não muda** ao editar: ela é a de
                  publicação, e mudá-la faria corrigir uma vírgula subir o
                  post no próprio blog.
                */}
              <Button variant="secondary" size="sm" onClick={() => setAberto("editar")}>
                Editar post
              </Button>

              <Button
                variant="secondary"
                size="sm"
                className="text-error"
                onClick={() => setAberto("apagar")}
              >
                Apagar post
              </Button>
            </MenuSuspenso>
          </div>
        </div>
      ) : null}
    </>
  );

  return (
    <Janela
      aparencia="conteudo"
      titulo={`Post ${titulo}`}
      rotuloDeFechar="Fechar post"
      aberta={!fechando}
      onFechar={fechar}
      /*
       * A linha da lista, e não "quem abriu": trocar de post **não
       * desmonta** este componente, então a captura automática da `Janela`
       * ficaria com a linha do post anterior na mão.
       */
      devolverFocoPara={() => document.querySelector<HTMLElement>(`[data-post="${slug}"]`)}
      acoes={controles}
    >
      <EditorDePost
        aberto={aberto === "editar"}
        onFechar={() => setAberto("nenhum")}
        handle={handle}
        base={base}
        post={{ id: postId, titulo, corpo, fotos }}
      />

      {erro ? (
        <p role="alert" className="text-caption text-error">
          {erro}
        </p>
      ) : null}

      {children}

      <ConfirmSheet
        open={aberto === "apagar"}
        titulo="Apagar post?"
        descricao={`“${titulo}” sai do seu blog, e o endereço dele deixa de abrir. Isso não pode ser desfeito.`}
        confirmar="Apagar"
        pendente={pendente}
        onConfirm={() => iniciar(() => apagarMeuPost(postId, handle))}
        onCancel={() => setAberto("nenhum")}
      />
    </Janela>
  );
}
