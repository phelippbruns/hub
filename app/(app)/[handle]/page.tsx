import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TelaDePerfil } from "@/features/perfil/tela";
import { getViewer } from "@/lib/auth/session";
import { perfilNaTela } from "@/lib/data/perfil";
import { NotFoundError } from "@/lib/data/errors";
import { enderecoDaTela } from "@/lib/rotas";
import { AbridorDeConversa } from "../abridor-de-conversa";

type Params = Promise<{ handle: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { handle } = await params;
  return { title: `@${handle} · Hub` };
}

/**
 * Tela 24: o perfil de outra pessoa, na raiz (`hub.app/lia`).
 *
 * Quem abrir o próprio @ é mandado para `/perfil`: é o mesmo perfil, e ter
 * dois endereços para a mesma tela confundiria o que é "meu".
 */
export default async function PerfilDeOutraPessoaPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{
    aba?: string;
    ordem?: string;
    post?: string;
    t?: string;
    evento?: string;
    ate?: string;
  }>;
}) {
  const { handle } = await params;
  const busca = await searchParams;
  const { aba, ordem, post, t, evento, ate } = busca;

  const viewer = await getViewer();
  try {
    const perfil = await perfilNaTela(viewer, handle);
    /*
     * **Com os parâmetros junto.** Um link para `/<meu handle>?post=x`
     * caía aqui e saía em `/perfil` limpo: o painel sumia, e ninguém
     * entendia por quê. Vale para `?post=`, `?aba=` e o que vier.
     */
    if (perfil.souEu) {
      const consulta = new URLSearchParams(
        Object.entries(await searchParams).filter(
          (par): par is [string, string] => typeof par[1] === "string",
        ),
      ).toString();
      redirect(consulta ? `/perfil?${consulta}` : "/perfil");
    }
  } catch (erro) {
    if (erro instanceof NotFoundError) notFound();
    throw erro;
  }

  // Item 11: o tópico das contribuições abre por cima do perfil.
  const daqui = enderecoDaTela(`/${handle}`, busca);

  return (
    <>
      <TelaDePerfil handle={handle} aba={aba} ordem={ordem} post={post} daqui={daqui} />
      <AbridorDeConversa daqui={daqui} busca={{ t, evento }} ordem={ordem} ate={ate} />
    </>
  );
}
