"use server";

import { getViewer } from "@/lib/auth/session";
import { dispensarItemDoFeed, type TipoDeItemDoFeed } from "@/lib/data/inicio";
import { revalidatePath } from "next/cache";

/**
 * O × do cartão: tira o item do Início sem abri-lo (F25).
 *
 * **O id de quem está pedindo vem da sessão, nunca do formulário.** Só o
 * `tipo` e o `objetoId` chegam de fora, e os dois são conferidos — o tipo
 * contra a lista fechada aqui, e o `objetoId` pelo banco, que exige uuid.
 * Dispensar um item que não existe não é perigoso: ele grava uma marca que
 * nenhuma leitura vai achar.
 *
 * `revalidatePath` porque o feed é renderizado no servidor: sem ele o cartão
 * continua na tela até a próxima navegação.
 */
export async function dispensar(tipo: string, objetoId: string): Promise<void> {
  const tipos: TipoDeItemDoFeed[] = ["topico", "evento", "post"];
  if (!tipos.includes(tipo as TipoDeItemDoFeed)) return;

  const viewer = await getViewer();
  await dispensarItemDoFeed(viewer, tipo as TipoDeItemDoFeed, objetoId);

  revalidatePath("/inicio");
}
