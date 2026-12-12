import { haQuantoTempo } from "@/lib/tempo";
import type { PostAberto } from "@/lib/data/blog";
import { DocumentoDoPost } from "./documento";
import { ConversarSobreOPost } from "./cabine";

/**
 * O miolo do post dentro do modal: capa, título, contexto e o texto.
 *
 * É Server Component de propósito — o corpo é desenhado no servidor, a
 * partir do JSON validado, e nenhuma string de HTML atravessa a fronteira
 * (regra de segurança 8).
 */
export function CorpoDoPost({ post }: { post: PostAberto }) {
  return (
    <article className="flex flex-col gap-3">
      {post.capa ? (
        <span className="bg-lavender block aspect-[16/8] overflow-hidden rounded-md">
          {/* eslint-disable-next-line @next/next/no-img-element -- endereço assinado, de validade curta */}
          <img src={post.capa} alt="" decoding="async" className="size-full object-cover" />
        </span>
      ) : null}

      {/* `wrap-anywhere`: título é texto de gente. */}
      <h1 className="text-title text-ink wrap-anywhere">{post.titulo}</h1>

      <DocumentoDoPost corpo={post.corpo} imagens={post.imagens} autor={post.autor.nome} />

      {/*
        **Título, texto e então a data** — item 9 do PDF "Correções global"
        (PO, 12 de dezembro de 2026): "a ordem deve ser Titulo, texto do
        post, data". A linha ficava acima do título, e com ela o leitor
        encontrava o contexto antes de saber do que se tratava.

        **E o tempo de leitura saiu da tela**, pelo mesmo item ("não é
        necessário o tempo de leitura"). A coluna `read_minutes` e o cálculo
        **ficam**: apagar coluna por um texto que saiu da tela é migration
        por nada, e ela é a base de qualquer prévia futura. Este era o único
        lugar que a mostrava — a lista do perfil já tinha perdido em 10 de
        dezembro.
      */}
      <span className="text-caption text-inkMuted">
        {post.fixado ? "Fixado no perfil · " : null}
        {haQuantoTempo(post.quando)}
        {post.souAutor && post.somenteCirculo ? " · só Círculo" : null}
      </span>

      {post.souAutor ? null : (
        <ConversarSobreOPost
          profileId={post.autor.id}
          nome={post.autor.nome}
          titulo={post.titulo}
        />
      )}
    </article>
  );
}
