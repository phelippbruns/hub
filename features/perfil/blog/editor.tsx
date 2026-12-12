"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { Button, ConfirmSheet, Input, Janela, RoundIconButton } from "@/design/components";
import { CloseIcon, ImageIcon } from "@/design/icons";
import { enderecoDoPost } from "@/lib/rotas";
import { problemaNaImagem } from "@/lib/midia/limites";
import { AvisoDeRascunho, useAvisarDeRascunho, useRegistroDeRascunho } from "@/lib/rascunho";
import { LIMITE_DO_TITULO, MAXIMO_DE_FOTOS, limiteDoCorpo } from "./shared";
import { extensoesDoPost, type DocumentoDoEditor } from "./tiptap";
import { enviarImagemDoPost, salvarPost, type EstadoDoEditor } from "./actions";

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
export type PostParaEditar = {
  id: string;
  titulo: string;
  corpo: unknown;
  /**
   * As fotos que o post já tem, assinadas, na ordem dos nós.
   *
   * Elas entram na faixa como as novas, e é isso que as torna **removíveis
   * e reordenáveis** — era o que faltava, e sem elas salvar um post com foto
   * nem chegava ao banco.
   */
  fotos?: string[];
};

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
  /*
   * **Nenhum texto digitado se perde sem aviso** (critério do PO, 11 de
   * dezembro de 2026). Aqui pesa mais do que no modal do tópico: o que se
   * perde é um post inteiro, e o editor fecha com `Esc` e com clique no
   * véu — dois gestos fáceis de acertar sem querer.
   *
   * O aviso vale para **desistir**, nunca para publicar: salvar também
   * fecha a janela, e perguntar ali seria pedir confirmação para descartar
   * o que acabou de ser gravado. Por isso o formulário tem dois caminhos
   * de saída, `onFechar` e `onSalvo`.
   */
  const rascunho = useRegistroDeRascunho();
  const [perguntando, setPerguntando] = useState(false);

  function tentarFechar() {
    if (rascunho.tem()) {
      setPerguntando(true);
      return;
    }
    onFechar();
  }

  return (
    <Janela titulo={post ? "Editar post" : "Novo post"} aberta={aberto} onFechar={tentarFechar}>
      {/* Montado só quando abre: cada abertura começa limpa, em vez de
          guardar o que foi escrito e desistido na vez anterior. */}
      {aberto ? (
        <AvisoDeRascunho registro={rascunho}>
          <FormularioDePost
            handle={handle}
            base={base}
            post={post}
            onFechar={tentarFechar}
            onSalvo={onFechar}
          />
        </AvisoDeRascunho>
      ) : null}

      <ConfirmSheet
        open={perguntando}
        titulo="Descartar o que você escreveu?"
        descricao="O texto deste post não foi publicado, e sai sem deixar rascunho."
        confirmar="Descartar"
        cancelar="Continuar escrevendo"
        onConfirm={() => {
          setPerguntando(false);
          onFechar();
        }}
        onCancel={() => setPerguntando(false)}
      />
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
  onSalvo = onFechar,
}: {
  handle: string;
  base: string;
  /** Preenchido quando a janela abriu para editar um post publicado. */
  post?: PostParaEditar | null;
  /** Desistir. Quem desenha a janela pode perguntar antes. */
  onFechar: () => void;
  /**
   * Publicou. Fecha **sem** perguntar nada.
   *
   * Por padrão é o mesmo que `onFechar`, para o menu de criar da barra
   * lateral — que desenha a própria `Janela` — continuar funcionando sem
   * saber desta distinção.
   */
  onSalvo?: () => void;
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
  const [arquivos, setArquivos] = useState<FotoEscolhida[]>(() =>
    (post?.fotos ?? []).map((endereco, guardada) => ({ guardada, endereco })),
  );
  const [problemaDasFotos, setProblemaDasFotos] = useState<string | null>(null);

  /** Houve edição no corpo desde que a janela abriu. Ver `onUpdate` abaixo. */
  const [corpoMexido, setCorpoMexido] = useState(false);

  /*
   * O documento que o editor abre, calculado uma vez: ele é também a fonte
   * do contador até alguém editar. Ver `texto`, mais abaixo.
   */
  const [conteudoInicial] = useState(() => semImagens(post?.corpo) ?? DOCUMENTO_VAZIO);
  const textoInicial = textoDoDocumento(conteudoInicial);

  /*
   * **O limite deste post**: 1.000 desde 13 de dezembro de 2026, ou o
   * tamanho que ele já tinha quando abriu. "Vale só para post novo" foi a
   * decisão do PO — post antigo longo continua editável e só não cresce.
   *
   * Calculado do texto **inicial**, e não do atual: do atual, apagar um
   * caractere baixaria o teto junto e a pessoa nunca conseguiria reescrever
   * a frase que acabou de tirar.
   */
  const limite = limiteDoCorpo(textoInicial.length);

  const editor = useEditor({
    extensions: extensoesDoPost,
    /*
      O corpo do post que está sendo editado, ou o documento vazio.

      `post.corpo` vem do servidor como `unknown` — quem desenha valida de
      novo antes de usar, e o Tiptap descarta sozinho o nó que o schema dele
      não conhece. Confiar aqui não abre porta nenhuma: o que vale na hora de
      salvar é o que `documentoEnviadoSchema` aceitar, no servidor.
    */
    /*
      **Sem os nós de imagem**, e isso é o que faz as fotos aparecerem uma
      vez só.

      Desde 10 de dezembro de 2026 as fotos de um post não moram no texto:
      elas são uma faixa no fim, montada no envio. Um post guardado antes ou
      depois disso tem os nós no documento — deixá-los entrar no editor os
      mostraria **dentro** do texto, e a faixa os mostraria de novo embaixo.
      Quem os desenha agora é a faixa, e o envio os devolve ao fim do
      documento na ordem dela.

      Esta é também a correção de um defeito que travava a edição inteira: o
      nó guardado carrega `src`, o editor não declara esse campo, e o
      documento voltava com um nó de imagem sem atributo nenhum — que o Zod
      do servidor recusa. Salvar um post com foto devolvia "Confira o post" e
      não gravava nada.
    */
    content: conteudoInicial,
    /*
      **Alguém mexeu no corpo?** É o sinal de rascunho, e `onUpdate` é o
      único lugar de onde ele pode vir: o conteúdo inicial entra pela opção
      `content`, que **não** dispara este retorno, então ele só acontece
      quando uma pessoa edita. Comparar o texto de agora com o do começo
      exigiria capturar o começo, e o editor nasce um quadro depois da
      primeira renderização — as duas formas de capturar isso (referência
      lida ao desenhar, `setState` dentro de efeito) são justamente as que o
      React 19 proíbe, com razão.
    */
    onUpdate: () => setCorpoMexido(true),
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
          "text-postBody text-ink min-h-postEditor rounded-sm p-3 focus:outline-none",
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
      texto: atual?.getText({ blockSeparator: " " }).trim() ?? "",
    }),
  });

  /*
   * Ir para o post publicado quando o servidor aceitou — e não no clique:
   * fechar antes da resposta esconderia o erro e deixaria a pessoa achando
   * que publicou.
   */
  useEffect(() => {
    if (!estado.salvo) return;
    onSalvo();
    router.push(enderecoDoPost(base, estado.salvo));
  }, [estado.salvo, base, onSalvo, router]);

  /*
   * **Antes de alguém editar, quem diz o texto é o documento que semeou o
   * editor** — depois, o editor.
   *
   * `useEditorState` guarda o resultado do seletor e só o refaz quando chega
   * uma **transação**; o conteúdo inicial entra pela opção `content`, que
   * não é transação nenhuma. Medido em 11 de dezembro de 2026: abrir
   * "Editar post" mostrava o texto do post na tela e "0 de 5.000" embaixo,
   * com o Publicar desligado dizendo "Escreva ao menos um parágrafo" — dava
   * para ler o post e não para corrigir o título dele. Forçar um redesenho
   * quando o editor nasce **não resolve**: o valor cacheado não é refeito
   * por renderização, só por transação. Foi tentado antes desta linha.
   *
   * `corpoMexido` é exatamente a fronteira entre os dois donos, e já existia
   * para o aviso de rascunho.
   */
  const texto = corpoMexido ? (estadoDoEditor?.texto ?? "") : textoInicial;
  const caracteres = texto.length;
  const temTexto = caracteres > 0;

  /*
   * **Há rascunho?** É a comparação com o que estava escrito ao abrir, e
   * não "há texto": editar um post publicado começa com o texto dele na
   * tela, e perguntar ao fechar sem ninguém ter digitado nada seria pedir
   * confirmação para sair de uma leitura.
   *
   * Quem avisa do corpo é `onUpdate`, lá na criação do editor.
   */
  /*
    A faixa conta como rascunho quando **mudou**, não quando tem foto: um
    post que já tinha duas abre com duas, e perguntar "descartar?" ao fechar
    sem ninguém ter mexido em nada seria um alarme falso em toda abertura.
  */
  const fotosIniciais = post?.fotos?.length ?? 0;
  useAvisarDeRascunho(
    "post",
    titulo !== (post?.titulo ?? "") ||
      arquivos.length !== fotosIniciais ||
      arquivos.some((foto, i) => !("guardada" in foto) || foto.guardada !== i) ||
      corpoMexido,
  );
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
        : caracteres > limite
          ? `O texto passa de ${limite.toLocaleString("pt-BR")} caracteres.`
          : /*
              **Foto ainda subindo trava o publicar**, com o motivo. Publicar
              sem o recibo pronto perderia a foto em silêncio, e post se
              edita — mas descobrir depois é retrabalho que ninguém pediu.
            */
            arquivos.some((foto) => "arquivo" in foto && foto.envio === null)
            ? "Espere as fotos terminarem de subir."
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
  function acrescentarImagens(escolhidas: File[]) {
    /*
      **Uma foto ruim não derruba as boas.** Escolher cinco e ter uma acima
      do limite entregava, antes, só o erro — e a pessoa recomeçava a
      seleção inteira. Aqui as boas entram, e a frase nomeia o que ficou de
      fora. Com uma foto por vez isso nem se colocava; com `multiple`, é a
      diferença entre um aviso e um retrabalho.

      O servidor confere tudo de novo. Esta conferência é só para a pessoa
      saber na hora, em vez de depois de enviar.

      **A conta fica fora do atualizador de estado**, e isso não é estilo: a
      função passada a `setArquivos` tem de ser pura, e o React pode chamá-la
      mais de uma vez. Avisar de dentro dela fazia a mensagem não aparecer —
      a jornada mediu, e nada no build, no lint ou no `typecheck` viu.
    */
    const recusadas: string[] = [];
    const boas: File[] = [];

    for (const arquivo of escolhidas) {
      if (problemaNaImagem(arquivo)) recusadas.push(arquivo.name);
      else boas.push(arquivo);
    }

    const vagas = Math.max(MAXIMO_DE_FOTOS - arquivos.length, 0);
    const entram = boas.slice(0, vagas);
    const sobraram = boas.length - entram.length;

    const partes: string[] = [];
    if (recusadas.length === 1) {
      partes.push(`"${recusadas[0]}" não é uma imagem aceita, ou passa do tamanho.`);
    } else if (recusadas.length > 1) {
      partes.push(`${recusadas.length} arquivos não são imagens aceitas, ou passam do tamanho.`);
    }
    if (sobraram > 0) {
      partes.push(`Um post leva no máximo ${MAXIMO_DE_FOTOS} fotos; ${sobraram} ficaram de fora.`);
    }
    setProblemaDasFotos(partes.length > 0 ? partes.join(" ") : null);

    /*
      **O endereço da prévia nasce aqui**, uma vez por arquivo, e não na
      renderização da faixa. Criado no meio do JSX ele virava um blob novo a
      cada passada — a prévia piscava ao reordenar e nenhum era liberado.
      Preso ao arquivo, ele vive o que o arquivo viver.
    */
    const novas = entram.map((arquivo) => ({
      arquivo,
      endereco: URL.createObjectURL(arquivo),
      envio: null,
    }));
    setArquivos((atuais) => [...atuais, ...novas]);

    /*
      **E cada uma sobe agora**, numa requisição só dela. O endereço local
      já desenha a miniatura, então a faixa não espera a rede para aparecer
      — o que espera é o botão de publicar, que diz o motivo.
    */
    novas.forEach((nova) => void subirFoto(nova));
  }

  /** Manda uma foto para o depósito e guarda o recibo dela. */
  async function subirFoto(foto: { arquivo: File; endereco: string }) {
    const dados = new FormData();
    dados.set("imagem", foto.arquivo);

    const resultado = await enviarImagemDoPost({}, dados);
    const recibo = resultado.envio;

    if (!recibo) {
      /*
        Falhou: a miniatura sai e o motivo fica. Mantê-la sem recibo seria
        mostrar uma foto que não vai junto, e a pessoa só descobriria ao
        publicar.
      */
      setProblemaDasFotos(resultado.erro ?? "Não foi possível enviar uma das fotos.");
      setArquivos((atuais) => atuais.filter((atual) => atual.endereco !== foto.endereco));
      URL.revokeObjectURL(foto.endereco);
      return;
    }

    setArquivos((atuais) =>
      atuais.map((atual) =>
        "arquivo" in atual && atual.endereco === foto.endereco
          ? { ...atual, envio: recibo.id }
          : atual,
      ),
    );
  }

  /** Tira uma foto da galeria. */
  function tirarImagem(indice: number) {
    setProblemaDasFotos(null);
    setArquivos((atuais) => {
      const saindo = atuais.at(indice);
      // Só o `blob:` local se libera. O endereço de uma foto guardada é uma
      // URL assinada do depósito, e revogá-la não significa nada.
      if (saindo && "arquivo" in saindo) URL.revokeObjectURL(saindo.endereco);
      return atuais.filter((_, i) => i !== indice);
    });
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
    /*
      Dois tipos de nó, e a numeração dos arquivos é **só dos novos**: o
      formulário leva `imagem0`, `imagem1` na ordem em que eles entram nele,
      e uma foto guardada no meio não pode abrir um buraco nessa contagem.
    */
    let proximoArquivo = 0;
    const nos = arquivos.map((foto) => {
      if ("guardada" in foto) {
        return { type: "image", attrs: { guardada: foto.guardada } };
      }
      const indice = proximoArquivo;
      proximoArquivo += 1;
      /*
        **O recibo, nunca o arquivo nem o caminho.** O nó continua levando o
        índice — a impossibilidade que o blog tem desde que nasceu —, e o
        que mudou é para onde o índice aponta: era o arquivo no formulário,
        agora é o recibo da foto que já subiu.
      */
      dados.set(`envio${indice}`, foto.envio ?? "");
      return { type: "image", attrs: { arquivo: indice } };
    });

    const documento = { ...escrito, content: [...escrito.content, ...nos] };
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
        /*
          **Explica, não exemplifica** (PO, 10 de dezembro de 2026). Era
          "Uma noite no galpão", um título de post pronto: num campo vazio
          isso lê como conteúdo já escrito, e não como instrução.
        */
        placeholder="Dê um nome ao post — é ele que aparece na lista do seu blog"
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

      {/*
        **O contador fica logo abaixo da caixa** (PO, 10 de dezembro de
        2026). Ele morava no rodapé, na mesma linha do botão de imagem e
        **depois** da faixa de fotos: quem escrevia tinha de procurar o
        número do outro lado da janela, com as miniaturas no meio do
        caminho. Contador é sobre o texto, e mora onde o texto termina.
      */}
      <span
        className={`text-caption -mt-2 self-end ${caracteres > limite ? "text-error" : "text-inkMuted"}`}
      >
        {caracteres.toLocaleString("pt-BR")} de {limite.toLocaleString("pt-BR")}
      </span>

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
          multiple
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(evento) => {
            acrescentarImagens([...(evento.target.files ?? [])]);
            // Limpa, senão escolher o mesmo arquivo duas vezes não dispara.
            evento.target.value = "";
          }}
        />

        <RoundIconButton
          label="Inserir imagem"
          disabled={arquivos.length >= MAXIMO_DE_FOTOS}
          disabledHint={`Um post leva no máximo ${MAXIMO_DE_FOTOS} fotos.`}
          onClick={() => arquivoRef.current?.click()}
        >
          <ImageIcon decorative className="size-icon" />
        </RoundIconButton>

        {problemaDasFotos ? (
          <span role="alert" className="text-caption text-error">
            {problemaDasFotos}
          </span>
        ) : null}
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
      titulo: atual.isActive("heading", { level: 2 }),
      subtitulo: atual.isActive("heading", { level: 3 }),
      bulletList: atual.isActive("bulletList"),
      orderedList: atual.isActive("orderedList"),
      blockquote: atual.isActive("blockquote"),
      link: atual.isActive("link"),
    }),
  });

  const botao = (rotulo: string, ativo: boolean, aoClicar: () => void, conteudo: ReactNode) => (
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
      {/*
        O glifo do itálico é um "I" **em itálico** (PO, 10 de dezembro de
        2026): o botão mostra o que faz, como o "B" do negrito já mostrava.
        `italic` e não outra fonte — é a mesma inclinação que o texto vai
        receber.
      */}
      {botao(
        "Itálico",
        ativo.italic,
        () => editor.chain().focus().toggleItalic().run(),
        <span className="italic">I</span>,
      )}
      {/*
        **Dois degraus, e o nível é o que os separa** (PO, 10 de dezembro de
        2026). Título é `h2` e Subtítulo é `h3`; o `h1` é o título do post,
        que é campo e não texto do corpo. `isActive` recebe o nível, senão os
        dois botões acenderiam juntos em qualquer cabeçalho.
      */}
      {botao(
        "Título",
        ativo.titulo,
        () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        "Título",
      )}
      {botao(
        "Subtítulo",
        ativo.subtitulo,
        () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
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
 * Arrastar é o gesto que o PO pediu, e ele é **o único que não serve a todo
 * mundo**: não há arrasto no teclado, e num leitor de tela ele não existe.
 *
 * A primeira versão resolvia isso com dois botões de seta por miniatura, e
 * o PO os derrubou no mesmo dia — "não precisa dessas setas". Ele tem razão
 * sobre o desenho: seis controles para reordenar duas fotos pesavam mais que
 * as fotos. Mas a capacidade não podia sair com eles, então ela mudou de
 * forma: **a miniatura é focável, e as setas do teclado a movem**. É o mesmo
 * padrão que `AjusteDeImagem` já usa para posicionar a foto do perfil, e o
 * `aria-label` de cada miniatura diz as duas formas, porque nenhuma das duas
 * está escrita na tela.
 *
 * `Delete` e `Backspace` tiram a foto, e o × dentro da miniatura faz o mesmo
 * para quem usa o mouse.
 *
 * HTML5 puro, sem biblioteca: são `draggable`, `onDragStart` e `onDrop`
 * sobre um array de cinco itens no máximo. Uma biblioteca de arrasto aqui
 * seria 40 KB no pacote para reordenar uma lista que cabe na tela.
 */
/**
 * O documento do post sem os nós de imagem.
 *
 * Ver a nota em `content`, na criação do editor: as fotos vivem na faixa, e
 * o documento que o editor abre é só o texto.
 */
function semImagens(corpo: unknown): typeof DOCUMENTO_VAZIO | undefined {
  if (!corpo || typeof corpo !== "object") return undefined;

  const limpar = (nos: unknown): unknown[] =>
    Array.isArray(nos)
      ? nos
          .filter(
            (no) => !(no && typeof no === "object" && (no as { type?: unknown }).type === "image"),
          )
          .map((no) => {
            if (!no || typeof no !== "object") return no;
            const registro = no as { content?: unknown };
            if (!registro.content) return no;
            return { ...registro, content: limpar(registro.content) };
          })
      : [];

  const doc = corpo as { type?: unknown; content?: unknown };
  const content = limpar(doc.content);
  if (content.length === 0) return undefined;
  return { ...doc, content } as typeof DOCUMENTO_VAZIO;
}

/**
 * O texto corrido de um documento do editor, como `getText` o devolveria.
 *
 * Existe para o contador do corpo dizer a verdade **antes** da primeira
 * tecla, quando o editor ainda não teve transação nenhuma. Os parágrafos
 * do topo são separados por espaço, como o `blockSeparator` do seletor faz;
 * dentro de uma lista a contagem pode diferir em um caractere por item, e o
 * editor assume o número na primeira tecla. O limite é de 5.000, então a
 * diferença não decide nada — o que decidia era o zero.
 */
function textoDoDocumento(documento: unknown): string {
  const juntar = (no: unknown): string => {
    if (!no || typeof no !== "object") return "";
    const registro = no as { type?: unknown; text?: unknown; content?: unknown };
    if (typeof registro.text === "string") return registro.text;
    if (!Array.isArray(registro.content)) return "";
    const partes = registro.content.map(juntar);
    return registro.type === "doc" ? partes.join(" ") : partes.join("");
  };

  return juntar(documento).trim();
}

/**
 * Uma foto da faixa: ou um arquivo recém-escolhido, ou uma que o post já
 * tinha.
 *
 * As duas levam `endereco`, que é o que a miniatura desenha — num caso um
 * `blob:` local, no outro a URL assinada do depósito. O que as distingue é o
 * que viaja no envio: a nova manda o **arquivo**, a guardada manda o
 * **índice** na lista que o servidor lê do banco. Nenhuma das duas manda
 * caminho, que é a defesa inteira do blog.
 */
/**
 * Uma foto da faixa: a que acabou de ser escolhida, ou uma que o post já
 * tinha.
 *
 * `envio` é o **recibo** da que acabou de subir — nulo enquanto ela sobe.
 * Desde 13 de dezembro de 2026 cada foto vai ao depósito na hora da escolha,
 * numa requisição só dela: dez fotos juntas no envio estouravam o limite de
 * 4,5 MB da plataforma e devolviam 413 sem frase nenhuma na tela. O PO
 * esbarrou nisso com quatro.
 */
type FotoEscolhida =
  | { arquivo: File; endereco: string; envio: string | null }
  | { guardada: number; endereco: string };

function GaleriaDoPost({
  arquivos,
  onMover,
  onTirar,
}: {
  arquivos: FotoEscolhida[];
  onMover: (de: number, para: number) => void;
  onTirar: (indice: number) => void;
}) {
  const [arrastando, setArrastando] = useState<number | null>(null);

  /*
    **A prévia chega pronta.** O endereço é criado uma vez, quando a foto
    entra (`acrescentarImagens`), e não aqui: no meio do JSX ele viraria um
    blob novo a cada passada, e nenhum seria liberado. Preso ao arquivo, ele
    também passa a **identificar** a foto — é por ele que a jornada afirma
    qual delas está na frente depois de reordenar.
  */
  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption text-inkMuted">Arraste para organizar a ordem das fotos.</span>
      <ul className="flex flex-wrap gap-2" aria-label="Fotos do post">
        {arquivos.map(({ endereco }, i) => (
          <li
            key={endereco}
            draggable
            tabIndex={0}
            /*
              O rótulo é a única instrução para quem não vê a faixa: ele diz
              a posição, se é a capa, e as duas teclas. A frase da tela fala
              só do arrasto, que é o que quem usa mouse precisa saber.
            */
            aria-label={`Foto ${i + 1} de ${arquivos.length}${
              i === 0 ? ", a capa" : ""
            }. Use as setas para mudar a ordem, Delete para tirar.`}
            onDragStart={() => setArrastando(i)}
            onDragEnd={() => setArrastando(null)}
            onDragOver={(evento) => evento.preventDefault()}
            onDrop={() => {
              if (arrastando !== null && arrastando !== i) onMover(arrastando, i);
              setArrastando(null);
            }}
            onKeyDown={(evento) => {
              if (evento.key === "ArrowLeft" && i > 0) {
                evento.preventDefault();
                onMover(i, i - 1);
                return;
              }
              if (evento.key === "ArrowRight" && i < arquivos.length - 1) {
                evento.preventDefault();
                onMover(i, i + 1);
                return;
              }
              if (evento.key === "Delete" || evento.key === "Backspace") {
                evento.preventDefault();
                onTirar(i);
              }
            }}
            className="focus-visible:outline-ink relative cursor-grab focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- prévia local de um File, sem endereço que o otimizador alcance. */}
            <img src={endereco} alt="" className="size-postThumb rounded-sm object-cover" />
            {i === 0 ? (
              <span className="bg-sun text-onAccent text-caption rounded-pill absolute top-1 left-1 px-2 font-semibold">
                capa
              </span>
            ) : null}
            {/*
              O × mora **dentro** da miniatura, no canto — o exemplo que o
              PO mandou em 10 de dezembro de 2026.

              **36 px e não 44**: no exemplo dele o × ocupa cerca de um sexto
              da foto, mas ali a foto está grande. A miniatura da faixa tem
              120 px, e o botão padrão cobriria mais de um terço dela. Os 36
              são o menor controle do Hub, e aqui já são quase um terço.

              **Vidro, e não disco branco**: é o que todo controle sobre foto
              usa no Hub, porque a imagem atrás pode ser clara ou escura e um
              disco de cor fixa some numa das duas. O vidro toma o tom do que
              está atrás e aparece nos dois casos.
            */}
            <span className="absolute top-2 right-2">
              <RoundIconButton
                label={`Tirar a foto ${i + 1}`}
                sobreMiniatura
                onClick={() => onTirar(i)}
              >
                <CloseIcon decorative className="size-iconSm" />
              </RoundIconButton>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
