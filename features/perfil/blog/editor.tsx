"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { Button, Input, Janela, RoundIconButton } from "@/design/components";
import { ImageIcon } from "@/design/icons";
import { enderecoDoPost } from "@/lib/rotas";
import { LIMITE_DO_CORPO, LIMITE_DO_TITULO } from "./shared";
import { extensoesDoPost, type DocumentoDoEditor } from "./tiptap";
import { salvarPost, type EstadoDoEditor } from "./actions";

/**
 * O editor de post: **texto rico, com Tiptap**.
 *
 * Substituiu o editor de blocos em 15 de novembro de 2026, por pedido do
 * PO. O que a dívida prometia se cumpriu: o formato guardado é o mesmo, o
 * desenho (`documento.tsx`) não mudou uma linha, e nenhum post existente
 * migrou.
 *
 * **O que mudou de verdade, e não estava na dívida:** antes o navegador
 * mandava uma lista de blocos e o servidor montava a árvore, o que tornava
 * **impossível** forjar o endereço de uma imagem. Agora o documento chega
 * pronto. A impossibilidade foi mantida de propósito: o nó de imagem carrega
 * o **índice do arquivo**, nunca um `src`, e quem escreve o `src` continua
 * sendo o depósito. Veja `lib/data/documento-do-post.ts`.
 *
 * **A barra oferece só o que o desenho sabe desenhar** — negrito, itálico,
 * subtítulo, lista, citação e link. O `StarterKit` ofereceria tachado,
 * código e linha divisória; o desenho os ignoraria, e o texto voltaria sem
 * a formatação aplicada. A poda está em `tiptap.ts`.
 */

/** Fora do componente: um literal novo a cada render trocaria as opções. */
const DOCUMENTO_VAZIO = { type: "doc", content: [{ type: "paragraph" }] };

/**
 * O post que está sendo editado, quando há um (RN39: post se edita).
 *
 * Nulo é "post novo". É a mesma janela e o mesmo formulário nos dois casos,
 * porque editar é escrever de novo — uma segunda janela quase igual
 * divergiria na primeira correção feita só de um lado.
 */
export type PostParaEditar = { id: string; titulo: string; corpo: unknown };

export function EditorDePost({
  aberto,
  onFechar,
  handle,
  base,
  post = null,
}: {
  aberto: boolean;
  onFechar: () => void;
  handle: string;
  /** O endereço desta tela, para ir ao post depois de publicar. */
  base: string;
  post?: PostParaEditar | null;
}) {
  return (
    <Janela titulo={post ? "Editar post" : "Novo post"} aberta={aberto} onFechar={onFechar}>
      {/* Montado só quando abre: cada abertura começa limpa, em vez de
          guardar o que foi escrito e desistido na vez anterior. */}
      {aberto ? (
        <FormularioDePost handle={handle} base={base} post={post} onFechar={onFechar} />
      ) : null}
    </Janela>
  );
}

/**
 * O miolo do editor, **sem a `Janela`**.
 *
 * Exportado porque o menu de criar da barra lateral
 * ([app/(app)/criar-menu.tsx]) já desenha a própria `Janela`: aninhar duas
 * prenderia o foco e o `Esc` em duas camadas, e fechar a de cima deixaria a
 * de baixo aberta sobre a página.
 */
export function FormularioDePost({
  handle,
  base,
  post = null,
  onFechar,
}: {
  handle: string;
  base: string;
  /** Preenchido quando a janela abriu para editar um post publicado. */
  post?: PostParaEditar | null;
  onFechar: () => void;
}) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(post?.titulo ?? "");
  const [estado, enviar, enviando] = useActionState<EstadoDoEditor, FormData>(salvarPost, {});
  const arquivoRef = useRef<HTMLInputElement>(null);

  /*
   * Os arquivos escolhidos, na ordem em que entraram.
   *
   * O nó do documento guarda o **índice** nesta lista, e é este índice que
   * viaja no formulário como `imagem0`, `imagem1`. Guardar o `File` dentro
   * do documento não daria certo: o documento é serializado para JSON.
   */
  const [arquivos, setArquivos] = useState<File[]>([]);

  const editor = useEditor({
    extensions: extensoesDoPost,
    /*
      O corpo do post que está sendo editado, ou o documento vazio.

      `post.corpo` vem do servidor como `unknown` — quem desenha valida de
      novo antes de usar, e o Tiptap descarta sozinho o nó que o schema dele
      não conhece. Confiar aqui não abre porta nenhuma: o que vale na hora de
      salvar é o que `documentoEnviadoSchema` aceitar, no servidor.
    */
    content: (post?.corpo as typeof DOCUMENTO_VAZIO | undefined) ?? DOCUMENTO_VAZIO,
    // O Next avisa sobre diferença entre servidor e navegador se o editor
    // tentar desenhar na renderização do servidor.
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          // Sem borda e sem fundo próprios: a moldura é do embrulho, que
          // envolve a barra junto. A altura mínima é o token `postEditor`,
          // que **não existia** até esta rodada — a classe estava escrita e
          // não resolvia para nada, e a caixa ficava na altura do conteúdo.
          "text-body text-ink min-h-postEditor rounded-sm p-3 focus:outline-none",
        "aria-label": "Corpo do post",
      },
    },
  });

  /*
   * **`useEditorState`, e não um `setState` a cada transação.**
   *
   * A primeira versão escutava `transaction` e forçava uma renderização por
   * tecla. Medido em 15 de novembro de 2026: digitar "O que funcionou" num
   * subtítulo guardava **"u"** — o React remontava o `EditorContent` mais
   * rápido do que as teclas chegavam, e o texto se perdia sem erro nenhum.
   * Este hook lê o que a tela precisa e só redesenha quando o valor muda.
   */
  const estadoDoEditor = useEditorState({
    editor,
    selector: ({ editor: atual }) => ({
      caracteres: atual?.getText({ blockSeparator: " " }).trim().length ?? 0,
    }),
  });

  /*
   * Ir para o post publicado quando o servidor aceitou — e não no clique:
   * fechar antes da resposta esconderia o erro e deixaria a pessoa achando
   * que publicou.
   */
  useEffect(() => {
    if (!estado.salvo) return;
    onFechar();
    router.push(enderecoDoPost(base, estado.salvo));
  }, [estado.salvo, base, onFechar, router]);

  const caracteres = estadoDoEditor?.caracteres ?? 0;
  const temTexto = caracteres > 0;
  /*
    A capa deixou de ser campo em 10 de dezembro de 2026: a primeira imagem
    do texto vira a capa, que já era o que a frase embaixo do campo dizia.
    O servidor continua aceitando `capa` no formulário — a action não mudou
    —, só não há mais tela que a envie.
  */

  const oQueFalta =
    titulo.trim().length === 0
      ? "Dê um título ao post."
      : !temTexto
        ? "Escreva ao menos um parágrafo."
        : caracteres > LIMITE_DO_CORPO
          ? `O texto passa de ${LIMITE_DO_CORPO.toLocaleString("pt-BR")} caracteres.`
          : null;

  /**
   * Acrescenta uma imagem **à galeria**, não ao texto.
   *
   * Decisão do PO em 10 de dezembro de 2026: as fotos saem de dentro do
   * texto e viram uma faixa ordenada no fim do post, com a primeira valendo
   * de capa. Dentro do texto a ordem é a das linhas, e "arrastar para
   * reordenar" não teria o que mover.
   *
   * O arquivo só entra na lista; os nós de imagem são montados **na hora de
   * enviar**, no fim do documento e na ordem da faixa. Assim arrastar uma
   * miniatura é mexer num array, e não reescrever o documento do Tiptap.
   */
  function acrescentarImagem(arquivo: File) {
    setArquivos((atuais) => [...atuais, arquivo]);
  }

  /** Tira uma foto da galeria. */
  function tirarImagem(indice: number) {
    setArquivos((atuais) => atuais.filter((_, i) => i !== indice));
  }

  /** Move uma foto um lugar para o lado — é o que a seta e o arrasto fazem. */
  function moverImagem(de: number, para: number) {
    setArquivos((atuais) => {
      if (para < 0 || para >= atuais.length) return atuais;
      const copia = [...atuais];
      const [movida] = copia.splice(de, 1);
      copia.splice(para, 0, movida!);
      return copia;
    });
  }

  /**
   * O que o servidor recebe: o documento **e** os arquivos, separados.
   *
   * O documento não tem `src` nenhum — cada nó de imagem leva o índice do
   * arquivo, e quem escreve o endereço é o depósito. É a mesma promessa do
   * editor de blocos, mantida com o editor novo.
   */
  function aoEnviar(dados: FormData) {
    const escrito = editor?.getJSON() as DocumentoDoEditor | undefined;
    if (!escrito) return;

    /*
      **A galeria é montada aqui**, no fim do documento e na ordem da faixa.

      Cada nó leva o **índice** do arquivo, nunca um endereço: é o que torna
      impossível um `src` forjado chegar ao documento, e quem escreve o
      endereço é o depósito, no servidor. O teste que tenta forjar, em
      `lib/data/documento-do-post.test.ts`, continua valendo inteiro.
    */
    const documento = {
      ...escrito,
      content: [
        ...escrito.content,
        ...arquivos.map((_, i) => ({ type: "image", attrs: { arquivo: i } })),
      ],
    };

    arquivos.forEach((arquivo, i) => dados.set(`imagem${i}`, arquivo));
    dados.set("documento", JSON.stringify(documento));
    dados.set("handle", handle);
    // Com `postId`, a action chama `editarPost` em vez de `criarPost`
    // (RN39). Sem ele, é post novo.
    if (post) dados.set("postId", post.id);
    enviar(dados);
  }

  return (
    <form action={aoEnviar} className="flex flex-col gap-3">
      <Input
        name="titulo"
        label="Título"
        value={titulo}
        onChange={(evento) => setTitulo(evento.target.value)}
        maxLength={LIMITE_DO_TITULO}
        contador
        placeholder="Uma noite no galpão"
        autoFocus
      />

      {/*
        **A barra mora dentro da caixa**, desde 10 de dezembro de 2026. Ela
        ficava acima, solta, e o PO pediu "um design minimalista, fácil de
        usar e funcional, já embutido na caixa de texto".

        A moldura é deste `div`, e não do `EditorContent`: assim a barra e o
        texto dividem a mesma borda, e o campo lê como um objeto só. O
        `focus-within` acende a borda, que é o que um campo de texto faz
        quando recebe o cursor.

        **O campo de capa saiu.** A primeira imagem do texto vira a capa, que
        já era o que a frase embaixo dele dizia — o campo existia para
        escolher outra, e ninguém escolhia.
      */}
      <div className="hub-editor border-line focus-within:border-ink flex flex-col rounded-sm border transition-colors">
        {editor ? <BarraDeFormato editor={editor} /> : null}
        <EditorContent editor={editor} />
      </div>

      {arquivos.length > 0 ? (
        <GaleriaDoPost arquivos={arquivos} onMover={moverImagem} onTirar={tirarImagem} />
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {/*
          `sr-only` com `aria-hidden` e `tabIndex={-1}`, nunca `hidden`: o
          seletor do foco preso da `Janela` casa `input:not([disabled])`, e
          um input de `display:none` entra na lista sem poder receber foco.
        */}
        <input
          ref={arquivoRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(evento) => {
            const escolhido = evento.target.files?.[0];
            if (escolhido) acrescentarImagem(escolhido);
            // Limpa, senão escolher o mesmo arquivo duas vezes não dispara.
            evento.target.value = "";
          }}
        />

        <RoundIconButton label="Inserir imagem" onClick={() => arquivoRef.current?.click()}>
          <ImageIcon decorative className="size-icon" />
        </RoundIconButton>

        <span
          className={`text-caption ml-auto ${caracteres > LIMITE_DO_CORPO ? "text-error" : "text-inkMuted"}`}
        >
          {caracteres.toLocaleString("pt-BR")} de {LIMITE_DO_CORPO.toLocaleString("pt-BR")}
        </span>
      </div>

      {estado.erro ? (
        <p role="alert" className="text-caption text-error">
          {estado.erro}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" type="button" onClick={onFechar}>
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={oQueFalta !== null || enviando}
          disabledHint={oQueFalta ?? undefined}
        >
          {enviando ? "Publicando…" : "Publicar"}
        </Button>
      </div>
    </form>
  );
}

/*
  Minimalista: o botão desligado não tem fundo nenhum, e só acende ao passar
  o mouse. Sete pílulas cinza empilhadas dentro do campo eram mais desenho do
  que o texto que elas formatam.

  Os dois moram no módulo, e não dentro da barra, porque o botão de Link é um
  componente à parte — ele nasceu com `bg-surfacePage text-ink` no estado
  desligado e **parecia aceso o tempo todo**, sozinho entre seis irmãos sem
  fundo. Medido: #F1EEFF contra o branco do campo dá 1,14:1, o bastante para
  ler como pílula e pouco para ler como cor.
*/
const BOTAO_LIGADO = "bg-fillPrimary text-onPrimary";
const BOTAO_DESLIGADO = "text-inkMuted hover:bg-realce hover:text-ink";

/**
 * A barra de formatação.
 *
 * **Só o que o desenho sabe desenhar.** Cada botão daqui tem um caso no
 * `switch` de `documento.tsx`; um botão a mais aqui faria o texto sumir
 * depois de publicado. `design/components/post-formato.test.ts` compara as
 * duas listas e reprova se discordarem.
 */
function BarraDeFormato({ editor }: { editor: Editor }) {
  /*
   * Pelo mesmo motivo do contador: um `setState` por transação para acender
   * os botões remontaria o editor a cada tecla, e o texto se perderia.
   */
  const ativo = useEditorState({
    editor,
    selector: ({ editor: atual }) => ({
      bold: atual.isActive("bold"),
      italic: atual.isActive("italic"),
      heading: atual.isActive("heading"),
      bulletList: atual.isActive("bulletList"),
      orderedList: atual.isActive("orderedList"),
      blockquote: atual.isActive("blockquote"),
      link: atual.isActive("link"),
    }),
  });

  const botao = (rotulo: string, ativo: boolean, aoClicar: () => void, conteudo: string) => (
    <button
      type="button"
      aria-label={rotulo}
      aria-pressed={ativo}
      onClick={aoClicar}
      className={`rounded-sm px-2 py-1 ${ativo ? BOTAO_LIGADO : BOTAO_DESLIGADO} text-caption cursor-pointer font-bold`}
    >
      {conteudo}
    </button>
  );

  return (
    <div
      role="toolbar"
      aria-label="Formatação do texto"
      className="border-line flex flex-wrap items-center gap-1 border-b px-2 py-1"
    >
      {botao("Negrito", ativo.bold, () => editor.chain().focus().toggleBold().run(), "B")}
      {botao("Itálico", ativo.italic, () => editor.chain().focus().toggleItalic().run(), "I")}
      {botao(
        "Subtítulo",
        ativo.heading,
        () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        "Subtítulo",
      )}
      {botao(
        "Lista com marcadores",
        ativo.bulletList,
        () => editor.chain().focus().toggleBulletList().run(),
        "Lista",
      )}
      {botao(
        "Lista numerada",
        ativo.orderedList,
        () => editor.chain().focus().toggleOrderedList().run(),
        "1. Lista",
      )}
      {botao(
        "Citação",
        ativo.blockquote,
        () => editor.chain().focus().toggleBlockquote().run(),
        "Citação",
      )}
      <BotaoDeLink editor={editor} />
    </div>
  );
}

/**
 * O link, que é o único com endereço a pedir.
 *
 * RN41: o corpo do post é o único texto do Hub que aceita endereços. O
 * servidor confere `http`/`https` de novo — aqui a conferência é para dar
 * a mensagem boa, não para garantir a regra.
 */
function BotaoDeLink({ editor }: { editor: Editor }) {
  const ativo = useEditorState({ editor, selector: ({ editor: e }) => e.isActive("link") });

  function alternar() {
    if (ativo) {
      editor.chain().focus().unsetLink().run();
      return;
    }

    const endereco = window.prompt("Endereço do link (começando com https://)");
    if (!endereco) return;
    if (!/^https?:\/\//i.test(endereco)) {
      window.alert("O link precisa começar com http:// ou https://");
      return;
    }
    editor.chain().focus().setLink({ href: endereco }).run();
  }

  return (
    <button
      type="button"
      aria-label={ativo ? "Tirar o link" : "Inserir link"}
      aria-pressed={ativo}
      onClick={alternar}
      className={`rounded-sm px-2 py-1 ${ativo ? BOTAO_LIGADO : BOTAO_DESLIGADO} text-caption cursor-pointer font-bold`}
    >
      Link
    </button>
  );
}

/**
 * A faixa de fotos do post, abaixo da caixa de texto.
 *
 * **A primeira é a capa**, e o selo diz isso — é como a pessoa descobre a
 * regra sem ler uma frase sobre ela. Era um campo "Foto de capa" até 10 de
 * dezembro de 2026.
 *
 * ## Arrastar, e também não arrastar
 *
 * Arrastar é o gesto que o PO pediu ("alterar a ordem das fotos arrastando
 * para o lado"), e ele é **o único que não serve a todo mundo**: não há
 * arrasto no teclado, e num leitor de tela ele não existe. Por isso cada
 * miniatura leva dois botões de seta, que fazem a mesma coisa e são o
 * caminho de quem tecla — e são eles que a jornada mede, porque é o
 * caminho que dá para medir sem simular ponteiro.
 *
 * HTML5 puro, sem biblioteca: são `draggable`, `onDragStart` e `onDrop`
 * sobre um array de cinco itens no máximo. Uma biblioteca de arrasto aqui
 * seria 40 KB no pacote para reordenar uma lista que cabe na tela.
 */
function GaleriaDoPost({
  arquivos,
  onMover,
  onTirar,
}: {
  arquivos: File[];
  onMover: (de: number, para: number) => void;
  onTirar: (indice: number) => void;
}) {
  const [arrastando, setArrastando] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption text-inkMuted">
        A primeira foto é a capa. Arraste para mudar a ordem.
      </span>
      <ul className="flex flex-wrap gap-2" aria-label="Fotos do post">
        {arquivos.map((arquivo, i) => (
          <li
            key={`${arquivo.name}-${i}`}
            draggable
            onDragStart={() => setArrastando(i)}
            onDragEnd={() => setArrastando(null)}
            onDragOver={(evento) => evento.preventDefault()}
            onDrop={() => {
              if (arrastando !== null && arrastando !== i) onMover(arrastando, i);
              setArrastando(null);
            }}
            className="border-line relative flex cursor-grab flex-col gap-1 rounded-sm border p-1"
          >
            {/*
              `URL.createObjectURL` e não `FileReader`: a prévia é só para
              esta tela, e o navegador já tem os bytes na memória.
            */}
            {/* eslint-disable-next-line @next/next/no-img-element -- prévia local de um File, sem endereço que o otimizador alcance. */}
            <img
              src={URL.createObjectURL(arquivo)}
              alt=""
              className="size-postThumb rounded-sm object-cover"
            />
            {i === 0 ? (
              <span className="bg-sun text-onAccent text-caption rounded-pill absolute top-2 left-2 px-2 font-semibold">
                capa
              </span>
            ) : null}
            <span className="flex items-center justify-between gap-1">
              <Button
                variant="secondary"
                size="sm"
                aria-label={`Mover a foto ${i + 1} para trás`}
                disabled={i === 0}
                disabledHint="Já é a primeira"
                onClick={() => onMover(i, i - 1)}
              >
                ←
              </Button>
              <Button
                variant="secondary"
                size="sm"
                aria-label={`Tirar a foto ${i + 1}`}
                onClick={() => onTirar(i)}
              >
                ×
              </Button>
              <Button
                variant="secondary"
                size="sm"
                aria-label={`Mover a foto ${i + 1} para frente`}
                disabled={i === arquivos.length - 1}
                disabledHint="Já é a última"
                onClick={() => onMover(i, i + 1)}
              >
                →
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
