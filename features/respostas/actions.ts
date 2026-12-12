"use server";

/**
 * Ações das respostas (F09).
 *
 * Regra de segurança 5: cada uma confere a sessão antes de agir. A imagem
 * passa pela conferência de tipo e pela remoção da localização **aqui**, no
 * servidor — o navegador não tem caminho até o depósito.
 */
import { revalidatePath } from "next/cache";
import {
  alternarEstrela,
  comunidadesParaMarcar,
  createAnswer,
  deleteAnswer,
  pessoasParaMarcar,
  topicosParaMarcar,
} from "@/lib/data/topics";
import { getViewer } from "@/lib/auth/session";
import { ForbiddenError, UnauthenticatedError } from "@/lib/data/errors";
import { acharLink } from "@/lib/texto/links";
import type { TipoDeMarcacao } from "@/lib/texto/marcacoes";
import { ImagemRecusada, TAMANHO_MAXIMO, TAMANHO_MAXIMO_EM_MB } from "@/lib/midia/imagem";
import { MAXIMO_DE_IMAGENS } from "@/lib/midia/limites";
import { guardarImagem } from "@/lib/midia/deposito";

async function quemPede() {
  const viewer = await getViewer();
  if (viewer.kind !== "member") throw new UnauthenticatedError();
  return viewer;
}

export type EstadoDaResposta = {
  erro?: string;
  trechoProibido?: string;
  /**
   * Cresce a cada envio aceito. A tela limpa o campo quando este número
   * muda — e **só então**. Limpar no clique perderia o que a pessoa
   * escreveu quando o servidor recusa, que é justamente a hora em que ela
   * mais precisa do texto de volta.
   */
  enviadas?: number;
};

/** RN13: resposta de até 240 caracteres, com um GIF ou até 3 imagens. */
export async function responder(
  _anterior: EstadoDaResposta,
  formulario: FormData,
): Promise<EstadoDaResposta> {
  const viewer = await quemPede();

  const topicId = String(formulario.get("topicId") ?? "");
  const endereco = String(formulario.get("endereco") ?? "");
  const texto = String(formulario.get("text") ?? "").trim();

  if (texto.length > 240) return { erro: "A contribuição passa de 240 caracteres." };

  /*
   * RN16: o aviso cita o trecho. "Links não são aceitos" num texto de 240
   * caracteres deixa a pessoa caçando o que fez de errado.
   */
  const link = acharLink(texto);
  if (link) {
    return {
      erro: "Links não são aceitos no Hub.",
      trechoProibido: link.trecho,
    };
  }

  /*
   * GIF e imagem são excludentes (RN13): um ou outro, nunca os dois. A tela
   * já impede, e aqui é a regra.
   */
  const gif = String(formulario.get("gif") ?? "").trim();
  /*
   * **Todos os campos `imagem`**, e não o primeiro: desde 12 de dezembro de
   * 2026 a caixa manda até três (RN13). `getAll` devolve vazio quando não há
   * nenhum, então o caminho de "só texto" não ganhou um `if` a mais.
   */
  const arquivos = formulario
    .getAll("imagem")
    .filter((valor): valor is File => valor instanceof File && valor.size > 0);

  if (gif && arquivos.length > 0) return { erro: "Escolha imagens ou um GIF, não os dois." };
  if (arquivos.length > MAXIMO_DE_IMAGENS) {
    return { erro: `São no máximo ${MAXIMO_DE_IMAGENS} imagens por contribuição.` };
  }

  /*
   * Decisão do PO: GIF ou imagem **sozinhos** já são resposta. Vazio dos dois
   * lados, não — senão um clique errado publica um cartão em branco.
   */
  if (!texto && !gif && arquivos.length === 0) {
    return { erro: "Envie um texto, uma imagem ou um GIF." };
  }

  if (gif) {
    // O endereço vem do GIPHY, público por natureza — nada a guardar.
    if (!/^https:\/\/[a-z0-9.-]*giphy\.com\//i.test(gif)) {
      return { erro: "Esse GIF não veio do GIPHY." };
    }

    /*
     * O quadro parado também é do GIPHY, e é conferido igual: ele vai
     * para um `<img src>` na tela de todo mundo, e um endereço de fora
     * vindo do formulário seria conteúdo de terceiro servido como se
     * fosse do Hub.
     */
    const parado = String(formulario.get("gifParado") ?? "").trim();
    const paradoValido = /^https:\/\/[a-z0-9.-]*giphy\.com\//i.test(parado) ? parado : null;

    try {
      await createAnswer(viewer, {
        topicId,
        text: texto,
        // O GIF é um só (RN13), então a lista tem um item.
        midias: [
          {
            caminho: gif,
            kind: "gif" as const,
            // Medidas do GIPHY. Um número estranho no formulário cai em
            // `null` pelo Zod, e a tela desenha sem reservar espaço.
            largura: medidaDoFormulario(formulario, "gifLargura"),
            altura: medidaDoFormulario(formulario, "gifAltura"),
            parado: paradoValido,
          },
        ],
      });
    } catch (erro) {
      const recusa = comoRecusa(erro);
      if (recusa) return recusa;
      throw erro;
    }

    revalidatePath(endereco);
    return { enviadas: (_anterior.enviadas ?? 0) + 1 };
  }

  const guardadas: { caminho: string; largura: number; altura: number }[] = [];

  for (const arquivo of arquivos) {
    if (arquivo.size > TAMANHO_MAXIMO)
      return { erro: `A imagem passa de ${TAMANHO_MAXIMO_EM_MB} MB.` };

    try {
      const bytes = new Uint8Array(await arquivo.arrayBuffer());
      /*
       * As medidas vêm de **quem guardou**, e não do que o navegador disse
       * nem dos bytes que chegaram.
       *
       * Do navegador seria confiar em quem a conferência deveria limitar:
       * um número mentiroso erraria o espaço reservado na tela de todo
       * mundo. Dos bytes que chegaram era honesto e passou a ser errado em
       * 8 de novembro de 2026, quando o depósito começou a reduzir a
       * imagem — a foto de 4032 px vira 1600, e gravar 4032 reservaria
       * espaço para um arquivo que não existe mais.
       */
      const guardada = await guardarImagem(bytes, "respostas");
      guardadas.push({ caminho: guardada.caminho, ...guardada.medidas });
    } catch (erro) {
      if (erro instanceof ImagemRecusada) return { erro: erro.motivo };
      throw erro;
    }
  }

  try {
    await createAnswer(viewer, {
      topicId,
      text: texto,
      /*
        A ordem da lista é a ordem em que a pessoa escolheu, e é a ordem em
        que a grade desenha. `guardadas` é preenchida em sequência de
        propósito: guardar em paralelo embaralharia isso para ganhar
        milissegundos num envio que já espera a rede.
      */
      midias:
        guardadas.length > 0
          ? guardadas.map((guardada) => ({
              caminho: guardada.caminho,
              kind: "image" as const,
              largura: guardada.largura,
              altura: guardada.altura,
            }))
          : null,
    });
  } catch (erro) {
    const recusa = comoRecusa(erro);
    if (recusa) return recusa;
    throw erro;
  }

  revalidatePath(endereco);
  return { enviadas: (_anterior.enviadas ?? 0) + 1 };
}

/**
 * **Recusa de permissão volta como frase, nunca como 500.**
 *
 * A tela já impede: quem não participa da comunidade recebe a janela de
 * entrar em vez de enviar. Isto é a segunda barreira, e as duas são
 * necessárias por motivos diferentes — tela é cortina, e um caminho novo
 * até o mesmo botão (um atalho de teclado, uma automação, a próxima
 * feature) chegaria aqui sem passar por ela.
 *
 * Em 10 de dezembro de 2026 só existia a camada de dados: ela recusava
 * certíssimo, com a frase certa, e ninguém segurava o erro — o Next
 * devolvia **500** para quem tinha acabado de escrever 240 caracteres.
 */
function comoRecusa(erro: unknown): EstadoDaResposta | null {
  return erro instanceof ForbiddenError ? { erro: erro.message } : null;
}

/** RN14: não há edição. Apagar e responder de novo é o caminho. */
export async function apagarResposta(answerId: string, endereco: string) {
  const viewer = await quemPede();
  await deleteAnswer(viewer, answerId);
  revalidatePath(endereco);
}

export type Sugestao = { valor: string; nome: string };

/**
 * O que sugerir enquanto a pessoa escreve a marcação.
 *
 * Cada sinal busca onde faz sentido:
 *
 * - `@` — **só membros daquela comunidade** (item 7 do escopo): marcar é
 *   convite, não intromissão, e sugerir alguém de fora seria oferecer um
 *   aviso que o servidor não vai mandar.
 * - `#` — comunidades do Hub inteiro: marcar comunidade é indicar.
 * - `*` — tópicos **da mesma comunidade**, porque o endereço de tópico é
 *   único por comunidade e um `*` de fora nunca viraria link.
 *
 * No servidor, e não filtrando no navegador: a lista não cabe na tela, e
 * filtrar o que veio é uma busca que mente — foi o que aconteceu com a
 * busca de pessoas da Cabine.
 */
export async function sugerirParaMarcar(
  topicId: string,
  tipo: TipoDeMarcacao,
  termo: string,
): Promise<Sugestao[]> {
  const viewer = await quemPede();

  if (tipo === "comunidade") {
    const achadas = await comunidadesParaMarcar(viewer, termo);
    return achadas.map((c) => ({ valor: c.slug, nome: c.nome }));
  }

  if (tipo === "topico") {
    const achados = await topicosParaMarcar(viewer, topicId, termo);
    return achados.map((t) => ({ valor: t.slug, nome: t.nome }));
  }

  const pessoas = await pessoasParaMarcar(viewer, topicId, termo);
  return pessoas.map((p) => ({ valor: p.handle, nome: p.nome }));
}

/**
 * RN15: dar ou tirar a estrela de uma contribuição.
 *
 * **Não revalida nada, e isso é a feature.** `revalidatePath` aqui
 * redesenharia a lista com a ordem nova no instante do clique, e a
 * contribuição saltaria de posição debaixo do dedo de quem clicou (item
 * 5.5 do protótipo). A ordem só é recalculada ao carregar a página ou
 * trocar a ordenação.
 *
 * Devolve o número de verdade, lido depois do gatilho. A tela já mudou
 * sozinha antes de pedir — é otimista — e usa isto para se corrigir se o
 * seu palpite estiver errado, o que acontece quando outra pessoa estrelou
 * a mesma contribuição no meio do caminho.
 */
export async function alternarEstrelaDaContribuicao(answerId: string): Promise<EstadoDaEstrela> {
  const viewer = await quemPede();
  try {
    return await alternarEstrela(viewer, answerId);
  } catch (erro) {
    // Mesmo motivo do compositor: a estrela também exige participar da
    // comunidade (RN15), e recusar com 500 é recusar errado.
    if (erro instanceof ForbiddenError) return { erro: erro.message };
    throw erro;
  }
}

/**
 * O que a estrela devolve: o número de verdade, ou a recusa.
 *
 * União e não um campo opcional: com `erro?` a tela poderia ler
 * `estrelada` de uma resposta que não tem nenhuma, e desenharia a estrela
 * acesa de um clique que o servidor negou.
 */
export type EstadoDaEstrela = { estrelada: boolean; total: number } | { erro: string };

/**
 * Um número do formulário, ou nada.
 *
 * O GIPHY manda largura e altura como texto, e elas atravessam o
 * navegador antes de chegar aqui. Qualquer coisa que não seja inteiro
 * positivo vira `null`, e a tela desenha sem reservar espaço — que é o
 * comportamento de antes, não um erro.
 */
function medidaDoFormulario(formulario: FormData, campo: string): number | null {
  const numero = Number(formulario.get(campo) ?? "");
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}
