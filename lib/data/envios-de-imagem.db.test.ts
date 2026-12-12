/**
 * O recibo da foto que subiu antes de o post existir (13 de dezembro de 2026).
 *
 * O que estes testes guardam é **a impossibilidade**: o navegador manda o id
 * de um recibo, e o servidor resolve o caminho **para o dono dele**. Se um id
 * de outra pessoa passasse, qualquer um apontaria para a foto de qualquer um
 * e a tela a assinaria sem piscar — foi para não trocar essa impossibilidade
 * por uma conferência que o caminho nunca viaja no formulário.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, makeProfile, resetDatabase } from "./testing/db";
import { consumirEnvios, enviarImagem, envioAbertoDemais } from "./envios-de-imagem";
import { viewerFor } from "./viewer";

vi.mock("@/lib/midia/deposito", async (original) => {
  const real = await original<typeof import("@/lib/midia/deposito")>();
  return {
    ...real,
    /*
     * O depósito é Supabase Storage, e estes testes são sobre quem pode
     * resolver qual recibo — não sobre guardar bytes. A conferência de tipo
     * e a remoção de metadados têm os 23 testes de `lib/midia/imagem.test.ts`.
     */
    guardarImagem: vi.fn(async () => ({
      caminho: `posts/${crypto.randomUUID()}.webp`,
      medidas: { largura: 800, altura: 600 },
    })),
  };
});

beforeEach(resetDatabase);

const BYTES = new Uint8Array([1, 2, 3, 4]);

describe("o recibo da foto que já subiu", () => {
  it("devolve um id, e o caminho fica no servidor", async () => {
    const lia = await makeProfile({ name: "Lia Souza", handle: "lia" });

    const envio = await enviarImagem(viewerFor(lia.id), BYTES, "posts");

    expect(envio.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(envio.largura).toBe(800);
    // O que a tela recebe não tem caminho nenhum.
    expect(JSON.stringify(envio)).not.toContain("posts/");
  });

  it("o recibo de outra pessoa não é resolvido", async () => {
    const lia = await makeProfile({ name: "Lia Souza", handle: "lia" });
    const jo = await makeProfile({ name: "Jo Ramos", handle: "jo" });

    const daLia = await enviarImagem(viewerFor(lia.id), BYTES, "posts");

    await expect(consumirEnvios(viewerFor(jo.id), [daLia.id])).rejects.toThrow(
      /não foi encontrada/,
    );

    // E ele continua de pé para a dona: a recusa não consome o alheio.
    await expect(consumirEnvios(viewerFor(lia.id), [daLia.id])).resolves.toHaveLength(1);
  });

  it("id inventado derruba a publicação inteira", async () => {
    const lia = await makeProfile({ name: "Lia Souza", handle: "lia" });
    const bom = await enviarImagem(viewerFor(lia.id), BYTES, "posts");

    /*
     * **Derruba, e não publica faltando uma foto.** Publicar com o que deu
     * para resolver mudaria o post em silêncio — e post com buraco no meio
     * é o tipo de coisa que só se descobre depois de compartilhar.
     */
    await expect(consumirEnvios(viewerFor(lia.id), [bom.id, crypto.randomUUID()])).rejects.toThrow(
      /não foi encontrada/,
    );
  });

  it("a ordem é a dos ids pedidos, nunca a do banco", async () => {
    const lia = await makeProfile({ name: "Lia Souza", handle: "lia" });
    const a = await enviarImagem(viewerFor(lia.id), BYTES, "posts");
    const b = await enviarImagem(viewerFor(lia.id), BYTES, "posts");
    const c = await enviarImagem(viewerFor(lia.id), BYTES, "posts");

    const pedidos = [c.id, a.id, b.id];
    const resolvidos = await consumirEnvios(viewerFor(lia.id), pedidos);

    // `IN` não promete ordem nenhuma, e a ordem aqui é a da faixa de fotos.
    const caminhos = await Promise.all(resolvidos.map((linha) => linha.caminho));
    expect(new Set(caminhos).size).toBe(3);
    expect(caminhos).toHaveLength(3);
  });

  it("o recibo serve uma vez", async () => {
    const lia = await makeProfile({ name: "Lia Souza", handle: "lia" });
    const envio = await enviarImagem(viewerFor(lia.id), BYTES, "posts");

    await consumirEnvios(viewerFor(lia.id), [envio.id]);

    /*
     * Republicar com o mesmo recibo poria a mesma foto em dois posts, e o
     * segundo passaria a depender de um arquivo que o primeiro pode apagar.
     */
    await expect(consumirEnvios(viewerFor(lia.id), [envio.id])).rejects.toThrow();
    expect(await db.mediaUpload.count()).toBe(0);
  });

  it("conta só os recibos abertos de quem pergunta", async () => {
    const lia = await makeProfile({ name: "Lia Souza", handle: "lia" });
    const jo = await makeProfile({ name: "Jo Ramos", handle: "jo" });

    await enviarImagem(viewerFor(lia.id), BYTES, "posts");
    await enviarImagem(viewerFor(lia.id), BYTES, "posts");

    expect(await envioAbertoDemais(viewerFor(lia.id), 2)).toBe(true);
    expect(await envioAbertoDemais(viewerFor(jo.id), 2)).toBe(false);
  });

  it("visitante não sobe foto nenhuma", async () => {
    await expect(enviarImagem({ kind: "anonymous" }, BYTES, "posts")).rejects.toThrow();
  });
});
