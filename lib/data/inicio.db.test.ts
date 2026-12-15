/**
 * O Início (F11): RN19 e os Princípios 1 e 3.
 *
 * O que estes testes protegem são os limites. O Início é a tela que **tem
 * fim** — se alguma seção crescer sem teto, o Princípio 3 vai embora sem
 * ninguém perceber.
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
  db,
  dentroDaJanelaQueFechou,
  janelaQueFechou,
  makeProfile,
  makeUniverse,
  resetDatabase,
} from "./testing/db";
import {
  dispensarItemDoFeed,
  feedDoInicio,
  hotTopicsParaMim,
  interacoesDeQuemSigo,
  JANELA_DO_FEED,
  marcarInicioComoVisto,
  marcarItemDoFeedComoLido,
  marcarTopicoComoVisto,
  minhasUltimasInteracoes,
  quandoVisitouOInicio,
  quandoVisitouOTopico,
  temNovidade,
  topicosQueSigoComNovas,
} from "./inicio";
import { createCommunity, joinCommunity } from "./communities";
import { createAnswer, createTopic } from "./topics";
import { followCommunity, followProfile, followTopic } from "./follows";
import { virarCiclo } from "./ciclo";
import { anonymous, viewerFor } from "./viewer";

beforeEach(resetDatabase);

async function comunidade(nome: string, dona: { id: string }) {
  const universo = await makeUniverse(`Universo ${nome}`);
  const criada = await createCommunity(viewerFor(dona.id), {
    universeId: universo.id,
    name: nome,
    intro: "intro",
    coverUrl: null,
  });
  return db.community.findUniqueOrThrow({ where: { id: criada!.id } });
}

async function topico(quem: { id: string }, communityId: string, nome: string) {
  const criado = await createTopic(viewerFor(quem.id), {
    communityId,
    name: nome,
    description: `Pergunta de ${nome}.`,
    media: null,
  });
  return db.topic.findUniqueOrThrow({ where: { id: criado!.id } });
}

const ONTEM = () => new Date(Date.now() - 24 * 60 * 60 * 1000);

/** Respostas de N pessoas diferentes, num instante escolhido. */
async function responderam(topicId: string, quantas: number, quando: Date) {
  for (let i = 0; i < quantas; i += 1) {
    const quem = await makeProfile();
    await db.answer.create({
      data: { topicId, authorId: quem.id, text: `resposta ${i}`, createdAt: quando },
    });
  }
}

describe("RN19: os Hot Topics são das minhas comunidades", () => {
  it("mostra o destaque de uma comunidade em que estou", async () => {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);
    const t = await topico(eu, c.id, "primeira festa");

    await responderam(t.id, 3, await dentroDaJanelaQueFechou());
    await virarCiclo(await janelaQueFechou());

    const destaques = await hotTopicsParaMim(viewerFor(eu.id));
    expect(destaques.map((d) => d.topicId)).toEqual([t.id]);
    expect(destaques[0]?.comunidade.nome).toBe("Música");
  });

  it("não mostra o destaque de comunidade alheia", async () => {
    const eu = await makeProfile();
    const outra = await makeProfile();
    const minha = await comunidade("Minha", eu);
    const dela = await comunidade("Dela", outra);

    const meu = await topico(eu, minha.id, "meu assunto");
    const alheio = await topico(outra, dela.id, "assunto dela");
    const naJanela = await dentroDaJanelaQueFechou();
    await responderam(meu.id, 2, naJanela);
    await responderam(alheio.id, 9, naJanela);

    await virarCiclo(await janelaQueFechou());

    // Sem isso o Início mostraria comunidade em que a pessoa nunca entrou.
    const destaques = await hotTopicsParaMim(viewerFor(eu.id));
    expect(destaques.map((d) => d.topicId)).toEqual([meu.id]);
  });

  it("sem ciclo virado, não há destaque nenhum", async () => {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);
    const t = await topico(eu, c.id, "sem virada");
    await responderam(t.id, 3, ONTEM());

    expect(await hotTopicsParaMim(viewerFor(eu.id))).toEqual([]);
  });
});

describe('o que conta como "nova"', () => {
  async function cenario() {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);
    const t = await topico(eu, c.id, "assunto seguido");
    await followTopic(viewerFor(eu.id), t.id);
    return { eu, c, t };
  }

  it("conta o que chegou depois que comecei a seguir", async () => {
    const { eu, t } = await cenario();
    await responderam(t.id, 2, new Date());

    const [seguido] = await topicosQueSigoComNovas(viewerFor(eu.id));
    expect(seguido?.novas).toBe(2);
  });

  it("abrir o tópico zera as novas", async () => {
    const { eu, t } = await cenario();
    await responderam(t.id, 2, new Date());

    await marcarTopicoComoVisto(viewerFor(eu.id), t.id);

    // É o que a palavra "nova" promete: zerar quando a pessoa lê.
    const [seguido] = await topicosQueSigoComNovas(viewerFor(eu.id));
    expect(seguido?.novas).toBe(0);
  });

  it("depois de abrir, o que chegar volta a contar", async () => {
    const { eu, t } = await cenario();
    await responderam(t.id, 2, new Date());
    await marcarTopicoComoVisto(viewerFor(eu.id), t.id);

    await responderam(t.id, 1, new Date(Date.now() + 1000));

    const [seguido] = await topicosQueSigoComNovas(viewerFor(eu.id));
    expect(seguido?.novas).toBe(1);
  });

  it("a minha própria resposta não é novidade para mim", async () => {
    const { eu, t } = await cenario();
    await createAnswer(viewerFor(eu.id), { topicId: t.id, text: "respondi eu", midias: null });

    const [seguido] = await topicosQueSigoComNovas(viewerFor(eu.id));
    expect(seguido?.novas).toBe(0);
    // Mas ela conta no total do tópico.
    expect(seguido?.respostas).toBe(1);
  });

  it("marcar como visto não mexe em quem não segue", async () => {
    const eu = await makeProfile();
    const outra = await makeProfile();
    const c = await comunidade("Música", eu);
    const t = await topico(eu, c.id, "sem seguir");

    await marcarTopicoComoVisto(viewerFor(outra.id), t.id);

    expect(await db.follow.count({ where: { topicId: t.id } })).toBe(0);
  });
});

describe('"depois da sua" é outra conta', () => {
  it("conta a partir da minha última resposta, não da primeira", async () => {
    const eu = await makeProfile();
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);
    await joinCommunity(viewerFor(eu.id), c.id);
    const t = await topico(dona, c.id, "conversa longa");

    await createAnswer(viewerFor(eu.id), { topicId: t.id, text: "primeira minha", midias: null });
    await responderam(t.id, 2, new Date());
    await createAnswer(viewerFor(eu.id), { topicId: t.id, text: "segunda minha", midias: null });
    await responderam(t.id, 3, new Date(Date.now() + 1000));

    // Se contasse da primeira, diria 5. A pessoa já leu as duas do meio.
    const [minha] = await minhasUltimasInteracoes(viewerFor(eu.id));
    expect(minha?.depoisDaMinha).toBe(3);
  });

  it("só aparecem tópicos em que eu respondi", async () => {
    const eu = await makeProfile();
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);
    await joinCommunity(viewerFor(eu.id), c.id);

    const respondi = await topico(dona, c.id, "respondi aqui");
    await topico(eu, c.id, "só criei");
    await createAnswer(viewerFor(eu.id), { topicId: respondi.id, text: "oi", midias: null });

    const minhas = await minhasUltimasInteracoes(viewerFor(eu.id));
    expect(minhas.map((m) => m.topicId)).toEqual([respondi.id]);
  });
});

describe("Princípio 1: pessoas não definem o Início", () => {
  it("a seção de pessoas nunca passa de 3", async () => {
    const eu = await makeProfile();
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);
    const t = await topico(dona, c.id, "assunto");

    for (let i = 0; i < 6; i += 1) {
      const quem = await makeProfile();
      await joinCommunity(viewerFor(quem.id), c.id);
      await followProfile(viewerFor(eu.id), quem.id);
      await createAnswer(viewerFor(quem.id), {
        topicId: t.id,
        text: `resposta ${i}`,
        midias: null,
      });
    }

    // O teto é regra, não desempenho: o conteúdo de pessoas não pode tomar
    // a tela que é sobre comunidades.
    expect(await interacoesDeQuemSigo(viewerFor(eu.id))).toHaveLength(3);
  });

  it("mostra quem eu sigo, e só", async () => {
    const eu = await makeProfile();
    const seguida = await makeProfile({ name: "Lia Souza" });
    const estranha = await makeProfile({ name: "Outra Pessoa" });
    const c = await comunidade("Música", seguida);
    await joinCommunity(viewerFor(estranha.id), c.id);
    const t = await topico(seguida, c.id, "assunto");

    await followProfile(viewerFor(eu.id), seguida.id);
    await createAnswer(viewerFor(seguida.id), { topicId: t.id, text: "da Lia", midias: null });
    await createAnswer(viewerFor(estranha.id), { topicId: t.id, text: "da outra", midias: null });

    const interacoes = await interacoesDeQuemSigo(viewerFor(eu.id));
    expect(interacoes.map((i) => i.quem.nome)).toEqual(["Lia Souza", "Lia Souza"]);
  });

  it("distingue quem respondeu de quem criou", async () => {
    const eu = await makeProfile();
    const seguida = await makeProfile();
    const c = await comunidade("Música", seguida);
    await followProfile(viewerFor(eu.id), seguida.id);

    const t = await topico(seguida, c.id, "criei isto");
    await createAnswer(viewerFor(seguida.id), { topicId: t.id, text: "e respondi", midias: null });

    const interacoes = await interacoesDeQuemSigo(viewerFor(eu.id));
    expect(interacoes.map((i) => i.oQueFez).sort()).toEqual(["criou", "respondeu"]);
  });

  it("RN26: quem está bloqueado some do Início", async () => {
    const eu = await makeProfile();
    const seguida = await makeProfile();
    const c = await comunidade("Música", seguida);
    const t = await topico(seguida, c.id, "assunto");
    await followProfile(viewerFor(eu.id), seguida.id);
    await createAnswer(viewerFor(seguida.id), { topicId: t.id, text: "oi", midias: null });

    expect(await interacoesDeQuemSigo(viewerFor(eu.id))).not.toHaveLength(0);

    await db.block.create({ data: { blockerId: eu.id, blockedId: seguida.id } });
    expect(await interacoesDeQuemSigo(viewerFor(eu.id))).toHaveLength(0);
  });
});

describe("o ponto no sino", () => {
  it("aparece com notificação não lida e some depois", async () => {
    const eu = await makeProfile();

    expect(await temNovidade(viewerFor(eu.id))).toBe(false);

    const aviso = await db.notification.create({
      data: { profileId: eu.id, kind: "topic_became_hot", payload: {} },
    });
    expect(await temNovidade(viewerFor(eu.id))).toBe(true);

    await db.notification.update({ where: { id: aviso.id }, data: { readAt: new Date() } });
    expect(await temNovidade(viewerFor(eu.id))).toBe(false);
  });

  it("é de cada pessoa", async () => {
    const eu = await makeProfile();
    const outra = await makeProfile();
    await db.notification.create({
      data: { profileId: outra.id, kind: "topic_became_hot", payload: {} },
    });

    expect(await temNovidade(viewerFor(eu.id))).toBe(false);
  });
});

describe("quem acabou de chegar", () => {
  it("não tem destaque, nem seguidos, nem interações", async () => {
    const eu = await makeProfile();

    // O estado vazio da tela 7 depende de todas virem vazias.
    expect(await hotTopicsParaMim(viewerFor(eu.id))).toEqual([]);
    expect(await topicosQueSigoComNovas(viewerFor(eu.id))).toEqual([]);
    expect(await interacoesDeQuemSigo(viewerFor(eu.id))).toEqual([]);
    expect(await minhasUltimasInteracoes(viewerFor(eu.id))).toEqual([]);
  });
});

/**
 * A ordem de "Tópicos que você segue" (pedido do PO, 12 de novembro de
 * 2026).
 *
 * Era `novas DESC, created_at DESC`: um tópico **parado** com duas
 * contribuições não lidas ficava acima de um que acabou de se mexer. O
 * contador de novas continua no selo; ele só deixou de mandar na fila.
 */
describe("a ordem é a da última movimentação", () => {
  /*
   * Uma comunidade por tópico: a RN07 só deixa **um tópico por pessoa por
   * dia** em cada comunidade, e estes testes precisam de dois ao mesmo
   * tempo. A ordem de que falam é da lista do Início, que atravessa
   * comunidades de qualquer jeito.
   */
  async function doisTopicos(eu: { id: string }, prefixo: string) {
    const uma = await comunidade(`${prefixo} A`, eu);
    const outra = await comunidade(`${prefixo} B`, eu);
    const primeiro = await topico(eu, uma.id, `${prefixo} primeiro`);
    const segundo = await topico(eu, outra.id, `${prefixo} segundo`);
    await followTopic(viewerFor(eu.id), primeiro.id);
    await followTopic(viewerFor(eu.id), segundo.id);
    return { primeiro, segundo };
  }

  it("o tópico com a contribuição mais recente vem primeiro, mesmo com zero novas", async () => {
    const eu = await makeProfile();
    const { primeiro: parado, segundo: movimentado } = await doisTopicos(eu, "Ordem");

    /*
      O seguimento recua três dias: "nova" é o que chegou **depois** de eu
      começar a seguir, então contribuição de ontem num tópico que passei a
      seguir agora não conta — e o teste mediria zero dos dois lados,
      provando nada sobre a ordem.
    */
    await db.$executeRawUnsafe(
      `UPDATE follows SET created_at = now() - interval '3 days' WHERE topic_id = $1::uuid`,
      parado.id,
    );

    // O parado tem duas não lidas, de ontem. O movimentado tem uma minha,
    // de agora — que nunca conta como novidade para mim.
    await responderam(parado.id, 2, ONTEM());
    await db.answer.create({
      data: { topicId: movimentado.id, authorId: eu.id, text: "minha", createdAt: new Date() },
    });

    const lista = await topicosQueSigoComNovas(viewerFor(eu.id));

    expect(lista.map((t) => t.nome)).toEqual(["Ordem segundo", "Ordem primeiro"]);
    // E o selo continua dizendo a verdade sobre o que não foi lido.
    expect(lista.find((t) => t.nome === "Ordem primeiro")?.novas).toBe(2);
    expect(lista.find((t) => t.nome === "Ordem segundo")?.novas).toBe(0);
  });

  it("tópico recém-aberto, sem contribuição nenhuma, não nasce no fim", async () => {
    const eu = await makeProfile();
    const { primeiro: antigo } = await doisTopicos(eu, "Recem");

    await responderam(antigo.id, 1, ONTEM());

    /*
     * O segundo não tem contribuição nenhuma, e foi aberto depois. Sem a
     * abertura contando como movimentação, o que acabou de nascer — que é
     * justamente o que merece atenção — cairia para o fim da lista.
     */
    const lista = await topicosQueSigoComNovas(viewerFor(eu.id));
    expect(lista[0]?.nome).toBe("Recem segundo");
  });

  it("contribuição apagada não conta como movimentação", async () => {
    const eu = await makeProfile();
    const { primeiro: comApagada, segundo: outro } = await doisTopicos(eu, "Apagada");

    await responderam(outro.id, 1, new Date());

    const quem = await makeProfile();
    await db.answer.create({
      data: {
        topicId: comApagada.id,
        authorId: quem.id,
        text: "vai sair",
        createdAt: new Date(Date.now() + 60_000),
        deletedAt: new Date(),
      },
    });

    // A apagada é mais recente, mas não existe para ninguém.
    const lista = await topicosQueSigoComNovas(viewerFor(eu.id));
    expect(lista[0]?.nome).toBe("Apagada segundo");
  });
});

/**
 * **O feed do Início (RN19 reescrita, 3 de dezembro de 2026).**
 *
 * Era quatro seções com teto; virou uma lista cronológica com cinco fontes.
 * O que estes testes protegem é o que não se vê na tela: a deduplicação por
 * objeto, os tetos, a janela e o que **não** deve entrar.
 */
describe("o feed do Início", () => {
  /** Alguém que me segue de volta não importa: o feed é do que eu sigo. */
  async function euEOutra() {
    const eu = await makeProfile({ handle: "eu", name: "Eu Mesmo" });
    const outra = await makeProfile({ handle: "lia", name: "Lia Souza" });
    return { eu, outra };
  }

  const HA = (horas: number) => new Date(Date.now() - horas * 60 * 60 * 1000);

  it("um item por objeto, mesmo chegando por três fontes", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Música", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    const t = await topico(eu, c.id, "primeira festa");

    // As três fontes apontam para o mesmo tópico de uma vez.
    await followTopic(viewerFor(eu.id), t.id);
    await followCommunity(viewerFor(eu.id), c.id);
    await followProfile(viewerFor(eu.id), outra.id);
    await createAnswer(viewerFor(outra.id), { topicId: t.id, text: "eu vou", midias: null });

    const feed = await feedDoInicio(viewerFor(eu.id));

    expect(feed.filter((i) => i.tipo === "topico")).toHaveLength(1);
    expect(feed[0]?.id).toBe(t.id);
    /*
     * E a origem é a mais específica das três. "Lia contribuiu" é o que a
     * tela tem para dizer; "a comunidade teve movimento" não é informação.
     */
    expect(feed[0]?.origem).toBe("pessoa_seguida");
  });

  it("a ordem é a última atividade, da mais recente para a mais antiga", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Música", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followProfile(viewerFor(eu.id), outra.id);

    const antigo = await topico(eu, c.id, "o antigo");
    const recente = await topico(eu, c.id, "o recente");

    for (const [alvo, horas] of [
      [antigo, 10],
      [recente, 1],
    ] as const) {
      await db.answer.create({
        data: {
          topicId: alvo.id,
          authorId: outra.id,
          text: "contribuí",
          createdAt: HA(horas),
        },
      });
    }

    const feed = await feedDoInicio(viewerFor(eu.id));
    expect(feed.map((i) => i.id)).toEqual([recente.id, antigo.id]);
  });

  it("comunidade seguida entra com teto de 3, e os de mais gente primeiro", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Música", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followCommunity(viewerFor(eu.id), c.id);

    /*
     * Cinco tópicos com movimento diferente. Sem o teto, a RN07 permite dez
     * por pessoa por dia: uma comunidade ativa ocuparia o feed inteiro, e
     * quem segue cinco comunidades veria uma.
     */
    const criados: { id: string; pessoas: number }[] = [];
    for (const pessoas of [5, 4, 3, 2, 1]) {
      const t = await topico(eu, c.id, `assunto de ${pessoas}`);
      await responderam(t.id, pessoas, HA(2));
      criados.push({ id: t.id, pessoas });
    }

    const feed = await feedDoInicio(viewerFor(eu.id));

    expect(feed).toHaveLength(3);
    /*
     * **Conjunto, não ordem.** Quem escolhe os três é a gente na janela;
     * quem ordena o feed é a última atividade, e as duas coisas não são a
     * mesma — foi o que a primeira versão deste teste confundiu, afirmando
     * que o de 5 pessoas viria primeiro. Ele vem na hora dele.
     */
    expect(new Set(feed.map((i) => i.id))).toEqual(new Set(criados.slice(0, 3).map((t) => t.id)));
  });

  it("o teto é por comunidade, não do feed: duas comunidades dão seis", async () => {
    const { eu } = await euEOutra();
    const uma = await comunidade("Uma", eu);
    const outraCom = await comunidade("Outra", eu);

    for (const c of [uma, outraCom]) {
      await followCommunity(viewerFor(eu.id), c.id);
      for (const pessoas of [4, 3, 2, 1]) {
        const t = await topico(eu, c.id, `${c.name} com ${pessoas}`);
        await responderam(t.id, pessoas, HA(2));
      }
    }

    const feed = await feedDoInicio(viewerFor(eu.id));

    /*
     * `LIMIT` por comunidade cortaria a lista inteira e a comunidade mais
     * movimentada comeria a outra. A janela por comunidade é o que garante
     * três de cada.
     */
    expect(feed).toHaveLength(6);
  });

  it("evento de comunidade que eu sigo entra sem ninguém ter confirmado", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Tabuleiro", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followProfile(viewerFor(eu.id), outra.id);
    await followCommunity(viewerFor(eu.id), c.id);

    const evento = await db.event.create({
      data: {
        communityId: c.id,
        hostId: eu.id,
        title: "Noite de Catan",
        description: "traga o seu",
        format: "presencial",
        place: "Café Cardume",
        startsAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      },
    });

    /*
     * **Entra na hora**, desde 15 de dezembro de 2026: o PDF "Início
     * adições" diz "Eventos = eventos relacionados às comunidades que o
     * usuário segue", e isso desfaz a regra de 3 de dezembro, que exigia
     * ação de quem eu sigo para o Início não virar agenda.
     *
     * A origem é derivada, e aqui ela diz a verdade: ninguém que eu sigo
     * confirmou nada ainda.
     */
    const antes = await feedDoInicio(viewerFor(eu.id));
    const semConfirmacao = antes.find((i) => i.tipo === "evento");
    expect(semConfirmacao?.id).toBe(evento.id);
    expect(semConfirmacao?.tipo === "evento" && semConfirmacao.confirmadosQueEuSigo).toBe(0);
    expect(semConfirmacao?.tipo === "evento" && semConfirmacao.origem).toBe("comunidade_seguida");

    await db.eventAttendance.create({
      data: { eventId: evento.id, profileId: outra.id, confirmedAt: HA(1) },
    });

    const depois = await feedDoInicio(viewerFor(eu.id));
    const noFeed = depois.find((i) => i.tipo === "evento");
    expect(noFeed?.id).toBe(evento.id);
    expect(noFeed?.tipo === "evento" && noFeed.nome).toBe("Noite de Catan");
    /*
     * Os dois números que o cartão mostra (RN38): o total de confirmados e
     * quantos deles eu sigo. O segundo é o que transforma o número numa
     * razão para ir — "24 confirmados" é estatística, "1 que você segue" é
     * convite.
     */
    expect(noFeed?.tipo === "evento" && noFeed.confirmados).toBe(1);
    expect(noFeed?.tipo === "evento" && noFeed.confirmadosQueEuSigo).toBe(1);
    // E a origem acompanha: agora há gente que eu sigo nele.
    expect(noFeed?.tipo === "evento" && noFeed.origem).toBe("pessoa_seguida");
  });

  /**
   * A outra metade da regra nova, e a que erra calada.
   *
   * "Evento de comunidade seguida entra" sozinho passaria com a consulta
   * trazendo **todo** encontro do Hub: o que separa um feed de uma agenda
   * global é justamente a comunidade seguida, e isso só se mede com uma
   * comunidade que eu não sigo.
   */
  it("mas evento de comunidade que eu não sigo continua de fora", async () => {
    const { eu, outra } = await euEOutra();
    const minha = await comunidade("A minha", eu);
    await followCommunity(viewerFor(eu.id), minha.id);

    const alheia = await comunidade("A dos outros", outra);
    await db.event.create({
      data: {
        communityId: alheia.id,
        hostId: outra.id,
        title: "Encontro de longe",
        description: "nada comigo",
        format: "online",
        startsAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      },
    });

    const feed = await feedDoInicio(viewerFor(eu.id));
    expect(feed.filter((i) => i.tipo === "evento")).toHaveLength(0);
  });

  /**
   * E encontro que já começou fica fora pelos **dois** caminhos.
   *
   * O filtro mora no SELECT final, num lugar só — e é por isso que este
   * teste usa o caminho novo: o antigo já era coberto, e o novo passaria a
   * trazer encontro vencido se alguém movesse o filtro para o ramo errado.
   */
  it("encontro que já começou não entra pela comunidade seguida", async () => {
    const { eu } = await euEOutra();
    const c = await comunidade("Passada", eu);
    await followCommunity(viewerFor(eu.id), c.id);

    await db.event.create({
      data: {
        communityId: c.id,
        hostId: eu.id,
        title: "Já foi",
        description: "ontem",
        format: "online",
        startsAt: HA(2),
      },
    });

    const feed = await feedDoInicio(viewerFor(eu.id));
    expect(feed.filter((i) => i.tipo === "evento")).toHaveLength(0);
  });

  it("post só de quem eu sigo", async () => {
    const { eu, outra } = await euEOutra();
    const desconhecida = await makeProfile({ handle: "ninguem" });
    await followProfile(viewerFor(eu.id), outra.id);

    for (const [quem, titulo] of [
      [outra, "o de quem eu sigo"],
      [desconhecida, "o de quem eu não sigo"],
    ] as const) {
      await db.post.create({
        data: {
          authorId: quem.id,
          title: titulo,
          slug: titulo.replace(/\s+/g, "-"),
          body: { tipo: "documento", blocos: [] },
          excerpt: "resumo",
          readMinutes: 2,
          createdAt: HA(3),
        },
      });
    }

    const feed = await feedDoInicio(viewerFor(eu.id));
    const posts = feed.filter((i) => i.tipo === "post");

    expect(posts).toHaveLength(1);
    expect(posts[0]?.tipo === "post" && posts[0].titulo).toBe("o de quem eu sigo");
    expect(posts[0]?.tipo === "post" && posts[0].autor.handle).toBe("lia");
  });

  it("a minha própria contribuição não é novidade para mim", async () => {
    const { eu } = await euEOutra();
    const c = await comunidade("Música", eu);
    const t = await topico(eu, c.id, "meu assunto");
    await followTopic(viewerFor(eu.id), t.id);
    await createAnswer(viewerFor(eu.id), { topicId: t.id, text: "eu mesmo", midias: null });

    const feed = await feedDoInicio(viewerFor(eu.id));

    // O tópico pode entrar por outra fonte, mas nunca por eu ter respondido.
    expect(feed.filter((i) => i.origem === "topico_seguido")).toHaveLength(0);
  });

  it("bloqueado e silenciado não aparecem", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Música", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followProfile(viewerFor(eu.id), outra.id);
    const t = await topico(eu, c.id, "assunto");
    await createAnswer(viewerFor(outra.id), { topicId: t.id, text: "oi", midias: null });

    expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(1);

    // RN26: bloqueio esconde nos dois sentidos.
    await db.block.create({ data: { blockerId: eu.id, blockedId: outra.id } });
    expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);

    await db.block.deleteMany({});
    // F12: silenciar tira a pessoa daqui, e só daqui.
    await db.mute.create({ data: { muterId: eu.id, mutedId: outra.id } });
    expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);
  });

  it("a janela é no mínimo 7 dias, mesmo tendo aberto agora", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Música", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followProfile(viewerFor(eu.id), outra.id);
    const t = await topico(eu, c.id, "assunto");
    await db.answer.create({
      data: { topicId: t.id, authorId: outra.id, text: "de 3 dias", createdAt: HA(72) },
    });

    /*
     * Visita de um minuto atrás. Sem o piso de 7 dias, abrir o Início duas
     * vezes no mesmo minuto deixaria a segunda vazia — e "Você está em dia"
     * sem nada acima parece defeito, não dia em dia.
     */
    const feed = await feedDoInicio(viewerFor(eu.id), new Date(Date.now() - 60_000));
    expect(feed).toHaveLength(1);
  });

  it("e no máximo 30 dias, mesmo voltando depois de três meses", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Música", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followProfile(viewerFor(eu.id), outra.id);

    const velho = await topico(eu, c.id, "de 60 dias");
    const recente = await topico(eu, c.id, "de 5 dias");
    await db.answer.create({
      data: { topicId: velho.id, authorId: outra.id, text: "antigo", createdAt: HA(24 * 60) },
    });
    await db.answer.create({
      data: { topicId: recente.id, authorId: outra.id, text: "novo", createdAt: HA(24 * 5) },
    });

    // Última visita há 90 dias: a janela para em 30, porque a lista termina.
    const feed = await feedDoInicio(viewerFor(eu.id), HA(24 * 90));

    expect(feed.map((i) => i.id)).toEqual([recente.id]);
  });

  it("a conversa de um encontro não entra como tópico", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Tabuleiro", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followProfile(viewerFor(eu.id), outra.id);
    await followCommunity(viewerFor(eu.id), c.id);

    const evento = await db.event.create({
      data: {
        communityId: c.id,
        hostId: eu.id,
        title: "Noite de Catan",
        description: "traga o seu",
        format: "online",
        startsAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      },
    });

    // O gatilho criou a conversa. Alguém que eu sigo comenta nela.
    const conversa = await db.topic.findFirstOrThrow({ where: { eventId: evento.id } });
    await db.answer.create({
      data: { topicId: conversa.id, authorId: outra.id, text: "levo o cabo", createdAt: HA(1) },
    });

    const feed = await feedDoInicio(viewerFor(eu.id));

    /*
     * O comentário no encontro é contribuição de verdade, mas o item do feed
     * é **o encontro**, não a conversa: o slug dela é `evento:<id>` e não
     * abre painel nenhum. Quem traz o encontro é a presença confirmada.
     */
    expect(feed.filter((i) => i.tipo === "topico" && i.id === conversa.id)).toHaveLength(0);
  });

  it("o feed tem teto, e a lista termina", async () => {
    const { eu, outra } = await euEOutra();
    await followProfile(viewerFor(eu.id), outra.id);

    for (let i = 0; i < JANELA_DO_FEED.itens + 10; i += 1) {
      await db.post.create({
        data: {
          authorId: outra.id,
          title: `post ${i}`,
          slug: `post-${i}`,
          body: { tipo: "documento", blocos: [] },
          excerpt: "resumo",
          readMinutes: 1,
          createdAt: HA(i + 1),
        },
      });
    }

    const feed = await feedDoInicio(viewerFor(eu.id));
    expect(feed).toHaveLength(JANELA_DO_FEED.itens);
  });

  it("o cartão de tópico traz a última contribuição e as caras de quem contribuiu", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Música", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followCommunity(viewerFor(eu.id), c.id);
    const t = await topico(eu, c.id, "primeira festa");

    await responderam(t.id, 2, HA(5));
    await db.answer.create({
      data: {
        topicId: t.id,
        authorId: outra.id,
        text: "a última de todas",
        createdAt: HA(1),
      },
    });

    const [item] = await feedDoInicio(viewerFor(eu.id));

    /*
     * Regra 5.4 do pedido: o fragmento é a **última** contribuição, com nome
     * e foto de quem escreveu. Sem isso o cartão diz que há movimento e não
     * diz qual — e é o qual que faz alguém abrir.
     */
    expect(item?.tipo === "topico" && item.ultima?.texto).toBe("a última de todas");
    expect(item?.tipo === "topico" && item.ultima?.autorHandle).toBe("lia");

    // Regra 5.5: quem contribuiu. Três pessoas, uma cara cada.
    expect(item?.tipo === "topico" && item.rostos).toHaveLength(3);
  });

  it("contribuição só com mídia vem com o tipo da mídia e sem texto", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Retrô", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followCommunity(viewerFor(eu.id), c.id);
    const t = await topico(eu, c.id, "o console que você ganhou");

    await db.answer.create({
      data: {
        topicId: t.id,
        authorId: outra.id,
        text: "",
        mediaKind: "gif",
        media: { create: { posicao: 0, url: "contribuicao/algum.webp" } },
        createdAt: HA(1),
      },
    });

    const [item] = await feedDoInicio(viewerFor(eu.id));

    /*
     * RN13: mídia sozinha já é contribuição. A tela mostra a etiqueta no
     * lugar do texto, e **não** sobe para uma contribuição mais antiga —
     * quem escreveu já não a vê na tela.
     */
    expect(item?.tipo === "topico" && item.ultima?.texto).toBe("");
    expect(item?.tipo === "topico" && item.ultima?.tipoDaMidia).toBe("gif");
  });

  it("tópico que só tem a abertura não inventa fragmento", async () => {
    const { eu } = await euEOutra();
    const c = await comunidade("Teatro", eu);
    await followCommunity(viewerFor(eu.id), c.id);
    await topico(eu, c.id, "recém-aberto");

    const [item] = await feedDoInicio(viewerFor(eu.id));

    expect(item?.tipo === "topico" && item.ultima).toBeNull();
    expect(item?.tipo === "topico" && item.rostos).toEqual([]);
  });

  it("o destaque da janela entra no feed, marcado, e a consulta o devolve em ordem", async () => {
    const { eu, outra } = await euEOutra();
    const c = await comunidade("Música", eu);
    await joinCommunity(viewerFor(outra.id), c.id);
    await followCommunity(viewerFor(eu.id), c.id);

    const vencedor = await topico(eu, c.id, "o que vai vencer");
    const recente = await topico(eu, c.id, "o que veio depois");

    // O vencedor teve movimento na janela que fechou; o outro, agora.
    await responderam(vencedor.id, 3, await dentroDaJanelaQueFechou());
    await responderam(recente.id, 1, HA(1));
    await virarCiclo(await janelaQueFechou());

    const feed = await feedDoInicio(viewerFor(eu.id));
    const marcados = feed.filter((i) => i.tipo === "topico" && i.destaque);

    expect(marcados).toHaveLength(1);
    expect(marcados[0]?.id).toBe(vencedor.id);

    /*
     * **A consulta devolve em ordem cronológica, e só isso** — o destaque
     * é um item como os outros aqui dentro, e é isso que faz a marca de
     * lido (RN42) e os filtros valerem para ele sem regra nova.
     *
     * Quem o puxa para o topo da tela é `features/inicio/feed.tsx`, desde
     * 5 de dezembro de 2026. Até 3 de dezembro esta ordem **era** a da
     * tela, e a reversão está no `vacilos.md`: não mude este teste
     * achando que ele ficou errado — ele afirma a camada de dados, não o
     * que a pessoa vê.
     */
    expect(feed[0]?.id).toBe(recente.id);
    expect(feed[1]?.id).toBe(vencedor.id);
  });

  it("o destaque é só das comunidades de que eu sou membro", async () => {
    const { eu, outra } = await euEOutra();
    const minha = await comunidade("Minha", eu);
    const dela = await comunidade("Dela", outra);

    await followCommunity(viewerFor(eu.id), minha.id);
    const alheio = await topico(outra, dela.id, "assunto dela");
    await responderam(alheio.id, 5, await dentroDaJanelaQueFechou());
    await virarCiclo(await janelaQueFechou());

    const feed = await feedDoInicio(viewerFor(eu.id));

    /*
     * Ser membro, e não seguir: é a mesma regra do destaque que já existia
     * no Início. Sem ela a tela mostraria o destaque de comunidade em que a
     * pessoa nunca entrou.
     */
    expect(feed.filter((i) => i.tipo === "topico" && i.destaque)).toHaveLength(0);
  });

  it("o cartão de destaque recebe a abertura do tópico", async () => {
    const { eu } = await euEOutra();
    const c = await comunidade("Música", eu);
    await followCommunity(viewerFor(eu.id), c.id);
    const t = await topico(eu, c.id, "primeira festa");
    await responderam(t.id, 2, await dentroDaJanelaQueFechou());
    await virarCiclo(await janelaQueFechou());

    const [item] = await feedDoInicio(viewerFor(eu.id));

    // O cartão escuro mostra a abertura; o cartão comum do feed, não — e por
    // isso ela viaja no item, não na tela.
    expect(item?.tipo === "topico" && item.abertura).toBe("Pergunta de primeira festa.");
  });

  it("a conversa de um encontro PODE ser o destaque, e leva ao encontro", async () => {
    const { eu } = await euEOutra();
    const c = await comunidade("Tabuleiro", eu);

    const evento = await db.event.create({
      data: {
        communityId: c.id,
        hostId: eu.id,
        title: "Noite de Catan",
        description: "traga o seu",
        format: "online",
        startsAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      },
    });

    // O gatilho criou a conversa. Ela recebe movimento na janela que fechou.
    const conversa = await db.topic.findFirstOrThrow({ where: { eventId: evento.id } });
    await responderam(conversa.id, 3, await dentroDaJanelaQueFechou());
    await virarCiclo(await janelaQueFechou());

    const feed = await feedDoInicio(viewerFor(eu.id));
    const destaque = feed.find((i) => i.tipo === "topico" && i.destaque);

    /*
     * **A conversa de um encontro concorre ao destaque, de propósito** —
     * decisão do PO em 29 de novembro de 2026: encontro que gera conversa é
     * movimento, e movimento é o que o ciclo mede.
     *
     * As outras três fontes de tópico filtram a conversa, e a primeira versão
     * do destaque filtrou junto, por simetria. Era regressão: a jornada "o
     * destaque do Início também abre o encontro" reprovou, e este teste
     * existe para a próxima pessoa descobrir isso em cinco segundos em vez de
     * numa rodada de trinta minutos.
     *
     * E ele carrega o `eventoId`: é o que faz `enderecoDeConversa` mandar o
     * cartão ao encontro, porque o slug da conversa é `evento:<id>` e não
     * abre painel nenhum.
     */
    expect(destaque?.id).toBe(conversa.id);
    expect(destaque?.tipo === "topico" && destaque.eventoId).toBe(evento.id);

    // E ela não entra como assunto da comunidade: não há item duplicado.
    expect(feed.filter((i) => i.tipo === "topico")).toHaveLength(1);
  });

  /**
   * **A fila (F25).** O feed deixa de ser "o que aconteceu" e passa a ser uma
   * fila que a pessoa consome, por decisão do PO em 3 e 4 de dezembro de 2026.
   */
  describe("a fila: o que foi lido sai, e volta com atividade de outra pessoa", () => {
    it("tópico lido sai do feed", async () => {
      const { eu, outra } = await euEOutra();
      const c = await comunidade("Música", eu);
      await joinCommunity(viewerFor(outra.id), c.id);
      await followCommunity(viewerFor(eu.id), c.id);
      const t = await topico(eu, c.id, "assunto");
      await db.answer.create({
        data: { topicId: t.id, authorId: outra.id, text: "oi", createdAt: HA(2) },
      });

      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(1);

      await marcarItemDoFeedComoLido(viewerFor(eu.id), "topico", t.id);
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);
    });

    it("volta com contribuição de outra pessoa, e a minha não o traz", async () => {
      const { eu, outra } = await euEOutra();
      const c = await comunidade("Música", eu);
      await joinCommunity(viewerFor(outra.id), c.id);
      await followCommunity(viewerFor(eu.id), c.id);
      const t = await topico(eu, c.id, "assunto");
      await db.answer.create({
        data: { topicId: t.id, authorId: outra.id, text: "oi", createdAt: HA(2) },
      });

      await marcarItemDoFeedComoLido(viewerFor(eu.id), "topico", t.id);
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);

      /*
       * **A minha própria contribuição não traz o item de volta.** É a parte
       * que erraria calada: a comparação precisa ser com a última atividade
       * de **outros**, e não com a ocorrencia do item — essa inclui a minha,
       * e aí responder num tópico que acabei de ler o traria de volta.
       */
      await db.answer.create({
        data: { topicId: t.id, authorId: eu.id, text: "eu mesmo", createdAt: new Date() },
      });
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);

      await db.answer.create({
        data: { topicId: t.id, authorId: outra.id, text: "depois", createdAt: new Date() },
      });
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(1);
    });

    it("post lido não volta nunca", async () => {
      const { eu, outra } = await euEOutra();
      await followProfile(viewerFor(eu.id), outra.id);
      const post = await db.post.create({
        data: {
          authorId: outra.id,
          title: "um post",
          slug: "um-post",
          body: { tipo: "documento", blocos: [] },
          excerpt: "resumo",
          readMinutes: 2,
          createdAt: HA(2),
        },
      });

      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(1);
      await marcarItemDoFeedComoLido(viewerFor(eu.id), "post", post.id);
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);

      /*
       * Editar é ação do autor, e pela regra do tópico ação do próprio não
       * traz nada de volta. Não é escolha nova: é consequência.
       */
      await db.post.update({ where: { id: post.id }, data: { title: "um post, editado" } });
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);
    });

    it("encontro volta a cada confirmação nova de quem eu sigo", async () => {
      const { eu, outra } = await euEOutra();
      const terceira = await makeProfile({ handle: "theo" });
      const c = await comunidade("Tabuleiro", eu);
      for (const quem of [outra, terceira]) await joinCommunity(viewerFor(quem.id), c.id);
      await followProfile(viewerFor(eu.id), outra.id);
      await followProfile(viewerFor(eu.id), terceira.id);

      const evento = await db.event.create({
        data: {
          communityId: c.id,
          hostId: eu.id,
          title: "Noite de Catan",
          description: "traga o seu",
          format: "online",
          startsAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        },
      });
      await db.eventAttendance.create({
        data: { eventId: evento.id, profileId: outra.id, confirmedAt: HA(3) },
      });

      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(1);
      await marcarItemDoFeedComoLido(viewerFor(eu.id), "evento", evento.id);
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);

      // Confirmação conta como contribuição: decisão do PO.
      await db.eventAttendance.create({
        data: { eventId: evento.id, profileId: terceira.id, confirmedAt: new Date() },
      });
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(1);
    });

    it("encontro que já começou sai do feed, lido ou não", async () => {
      const { eu, outra } = await euEOutra();
      const c = await comunidade("Tabuleiro", eu);
      await joinCommunity(viewerFor(outra.id), c.id);
      await followProfile(viewerFor(eu.id), outra.id);

      const evento = await db.event.create({
        data: {
          communityId: c.id,
          hostId: eu.id,
          title: "Já aconteceu",
          description: "foi ontem",
          format: "online",
          startsAt: HA(2),
        },
      });
      await db.eventAttendance.create({
        data: { eventId: evento.id, profileId: outra.id, confirmedAt: HA(3) },
      });

      /*
       * Ele deixou de ser convite: quem foi não precisa dele, e quem não foi
       * perdeu. Sai sem ninguém ter lido nada.
       */
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);
    });

    it("dispensar sem abrir vale o mesmo que ler", async () => {
      const { eu, outra } = await euEOutra();
      const c = await comunidade("Música", eu);
      await joinCommunity(viewerFor(outra.id), c.id);
      await followCommunity(viewerFor(eu.id), c.id);
      const t = await topico(eu, c.id, "assunto");
      await db.answer.create({
        data: { topicId: t.id, authorId: outra.id, text: "oi", createdAt: HA(2) },
      });

      await dispensarItemDoFeed(viewerFor(eu.id), "topico", t.id);
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(0);

      // E as regras de volta valem iguais: dispensar é "estou em dia com isto".
      await db.answer.create({
        data: { topicId: t.id, authorId: outra.id, text: "depois", createdAt: new Date() },
      });
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(1);
    });

    it("ler duas vezes não empurra a linha de corte para frente", async () => {
      const { eu, outra } = await euEOutra();
      const c = await comunidade("Música", eu);
      await joinCommunity(viewerFor(outra.id), c.id);
      await followCommunity(viewerFor(eu.id), c.id);
      const t = await topico(eu, c.id, "assunto");
      await db.answer.create({
        data: { topicId: t.id, authorId: outra.id, text: "oi", createdAt: HA(2) },
      });

      await marcarItemDoFeedComoLido(viewerFor(eu.id), "topico", t.id);
      const primeira = await db.feedLido.findFirstOrThrow({ where: { profileId: eu.id } });

      // Uma contribuição chega **depois** da primeira leitura.
      await db.answer.create({
        data: { topicId: t.id, authorId: outra.id, text: "chegou", createdAt: new Date() },
      });
      // E a pessoa abre de novo. A marca não pode avançar: se avançasse, o
      // que chegou no meio sumiria sem nunca ter sido visto.
      await marcarItemDoFeedComoLido(viewerFor(eu.id), "topico", t.id);

      const segunda = await db.feedLido.findFirstOrThrow({ where: { profileId: eu.id } });
      expect(segunda.lidoEm.getTime()).toBe(primeira.lidoEm.getTime());
      expect(await feedDoInicio(viewerFor(eu.id))).toHaveLength(1);
    });
  });

  describe("o destaque sai e dá lugar ao seguinte", () => {
    it("lido o primeiro, aparece o segundo", async () => {
      const { eu } = await euEOutra();
      const uma = await comunidade("Uma", eu);
      const outraCom = await comunidade("Outra", eu);

      const naJanela = await dentroDaJanelaQueFechou();
      const forte = await topico(eu, uma.id, "o mais movimentado");
      const fraco = await topico(eu, outraCom.id, "o segundo");
      await responderam(forte.id, 4, naJanela);
      await responderam(fraco.id, 2, naJanela);
      await virarCiclo(await janelaQueFechou());

      const destaqueDe = async () =>
        (await feedDoInicio(viewerFor(eu.id))).find((i) => i.tipo === "topico" && i.destaque)?.id;

      /*
       * **"Some e dá lugar ao segundo, e assim sucessivamente"** — decisão do
       * PO em 4 de dezembro de 2026. `hot_topics` guarda um vencedor por
       * comunidade, e a pessoa é membro de várias: já existe uma fila de
       * destaques ordenada por gente, e ler o primeiro revela o seguinte.
       */
      expect(await destaqueDe()).toBe(forte.id);

      await marcarItemDoFeedComoLido(viewerFor(eu.id), "topico", forte.id);
      expect(await destaqueDe()).toBe(fraco.id);

      await marcarItemDoFeedComoLido(viewerFor(eu.id), "topico", fraco.id);
      // Lidos os dois, não há terceiro: fica sem cartão escuro até o ciclo
      // virar, e isso é o certo — não há o que mostrar.
      expect(await destaqueDe()).toBeUndefined();
    });
  });

  it("visitante não tem feed", async () => {
    expect(await feedDoInicio(anonymous)).toEqual([]);
  });
});

describe("a última visita ao Início", () => {
  it("é nula em quem nunca abriu, e fica gravada depois", async () => {
    const eu = await makeProfile();

    expect(await quandoVisitouOInicio(viewerFor(eu.id))).toBeNull();

    await marcarInicioComoVisto(viewerFor(eu.id));
    const primeira = await quandoVisitouOInicio(viewerFor(eu.id));
    expect(primeira).not.toBeNull();
  });

  it("ler antes de marcar devolve a visita anterior, não agora", async () => {
    const eu = await makeProfile();

    await db.profile.update({
      where: { id: eu.id },
      data: { inicioVistoEm: new Date(Date.now() - 3 * 60 * 60 * 1000) },
    });

    /*
     * **A ordem é a regra.** Marcar primeiro faz esta leitura devolver
     * "agora", a janela virar zero e o divisor "Mais cedo nesta semana"
     * nunca aparecer. É o mesmo erro que o painel do tópico já cometeu com
     * `follows.last_seen_at`, e o comentário de lá foi escrito por causa
     * dele.
     */
    const antes = await quandoVisitouOInicio(viewerFor(eu.id));
    await marcarInicioComoVisto(viewerFor(eu.id));

    expect(Date.now() - antes!.getTime()).toBeGreaterThan(60 * 60 * 1000);
  });

  it("não é a mesma coisa que a última visita a um tópico", async () => {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);
    const t = await topico(eu, c.id, "assunto");
    await followTopic(viewerFor(eu.id), t.id);

    await marcarInicioComoVisto(viewerFor(eu.id));

    // Abrir o Início não marca tópico nenhum como visto, e vice-versa.
    expect(await quandoVisitouOTopico(viewerFor(eu.id), t.id)).toBeNull();
  });

  /**
   * **Uma marca por dia** (F25, decisão do PO em 3 de dezembro de 2026).
   *
   * Antes ela era regravada a cada carregamento, e o divisor "Mais cedo nesta
   * semana" desaparecia ao recarregar: depois de recarregar, nada era novo.
   */
  it("abrir o Início duas vezes no mesmo dia não move a marca", async () => {
    const eu = await makeProfile();

    await marcarInicioComoVisto(viewerFor(eu.id));
    const primeira = await quandoVisitouOInicio(viewerFor(eu.id));

    await marcarInicioComoVisto(viewerFor(eu.id));
    const segunda = await quandoVisitouOInicio(viewerFor(eu.id));

    expect(segunda!.getTime(), "a marca andou dentro do mesmo dia").toBe(primeira!.getTime());
  });

  it("no dia seguinte, a marca passa a ser a de agora", async () => {
    const eu = await makeProfile();

    // Uma visita de ontem, no fuso do ciclo.
    await db.$executeRaw`
      UPDATE profiles
         SET inicio_visto_em = now() - interval '1 day'
       WHERE id = ${eu.id}::uuid
    `;
    const ontem = await quandoVisitouOInicio(viewerFor(eu.id));

    await marcarInicioComoVisto(viewerFor(eu.id));
    const agora = await quandoVisitouOInicio(viewerFor(eu.id));

    expect(agora!.getTime()).toBeGreaterThan(ontem!.getTime());
  });

  it("visitante não grava nada", async () => {
    await marcarInicioComoVisto(anonymous);
    expect(await quandoVisitouOInicio(anonymous)).toBeNull();
  });
});
