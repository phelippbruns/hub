"use client";

import { useActionState, useEffect, useId, useMemo, useRef, useState } from "react";
import { Avatar, Button, RoundIconButton } from "@/design/components";
import { CloseIcon, GifIcon, ImageIcon, SendIcon } from "@/design/icons";
import { EscolherGif, type GifEscolhido } from "@/design/components";
import { acharLink } from "@/lib/texto/links";
import { useAvisarDeRascunho } from "@/lib/rascunho";
import { MAXIMO_DE_IMAGENS, TAMANHO_MAXIMO_EM_MB, problemaNaImagem } from "@/lib/midia/limites";
import { enviarImagemDaContribuicao, responder, type EstadoDaResposta } from "./actions";
import { SugerirMarcacao } from "./sugerir-marcacao";
import { JanelaDeEntrada, type ParaEntrar } from "@/features/comunidades/janela-de-entrada";

const LIMITE = 240;

/**
 * O campo de responder (tela 15).
 *
 * O aviso de link aparece **enquanto a pessoa digita**, citando o trecho.
 * Uma caixa de texto não deixa pintar um pedaço do que está dentro dela, e
 * um truque de sobreposição desalinha em qualquer zoom — citar o trecho
 * mostra exatamente o que apagar e funciona igual no leitor de tela.
 *
 * A conferência aqui é conveniência. Quem recusa de verdade é o servidor.
 */
export function CampoDeResposta({
  topicId,
  endereco,
  gifLigado,
  eu,
  souMembro,
  paraEntrar,
}: {
  topicId: string;
  endereco: string;
  gifLigado: boolean;
  /**
   * Se quem está vendo participa da comunidade (regra de segurança 1).
   *
   * **A caixa continua aqui para quem não participa, e isso é de propósito:**
   * o compositor é o que explica o que a tela espera, e esconder a única
   * pista de "aqui se escreve" deixaria a conversa parecendo fechada. O que
   * muda é o envio — ele abre a janela de entrar.
   */
  souMembro: boolean;
  /** O que a janela de entrar mostra, quando o envio a abre. */
  paraEntrar: ParaEntrar;
  /** Quem está escrevendo: o exemplo do campo e a foto ao lado. */
  eu: { primeiroNome: string; nome: string; avatarUrl: string | null } | null;
}) {
  const [estado, acao, pendente] = useActionState<EstadoDaResposta, FormData>(responder, {});
  const [texto, setTexto] = useState("");
  /*
   * **Até três imagens** (RN13), e a ordem é a de escolha.
   *
   * Cada uma **já subiu** quando aparece aqui: desde 13 de dezembro de 2026
   * a foto vai ao depósito na hora da escolha, numa requisição só dela, e o
   * que fica guardado na tela é o id do recibo. Três fotos juntas no envio
   * estouravam o limite de 4,5 MB da plataforma e devolviam 413 sem frase
   * nenhuma.
   *
   * `subindo` é o estado entre escolher e o recibo chegar: a miniatura já
   * aparece (ela vem do arquivo local), e o envio fica travado com o motivo.
   */
  const [imagens, setImagens] = useState<ImagemEscolhida[]>([]);
  const [problemaDaImagem, setProblemaDaImagem] = useState<string | null>(null);
  const [gif, setGif] = useState<GifEscolhido | null>(null);
  const [escolhendoGif, setEscolhendoGif] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const idDoLimite = useId();
  const idDoCampo = useId();
  const idDoFalta = useId();
  /**
   * Onde está o cursor, para saber se há um @ sendo escrito (F15).
   *
   * `null` quer dizer **fim do texto**, que é onde o cursor está em quase
   * todo caso — e é o único lugar em que dá para confiar: `onSelect` nem
   * sempre dispara, e sem essa saída a sugestão nunca aparecia.
   */
  const [cursor, setCursor] = useState<number | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);

  /*
   * A caixa **nasce com uma linha e cresce até quatro**, e só então rola.
   *
   * Decisão do PO em 12 de dezembro de 2026, no PDF "Correções global": "a
   * caixa de texto deve ter o tamanho padrão de 1 linha, conforme o usuário
   * digita a caixa expande, podendo chegar ao tamanho máximo de 4 linhas".
   * Ela desfaz a de 11 de dezembro, quando a caixa passou a nascer com as
   * quatro de uma vez para caber 240 caracteres sem rolar — está no
   * `vacilos.md`.
   *
   * Medir exige zerar a altura antes de ler `scrollHeight`: sem isso o
   * valor lido é o da altura atual, e a caixa nunca encolhe quando a
   * pessoa apaga uma linha.
   *
   * O teto não é calculado aqui — é o `max-h-composeContribuicao` do CSS
   * (88 px, 4 linhas de 22). `max-height` vence a altura inline, então a
   * caixa para sozinha e o `overflow-y-auto` dá a barra de rolagem. Repetir
   * o número em JavaScript seria um segundo lugar para ele divergir do
   * token.
   */
  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [texto]);

  /**
   * Uma foto escolhida: o arquivo (que desenha a miniatura) e o recibo.
   *
   * `id` nulo quer dizer **subindo**. Guardar o arquivo depois do envio não
   * é desperdício: é dele que sai a miniatura, e trocá-la pelo endereço
   * assinado do depósito custaria uma volta à rede para mostrar o que já
   * está na máquina de quem escolheu.
   */
  type ImagemEscolhida = { chave: string; arquivo: File; id: string | null };

  /** Manda uma foto para o depósito e guarda o recibo dela. */
  async function subir(escolhida: ImagemEscolhida) {
    const dados = new FormData();
    dados.set("imagem", escolhida.arquivo);

    const resultado = await enviarImagemDaContribuicao({}, dados);
    const recibo = resultado.envio;

    if (!recibo) {
      /*
       * Falhou: a miniatura sai, e o motivo fica. Deixá-la na tela sem
       * recibo seria mostrar uma foto que não vai junto — e a pessoa só
       * descobriria depois de publicar.
       */
      setProblemaDaImagem(resultado.erro ?? "Não foi possível enviar a imagem.");
      setImagens((atual) => atual.filter((imagem) => imagem.chave !== escolhida.chave));
      return;
    }

    setImagens((atual) =>
      atual.map((imagem) =>
        imagem.chave === escolhida.chave ? { ...imagem, id: recibo.id } : imagem,
      ),
    );
  }

  /*
   * As miniaturas do compositor (item 8 do PDF: "as imagens devem carregar
   * em thumb"). Era o **nome do arquivo** até 12 de dezembro de 2026 —
   * "IMG_4821.jpeg" não diz qual foto é, e com três escolhidas não diz
   * nada.
   *
   * O endereço é local (`createObjectURL`): a imagem ainda não existe no
   * depósito, e não vai existir até o envio ser aceito. Cada um precisa ser
   * devolvido, senão os bytes ficam presos na memória da aba até a pessoa
   * recarregar — e quem escolhe e troca de foto algumas vezes acumula
   * megabytes sem nenhum sinal.
   */
  const miniaturas = useMemo(
    () => imagens.map((imagem) => URL.createObjectURL(imagem.arquivo)),
    [imagens],
  );
  useEffect(
    () => () => miniaturas.forEach((endereco) => URL.revokeObjectURL(endereco)),
    [miniaturas],
  );

  // Derivado na renderização: função pura do que está escrito.
  const link = texto.trim() ? acharLink(texto) : null;
  const longoDemais = texto.length > LIMITE;

  /*
   * Decisão do PO: só um GIF ou só uma imagem já é resposta. Então o botão
   * libera com mídia escolhida, mesmo sem nada escrito.
   */
  const temConteudo = texto.trim().length > 0 || imagens.length > 0 || gif !== null;

  /*
   * E o mesmo fato avisa o modal que não dá para fechar calado (RN14:
   * contribuição não se edita, então o que se perde não volta igual).
   *
   * É o `temConteudo` de cima, e não só o texto, porque uma imagem ou um
   * GIF escolhido já é contribuição pronta — perdê-los é perder o mesmo
   * trabalho. Fora de um modal o aviso não faz nada.
   */
  useAvisarDeRascunho("contribuicao", temConteudo);

  /*
   * O que falta para enviar, em uma frase.
   *
   * O design system manda: botão desativado sempre vem com texto dizendo o
   * que falta. Sem isto, quem escolhia uma foto grande via o Responder apagar
   * e não ligava uma coisa à outra — o aviso existia, mas no fim do
   * formulário, longe do botão de imagem onde o problema aconteceu.
   *
   * A ordem importa: mostra o impedimento mais perto do que a pessoa acabou
   * de fazer.
   */
  const oQueFalta =
    problemaDaImagem ??
    (imagens.some((imagem) => imagem.id === null)
      ? "Espere a foto terminar de subir."
      : longoDemais
        ? `A resposta passa de ${LIMITE} caracteres.`
        : link
          ? "Tire o endereço da contribuição."
          : !temConteudo
            ? "Escreva algo, ou escolha uma imagem ou um GIF."
            : null);

  /*
   * Limpa quando o servidor **aceitou**, nunca no clique.
   *
   * Limpar no clique parece mais rápido e é pior: se a resposta for
   * recusada — uma imagem que não é imagem, por exemplo — a pessoa perde o
   * que escreveu exatamente na hora em que precisa dele de volta.
   */
  const [ultimaEnviada, setUltimaEnviada] = useState(0);
  const enviadas = estado.enviadas ?? 0;

  if (enviadas > ultimaEnviada) {
    // Ajuste durante a renderização, e não num efeito: é o caminho que o
    // React indica para "zerar quando aquilo lá mudou", e o único que não
    // desenha o campo cheio por um quadro antes de limpar.
    setUltimaEnviada(enviadas);
    setTexto("");
    setImagens([]);
    setGif(null);
  }

  return (
    <form
      ref={formulario}
      action={acao}
      /*
        **Quem não participa não envia: entra.**
        Decisão do protótipo v6, que `JanelaDeEntrada` já documenta — clique
        de quem está fora vira convite, não recusa. O compositor era o único
        controle da comunidade que tinha ficado fora dela: enquete e encontro
        abrem a janela desde que existem, e aqui o clique chegava ao servidor,
        que recusava com `ForbiddenError` — **500 na cara de quem escreveu**.

        A trava mora no `onSubmit`, e não no clique do avião, porque há dois
        caminhos até o envio: o botão e o Ctrl+Enter. No clique, o segundo
        passaria direto.
      */
      onSubmit={(evento) => {
        if (souMembro) return;
        evento.preventDefault();
        setEntrando(true);
      }}
      className="flex flex-col gap-2"
    >
      <input type="hidden" name="topicId" value={topicId} />
      <input type="hidden" name="endereco" value={endereco} />

      {/*
        Uma caixa arredondada só, com o texto e os controles dentro — é o
        compositor do protótipo v6. Antes eram três blocos empilhados
        (rótulo, campo, fileira de botões), e numa coluna de 520 px eles
        ocupavam quase um terço da altura do painel.

        A borda fica no embrulho e acende junto com o foco do campo
        (`focus-within`): sem isso o anel de foco apareceria dentro da
        caixa, e quem navega por teclado veria dois retângulos.

        **E ela não é mais `ink`.** No tema escuro isso era um contorno
        branco, e o PO pediu que saísse em 11 de dezembro de 2026: "pode
        retirar esse contorno branco da caixa de texto (...) o destaque deve
        ser no card, ao passar o mouse". Então são duas coisas no lugar de
        uma: o realce do cartão no `hover`, que é o que ele pediu, e a **cor
        da ação** no foco, que é discreta e continua sendo um sinal.

        O foco não podia simplesmente sumir: a borda é a única pista de onde
        o cursor está para quem navega por teclado — o `<textarea>` tem
        `outline-none` justamente porque ela existe.
      */}
      <div className="flex items-start gap-2">
        {eu ? <Avatar nome={eu.nome} url={eu.avatarUrl} tamanho="md" className="mt-1" /> : null}

        <div className="bg-surfacePage hover:bg-realce focus-within:border-acao flex min-w-0 flex-1 flex-col gap-2 rounded-lg border border-transparent p-2">
          <label htmlFor={idDoCampo} className="sr-only">
            Sua contribuição
          </label>
          <textarea
            ref={campo}
            id={idDoCampo}
            name="text"
            /*
              **Uma linha, crescendo até quatro** — PO, 12 de dezembro de
              2026. Eram quatro fixas desde 11 de dezembro, e antes disso
              duas; a história das três decisões está no `vacilos.md`.

              Com uma linha, 240 caracteres **não** cabem sem rolar, e é por
              isso que o aviso de limite voltou a existir logo abaixo da
              caixa. O teto é `max-h-composeContribuicao`.
            */
            rows={1}
            maxLength={LIMITE}
            placeholder={eu ? `Contribua como ${eu.primeiroNome}` : "Escreva uma contribuição"}
            value={texto}
            onChange={(evento) => {
              setTexto(evento.target.value);
              // Volta ao fim; se o cursor estiver no meio, o `onSelect` logo
              // em seguida corrige.
              setCursor(null);
            }}
            onSelect={(evento) => setCursor(evento.currentTarget.selectionStart ?? null)}
            onKeyDown={(evento) => {
              /*
              **Ctrl+Enter ou Cmd+Enter envia. Enter sozinho quebra a
              linha** (item 7.5).

              Era Enter que enviava. Com a caixa crescendo até 6 linhas, o
              atalho antigo publicava a contribuição no meio da frase toda
              vez que alguém quisesse um parágrafo — e contribuição não se
              edita (RN14), então o engano é definitivo.

              `isComposing` é a guarda que falta em quase toda versão
              disto: quem digita acento ou usa teclado de outra língua
              aperta Enter para confirmar o caractere, e sem a conferência
              a mensagem saía pela metade.
            */
              if (evento.key !== "Enter") return;
              if (!evento.metaKey && !evento.ctrlKey) return;
              if (evento.nativeEvent.isComposing) return;
              if (oQueFalta !== null || pendente) return;
              evento.preventDefault();
              formulario.current?.requestSubmit();
            }}
            className="text-body text-ink placeholder:text-inkMuted max-h-composeContribuicao w-full resize-none overflow-y-auto bg-transparent outline-none"
          />

          {link ? (
            <p role="alert" className="text-caption text-error">
              Tire o endereço: &quot;{link.trecho}&quot;
            </p>
          ) : null}

          {/*
            **O limite só fala quando é alcançado** — PO, 12 de dezembro de
            2026: "eliminar o contador de dígitos da parte de contribuições".
            Ele ficava na tela o tempo todo, contando de zero.

            Perguntado sobre o que sobraria avisando o limite, o PO escolheu
            "quando chegar em 240", e disse onde: "não pode ficar embaixo do
            botão de enviar onde é hoje, ele deve ficar embaixo da caixa de
            texto, deve haver espaço compatível (...) entre os botões de envio
            e caixa de texto". É por isso que ele mora **aqui**, entre a caixa
            e a fileira, e não como último filho.

            `aria-live="polite"` porque agora ele **aparece**, em vez de
            mudar de número: quem não vê a tela precisa ser avisada de que o
            texto parou de aceitar caracteres. O `maxLength` do navegador já
            trunca, então o aviso é o único sinal de que algo foi recusado.
          */}
          {texto.length >= LIMITE ? (
            <span className="text-caption text-error self-end" aria-live="polite">
              {LIMITE} de {LIMITE}
            </span>
          ) : null}

          {/*
            A prévia do que vai junto fica dentro da caixa, acima da fileira:
            miniatura quadrada, com × para tirar. São no máximo três, então
            elas cabem numa linha sem grade nenhuma.

            A medida é a `postThumb` da faixa do editor de post, 120 px: é
            o "similar ao post no perfil" que o PO escreveu, e três delas
            cabem na largura da caixa. A `mediaThumb` de 213 px é a da
            **exibição**, e três não caberiam.

            O × é `sobreMiniatura`, a única medida de controle redondo que
            não é 44 px — a miniatura não cabe nele.
          */}
          {imagens.length > 0 ? (
            <ul className="flex flex-wrap items-center gap-1">
              {imagens.map((imagem, indice) => (
                <li key={imagem.chave} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={miniaturas.at(indice) ?? ""}
                    alt=""
                    className="size-postThumb rounded-sm object-cover"
                  />
                  <span className="absolute top-1 right-1">
                    <RoundIconButton
                      label={`Tirar a imagem ${indice + 1}`}
                      sobreMiniatura
                      onClick={() => {
                        setProblemaDaImagem(null);
                        setImagens((atual) => atual.filter((_, outro) => outro !== indice));
                      }}
                    >
                      <CloseIcon decorative className="size-iconSm" />
                    </RoundIconButton>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          {gif ? (
            <span className="flex items-center gap-1">
              {/* Mesmo motivo do `<img>` da resposta: o endereço é do GIPHY. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={gif.url} alt={gif.descricao} className="h-avatarMd w-auto rounded-sm" />
              <Button variant="secondary" size="sm" onClick={() => setGif(null)}>
                Tirar GIF
              </Button>
            </span>
          ) : null}

          <div className="flex items-center gap-1">
            {/*
            `key` muda a cada envio aceito: é o que faz o navegador esquecer
            o arquivo escolhido. Campo de arquivo não se limpa por
            propriedade.
          */}
            <input
              key={enviadas}
              ref={arquivoRef}
              type="file"
              /*
                O nome continua `imagem` porque é por ele que as jornadas
                acham o campo — mas ele **não viaja mais no envio**: o
                `onChange` o esvazia, e o que o formulário manda são os
                recibos abaixo.
              */
              name="imagem"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-hidden="true"
              tabIndex={-1}
              onChange={(evento) => {
                /*
                 * Conferir aqui não substitui o servidor — ele continua sendo
                 * a regra. Evita a pior falha: o envio ser cortado no caminho
                 * e a pessoa receber um erro que não diz nada.
                 *
                 * As escolhidas **somam** às que já estavam: quem escolhe uma
                 * de cada vez é o caso comum, e substituir faria a segunda
                 * apagar a primeira sem avisar.
                 */
                const escolhidas = [...(evento.target.files ?? [])];
                // O campo se esvazia na hora: ele é só o seletor, e o que
                // viaja no envio são os recibos.
                evento.target.value = "";

                const problema = escolhidas.map(problemaNaImagem).find((aviso) => aviso !== null);
                if (problema) {
                  // A ruim não entra, e as que já estavam ficam.
                  setProblemaDaImagem(problema);
                  return;
                }

                if (imagens.length + escolhidas.length > MAXIMO_DE_IMAGENS) {
                  setProblemaDaImagem(
                    `São no máximo ${MAXIMO_DE_IMAGENS} imagens por contribuição.`,
                  );
                  return;
                }

                setProblemaDaImagem(null);

                /*
                 * **Cada uma sobe sozinha, agora.** A miniatura aparece na
                 * hora, do arquivo local, e o recibo chega depois — é isso
                 * que faz três fotos grandes caberem onde antes davam 413.
                 */
                const novas = escolhidas.map((arquivo) => ({
                  chave: `${arquivo.name}-${arquivo.lastModified}-${crypto.randomUUID()}`,
                  arquivo,
                  id: null,
                }));
                setImagens((atual) => [...atual, ...novas]);
                novas.forEach((nova) => void subir(nova));
              }}
            />

            {/*
            O limite vem como **descrição**, não dentro do nome do botão:
            enfiar a regra no nome deixaria o botão se chamando "Adicionar
            imagem — JPEG, PNG ou WebP, até 4 MB", que é o que o leitor de
            tela anuncia a cada passagem.
          */}
            <RoundIconButton
              label="Adicionar imagem"
              disabled={gif !== null || imagens.length >= MAXIMO_DE_IMAGENS}
              disabledHint={
                gif !== null
                  ? "Já há um GIF nesta contribuição"
                  : `São no máximo ${MAXIMO_DE_IMAGENS} imagens por contribuição`
              }
              onClick={() => arquivoRef.current?.click()}
            >
              <ImageIcon decorative className="size-icon" />
            </RoundIconButton>
            <span id={idDoLimite} className="sr-only">
              JPEG, PNG ou WebP, até {TAMANHO_MAXIMO_EM_MB} MB
            </span>

            {/*
            O GIF só aparece com a chave do GIPHY configurada, do mesmo jeito
            que o botão do Google. Botão que não funciona é promessa
            quebrada. RN13 aceita imagem **ou** GIF, nunca os dois.
          */}
            {gifLigado ? (
              <RoundIconButton
                label="Adicionar GIF"
                disabled={imagens.length > 0}
                disabledHint="Já há uma imagem nesta contribuição"
                onClick={() => setEscolhendoGif(true)}
              >
                <GifIcon decorative className="size-icon" />
              </RoundIconButton>
            ) : null}

            {/*
            O avião, e só ele. Apagado enquanto não há o que enviar, aceso
            quando há — é o item 7.4 do protótipo. A cor não está sozinha:
            `disabled` e o `title` dizem o que falta, e `aria-describedby`
            aponta para a linha logo abaixo da caixa.

            O nome continua "Contribuir" em todo estado. Pôr o motivo no
            nome renomearia o controle a cada tecla — e é o nome que as 23
            jornadas procuram.
          */}
            {/* `ml-auto` no embrulho: o avião fica na direita da fileira,
                longe dos dois botões de mídia. */}
            <span className="ml-auto">
              <RoundIconButton
                type="submit"
                label="Contribuir"
                disabled={pendente || oQueFalta !== null}
                disabledHint={oQueFalta ?? undefined}
                descrito={oQueFalta ? idDoFalta : undefined}
                /*
                A cor da ação a partir do primeiro caractere, pedido do PO em
                11 de dezembro de 2026. `temConteudo` e não `texto`, pela
                mesma razão de sempre: um GIF ou uma imagem sozinhos já são
                contribuição, e o botão que os envia é o mesmo.
              */
                acao={temConteudo}
              >
                {/*
                  **Sólido quando há o que enviar** (PO, 13 de dezembro de
                  2026). O traço continua sendo o estado vazio: a cor já
                  mudava, e agora o peso muda junto — dois sinais, não um.
                */}
                <SendIcon preenchida={temConteudo} decorative className="size-icon" />
              </RoundIconButton>
            </span>
          </div>
        </div>
      </div>

      {/*
        O que falta para enviar **não aparece mais na tela** — pedido do
        PO em 5 de novembro: embaixo da caixa ele era uma linha de aviso
        permanente, e a caixa já começa vazia em toda visita.
        
        Mas ele **continua sendo anunciado**: botão desativado sem motivo
        é um beco para quem não vê a tela. O `aria-describedby` do botão
        aponta para cá, e o `title` mostra a frase no passar do mouse.
        Esconder com `hidden` não serviria — o que está `hidden` não é
        lido nem por `aria-describedby`.
      */}
      {oQueFalta ? (
        <p id={idDoFalta} className="sr-only">
          {oQueFalta}
        </p>
      ) : null}

      {/* F15: quem marcar, enquanto o @ está sendo escrito. */}
      <SugerirMarcacao
        topicId={topicId}
        texto={texto}
        posicaoDoCursor={cursor ?? texto.length}
        aoEscolher={(trecho, inicio, fim) => {
          // Substitui o pedaço digitado pela marcação inteira, com um
          // espaço: sem ele a próxima palavra gruda nela.
          const novo = `${texto.slice(0, inicio)}${trecho} ${texto.slice(fim)}`;
          setTexto(novo);
          setCursor(inicio + trecho.length + 1);
        }}
      />

      {/*
        O aviso da imagem fica **aqui**, logo abaixo do botão que a escolhe, e
        não no fim do formulário: o problema aconteceu nesta linha.
      */}
      {problemaDaImagem ? (
        <p role="alert" className="text-caption text-error">
          {problemaDaImagem}
        </p>
      ) : null}

      {/*
        O GIF viaja inteiro: endereço, medidas e o quadro parado. As
        medidas fazem a tela reservar o espaço (item 9.2) e o quadro
        parado é o que deixa o GIF quieto na lista (item 9.4). O servidor
        confere os dois endereços contra o domínio do GIPHY — formulário
        é entrada, não fonte de verdade.
      */}
      {/*
        **Os recibos das fotos que já subiram.** O navegador nunca manda um
        caminho do depósito: ele manda o id, e o servidor resolve o caminho
        para o dono dele. Foto ainda subindo não tem recibo, e o envio fica
        travado até ter — ver `oQueFalta`.
      */}
      {imagens.map((imagem) =>
        imagem.id ? (
          <input key={imagem.chave} type="hidden" name="envio" value={imagem.id} />
        ) : null,
      )}

      {gif ? (
        <>
          <input type="hidden" name="gif" value={gif.url} />
          <input type="hidden" name="gifParado" value={gif.parado} />
          <input type="hidden" name="gifLargura" value={gif.largura} />
          <input type="hidden" name="gifAltura" value={gif.altura} />
        </>
      ) : null}

      <EscolherGif
        aberto={escolhendoGif}
        onEscolher={(escolhido) => {
          setGif(escolhido);
          setEscolhendoGif(false);
        }}
        onFechar={() => setEscolhendoGif(false)}
      />

      <JanelaDeEntrada
        comunidade={paraEntrar}
        aberta={entrando}
        onFechar={() => setEntrando(false)}
      />

      {estado.erro ? (
        <p role="alert" className="text-caption text-error">
          {estado.erro}
          {estado.trechoProibido ? ` Tire o endereço: "${estado.trechoProibido}"` : ""}
        </p>
      ) : null}
    </form>
  );
}
