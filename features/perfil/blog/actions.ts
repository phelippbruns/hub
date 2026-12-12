"use server";

/**
 * Ações do blog (RN39).
 *
 * Regra de segurança 5: cada uma confere a sessão no início, e o id de
 * quem pede vem **da sessão** — aceitá-lo do formulário deixaria qualquer
 * pessoa fixar ou apagar post alheio.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth/session";
import { ForbiddenError, NotFoundError, UnauthenticatedError } from "@/lib/data/errors";
import { ZodError } from "zod";
import {
  alternarFixado,
  apagarPost,
  criarPost,
  editarPost,
  fotosGuardadasDoPost,
} from "@/lib/data/blog";
import { documentoEnviadoSchema, midiasPedidas } from "@/lib/data/documento-do-post";
import { guardarImagem } from "@/lib/midia/deposito";
import { consumirEnvios, enviarImagem, envioAbertoDemais } from "@/lib/data/envios-de-imagem";
import { ImagemRecusada, TAMANHO_MAXIMO, TAMANHO_MAXIMO_EM_MB } from "@/lib/midia/imagem";

async function quemPede() {
  const viewer = await getViewer();
  if (viewer.kind !== "member") throw new UnauthenticatedError();
  return viewer;
}

/** Todas as telas que mostram este blog mudam junto. */
function atualizarTelas(handle: string) {
  revalidatePath(`/${handle}`);
  revalidatePath("/perfil");
}

export type EstadoDoPost = { erro?: string };

/** RN39: fixar ou desafixar. O limite de 3 é conferido na camada de dados. */
export async function fixarMeuPost(
  postId: string,
  handle: string,
  fixar: boolean,
): Promise<EstadoDoPost> {
  const viewer = await quemPede();

  try {
    await alternarFixado(viewer, postId, fixar);
  } catch (erro) {
    if (erro instanceof ForbiddenError || erro instanceof NotFoundError) {
      return { erro: erro.message };
    }
    throw erro;
  }

  atualizarTelas(handle);
  return {};
}

/**
 * Apagar, e sair do painel.
 *
 * O redirecionamento tira o `?post=` do endereço: sem ele a pessoa ficaria
 * olhando um painel vazio, e recarregar daria 404 no próprio post.
 */
export async function apagarMeuPost(postId: string, handle: string): Promise<void> {
  const viewer = await quemPede();
  await apagarPost(viewer, postId);
  atualizarTelas(handle);
  redirect("/perfil");
}

export type EstadoDoEditor = { erro?: string; salvo?: string };

/**
 * Publica ou salva um post.
 *
 * **O navegador manda a estrutura, nunca o documento pronto.** Cada bloco
 * de imagem traz o **índice** do arquivo no formulário; quem resolve o
 * endereço é o depósito, aqui. Não existe caminho pelo qual um `src`
 * forjado chegue ao documento — e um nó de imagem apontando para um
 * servidor qualquer seria buscado pelo navegador de **todo mundo que
 * lesse o post**, que é um rastreador de IP dentro do Hub.
 *
 * A validação do que chega acontece **antes** de qualquer upload: nome
 * repetido ou texto vazio não podem custar o tempo de subir três fotos.
 */
/**
 * **A foto do post sobe sozinha, na hora em que é escolhida.**
 *
 * O PO levou 413 (Content Too Large) com quatro fotos, em 13 de dezembro de
 * 2026: todas viajavam juntas no envio, e a plataforma corta a requisição em
 * 4,5 MB. Com uma requisição por foto, o teto que manda volta a ser o nosso,
 * de 4 MB, com a nossa frase.
 *
 * Devolve o **id do recibo**, nunca o caminho no depósito.
 */
export async function enviarImagemDoPost(
  _anterior: EstadoDoEnvioDeFoto,
  formulario: FormData,
): Promise<EstadoDoEnvioDeFoto> {
  const viewer = await quemPede();

  const arquivo = formulario.get("imagem");
  if (!(arquivo instanceof File) || arquivo.size === 0) {
    return { erro: "Escolha uma imagem." };
  }

  /*
   * Teto de recibos abertos, com folga sobre as 10 fotos da RN39: quem
   * escolhe e troca algumas vezes passa de 10 sem má intenção. 40 separa
   * isso de alguém subindo foto num laço.
   */
  if (await envioAbertoDemais(viewer, 40)) {
    return { erro: "Muitas fotos abertas. Publique ou recarregue a página." };
  }

  try {
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    const envio = await enviarImagem(viewer, bytes, "posts");
    return { envio };
  } catch (erro) {
    if (erro instanceof ImagemRecusada) return { erro: erro.motivo };
    throw erro;
  }
}

export type EstadoDoEnvioDeFoto = {
  erro?: string;
  envio?: { id: string; largura: number | null; altura: number | null };
};

export async function salvarPost(
  _anterior: EstadoDoEditor,
  formulario: FormData,
): Promise<EstadoDoEditor> {
  const viewer = await quemPede();
  const postId = formulario.get("postId");
  const handle = String(formulario.get("handle") ?? "");

  /*
   * O documento chega pronto do Tiptap, e é validado **antes** de qualquer
   * upload: subir arquivo de um post que o schema vai recusar gasta rede e
   * deixa lixo no depósito.
   */
  let documento;
  try {
    documento = documentoEnviadoSchema.parse(
      JSON.parse(String(formulario.get("documento") ?? "null")),
    );
  } catch (erro) {
    if (erro instanceof ZodError) return { erro: erro.issues[0]?.message ?? "Confira o post" };
    return { erro: "Não consegui ler o post. Recarregue a página." };
  }

  // As mídias, na ordem dos nós que as pedem.
  const midias: { src: string; largura?: number; altura?: number }[] = [];
  try {
    /*
      **As fotos que o post já tinha são buscadas no banco, uma vez só.**

      O navegador manda `guardada: <índice>`, nunca um caminho — essa é a
      defesa inteira do blog, e ela sobreviveu à edição com foto. A lista sai
      daqui, do post de quem está salvando, e um índice que não existe nela
      derruba o salvamento em vez de virar imagem quebrada.

      A busca só acontece se algum nó pedir: post novo não paga por ela.
    */
    const pedidas = midiasPedidas(documento);
    const guardadas =
      typeof postId === "string" && postId && pedidas.some((p) => "guardada" in p)
        ? await fotosGuardadasDoPost(viewer, postId)
        : [];

    for (const pedida of pedidas) {
      if ("gif" in pedida) {
        midias.push({ src: pedida.gif, largura: pedida.largura, altura: pedida.altura });
        continue;
      }

      if ("guardada" in pedida) {
        const foto = guardadas.at(pedida.guardada);
        if (!foto)
          return { erro: "Uma das fotos do post não foi encontrada. Recarregue a página." };
        midias.push(foto);
        continue;
      }

      /*
        **A foto já subiu**: o formulário traz o id do recibo, e quem o troca
        pelo caminho é `consumirEnvios` — que só acha os recibos de quem está
        salvando. O nó continua levando o índice, nunca um caminho.
      */
      const recibo = String(formulario.get(`envio${pedida.arquivo}`) ?? "");
      if (!recibo) return { erro: "Uma das imagens não chegou. Escolha de novo." };

      const [enviada] = await consumirEnvios(viewer, [recibo]);
      if (!enviada) return { erro: "Uma das imagens não chegou. Escolha de novo." };

      midias.push({
        src: enviada.caminho,
        largura: enviada.largura ?? undefined,
        altura: enviada.altura ?? undefined,
      });
    }

    const capa = formulario.get("capa");
    let caminhoDaCapa: string | null | undefined;
    let medidasDaCapa: { largura: number; altura: number } | null | undefined;

    if (capa instanceof File && capa.size > 0) {
      if (capa.size > TAMANHO_MAXIMO) {
        return { erro: `A capa passa de ${TAMANHO_MAXIMO_EM_MB} MB.` };
      }
      const guardada = await guardarImagem(new Uint8Array(await capa.arrayBuffer()), "posts");
      caminhoDaCapa = guardada.caminho;
      medidasDaCapa = guardada.medidas;
    } else if (formulario.get("tirarCapa") === "1") {
      caminhoDaCapa = null;
      medidasDaCapa = null;
    }

    const entrada = {
      titulo: String(formulario.get("titulo") ?? ""),
      documento,
      midias,
      capa: caminhoDaCapa,
      capaMedidas: medidasDaCapa,
    };

    const salvo =
      typeof postId === "string" && postId
        ? await editarPost(viewer, postId, entrada)
        : await criarPost(viewer, entrada);

    atualizarTelas(handle);
    return { salvo: salvo.slug };
  } catch (erro) {
    if (erro instanceof ImagemRecusada) return { erro: erro.motivo };
    if (erro instanceof ZodError) return { erro: erro.issues[0]?.message ?? "Confira o post" };
    if (erro instanceof ForbiddenError || erro instanceof NotFoundError) {
      return { erro: erro.message };
    }
    throw erro;
  }
}
