import { prisma } from "./prisma";
import { requireProfileId, type Viewer } from "./viewer";
import { guardarImagem } from "@/lib/midia/deposito";
import { TAMANHO_MAXIMO, TAMANHO_MAXIMO_EM_MB } from "@/lib/midia/limites";
import type { PastaDeImagem } from "@/lib/midia/limites";
import { ImagemRecusada } from "@/lib/midia/imagem";

/**
 * A foto sobe **antes** de a contribuição ou o post existirem.
 *
 * **Por que existe.** Todas as fotos viajavam juntas no envio, e a
 * plataforma onde o Hub roda corta a requisição em 4,5 MB: o PO levou um
 * 413 ao pôr quatro fotos num post, em 13 de dezembro de 2026, sem nenhuma
 * explicação na tela. O limite por foto é 4 MB, então **duas já
 * estouravam** — e a contribuição, que tinha acabado de ganhar três fotos,
 * carregava o mesmo defeito sem ninguém ter esbarrado nele ainda.
 *
 * Cada foto numa requisição só dela faz o limite de 4,5 MB valer por foto,
 * e aí o nosso próprio teto de 4 MB é o que manda — que é como deve ser:
 * quem recusa é a regra do Hub, com a frase do Hub, não um corte de
 * infraestrutura.
 *
 * **O navegador recebe um id, nunca um caminho.** É a mesma impossibilidade
 * que o documento do post já tinha com o índice do arquivo
 * (`lib/data/documento-do-post.ts`): se o formulário pudesse nomear um
 * caminho no depósito, qualquer pessoa apontaria para a foto de outra, e a
 * tela a assinaria sem piscar. A alternativa era trocar uma impossibilidade
 * por uma conferência, e conferência tem furo.
 */

/** O que a tela guarda de cada foto que já subiu. */
export type EnvioDeImagem = {
  id: string;
  largura: number | null;
  altura: number | null;
};

/**
 * Guarda uma imagem no depósito e devolve o recibo.
 *
 * A conferência de tipo pelos bytes e a remoção dos metadados de localização
 * continuam dentro de `guardarImagem` — este caminho não as contorna, ele
 * só chega mais cedo.
 */
export async function enviarImagem(
  viewer: Viewer,
  bytes: Uint8Array,
  pasta: PastaDeImagem,
): Promise<EnvioDeImagem> {
  const me = requireProfileId(viewer);

  if (bytes.byteLength > TAMANHO_MAXIMO) {
    throw new ImagemRecusada(`A imagem passa de ${TAMANHO_MAXIMO_EM_MB} MB.`);
  }

  const guardada = await guardarImagem(bytes, pasta);

  const linha = await prisma.mediaUpload.create({
    data: {
      profileId: me,
      path: guardada.caminho,
      width: guardada.medidas.largura,
      height: guardada.medidas.altura,
    },
    select: { id: true, width: true, height: true },
  });

  return { id: linha.id, largura: linha.width, altura: linha.height };
}

/** Uma foto que já subiu, resolvida para quem vai publicá-la. */
export type ImagemEnviada = {
  caminho: string;
  largura: number | null;
  altura: number | null;
};

/**
 * Troca os ids que o navegador mandou pelos caminhos no depósito.
 *
 * **Só os seus.** A consulta filtra por `profileId`, então um id de outra
 * pessoa simplesmente não é encontrado — e id que não é encontrado derruba
 * a publicação inteira, em vez de publicar faltando uma foto. A ordem é a
 * dos ids pedidos, que é a ordem em que a pessoa escolheu; `IN` não promete
 * ordem nenhuma.
 *
 * **Consumir apaga a linha.** O recibo serve uma vez: sem isso, republicar
 * com o mesmo id duplicaria a foto em dois posts e o segundo passaria a
 * depender de um arquivo que o primeiro pode apagar.
 */
export async function consumirEnvios(viewer: Viewer, ids: string[]): Promise<ImagemEnviada[]> {
  const me = requireProfileId(viewer);
  if (ids.length === 0) return [];

  const linhas = await prisma.mediaUpload.findMany({
    where: { id: { in: ids }, profileId: me },
    select: { id: true, path: true, width: true, height: true },
  });

  const porId = new Map(linhas.map((linha) => [linha.id, linha]));
  const resolvidas = ids.map((id) => porId.get(id));

  if (resolvidas.some((linha) => linha === undefined)) {
    throw new ImagemRecusada("Uma das fotos não foi encontrada. Escolha de novo.");
  }

  await prisma.mediaUpload.deleteMany({ where: { id: { in: ids }, profileId: me } });

  return resolvidas.map((linha) => ({
    caminho: linha!.path,
    largura: linha!.width,
    altura: linha!.height,
  }));
}

/**
 * Quantos recibos abertos a pessoa tem.
 *
 * É o teto contra quem subisse foto sem nunca publicar: o depósito é
 * privado e não cobra nada por arquivo solto, mas linha sem dono útil é
 * lixo que cresce. Limpar o **arquivo** do depósito é a parte que falta, e
 * está na `pendencias.md`.
 */
export async function envioAbertoDemais(viewer: Viewer, teto: number): Promise<boolean> {
  const me = requireProfileId(viewer);
  const abertos = await prisma.mediaUpload.count({ where: { profileId: me } });
  return abertos >= teto;
}
