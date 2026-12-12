import type { Metadata } from "next";
import { TelaDePerfil } from "@/features/perfil/tela";
import { getViewer } from "@/lib/auth/session";
import { meuHandle } from "@/lib/data/profiles";
import { enderecoDaTela } from "@/lib/rotas";
import { AbridorDeConversa } from "../abridor-de-conversa";

export const metadata: Metadata = { title: "Perfil · Hub" };

/** Tela 21: o perfil próprio, com a Coleção. */
export default async function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<{
    aba?: string;
    ordem?: string;
    post?: string;
    t?: string;
    evento?: string;
    ate?: string;
  }>;
}) {
  const busca = await searchParams;
  const { aba, ordem, post, t, evento, ate } = busca;
  const viewer = await getViewer();
  const handle = await meuHandle(viewer);
  // Item 11: o tópico das contribuições abre por cima do perfil.
  const daqui = enderecoDaTela("/perfil", busca);

  return (
    <>
      <TelaDePerfil handle={handle} aba={aba} ordem={ordem} post={post} daqui={daqui} />
      <AbridorDeConversa daqui={daqui} busca={{ t, evento }} ordem={ordem} ate={ate} />
    </>
  );
}
