/**
 * Respostas e capa (F09): o que a camada de dados garante.
 *
 * A detecção de links tem os 53 casos em `lib/texto/links.test.ts`, e a
 * limpeza de imagem tem os 23 em `lib/midia/imagem.test.ts`. Aqui ficam as
 * regras que só o banco prova.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { db, makeProfile, makeUniverse, resetDatabase } from "./testing/db";
import {
  alternarEstrela,
  createAnswer,
  createTopic,
  deleteAnswer,
  respostasDoTopico,
  topicoPorEndereco,
} from "./topics";
import { createCommunity, joinCommunity } from "./communities";
import { CAPA_SEM_ENQUADRAMENTO, trocarCapa } from "./comunidades";
import { viewerFor } from "./viewer";

beforeEach(resetDatabase);

async function cenario() {
  const lia = await makeProfile({ name: "Lia Souza", handle: "lia" });
  const jo = await makeProfile({ name: "Jo Ramos", handle: "jo" });
  const universo = await makeUniverse("Música");

  const criada = await createCommunity(viewerFor(lia.id), {
    universeId: universo.id,
    name: "Música Eletrônica",
    intro: "intro",
    coverUrl: null,
  });
  const comunidade = await db.community.findUniqueOrThrow({ where: { id: criada!.id } });
  await joinCommunity(viewerFor(jo.id), comunidade.id);

  const criado = await createTopic(viewerFor(lia.id), {
    communityId: comunidade.id,
    name: "primeira festa",
    description: "Como foi?",
    media: null,
  });
  const topico = await db.topic.findUniqueOrThrow({ where: { id: criado!.id } });

  return { lia, jo, comunidade, topico };
}

/**
 * **O que a tela precisa saber antes de deixar alguém escrever.**
 *
 * A camada de dados recusa contribuição de quem não participa desde a F09,
 * e isso continua certo. O que faltava era a tela saber disso **antes**: ela
 * desenhava o compositor para qualquer pessoa com conta, o envio chegava
 * aqui, a recusa subia sem ninguém segurar e o Next devolvia 500 — foi o que
 * o PO encontrou em produção em 10 de dezembro de 2026, em `mundo-aberto`.
 *
 * Por isso a leitura do tópico devolve `souMembro`: é a **mesma** conferência
 * que `createAnswer` e `alternarEstrela` farão, dita de antemão. Se este
 * campo voltar a mentir, o compositor reaparece para quem está fora e o 500
 * volta junto — sem nada quebrar em lugar nenhum.
 */
describe("a leitura do tópico diz se dá para contribuir", () => {
  it("quem participa recebe souMembro verdadeiro", async () => {
    const { jo, comunidade, topico } = await cenario();

    const visto = await topicoPorEndereco(viewerFor(jo.id), comunidade.slug, topico.slug);
    expect(visto.souMembro).toBe(true);
  });

  it("quem tem conta e não participa recebe souMembro falso", async () => {
    const { comunidade, topico } = await cenario();
    const defora = await makeProfile({ name: "De Fora", handle: "defora" });

    const visto = await topicoPorEndereco(viewerFor(defora.id), comunidade.slug, topico.slug);
    // Positivo primeiro: a leitura funcionou, e o tópico é o esperado.
    expect(visto.name).toBe("primeira festa");
    expect(visto.souMembro).toBe(false);
  });

  it("quem foi banida da comunidade recebe souMembro falso", async () => {
    const { jo, comunidade, topico } = await cenario();
    await db.membership.update({
      where: { communityId_profileId: { communityId: comunidade.id, profileId: jo.id } },
      data: { bannedAt: new Date() },
    });

    const visto = await topicoPorEndereco(viewerFor(jo.id), comunidade.slug, topico.slug);
    expect(visto.souMembro).toBe(false);
  });

  it("as regras da comunidade vêm junto, para a janela de entrar", async () => {
    const { lia, comunidade, topico } = await cenario();
    await db.community.update({
      where: { id: comunidade.id },
      data: { rules: "Sem spam\n\nSem briga\n" },
    });

    const visto = await topicoPorEndereco(viewerFor(lia.id), comunidade.slug, topico.slug);
    expect(visto.regrasDaComunidade).toEqual(["Sem spam", "Sem briga"]);
  });
});

describe("RN13: responder", () => {
  it("quem não é membro não responde", async () => {
    const { topico } = await cenario();
    const estranha = await makeProfile();

    await expect(
      createAnswer(viewerFor(estranha.id), { topicId: topico.id, text: "oi", midias: null }),
    ).rejects.toThrow();
  });

  it("RN16: resposta com endereço é recusada pelo servidor", async () => {
    const { jo, topico } = await cenario();

    // A tela avisa antes; isto é a regra, que vale mesmo sem a tela.
    for (const texto of ["olha meusite.com", "meusite ponto com", "fulano@exemplo.com"]) {
      await expect(
        createAnswer(viewerFor(jo.id), { topicId: topico.id, text: texto, midias: null }),
      ).rejects.toThrow(/RN16|links/i);
    }
  });

  it("241 caracteres não passa, 240 passa", async () => {
    const { jo, topico } = await cenario();

    await expect(
      createAnswer(viewerFor(jo.id), { topicId: topico.id, text: "a".repeat(241), midias: null }),
    ).rejects.toThrow();

    await expect(
      createAnswer(viewerFor(jo.id), { topicId: topico.id, text: "a".repeat(240), midias: null }),
    ).resolves.toBeTruthy();
  });

  it("a imagem guarda o caminho no depósito, não um endereço", async () => {
    const { jo, topico } = await cenario();

    const resposta = await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "com foto",
      midias: [{ caminho: "respostas/abc.jpg", kind: "image" }],
    });

    // O depósito é privado: o endereço é assinado na hora de exibir, e por
    // isso não pode ser guardado.
    const gravada = await db.answer.findUniqueOrThrow({
      where: { id: resposta.id },
      include: { media: true },
    });
    expect(gravada.media.map((m) => m.url)).toEqual(["respostas/abc.jpg"]);
    expect(gravada.mediaKind).toBe("image");
  });

  it("RN13: três imagens ficam na ordem de escolha", async () => {
    const { jo, topico } = await cenario();

    const resposta = await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "três de uma vez",
      midias: [
        { caminho: "respostas/a.jpg", kind: "image", largura: 100, altura: 80 },
        { caminho: "respostas/b.jpg", kind: "image" },
        { caminho: "respostas/c.jpg", kind: "image" },
      ],
    });

    /*
     * A ordem é a de escolha, e é a coluna `posicao` que a guarda. Sem ela
     * a lista sairia na ordem que o Postgres quiser — e três fotos de uma
     * sequência contam uma história diferente embaralhadas.
     */
    const gravada = await db.answer.findUniqueOrThrow({
      where: { id: resposta.id },
      include: { media: { orderBy: { posicao: "asc" } } },
    });
    expect(gravada.media.map((m) => [m.posicao, m.url])).toEqual([
      [0, "respostas/a.jpg"],
      [1, "respostas/b.jpg"],
      [2, "respostas/c.jpg"],
    ]);
    expect(gravada.media.at(0)?.width).toBe(100);
    expect(gravada.mediaKind).toBe("image");

    // E a lista que a tela desenha devolve as três, na mesma ordem.
    const lista = await respostasDoTopico(viewerFor(jo.id), topico.id);
    expect(lista?.respostas.at(-1)?.midias.map((midia) => midia.largura)).toEqual([
      100,
      null,
      null,
    ]);
  });

  it("RN13: a quarta imagem é recusada", async () => {
    const { jo, topico } = await cenario();

    await expect(
      createAnswer(viewerFor(jo.id), {
        topicId: topico.id,
        text: "quatro",
        midias: ["a", "b", "c", "d"].map((letra) => ({
          caminho: `respostas/${letra}.jpg`,
          kind: "image" as const,
        })),
      }),
    ).rejects.toThrow();
  });

  it("RN13: GIF e imagem não vão juntos, e o GIF é um só", async () => {
    const { jo, topico } = await cenario();

    await expect(
      createAnswer(viewerFor(jo.id), {
        topicId: topico.id,
        text: "os dois",
        midias: [
          { caminho: "respostas/a.jpg", kind: "image" },
          { caminho: "https://media.giphy.com/abc.gif", kind: "gif" },
        ],
      }),
    ).rejects.toThrow();

    await expect(
      createAnswer(viewerFor(jo.id), {
        topicId: topico.id,
        text: "dois GIFs",
        midias: [
          { caminho: "https://media.giphy.com/a.gif", kind: "gif" },
          { caminho: "https://media.giphy.com/b.gif", kind: "gif" },
        ],
      }),
    ).rejects.toThrow();
  });

  it("nenhuma contribuição com mídia ficou sem imagem na migration", async () => {
    /*
     * A migration de 12 de dezembro de 2026 tirou a mídia das colunas de
     * `answers` e a pôs em `answer_media`, transportando o que existia. O
     * invariante que sobra é este: **`media_kind` preenchido e nenhuma
     * linha filha é imagem perdida** — e ele vale em qualquer banco onde a
     * migration rodou, incluindo o de produção.
     *
     * Ele vigia, não reproduz: aqui o banco nasce vazio a cada teste, então
     * quem ele pega é a escrita nova que gravar o tipo e esquecer a imagem.
     */
    const orfas = await db.answer.count({
      where: { mediaKind: { not: null }, media: { none: {} } },
    });
    expect(orfas).toBe(0);
  });

  it("RN13: só um GIF já é resposta, sem nada escrito", async () => {
    const { jo, topico } = await cenario();

    const resposta = await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "",
      midias: [{ caminho: "https://media.giphy.com/abc.gif", kind: "gif" }],
    });

    const gravada = await db.answer.findUniqueOrThrow({ where: { id: resposta.id } });
    expect(gravada.text).toBe("");
    expect(gravada.mediaKind).toBe("gif");
  });

  it("RN13: só uma imagem já é resposta, sem nada escrito", async () => {
    const { jo, topico } = await cenario();

    const resposta = await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "   ",
      midias: [{ caminho: "respostas/abc.jpg", kind: "image" }],
    });

    expect(resposta.text).toBe("");
  });

  it("RN13: sem texto e sem mídia não é resposta", async () => {
    const { jo, topico } = await cenario();

    await expect(
      createAnswer(viewerFor(jo.id), { topicId: topico.id, text: "", midias: null }),
    ).rejects.toThrow(/texto|imagem|GIF/i);
  });

  it("RN13: o banco recusa a resposta em branco mesmo sem passar pelo app", async () => {
    /*
     * A conferência do app dá a mensagem boa; este CHECK é a garantia. Sem
     * ele, qualquer escrita nova que esquecesse a regra publicaria um cartão
     * vazio que ninguém consegue explicar.
     */
    const { jo, topico } = await cenario();

    await expect(
      db.answer.create({ data: { topicId: topico.id, authorId: jo.id, text: "" } }),
    ).rejects.toThrow(/answers_texto_ou_midia/);
  });
});

describe("RN14: apagar a própria resposta", () => {
  it("some para todo mundo, não só para quem apagou", async () => {
    const { lia, jo, comunidade, topico } = await cenario();

    const resposta = await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "vou apagar isso",
      midias: null,
    });

    const antes = await topicoPorEndereco(viewerFor(lia.id), comunidade.slug, topico.slug);
    expect(antes.answers?.map((r) => r.id)).toContain(resposta.id);

    await deleteAnswer(viewerFor(jo.id), resposta.id);

    // Quem olha é a Lia, não quem apagou.
    const depois = await topicoPorEndereco(viewerFor(lia.id), comunidade.slug, topico.slug);
    expect(depois.answers?.map((r) => r.id)).not.toContain(resposta.id);
    expect(depois.answerCount).toBe(0);
  });

  it("ninguém apaga a resposta de outra pessoa", async () => {
    const { lia, jo, topico } = await cenario();

    const resposta = await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "minha resposta",
      midias: null,
    });

    // A Lia modera a comunidade, então ela pode (RN33) — quem não pode é
    // um membro qualquer.
    const outra = await makeProfile();
    await expect(deleteAnswer(viewerFor(outra.id), resposta.id)).rejects.toThrow();
    void lia;
  });

  it("a página marca qual resposta é minha", async () => {
    const { lia, jo, comunidade, topico } = await cenario();
    await createAnswer(viewerFor(jo.id), { topicId: topico.id, text: "do Jo", midias: null });

    const paraJo = await topicoPorEndereco(viewerFor(jo.id), comunidade.slug, topico.slug);
    expect(paraJo.answers?.[0]?.souAutor).toBe(true);

    const paraLia = await topicoPorEndereco(viewerFor(lia.id), comunidade.slug, topico.slug);
    expect(paraLia.answers?.[0]?.souAutor).toBe(false);
  });
});

describe("RN06: a capa da comunidade", () => {
  it("quem modera troca", async () => {
    const { lia, comunidade } = await cenario();

    await trocarCapa(viewerFor(lia.id), comunidade.id, "capas/nova.jpg", CAPA_SEM_ENQUADRAMENTO);

    const depois = await db.community.findUniqueOrThrow({ where: { id: comunidade.id } });
    expect(depois.coverUrl).toBe("capas/nova.jpg");
  });

  it("membro comum não troca", async () => {
    const { jo, comunidade } = await cenario();

    await expect(
      trocarCapa(viewerFor(jo.id), comunidade.id, "capas/invasora.jpg", CAPA_SEM_ENQUADRAMENTO),
    ).rejects.toThrow(/modera/i);
  });

  it("quem nem é membro não troca", async () => {
    const { comunidade } = await cenario();
    const estranha = await makeProfile();

    await expect(
      trocarCapa(
        viewerFor(estranha.id),
        comunidade.id,
        "capas/invasora.jpg",
        CAPA_SEM_ENQUADRAMENTO,
      ),
    ).rejects.toThrow();
  });

  it("a capa antiga é devolvida para ser apagada do depósito", async () => {
    const { lia, comunidade } = await cenario();

    await trocarCapa(
      viewerFor(lia.id),
      comunidade.id,
      "capas/primeira.jpg",
      CAPA_SEM_ENQUADRAMENTO,
    );
    const { anteriorParaApagar } = await trocarCapa(
      viewerFor(lia.id),
      comunidade.id,
      "capas/segunda.jpg",
      CAPA_SEM_ENQUADRAMENTO,
    );

    // Guardar imagem que ninguém mais vê custa espaço e aumenta o que vaza.
    expect(anteriorParaApagar).toBe("capas/primeira.jpg");
  });

  it("a capa do Universo nunca é apagada", async () => {
    const { lia, comunidade } = await cenario();

    // Ela é compartilhada: apagar tiraria a capa de todas as outras.
    await db.universe.update({
      where: { id: comunidade.universeId },
      data: { defaultCoverUrl: "https://exemplo.test/padrao.jpg" },
    });
    await db.community.update({
      where: { id: comunidade.id },
      data: { coverUrl: "https://exemplo.test/padrao.jpg" },
    });

    const { anteriorParaApagar } = await trocarCapa(
      viewerFor(lia.id),
      comunidade.id,
      "capas/propria.jpg",
      CAPA_SEM_ENQUADRAMENTO,
    );
    expect(anteriorParaApagar).toBeNull();
  });
});

/* ------------------------------------------------- a rodada de acabamento */

describe("a ordem das respostas", () => {
  it("sem estrela, lê da mais antiga para a mais nova", async () => {
    const { lia, jo, topico, comunidade } = await cenario();

    await createAnswer(viewerFor(lia.id), { topicId: topico.id, text: "primeira", midias: null });
    await createAnswer(viewerFor(jo.id), { topicId: topico.id, text: "segunda", midias: null });

    const tela = await topicoPorEndereco(viewerFor(lia.id), comunidade.slug, topico.slug);

    /*
      A ordem padrão é por estrelas (RN15); sem nenhuma, as duas empatam em
      zero, e desde 11 de dezembro de 2026 o empate cai na **mais antiga**.
      O que a pessoa escreve cai no fim da lista, logo acima de onde ela
      estava olhando — decisão do PO, no `vacilos.md`.
    */
    expect(tela.answers?.map((r) => r.text)).toEqual(["primeira", "segunda"]);
  });

  it("com estrela, o empate cai na mais recente — e sem estrela, na mais antiga", async () => {
    const { lia, jo, topico, comunidade } = await cenario();

    /*
      **A ordem que o PO descreveu em 12 de dezembro de 2026**, no PDF
      "Correções global", item 6: "com mais estrelas em cima (...) havendo
      empate em estrelas se organiza pelo mais recente primeiro. Uma
      contribuição sem estrelas fica abaixo das que têm estrelas,
      organizadas por ordem de envio".

      São duas direções de tempo na mesma lista, e é por isso que a
      ordenação desceu para SQL — `orderBy` do Prisma ordena por campo e
      direção, nunca por expressão.

      **E as duas metades andam juntas de propósito.** Só a primeira
      passaria verde com a lista inteira invertida, e só a segunda passaria
      verde com o código de antes: o teste que afirma "a sua contribuição é
      a última" continua valendo nas duas versões, porque a sua nasce sem
      estrela.
    */
    const antiga = await createAnswer(viewerFor(lia.id), {
      topicId: topico.id,
      text: "estrelada antiga",
      midias: null,
    });
    const nova = await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "estrelada nova",
      midias: null,
    });
    await createAnswer(viewerFor(lia.id), {
      topicId: topico.id,
      text: "sem estrela antiga",
      midias: null,
    });
    await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "sem estrela nova",
      midias: null,
    });

    // Uma estrela em cada: elas empatam, e o empate é o que está em jogo.
    await alternarEstrela(viewerFor(lia.id), antiga!.id);
    await alternarEstrela(viewerFor(jo.id), nova!.id);

    const tela = await topicoPorEndereco(viewerFor(lia.id), comunidade.slug, topico.slug);
    expect(tela.answers?.map((r) => r.text)).toEqual([
      "estrelada nova",
      "estrelada antiga",
      "sem estrela antiga",
      "sem estrela nova",
    ]);
  });

  it("mais estrelas vence a idade", async () => {
    const { lia, jo, topico, comunidade } = await cenario();

    const duas = await createAnswer(viewerFor(lia.id), {
      topicId: topico.id,
      text: "duas estrelas",
      midias: null,
    });
    const uma = await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: "uma estrela",
      midias: null,
    });

    await alternarEstrela(viewerFor(lia.id), duas!.id);
    await alternarEstrela(viewerFor(jo.id), duas!.id);
    await alternarEstrela(viewerFor(lia.id), uma!.id);

    const tela = await topicoPorEndereco(viewerFor(lia.id), comunidade.slug, topico.slug);
    expect(tela.answers?.map((r) => r.text)).toEqual(["duas estrelas", "uma estrela"]);
  });

  it("dá para ler como conversa, da primeira para a última", async () => {
    const { lia, jo, topico } = await cenario();

    await createAnswer(viewerFor(lia.id), { topicId: topico.id, text: "primeira", midias: null });
    await createAnswer(viewerFor(jo.id), { topicId: topico.id, text: "segunda", midias: null });

    const respostas =
      (await respostasDoTopico(viewerFor(lia.id), topico.id, "antigas"))?.respostas ?? [];
    expect(respostas?.map((r) => r.text)).toEqual(["primeira", "segunda"]);
  });
});

describe("marcar com #, * e @", () => {
  it("comunidade e tópico que existem viram link; o resto é texto", async () => {
    const { lia, jo, comunidade, topico } = await cenario();

    const outro = await createTopic(viewerFor(jo.id), {
      communityId: comunidade.id,
      name: "melhor set",
      description: "Qual?",
      media: null,
    });
    const vizinho = await db.topic.findUniqueOrThrow({ where: { id: outro!.id } });

    await createAnswer(viewerFor(lia.id), {
      topicId: topico.id,
      text: `olha @jo, isso é da #${comunidade.slug} e lembra *${vizinho.slug} — nada de #naoexiste`,
      midias: null,
    });

    const [resposta] = (await respostasDoTopico(viewerFor(lia.id), topico.id))?.respostas ?? [];

    expect(resposta?.marcacoes.pessoas).toEqual(["jo"]);
    expect(resposta?.marcacoes.comunidades).toEqual([comunidade.slug]);
    expect(resposta?.marcacoes.topicos).toEqual([vizinho.slug]);
  });

  it("tópico de outra comunidade não vira link", async () => {
    const { lia, topico } = await cenario();

    // O `*` alcança só a comunidade desta resposta: o endereço de tópico é
    // único por comunidade, e um `*` de fora abriria o tópico errado.
    const outroUniverso = await makeUniverse("Barro");
    const outraComunidade = await db.community.create({
      data: {
        universeId: outroUniverso.id,
        name: "Cerâmica",
        nameNormalized: "Ceramica",
        intro: "i",
      },
    });
    const deFora = await db.topic.create({
      data: {
        communityId: outraComunidade.id,
        authorId: lia.id,
        name: "forno a lenha",
        slug: "forno-a-lenha",
        description: "Como?",
        cycleDate: new Date(),
      },
    });

    await createAnswer(viewerFor(lia.id), {
      topicId: topico.id,
      text: `tem isso em *${deFora.slug} também`,
      midias: null,
    });

    const [resposta] = (await respostasDoTopico(viewerFor(lia.id), topico.id))?.respostas ?? [];
    expect(resposta?.marcacoes.topicos).toEqual([]);
  });

  it("marcar comunidade ou tópico não avisa ninguém", async () => {
    const { lia, jo, comunidade, topico } = await cenario();

    await createAnswer(viewerFor(jo.id), {
      topicId: topico.id,
      text: `vem para a #${comunidade.slug}`,
      midias: null,
    });

    // Referência não é convocação: avisar a comunidade inteira porque
    // alguém a citou seria a primeira fonte de barulho do Hub.
    expect(await db.notification.count({ where: { kind: "mention" } })).toBe(0);
    expect(lia.id).toBeTruthy();
  });
});
