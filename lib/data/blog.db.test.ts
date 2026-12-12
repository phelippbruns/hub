import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { asViewer, db, makeProfile, resetDatabase } from "./testing/db";
import {
  alternarFixado,
  apagarPost,
  criarPost as publicarPost,
  editarPost,
  fotosGuardadasDoPost,
  postsDoPerfil,
} from "./blog";
import { LIMITE_DO_CORPO } from "@/features/perfil/blog/shared";
import type { Viewer } from "./viewer";

const asMember = (profileId: string): Viewer => ({ kind: "member", profileId });

/**
 * As regras do Blog e do Status **no banco** (Bloco 1).
 *
 * Por que aqui e não em teste de unidade: índice único parcial, gatilho e
 * RLS não existem em dublê. E as três regras desta rodada são todas do tipo
 * que só o banco garante quando duas requisições chegam juntas — a
 * conferência no app dá a mensagem boa, o banco é quem segura a corrida.
 */

const corpo = { type: "doc", content: [] };

async function criarPost(authorId: string, title: string, extras: object = {}) {
  return db.post.create({ data: { authorId, title, body: corpo, ...extras } });
}

beforeEach(resetDatabase);
afterAll(() => db.$disconnect());

describe("RN39: até 3 posts fixados por pessoa", () => {
  it("RN39: o gatilho recusa o quarto fixado", async () => {
    const pessoa = await makeProfile();
    for (const titulo of ["Um", "Dois", "Três"]) {
      await criarPost(pessoa.id, titulo, { pinnedAt: new Date() });
    }

    await expect(criarPost(pessoa.id, "Quatro", { pinnedAt: new Date() })).rejects.toThrow(/RN39/);
  });

  it("RN39: fixar o quarto por UPDATE também é recusado", async () => {
    const pessoa = await makeProfile();
    for (const titulo of ["Um", "Dois", "Três"]) {
      await criarPost(pessoa.id, titulo, { pinnedAt: new Date() });
    }
    const quarto = await criarPost(pessoa.id, "Quatro");

    await expect(
      db.post.update({ where: { id: quarto.id }, data: { pinnedAt: new Date() } }),
    ).rejects.toThrow(/RN39/);
  });

  it("RN39: post apagado não ocupa vaga de fixado", async () => {
    const pessoa = await makeProfile();
    for (const titulo of ["Um", "Dois"]) {
      await criarPost(pessoa.id, titulo, { pinnedAt: new Date() });
    }
    await criarPost(pessoa.id, "Apagado", { pinnedAt: new Date(), deletedAt: new Date() });

    // O terceiro vivo entra: o apagado não conta.
    await expect(criarPost(pessoa.id, "Três", { pinnedAt: new Date() })).resolves.toBeDefined();
  });

  it("RN39: o limite é por pessoa, não do Hub", async () => {
    const [uma, outra] = [await makeProfile(), await makeProfile()];
    for (const titulo of ["Um", "Dois", "Três"]) {
      await criarPost(uma.id, titulo, { pinnedAt: new Date() });
    }

    await expect(criarPost(outra.id, "Meu", { pinnedAt: new Date() })).resolves.toBeDefined();
  });
});

describe("o endereço do post sai do título", () => {
  it("dois posts com o mesmo título ganham endereços diferentes", async () => {
    const pessoa = await makeProfile();

    const um = await criarPost(pessoa.id, "Uma noite no galpão");
    const dois = await criarPost(pessoa.id, "Uma noite no galpão");

    expect(um.slug).toBe("uma-noite-no-galpao");
    expect(dois.slug).toBe("uma-noite-no-galpao-2");
  });

  it("o mesmo endereço pode existir em duas pessoas", async () => {
    const [uma, outra] = [await makeProfile(), await makeProfile()];

    const dela = await criarPost(uma.id, "Teoria do set");
    const dele = await criarPost(outra.id, "Teoria do set");

    // O endereço é /<handle>/<slug>: a unicidade é por autor, não pelo Hub.
    expect(dela.slug).toBe("teoria-do-set");
    expect(dele.slug).toBe("teoria-do-set");
  });

  it("título só de símbolos ainda ganha endereço", async () => {
    const pessoa = await makeProfile();

    const post = await criarPost(pessoa.id, "!!! ???");

    expect(post.slug).toBe("post");
  });

  /*
    **O endereço é escrito uma vez, no INSERT** — decisão de 11 de dezembro
    de 2026, que desfaz a de 12 de novembro ("mudar o título muda o
    endereço"). Está no `vacilos.md`: o endereço do post é o que se cola
    numa conversa, e um acerto de vírgula no título derrubava todos os links
    já compartilhados. Na tela custava mais: com o modal aberto em
    `?post=<slug>`, publicar a correção fazia o post **desaparecer**.
  */
  it("RN39: mudar o título não muda o endereço", async () => {
    const pessoa = await makeProfile();
    const post = await criarPost(pessoa.id, "Antes");

    const mesmoTitulo = await db.post.update({
      where: { id: post.id },
      data: { excerpt: "mexi só no corpo" },
    });
    expect(mesmoTitulo.slug).toBe("antes");

    const outroTitulo = await db.post.update({
      where: { id: post.id },
      data: { title: "Depois" },
    });
    expect(outroTitulo.title).toBe("Depois");
    expect(outroTitulo.slug).toBe("antes");
  });
});

describe("RN40: um status por vez, e o histórico guarda 8", () => {
  it("RN40: duas linhas sem fim para a mesma pessoa é recusado pelo banco", async () => {
    const pessoa = await makeProfile();
    await db.profileStatus.create({
      data: { profileId: pessoa.id, kind: "listening", text: "Cascade" },
    });

    await expect(
      db.profileStatus.create({
        data: { profileId: pessoa.id, kind: "reading", text: "Torto Arado" },
      }),
    ).rejects.toThrow(/profile_statuses_atual/);
  });

  it("RN40: duas pessoas têm, cada uma, o seu status de agora", async () => {
    const [uma, outra] = [await makeProfile(), await makeProfile()];
    await db.profileStatus.create({ data: { profileId: uma.id, kind: "custom", text: "Férias" } });

    await expect(
      db.profileStatus.create({ data: { profileId: outra.id, kind: "custom", text: "Férias" } }),
    ).resolves.toBeDefined();
  });

  it("RN40: encerrar o anterior libera a vaga", async () => {
    const pessoa = await makeProfile();
    const antigo = await db.profileStatus.create({
      data: { profileId: pessoa.id, kind: "listening", text: "Cascade" },
    });

    await db.profileStatus.update({ where: { id: antigo.id }, data: { endedAt: new Date() } });

    await expect(
      db.profileStatus.create({ data: { profileId: pessoa.id, kind: "working", text: "No Hub" } }),
    ).resolves.toBeDefined();
  });

  it("RN40: depois de 12 trocas, o histórico tem 8", async () => {
    const pessoa = await makeProfile();

    for (let i = 1; i <= 12; i++) {
      const atual = await db.profileStatus.create({
        data: { profileId: pessoa.id, kind: "custom", text: `Status ${i}` },
      });
      await db.profileStatus.update({
        where: { id: atual.id },
        // `ended_at` crescente, senão a poda não tem como ordenar.
        data: { endedAt: new Date(Date.now() + i * 1000) },
      });
    }

    const encerrados = await db.profileStatus.findMany({
      where: { profileId: pessoa.id, endedAt: { not: null } },
      orderBy: { endedAt: "desc" },
    });

    expect(encerrados).toHaveLength(8);
    // E são os 8 **últimos**, não os 8 primeiros.
    expect(encerrados[0]!.text).toBe("Status 12");
    expect(encerrados[7]!.text).toBe("Status 5");
  });

  it("RN40: a poda é por pessoa", async () => {
    const [uma, outra] = [await makeProfile(), await makeProfile()];
    const dela = await db.profileStatus.create({
      data: { profileId: uma.id, kind: "custom", text: "Dela" },
    });
    await db.profileStatus.update({ where: { id: dela.id }, data: { endedAt: new Date() } });

    for (let i = 1; i <= 10; i++) {
      const atual = await db.profileStatus.create({
        data: { profileId: outra.id, kind: "custom", text: `Dele ${i}` },
      });
      await db.profileStatus.update({
        where: { id: atual.id },
        data: { endedAt: new Date(Date.now() + i * 1000) },
      });
    }

    const sobrou = await db.profileStatus.count({ where: { profileId: uma.id } });
    expect(sobrou).toBe(1);
  });
});

describe("o RLS é a segunda barreira (regra de segurança 2)", () => {
  /**
   * O Prisma conecta como dono e ignora o RLS, então estes testes usam uma
   * conexão com papel comum. É a mesma receita de `privacidade.db.test.ts`.
   */
  it("post público aparece para visitante sem conta", async () => {
    const pessoa = await makeProfile();
    await criarPost(pessoa.id, "Público");

    const linhas = await asViewer(null, async (cliente) =>
      cliente.query(`SELECT title FROM posts`),
    );

    expect(linhas.rows).toHaveLength(1);
  });

  it("post apagado não aparece para ninguém de fora", async () => {
    const pessoa = await makeProfile();
    const outra = await makeProfile();
    await criarPost(pessoa.id, "Apagado", { deletedAt: new Date() });

    const linhas = await asViewer(outra.id, async (cliente) =>
      cliente.query(`SELECT title FROM posts`),
    );

    expect(linhas.rows).toHaveLength(0);
  });

  it("post de Círculo não vaza, nem para quem tem sessão", async () => {
    const pessoa = await makeProfile();
    const outra = await makeProfile();
    await criarPost(pessoa.id, "Reservado", { audience: "circle" });

    const deFora = await asViewer(outra.id, async (cliente) =>
      cliente.query(`SELECT title FROM posts`),
    );
    const deQuemEscreveu = await asViewer(pessoa.id, async (cliente) =>
      cliente.query(`SELECT title FROM posts`),
    );

    expect(deFora.rows).toHaveLength(0);
    expect(deQuemEscreveu.rows).toHaveLength(1);
  });

  it("ninguém escreve post no nome de outra pessoa", async () => {
    const pessoa = await makeProfile();
    const outra = await makeProfile();

    await expect(
      asViewer(outra.id, async (cliente) =>
        cliente.query(
          `INSERT INTO posts (author_id, title, body) VALUES ($1::uuid, 'Forjado', '{}'::jsonb)`,
          [pessoa.id],
        ),
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it("ninguém apaga nem fixa post de outra pessoa", async () => {
    const pessoa = await makeProfile();
    const outra = await makeProfile();
    const post = await criarPost(pessoa.id, "Meu");

    const apagou = await asViewer(outra.id, async (cliente) =>
      cliente.query(`UPDATE posts SET deleted_at = now() WHERE id = $1::uuid`, [post.id]),
    );

    // Sem erro: o RLS esconde a linha, então o UPDATE não acha o que mudar.
    expect(apagou.rowCount).toBe(0);
  });

  it("o status é público, e só a própria pessoa escreve o dela", async () => {
    const pessoa = await makeProfile();
    const outra = await makeProfile();
    await db.profileStatus.create({
      data: { profileId: pessoa.id, kind: "listening", text: "Cascade" },
    });

    const lido = await asViewer(outra.id, async (cliente) =>
      cliente.query(`SELECT text FROM profile_statuses`),
    );
    expect(lido.rows).toHaveLength(1);

    await expect(
      asViewer(outra.id, async (cliente) =>
        cliente.query(
          `INSERT INTO profile_statuses (profile_id, kind, text)
           VALUES ($1::uuid, 'custom', 'forjado')`,
          [pessoa.id],
        ),
      ),
    ).rejects.toThrow(/row-level security/i);
  });
});

describe("a lista do blog", () => {
  it("RN39: fixados primeiro, na ordem em que foram fixados", async () => {
    const pessoa = await makeProfile();
    const antigo = await criarPost(pessoa.id, "Antigo");
    const meio = await criarPost(pessoa.id, "Meio");
    const novo = await criarPost(pessoa.id, "Novo");

    // Fixa o mais antigo primeiro, depois o mais novo. A ordem dos fixados
    // é a de fixação, não a de publicação.
    await db.post.update({ where: { id: antigo.id }, data: { pinnedAt: new Date(2026, 0, 1) } });
    await db.post.update({ where: { id: novo.id }, data: { pinnedAt: new Date(2026, 0, 2) } });

    const lista = await postsDoPerfil(asMember(pessoa.id), pessoa.id);

    expect(lista.map((p) => p.titulo)).toEqual(["Antigo", "Novo", "Meio"]);
    expect(lista.slice(0, 2).every((p) => p.fixado)).toBe(true);
    expect(lista[2]!.id).toBe(meio.id);
  });

  it("sem fixado nenhum, é do mais recente para o mais antigo", async () => {
    const pessoa = await makeProfile();
    await criarPost(pessoa.id, "Primeiro", { createdAt: new Date(2026, 0, 1) });
    await criarPost(pessoa.id, "Segundo", { createdAt: new Date(2026, 0, 2) });

    const lista = await postsDoPerfil(asMember(pessoa.id), pessoa.id);

    expect(lista.map((p) => p.titulo)).toEqual(["Segundo", "Primeiro"]);
  });

  it("post apagado não aparece na lista, nem para o dono", async () => {
    const pessoa = await makeProfile();
    await criarPost(pessoa.id, "Vivo");
    await criarPost(pessoa.id, "Apagado", { deletedAt: new Date() });

    const lista = await postsDoPerfil(asMember(pessoa.id), pessoa.id);

    expect(lista.map((p) => p.titulo)).toEqual(["Vivo"]);
  });

  it("post de Círculo não é entregue a quem não é o dono", async () => {
    const pessoa = await makeProfile();
    const outra = await makeProfile();
    await criarPost(pessoa.id, "Público");
    await criarPost(pessoa.id, "Reservado", { audience: "circle" });

    const deFora = await postsDoPerfil(asMember(outra.id), pessoa.id);
    const semConta = await postsDoPerfil({ kind: "anonymous" }, pessoa.id);
    const doDono = await postsDoPerfil(asMember(pessoa.id), pessoa.id);

    expect(deFora.map((p) => p.titulo)).toEqual(["Público"]);
    expect(semConta.map((p) => p.titulo)).toEqual(["Público"]);
    expect(doDono).toHaveLength(2);
  });
});

describe("RN39: a prévia e a contagem de imagens", () => {
  const corpoComImagem = (srcs: string[]) => ({
    type: "doc",
    content: srcs.map((src) => ({ type: "image", attrs: { src } })),
  });

  it("sem imagem nenhuma, a prévia é nula — a tela desenha a inicial", async () => {
    const pessoa = await makeProfile();
    await criarPost(pessoa.id, "Só texto");

    const [post] = await postsDoPerfil(asMember(pessoa.id), pessoa.id);

    expect(post?.previa).toBeNull();
    expect(post?.imagens).toBe(0);
  });

  it("a capa vence a primeira imagem do texto", async () => {
    const pessoa = await makeProfile();
    await criarPost(pessoa.id, "Com capa", {
      coverUrl: "https://exemplo.test/capa.webp",
      body: corpoComImagem(["https://exemplo.test/dentro.webp"]),
    });

    const [post] = await postsDoPerfil(asMember(pessoa.id), pessoa.id);

    expect(post?.previa).toBe("https://exemplo.test/capa.webp");
    expect(post?.imagens).toBe(2);
  });

  it("sem capa, a prévia é a primeira imagem do texto", async () => {
    const pessoa = await makeProfile();
    await criarPost(pessoa.id, "Sem capa", {
      body: corpoComImagem(["https://exemplo.test/a.webp", "https://exemplo.test/b.webp"]),
    });

    const [post] = await postsDoPerfil(asMember(pessoa.id), pessoa.id);

    expect(post?.previa).toBe("https://exemplo.test/a.webp");
    expect(post?.imagens).toBe(2);
  });

  it("GIF do GIPHY no corpo acende o selo", async () => {
    const pessoa = await makeProfile();
    await criarPost(pessoa.id, "Com GIF", {
      body: corpoComImagem(["https://media.giphy.com/media/abc/giphy.gif"]),
    });
    await criarPost(pessoa.id, "Sem GIF", {
      body: corpoComImagem(["https://exemplo.test/foto.webp"]),
    });

    const lista = await postsDoPerfil(asMember(pessoa.id), pessoa.id);
    const comGif = lista.find((p) => p.titulo === "Com GIF");
    const semGif = lista.find((p) => p.titulo === "Sem GIF");

    expect(comGif?.comGif).toBe(true);
    expect(semGif?.comGif).toBe(false);
  });

  /**
   * A armadilha que a varredura da árvore evita: procurar `"src"` num
   * `JSON.stringify` do documento acharia também a palavra dentro de um
   * parágrafo que alguém escreveu.
   */
  it('a palavra "src" num parágrafo não vira imagem', async () => {
    const pessoa = await makeProfile();
    await criarPost(pessoa.id, "Falando de código", {
      body: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: 'o atributo src="foto.webp"' }] },
        ],
      },
    });

    const [post] = await postsDoPerfil(asMember(pessoa.id), pessoa.id);

    expect(post?.imagens).toBe(0);
    expect(post?.previa).toBeNull();
  });
});

describe("RN39: fixar, desafixar e apagar", () => {
  it("RN39: fixar o quarto dá a frase, e não o erro do banco", async () => {
    const pessoa = await makeProfile();
    for (const t of ["Um", "Dois", "Três"]) {
      await criarPost(pessoa.id, t, { pinnedAt: new Date() });
    }
    const quarto = await criarPost(pessoa.id, "Quatro");

    await expect(alternarFixado(asMember(pessoa.id), quarto.id, true)).rejects.toThrow(
      /até 3 posts/,
    );
  });

  it("RN39: desafixar libera a vaga", async () => {
    const pessoa = await makeProfile();
    const posts = [];
    for (const t of ["Um", "Dois", "Três"]) {
      posts.push(await criarPost(pessoa.id, t, { pinnedAt: new Date() }));
    }
    const quarto = await criarPost(pessoa.id, "Quatro");

    await alternarFixado(asMember(pessoa.id), posts[0]!.id, false);
    await alternarFixado(asMember(pessoa.id), quarto.id, true);

    const lista = await postsDoPerfil(asMember(pessoa.id), pessoa.id);
    expect(
      lista
        .filter((p) => p.fixado)
        .map((p) => p.titulo)
        .sort(),
    ).toEqual(["Dois", "Quatro", "Três"]);
  });

  it("ninguém fixa nem apaga post de outra pessoa", async () => {
    const pessoa = await makeProfile();
    const outra = await makeProfile();
    const post = await criarPost(pessoa.id, "Meu");

    await expect(alternarFixado(asMember(outra.id), post.id, true)).rejects.toThrow(/não é seu/);
    await expect(apagarPost(asMember(outra.id), post.id)).rejects.toThrow(/não é seu/);
  });

  it("apagar é lógico, e desafixa junto", async () => {
    const pessoa = await makeProfile();
    const post = await criarPost(pessoa.id, "Vai sair", { pinnedAt: new Date() });

    await apagarPost(asMember(pessoa.id), post.id);

    const linha = await db.post.findUnique({ where: { id: post.id } });
    expect(linha?.deletedAt).not.toBeNull();
    expect(linha?.pinnedAt).toBeNull();
    // A linha continua existindo: é ela que impede o endereço ser reusado.
    expect(linha?.slug).toBe("vai-sair");
  });
});

/**
 * **Editar um post não apaga as fotos dele.**
 *
 * Era o que acontecia até 11 de dezembro de 2026, e não em silêncio: o
 * documento guardado tem `src`, o editor não declara esse campo e devolvia
 * um nó de imagem sem atributo nenhum, que o Zod do servidor recusa. Salvar
 * respondia "Confira o post" e **não gravava nada** — a edição de qualquer
 * post com foto estava travada. O PO relatou como "ao editar um post que já
 * tem foto, elas não abrem em thumb e não é possível remover as fotos".
 *
 * O caminho novo é o atributo `guardada`: o navegador manda o **índice** da
 * foto na lista que este post já tem, e quem resolve é `fotosGuardadasDoPost`,
 * lendo o banco. Estes testes exercitam os dois lados que importam — a foto
 * sobrevive, e o índice não alcança foto de outra pessoa.
 */
describe("RN39: editar preserva as fotos que o post já tinha", () => {
  const corpoComImagem = (srcs: string[]) => ({
    type: "doc",
    content: srcs.map((src) => ({ type: "image", attrs: { src, largura: 800, altura: 600 } })),
  });

  it("devolve as fotos guardadas, na ordem dos nós e com as medidas", async () => {
    const pessoa = await makeProfile();
    const post = await criarPost(pessoa.id, "Com fotos", {
      body: corpoComImagem(["posts/a.webp", "posts/b.webp"]),
    });

    const fotos = await fotosGuardadasDoPost(asMember(pessoa.id), post.id);

    expect(fotos).toEqual([
      { src: "posts/a.webp", largura: 800, altura: 600 },
      { src: "posts/b.webp", largura: 800, altura: 600 },
    ]);
  });

  it("o documento salvo conserva a foto quando o editor manda o índice", async () => {
    const pessoa = await makeProfile();
    const post = await criarPost(pessoa.id, "Antes", {
      body: corpoComImagem(["posts/a.webp"]),
    });

    const guardadas = await fotosGuardadasDoPost(asMember(pessoa.id), post.id);

    await editarPost(asMember(pessoa.id), post.id, {
      titulo: "Depois",
      documento: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Só mexi no título." }] },
          { type: "image", attrs: { guardada: 0 } },
        ],
      },
      // É o que a ação monta a partir de `guardada`.
      midias: [guardadas[0]!],
    });

    const salvo = await db.post.findUniqueOrThrow({ where: { id: post.id } });
    expect(fotosGuardadasDoCorpo(salvo.body)).toEqual(["posts/a.webp"]);
  });

  it("a lista é só de quem escreveu: a foto de outra pessoa não é alcançável", async () => {
    const dona = await makeProfile();
    const outra = await makeProfile();
    const post = await criarPost(dona.id, "Meu", { body: corpoComImagem(["posts/segredo.webp"]) });

    await expect(fotosGuardadasDoPost(asMember(outra.id), post.id)).rejects.toThrow();
  });
});

/** Os `src` de imagem de um corpo guardado, para as asserções acima. */
function fotosGuardadasDoCorpo(body: unknown): string[] {
  const achados: string[] = [];
  const andar = (no: unknown) => {
    if (Array.isArray(no)) return no.forEach(andar);
    if (!no || typeof no !== "object") return;
    const registro = no as { type?: unknown; attrs?: unknown; content?: unknown };
    if (registro.type === "image") {
      const src = (registro.attrs as { src?: unknown } | undefined)?.src;
      if (typeof src === "string") achados.push(src);
    }
    if (registro.content) andar(registro.content);
  };
  andar(body);
  return achados;
}

/**
 * **O endereço do post não muda quando o título muda** (11 de dezembro de
 * 2026).
 *
 * O gatilho regerava o slug a cada troca de título, e isso derrubava duas
 * coisas de uma vez: o `?post=` que estava aberto deixava de apontar para
 * post nenhum — o modal desmontava e o post desaparecia da tela ao publicar
 * a correção — e todo link `/<handle>/<post>` já compartilhado virava 404.
 */
describe("RN39: o slug do post é escrito uma vez", () => {
  it("RN39: trocar o título não troca o endereço", async () => {
    const pessoa = await makeProfile();
    const post = await criarPost(pessoa.id, "Post diag");
    expect(post.slug).toBe("post-diag");

    const salvo = await editarPost(asMember(pessoa.id), post.id, {
      titulo: "Post diag dois",
      documento: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "um texto" }] }],
      },
      midias: [],
    });

    const noBanco = await db.post.findUniqueOrThrow({
      where: { id: post.id },
      select: { slug: true, title: true },
    });
    expect(noBanco.title).toBe("Post diag dois");
    expect(noBanco.slug).toBe("post-diag");
    // E o que a ação devolve é o que a barra de endereço vai usar.
    expect(salvo?.slug).toBe("post-diag");
  });
});

/**
 * **RN39: 1.000 caracteres, e o limite vale só para post novo.**
 *
 * O número mudou em 13 de dezembro de 2026 (eram 5.000) e o PO escolheu o
 * que fazer com quem já tinha post maior: "o limite vale só para post novo".
 * Post antigo longo continua editável e não perde texto — só não cresce.
 *
 * Aqui, e não na jornada: quem recusa é o servidor, e a tela é a segunda
 * barreira. Trava só na tela é trava que a próxima ação ignora.
 */
describe("RN39: o limite do corpo do post", () => {
  /** Um documento com exatamente `quantos` caracteres de texto. */
  function documentoDe(quantos: number) {
    return {
      type: "doc" as const,
      content: [
        {
          type: "paragraph" as const,
          content: [{ type: "text" as const, text: "a".repeat(quantos) }],
        },
      ],
    };
  }

  it("post novo para em 1.000", async () => {
    const pessoa = await makeProfile({ name: "Lia Souza", handle: "lia" });

    await expect(
      publicarPost(asMember(pessoa.id), {
        titulo: "No limite",
        documento: documentoDe(LIMITE_DO_CORPO),
        midias: [],
      }),
    ).resolves.toBeTruthy();

    await expect(
      publicarPost(asMember(pessoa.id), {
        titulo: "Passou",
        documento: documentoDe(LIMITE_DO_CORPO + 1),
        midias: [],
      }),
    ).rejects.toThrow(/1.000 caracteres/);
  });

  it("post antigo longo continua editável, e não cresce", async () => {
    const pessoa = await makeProfile({ name: "Jo Ramos", handle: "jo" });

    /*
     * Um post de 3.200 caracteres como os que existiam antes da mudança.
     * Ele entra pelo banco porque `criarPost` hoje o recusaria — que é
     * exatamente o ponto: o passado passou, e esta regra é sobre ele.
     */
    const antigo = await db.post.create({
      data: {
        authorId: pessoa.id,
        title: "Post antigo",
        body: documentoDe(3200),
        excerpt: "antigo",
        readMinutes: 5,
      },
      select: { id: true },
    });

    // Reescrever dentro do tamanho que ele já tinha: passa.
    await expect(
      editarPost(asMember(pessoa.id), antigo.id, {
        titulo: "Post antigo",
        documento: documentoDe(3200),
        midias: [],
      }),
    ).resolves.toBeTruthy();

    // Cortar: passa, claro.
    await expect(
      editarPost(asMember(pessoa.id), antigo.id, {
        titulo: "Post antigo",
        documento: documentoDe(900),
        midias: [],
      }),
    ).resolves.toBeTruthy();
  });

  it("e o post antigo não vira porta para texto de qualquer tamanho", async () => {
    const pessoa = await makeProfile({ name: "Rafa Dias", handle: "rafa" });

    const antigo = await db.post.create({
      data: {
        authorId: pessoa.id,
        title: "Post antigo",
        body: documentoDe(3200),
        excerpt: "antigo",
        readMinutes: 5,
      },
      select: { id: true },
    });

    /*
     * Sem este teto, mandar o `postId` de um post longo publicaria texto de
     * qualquer tamanho — o limite não valeria para ninguém que tivesse um
     * post grande.
     */
    await expect(
      editarPost(asMember(pessoa.id), antigo.id, {
        titulo: "Post antigo",
        documento: documentoDe(3201),
        midias: [],
      }),
    ).rejects.toThrow(/3.200 caracteres/);
  });
});
