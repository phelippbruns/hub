import { Prisma } from "@/prisma/generated/client";
import { prisma } from "./prisma";
import {
  documentoEnviadoSchema,
  minutosDeLeitura,
  montarDocumento,
  resumoDoCorpo,
  textoPuro,
  type DocumentoEnviado,
} from "./documento-do-post";
import { tituloDoPostSchema } from "./validation";
import { enderecosDeMidia } from "@/lib/midia/deposito";
import { ehDoGiphy } from "@/lib/midia/limites";
import {
  ForbiddenError,
  NotFoundError,
  RuleViolationError,
  translateDatabaseError,
} from "./errors";
import { LIMITE_DO_CORPO, limiteDoCorpo } from "@/features/perfil/blog/shared";
import { requireProfileId, viewerProfileId, type Viewer } from "./viewer";

/**
 * O blog do perfil (RN39).
 *
 * **O que esta camada garante, e a tela não pode garantir:** que um post de
 * Círculo não sai daqui para quem não deve ver, que ninguém fixa, edita ou
 * apaga post alheio, e que o limite de 3 fixados vale mesmo quando o
 * formulário é forjado. O RLS é a segunda barreira; esta é a primeira,
 * porque o Prisma conecta como dono e ignora o RLS.
 */

/** RN39: até 3 fixados. O gatilho do banco segura a corrida; aqui é a mensagem. */
export const MAXIMO_DE_FIXADOS = 3;

export type PostNaLista = {
  id: string;
  slug: string;
  titulo: string;
  resumo: string;
  minutos: number;
  quando: Date;
  fixado: boolean;
  somenteCirculo: boolean;
  comGif: boolean;
  /** Endereço assinado da prévia, ou `null` quando não há imagem nenhuma. */
  previa: string | null;
  /** Quantas imagens o post tem ao todo, para o selo "+N". */
  imagens: number;
};

/**
 * Quem pode ver os posts desta pessoa.
 *
 * Hoje é sempre "só os públicos", menos para o próprio dono. O Círculo
 * saiu de escopo em 9 de novembro de 2026, e a coluna `audience` nasceu
 * com `everyone`; este é o lugar em que ele volta quando voltar.
 */
function filtroDeVisibilidade(me: string | null, donoId: string) {
  return me === donoId ? {} : { audience: "everyone" as const };
}

/**
 * Quantos posts desta pessoa quem está olhando pode ver (RN28).
 *
 * **O mesmo filtro da lista, de propósito.** O número fica logo acima da
 * aba Blog, e um número que não bate com a lista embaixo dele é pior do
 * que número nenhum — é a mesma razão escrita em `contarContribuicoes`.
 * Hoje os dois dão o mesmo valor para todo mundo, porque `audience` nasce
 * `everyone`; o filtro existe para o dia em que o Círculo voltar.
 *
 * Mora aqui, e não em `perfil.ts`, porque quem sabe o que é um post
 * visível é esta camada: duas respostas para "o que conta" divergiriam na
 * primeira vez que uma delas mudasse.
 */
export async function contarPostsDoPerfil(viewer: Viewer, donoId: string): Promise<number> {
  const me = viewerProfileId(viewer);

  return prisma.post.count({
    where: { authorId: donoId, deletedAt: null, ...filtroDeVisibilidade(me, donoId) },
  });
}

/**
 * A lista do blog: fixados primeiro, na ordem em que foram fixados; depois
 * os demais, do mais recente para o mais antigo.
 *
 * A ordenação é **do banco**, numa consulta só. Ordenar em memória daria o
 * mesmo resultado hoje e deixaria de dar no dia em que a lista for paginada
 * — a primeira página traria os fixados que calhassem de estar nela.
 */
export async function postsDoPerfil(viewer: Viewer, donoId: string): Promise<PostNaLista[]> {
  const me = viewerProfileId(viewer);

  const posts = await prisma.post.findMany({
    where: { authorId: donoId, deletedAt: null, ...filtroDeVisibilidade(me, donoId) },
    orderBy: [
      // Nulo por último: no Postgres, `DESC` já põe NULL no fim.
      { pinnedAt: "desc" },
      { createdAt: "desc" },
    ],
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      readMinutes: true,
      createdAt: true,
      pinnedAt: true,
      audience: true,
      coverUrl: true,
      body: true,
    },
  });

  /*
   * Os fixados vêm por `pinnedAt desc`, que é do mais recente para o mais
   * antigo — e a RN39 pede **a ordem em que foram fixados**. Invertê-los
   * aqui é mais barato do que uma segunda consulta, e a lista é de três.
   */
  const fixados = posts.filter((p) => p.pinnedAt !== null).reverse();
  const demais = posts.filter((p) => p.pinnedAt === null);
  const ordenados = [...fixados, ...demais];

  const previas = await enderecosDeMidia(ordenados.map((p) => previaDoPost(p)));

  return ordenados.map((post, i) => ({
    id: post.id,
    slug: post.slug,
    titulo: post.title,
    resumo: post.excerpt,
    minutos: post.readMinutes,
    quando: post.createdAt,
    fixado: post.pinnedAt !== null,
    somenteCirculo: post.audience === "circle",
    comGif: imagensDoCorpo(post.body).some(ehGif),
    previa: previas.at(i) ?? null,
    imagens: (post.coverUrl ? 1 : 0) + imagensDoCorpo(post.body).length,
  }));
}

/**
 * RN39, regra da prévia: a capa; sem capa, a primeira imagem ou GIF do
 * texto; sem nenhuma, nulo — e a tela desenha a inicial do título.
 */
function previaDoPost(post: { coverUrl: string | null; body: unknown }): string | null {
  return post.coverUrl ?? imagensDoCorpo(post.body).at(0) ?? null;
}

/**
 * Os `src` de imagem dentro do documento do Tiptap, na ordem em que
 * aparecem.
 *
 * Percorre a árvore em vez de procurar por texto: o documento é JSON, e um
 * `JSON.stringify` seguido de regex acharia também a palavra "src" dentro
 * de um parágrafo que alguém escreveu.
 */
function midiasDoCorpo(body: unknown): { src: string; largura?: number; altura?: number }[] {
  const achados: { src: string; largura?: number; altura?: number }[] = [];

  const andar = (no: unknown) => {
    if (Array.isArray(no)) {
      no.forEach(andar);
      return;
    }
    if (!no || typeof no !== "object") return;

    const registro = no as { type?: unknown; attrs?: unknown; content?: unknown };
    if (registro.type === "image") {
      const attrs = registro.attrs as
        { src?: unknown; largura?: unknown; altura?: unknown } | undefined;
      if (typeof attrs?.src === "string") {
        achados.push({
          src: attrs.src,
          largura: typeof attrs.largura === "number" ? attrs.largura : undefined,
          altura: typeof attrs.altura === "number" ? attrs.altura : undefined,
        });
      }
    }
    if (registro.content) andar(registro.content);
  };

  andar(body);
  return achados;
}

function imagensDoCorpo(body: unknown): string[] {
  const achados: string[] = [];

  const andar = (no: unknown) => {
    if (Array.isArray(no)) {
      no.forEach(andar);
      return;
    }
    if (!no || typeof no !== "object") return;

    const registro = no as { type?: unknown; attrs?: unknown; content?: unknown };
    if (registro.type === "image") {
      const attrs = registro.attrs as { src?: unknown } | undefined;
      if (typeof attrs?.src === "string") achados.push(attrs.src);
    }
    if (registro.content) andar(registro.content);
  };

  andar(body);
  return achados;
}

/** GIF do GIPHY: endereço pronto, não caminho do depósito. */
function ehGif(src: string): boolean {
  return ehDoGiphy(src);
}

/**
 * RN39: fixar ou desafixar.
 *
 * A conferência do limite vive aqui **e** no gatilho. Aqui ela dá a frase
 * que a pessoa lê; o gatilho é quem segura duas abas clicando ao mesmo
 * tempo, em que as duas leituras veem 2 e as duas escritas passam.
 */
export async function alternarFixado(viewer: Viewer, postId: string, fixar: boolean) {
  const me = requireProfileId(viewer);

  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { id: true, authorId: true, pinnedAt: true },
  });
  if (!post) throw new NotFoundError("Post");
  if (post.authorId !== me) throw new ForbiddenError("Este post não é seu");

  if (fixar && post.pinnedAt === null) {
    const quantos = await prisma.post.count({
      where: { authorId: me, pinnedAt: { not: null }, deletedAt: null },
    });
    if (quantos >= MAXIMO_DE_FIXADOS) {
      throw new ForbiddenError(
        `Você pode fixar até ${MAXIMO_DE_FIXADOS} posts. Desafixe um antes.`,
      );
    }
  }

  try {
    await prisma.post.update({
      where: { id: postId },
      data: { pinnedAt: fixar ? new Date() : null },
    });
  } catch (error) {
    translateDatabaseError(error);
  }
}

/**
 * Apagar é lógico, como todo conteúdo do Hub.
 *
 * O endereço deixa de abrir, e a linha continua existindo — é dela que o
 * histórico de moderação depende, e é ela que impede o mesmo endereço de
 * ser reaproveitado por um post novo.
 */
export async function apagarPost(viewer: Viewer, postId: string) {
  const me = requireProfileId(viewer);

  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { authorId: true },
  });
  if (!post) throw new NotFoundError("Post");
  if (post.authorId !== me) throw new ForbiddenError("Este post não é seu");

  await prisma.post.update({
    where: { id: postId },
    data: { deletedAt: new Date(), pinnedAt: null },
  });
}

export type PostAberto = {
  id: string;
  slug: string;
  titulo: string;
  /** Documento do Tiptap. Quem desenha valida de novo antes de usar. */
  corpo: unknown;
  minutos: number;
  quando: Date;
  fixado: boolean;
  somenteCirculo: boolean;
  /** Endereço assinado da capa, ou nulo. */
  capa: string | null;
  autor: { id: string; handle: string; nome: string };
  souAutor: boolean;
  /** Os endereços das imagens do corpo, assinados, na ordem em que aparecem. */
  imagens: string[];
};

/**
 * Um post pelo endereço, dentro do perfil de quem escreveu.
 *
 * **Procura por `handle` e `slug`, nunca por id solto.** O endereço é
 * `/<handle>/<post>`, e o slug é único **por autor** — duas pessoas podem
 * ter "teoria-do-set". Buscar só pelo slug devolveria o post de outra
 * pessoa quando os dois existissem.
 *
 * Lança `NotFoundError` também quando o post existe e quem pede não pode
 * ver: **"não encontrado" e "não pode" respondem igual**, senão a tela
 * vira ferramenta de descobrir o que uma pessoa escreveu em particular.
 */
export async function postPorEndereco(
  viewer: Viewer,
  handle: string,
  slug: string,
): Promise<PostAberto> {
  const me = viewerProfileId(viewer);

  const post = await prisma.post.findFirst({
    where: {
      slug,
      deletedAt: null,
      author: { handle, deletedAt: null },
    },
    select: {
      id: true,
      slug: true,
      title: true,
      body: true,
      readMinutes: true,
      createdAt: true,
      pinnedAt: true,
      audience: true,
      coverUrl: true,
      author: { select: { id: true, handle: true, name: true } },
    },
  });

  if (!post || !post.author) throw new NotFoundError("Post");

  const souAutor = me === post.author.id;
  if (!souAutor && post.audience !== "everyone") throw new NotFoundError("Post");

  const doCorpo = imagensDoCorpo(post.body);
  const [capa, ...imagens] = await enderecosDeMidia([post.coverUrl, ...doCorpo]);

  return {
    id: post.id,
    slug: post.slug,
    titulo: post.title,
    corpo: post.body,
    minutos: post.readMinutes,
    quando: post.createdAt,
    fixado: post.pinnedAt !== null,
    somenteCirculo: post.audience === "circle",
    capa: capa ?? null,
    autor: { id: post.author.id, handle: post.author.handle, nome: post.author.name },
    souAutor,
    imagens: imagens.map((endereco, i) => endereco ?? doCorpo.at(i) ?? ""),
  };
}

/** O que a tela manda ao criar ou editar um post. */
export type PostParaSalvar = {
  titulo: string;
  documento: DocumentoEnviado;
  /** As mídias já guardadas, na ordem dos nós de imagem e GIF. */
  midias: { src: string; largura?: number; altura?: number }[];
  /** Caminho da capa no depósito, ou `null` para tirar. `undefined` = não mexer. */
  capa?: string | null;
  capaMedidas?: { largura: number; altura: number } | null;
};

/**
 * RN39: cria um post.
 *
 * O `excerpt` e o `readMinutes` são derivados **aqui**, e não na tela: a
 * lista é lida por quem ainda não abriu nada, e dois resumos diferentes
 * para o mesmo post seria o tipo de diferença que ninguém decidiu.
 *
 * O `slug` não é escrito: quem o preenche é o gatilho `posts_set_slug`,
 * que numera na colisão — dois posts com o mesmo título ganham `titulo` e
 * `titulo-2`, e ninguém perde o nome que quis.
 */
export async function criarPost(viewer: Viewer, entrada: PostParaSalvar) {
  const me = requireProfileId(viewer);
  const titulo = tituloDoPostSchema.parse(entrada.titulo);
  const documento = documentoEnviadoSchema.parse(entrada.documento);

  const texto = textoPuro(documento);

  /*
   * **RN39: 1.000 caracteres.** Eram 5.000 até 13 de dezembro de 2026,
   * quando o PO mudou. Post novo não tem passado, então aqui o limite é o
   * número, sem conversa — quem tem passado é `editarPost`.
   */
  if (texto.length > LIMITE_DO_CORPO) {
    throw new RuleViolationError(
      "RN39",
      `O texto passa de ${LIMITE_DO_CORPO.toLocaleString("pt-BR")} caracteres`,
    );
  }

  try {
    return await prisma.post.create({
      data: {
        authorId: me,
        title: titulo,
        body: montarDocumento(documento, entrada.midias) as Prisma.InputJsonValue,
        excerpt: resumoDoCorpo(texto),
        readMinutes: minutosDeLeitura(texto),
        coverUrl: entrada.capa ?? null,
        coverWidth: entrada.capaMedidas?.largura ?? null,
        coverHeight: entrada.capaMedidas?.altura ?? null,
      },
      select: { id: true, slug: true },
    });
  } catch (error) {
    translateDatabaseError(error);
  }
}

/**
 * RN39: edita um post.
 *
 * **Post se edita, ao contrário de contribuição (RN14).** São coisas
 * diferentes: contribuição é fala numa conversa, e corrigir o que já foi
 * dito muda o que os outros responderam. Post é texto de autor, e texto de
 * autor se revisa.
 *
 * `updated_at` muda; `created_at` não. A data que a lista mostra continua
 * sendo a de publicação — mudar a ordem da lista a cada correção de vírgula
 * faria a pessoa subir no próprio blog sem ter escrito nada.
 */
export async function editarPost(viewer: Viewer, postId: string, entrada: PostParaSalvar) {
  const me = requireProfileId(viewer);
  const titulo = tituloDoPostSchema.parse(entrada.titulo);
  const documento = documentoEnviadoSchema.parse(entrada.documento);

  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { authorId: true, body: true },
  });
  if (!post) throw new NotFoundError("Post");
  if (post.authorId !== me) throw new ForbiddenError("Este post não é seu");

  const texto = textoPuro(documento);

  /*
   * **O limite vale só para post novo** — decisão do PO em 13 de dezembro de
   * 2026, perguntado sobre o que fazer com os posts que já passavam de
   * 1.000. Um post de 3.200 caracteres continua editável e **não perde
   * texto**; o que ele não faz é crescer. Sem esse teto, mandar o `postId`
   * de um post longo publicaria texto de qualquer tamanho.
   */
  const corpoAtual = documentoEnviadoSchema.safeParse(post.body);
  const limite = limiteDoCorpo(corpoAtual.success ? textoPuro(corpoAtual.data).length : 0);
  if (texto.length > limite) {
    throw new RuleViolationError(
      "RN39",
      `O texto passa de ${limite.toLocaleString("pt-BR")} caracteres`,
    );
  }

  try {
    return await prisma.post.update({
      where: { id: postId },
      data: {
        title: titulo,
        body: montarDocumento(documento, entrada.midias) as Prisma.InputJsonValue,
        excerpt: resumoDoCorpo(texto),
        readMinutes: minutosDeLeitura(texto),
        // `undefined` é "não mexer": salvar o texto não pode apagar a capa.
        ...(entrada.capa === undefined
          ? {}
          : {
              coverUrl: entrada.capa,
              coverWidth: entrada.capaMedidas?.largura ?? null,
              coverHeight: entrada.capaMedidas?.altura ?? null,
            }),
      },
      select: { id: true, slug: true },
    });
  } catch (error) {
    translateDatabaseError(error);
  }
}

/**
 * As fotos que um post **já tem guardadas**, na ordem dos nós, com as
 * medidas.
 *
 * É o que resolve o atributo `guardada` que o editor manda ao salvar um post
 * que já tinha foto. A lista sai do banco, nunca do navegador: o número que
 * chega é um índice nela, e por isso o pior que um índice forjado consegue é
 * repetir uma foto que já era deste post.
 *
 * Exige ser o autor — a lista é de caminhos do depósito, e caminho de
 * depósito não é coisa que se entregue a quem passa.
 */
export async function fotosGuardadasDoPost(
  viewer: Viewer,
  postId: string,
): Promise<{ src: string; largura?: number; altura?: number }[]> {
  const me = requireProfileId(viewer);

  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { authorId: true, body: true },
  });
  if (!post) throw new NotFoundError("Post");
  if (post.authorId !== me) throw new ForbiddenError("Este post não é seu");

  return midiasDoCorpo(post.body);
}
