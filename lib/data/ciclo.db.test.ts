/**
 * O ciclo do destaque (F10): RN09, RN10 e RN11.
 *
 * É a feature que dá ao Hub um motivo para alguém voltar, e a única que
 * ninguém consegue conferir olhando a tela — ela acontece sozinha, no
 * banco. Estes testes são a prova.
 *
 * **O ciclo vira a cada 4 horas** desde 3 de dezembro de 2026 (RN09
 * reescrita pelo PO). Era uma vez por dia, à meia-noite, e por isso os
 * cenários daqui falavam de "ontem": eles punham as contribuições 24 horas
 * atrás. Agora falam de **janela**, e a janela de referência é a que acabou
 * de fechar — a única cujo vencedor a tela mostra.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { db, janelasDoCiclo, makeProfile, makeUniverse, resetDatabase } from "./testing/db";
import { destaqueDaJanela, posicaoDoMeuTopico, virarCiclo, virarCicloPendente } from "./ciclo";
import { createCommunity, joinCommunity } from "./communities";
import { minhasComunidades } from "./comunidades";
import { viewerFor } from "./viewer";

/**
 * As janelas são **perguntadas ao banco**, nunca calculadas aqui.
 *
 * Uma conta em JavaScript seria uma segunda definição de "janela de 4
 * horas", e ela divergiria na primeira vez que o fuso ou a duração
 * mudassem — exatamente o caso que estes testes existem para pegar. Quem
 * sabe onde a borda cai é `hub_ciclo_atual()`.
 */
let janelaAnterior: Date;
let naJanelaAnterior: Date;
let duracao: number;

beforeEach(async () => {
  await resetDatabase();

  const janelas = await janelasDoCiclo();
  janelaAnterior = janelas.anterior;
  duracao = janelas.duracaoMs;
  // Um minuto depois da borda: dentro da janela em qualquer duração, e
  // longe o suficiente da borda para não depender do relógio do teste.
  naJanelaAnterior = new Date(janelaAnterior.getTime() + 60_000);
});

/** Mais N pessoas diferentes contribuindo num tópico, num instante dado. */
async function maisPessoas(topicId: string, quantas: number, quando: Date) {
  for (let i = 0; i < quantas; i += 1) {
    const quem = await makeProfile();
    await db.answer.create({
      data: { topicId, authorId: quem.id, text: `mais ${i}`, createdAt: quando },
    });
  }
}

/** Uma janela N posições antes da que acabou de fechar. */
const janelaAtras = (n: number) => new Date(janelaAnterior.getTime() - n * duracao);

/** Um instante dentro de uma janela, para datar uma contribuição. */
const dentroDe = (janela: Date) => new Date(janela.getTime() + 60_000);

/**
 * O destaque gravado para uma janela, direto da tabela.
 *
 * `destaqueDaJanela` só mostra o da janela **atual**, que é o certo para a
 * tela e inútil para provar três eleições em sequência.
 */
async function gravadoPara(communityId: string, janelaExibida: Date) {
  return db.hotTopic.findUnique({
    where: { communityId_cycleStart: { communityId, cycleStart: janelaExibida } },
  });
}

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

/**
 * Um tópico com respostas de N pessoas diferentes, num instante escolhido.
 *
 * Escreve direto no banco porque o cenário precisa de datas no passado, e
 * nenhum caminho do produto deixa escolher quando uma resposta aconteceu.
 */
async function topicoCom(
  communityId: string,
  nome: string,
  opcoes: { pessoas: number; quando: Date; autor?: { id: string }; criadoEm?: Date },
) {
  const autor = opcoes.autor ?? (await makeProfile());
  const topico = await db.topic.create({
    data: {
      communityId,
      authorId: autor.id,
      name: nome,
      description: "abertura",
      cycleDate: new Date(),
      ...(opcoes.criadoEm ? { createdAt: opcoes.criadoEm } : {}),
    },
  });

  for (let i = 0; i < opcoes.pessoas; i += 1) {
    const quem = await makeProfile();
    await db.answer.create({
      data: {
        topicId: topico.id,
        authorId: quem.id,
        text: `resposta ${i}`,
        createdAt: opcoes.quando,
      },
    });
  }

  return { topico, autor };
}

/**
 * **Os dois relógios do Hub, e a prova de que ninguém os fundiu.**
 *
 * `hub_ciclo_atual()` é a janela da eleição; `hub_cycle_date()` é o dia, e
 * é o dia que sustenta os limites da RN07 (10 tópicos por pessoa por dia em
 * cada comunidade) e da RN21 (10 convites por dia), mais o aviso diário da
 * RN34.
 *
 * Este teste existe porque fundir os dois é o erro mais fácil e mais caro
 * desta feature: trocar `hub_cycle_date()` por janelas de 4 horas
 * transformaria aqueles limites em **60 por dia** sem derrubar nenhum outro
 * teste da suíte — os testes de limite afirmam "o décimo primeiro é
 * recusado", e isso continuaria verdade dentro de cada janela.
 *
 * A medida é direta: num dia inteiro, hora a hora, o banco tem de ver
 * **seis janelas e um dia**.
 */
describe("os dois relógios não se confundem", () => {
  it("num dia há 6 janelas de ciclo e 1 dia de limite", async () => {
    const linhas = await db.$queryRaw<{ janelas: bigint; dias: bigint; horas: number }[]>`
      WITH meia_noite AS (
        SELECT (date_trunc('day', now() AT TIME ZONE hub_cycle_timezone()))
                 AT TIME ZONE hub_cycle_timezone() AS inicio
      ),
      horas AS (
        SELECT generate_series(inicio, inicio + interval '23 hours', interval '1 hour') AS t
          FROM meia_noite
      )
      SELECT count(DISTINCT hub_ciclo_atual(t)) AS janelas,
             count(DISTINCT hub_cycle_date(t)) AS dias,
             (SELECT extract(hour FROM hub_ciclo_duracao())::int) AS horas
        FROM horas
    `;

    expect(Number(linhas[0]!.janelas), "a janela do ciclo deixou de ser de 4 horas").toBe(6);
    expect(Number(linhas[0]!.dias), "hub_cycle_date deixou de ser o dia").toBe(1);
    expect(Number(linhas[0]!.horas)).toBe(4);
  });

  it("a borda de uma janela é o começo dela, e a anterior fica uma duração atrás", async () => {
    const linhas = await db.$queryRaw<{ dentro: Date; borda: Date; anterior: Date }[]>`
      SELECT hub_ciclo_atual(hub_ciclo_atual(now()) + interval '3 hours 59 minutes') AS dentro,
             hub_ciclo_atual(now()) AS borda,
             hub_ciclo_anterior(now()) AS anterior
    `;
    const { dentro, borda, anterior } = linhas[0]!;

    // Qualquer instante dentro da janela devolve a mesma borda: é isso que
    // torna a eleição idempotente dentro da janela.
    expect(dentro.getTime()).toBe(borda.getTime());
    expect(borda.getTime() - anterior.getTime()).toBe(duracao);
  });
});

describe("RN09: vence quem reuniu mais pessoas", () => {
  it("conta pessoas diferentes, não respostas", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const { topico: poucos } = await topicoCom(c.id, "poucas pessoas", {
      pessoas: 2,
      quando: naJanelaAnterior,
    });
    const { topico: muitos } = await topicoCom(c.id, "muitas pessoas", {
      pessoas: 4,
      quando: naJanelaAnterior,
    });

    // A pessoa sozinha responde dez vezes no tópico com menos gente.
    const insistente = await makeProfile();
    for (let i = 0; i < 10; i += 1) {
      await db.answer.create({
        data: {
          topicId: poucos.id,
          authorId: insistente.id,
          text: `insisti ${i}`,
          createdAt: naJanelaAnterior,
        },
      });
    }

    await virarCiclo(janelaAnterior);

    // Se contasse respostas, o tópico de 12 respostas venceria o de 4.
    const vencedor = await destaqueDaJanela(c.id);
    expect(vencedor?.id).toBe(muitos.id);
    expect(vencedor?.pessoasQueElegeram).toBe(4);
  });

  it("contribuição da janela em curso não decide a janela que fechou", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const { topico: naQueFechou } = await topicoCom(c.id, "movimentado antes", {
      pessoas: 2,
      quando: naJanelaAnterior,
    });
    await topicoCom(c.id, "movimentado agora", { pessoas: 9, quando: new Date() });

    await virarCiclo(janelaAnterior);

    // A janela é fechada: o que está acontecendo agora conta para a
    // próxima eleição, não para esta. Senão o destaque mudaria a cada
    // contribuição e deixaria de ser um ciclo.
    expect((await destaqueDaJanela(c.id))?.id).toBe(naQueFechou.id);
  });

  it("resposta apagada não conta", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const { topico: campeao } = await topicoCom(c.id, "com apagadas", {
      pessoas: 3,
      quando: naJanelaAnterior,
    });
    await topicoCom(c.id, "limpo", { pessoas: 2, quando: naJanelaAnterior });

    await db.answer.updateMany({
      where: { topicId: campeao.id },
      data: { deletedAt: new Date() },
    });

    await virarCiclo(janelaAnterior);

    expect((await destaqueDaJanela(c.id))?.name).toBe("limpo");
  });
});

describe("RN09: a janela é de 4 horas, não o dia", () => {
  it("duas janelas do mesmo dia elegem destaques diferentes", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const anterior = janelaAtras(1);

    /*
     * Dois tópicos, cada um movimentado numa janela só. Com o ciclo diário
     * os dois cairiam no mesmo balde e um deles nunca seria eleito; com a
     * janela de 4 horas cada um vence a sua.
     */
    const { topico: daPrimeira } = await topicoCom(c.id, "na primeira janela", {
      pessoas: 3,
      quando: dentroDe(anterior),
    });
    const { topico: daSegunda } = await topicoCom(c.id, "na segunda janela", {
      pessoas: 2,
      quando: naJanelaAnterior,
    });

    await virarCiclo(anterior);
    await virarCiclo(janelaAnterior);

    // O destaque é gravado na janela **seguinte** à que ele contou.
    expect((await gravadoPara(c.id, janelaAnterior))?.topicId).toBe(daPrimeira.id);
    expect((await gravadoPara(c.id, new Date(janelaAnterior.getTime() + duracao)))?.topicId).toBe(
      daSegunda.id,
    );

    // E a tela mostra o da janela em curso, que é o da segunda eleição.
    expect((await destaqueDaJanela(c.id))?.id).toBe(daSegunda.id);
  });

  it("contribuição fora da janela não entra na conta dela", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const { topico } = await topicoCom(c.id, "movimentado antes", {
      pessoas: 5,
      quando: dentroDe(janelaAtras(2)),
    });
    await topicoCom(c.id, "movimentado na janela", { pessoas: 1, quando: naJanelaAnterior });

    await virarCiclo(janelaAnterior);

    /*
     * As cinco pessoas do primeiro tópico ficaram duas janelas atrás. Se a
     * eleição ainda contasse o dia, ele venceria com folga — e o destaque
     * das 4 horas seria o destaque do dia com outro nome.
     */
    expect((await destaqueDaJanela(c.id))?.name).toBe("movimentado na janela");
    expect((await destaqueDaJanela(c.id))?.id).not.toBe(topico.id);
  });
});

describe("RN10: o destaque não se perpetua", () => {
  it("o vencedor em exibição não vence a janela seguinte, mesmo com mais gente", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const { topico: campeao } = await topicoCom(c.id, "o de sempre", {
      pessoas: 8,
      quando: naJanelaAnterior,
    });
    const { topico: segundo } = await topicoCom(c.id, "o outro", {
      pessoas: 3,
      quando: naJanelaAnterior,
    });

    // Ele já era o destaque enquanto as contribuições chegavam — e é por
    // isso que recebeu tantas: estar no topo rende estar no topo.
    await db.hotTopic.create({
      data: {
        communityId: c.id,
        cycleStart: janelaAnterior,
        topicId: campeao.id,
        distinctRespondents: 5,
      },
    });

    await virarCiclo(janelaAnterior);

    expect((await destaqueDaJanela(c.id))?.id).toBe(segundo.id);
  });

  it("com só um tópico, que já venceu, a comunidade fica sem destaque", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const { topico } = await topicoCom(c.id, "único", { pessoas: 4, quando: naJanelaAnterior });
    await db.hotTopic.create({
      data: {
        communityId: c.id,
        cycleStart: janelaAnterior,
        topicId: topico.id,
        distinctRespondents: 4,
      },
    });

    await virarCiclo(janelaAnterior);

    // Melhor sem destaque do que repetindo o mesmo para sempre.
    expect(await destaqueDaJanela(c.id)).toBeNull();
  });

  it("o impedimento vale uma janela: na terceira ele pode voltar", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const j1 = janelaAtras(2);
    const j2 = janelaAtras(1);
    const j3 = janelaAnterior;

    const { topico: forte } = await topicoCom(c.id, "o mais movimentado", {
      pessoas: 5,
      quando: dentroDe(j1),
    });
    const { topico: outro } = await topicoCom(c.id, "o segundo", {
      pessoas: 3,
      quando: dentroDe(j1),
    });

    // O mesmo movimento nas três janelas: o que decide quem vence em cada
    // uma é só a RN10.
    for (const janela of [j2, j3]) {
      await maisPessoas(forte.id, 5, dentroDe(janela));
      await maisPessoas(outro.id, 3, dentroDe(janela));
    }

    await virarCiclo(j1);
    await virarCiclo(j2);
    await virarCiclo(j3);

    /*
     * **A RN10 impede duas vitórias seguidas, não a volta.**
     *
     * Com o ciclo diário isso dava "um dia de folga"; com 4 horas dá quatro
     * horas, e o tópico realmente dominante alterna com o segundo colocado
     * três vezes ao dia. É a consequência direta da decisão do PO, e está
     * medida aqui para ninguém se surpreender depois: o impedimento ficou
     * seis vezes mais curto.
     */
    expect((await gravadoPara(c.id, j2))?.topicId, "a primeira janela").toBe(forte.id);
    expect((await gravadoPara(c.id, j3))?.topicId, "impedido na segunda").toBe(outro.id);
    expect((await destaqueDaJanela(c.id))?.id, "liberado na terceira").toBe(forte.id);
  });
});

describe("o desempate", () => {
  it("empatados, vence o tópico mais antigo", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const antes = new Date(Date.now() - 72 * 60 * 60 * 1000);
    const depois = new Date(Date.now() - 48 * 60 * 60 * 1000);

    const { topico: velho } = await topicoCom(c.id, "abriu primeiro", {
      pessoas: 3,
      quando: naJanelaAnterior,
      criadoEm: antes,
    });
    await topicoCom(c.id, "abriu depois", {
      pessoas: 3,
      quando: naJanelaAnterior,
      criadoEm: depois,
    });

    await virarCiclo(janelaAnterior);

    // Precisa ser alguma regra fixa: sem ela o resultado mudaria a cada
    // execução, e o destaque viraria sorteio.
    expect((await destaqueDaJanela(c.id))?.id).toBe(velho.id);
  });
});

describe("comunidade parada", () => {
  it("sem contribuição na janela, não ganha destaque", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);
    await topicoCom(c.id, "ninguém respondeu", { pessoas: 0, quando: naJanelaAnterior });

    await virarCiclo(janelaAnterior);

    expect(await destaqueDaJanela(c.id)).toBeNull();
  });

  it("uma comunidade parada não atrapalha a outra", async () => {
    const dona = await makeProfile();
    const parada = await comunidade("Parada", dona);
    const viva = await comunidade("Viva", dona);

    await topicoCom(parada.id, "silêncio", { pessoas: 0, quando: naJanelaAnterior });
    const { topico } = await topicoCom(viva.id, "conversa", {
      pessoas: 2,
      quando: naJanelaAnterior,
    });

    await virarCiclo(janelaAnterior);

    expect(await destaqueDaJanela(parada.id)).toBeNull();
    expect((await destaqueDaJanela(viva.id))?.id).toBe(topico.id);
  });
});

describe("rodar de novo é seguro", () => {
  it("duas vezes na mesma janela não muda nada", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);

    const { topico } = await topicoCom(c.id, "primeiro", { pessoas: 3, quando: naJanelaAnterior });

    expect(await virarCiclo(janelaAnterior)).toBe(1);
    // A segunda execução não elege ninguém: já está eleito.
    expect(await virarCiclo(janelaAnterior)).toBe(0);
    expect((await destaqueDaJanela(c.id))?.id).toBe(topico.id);
  });

  it("o agendamento não refaz o que já foi feito", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);
    await topicoCom(c.id, "da janela", { pessoas: 2, quando: naJanelaAnterior });

    expect(await virarCicloPendente()).toBe(1);
    expect(await virarCicloPendente()).toBe(0);
  });

  it("a execução seguinte elege a janela atual, sem depender da anterior", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);
    await topicoCom(c.id, "da janela que fechou", { pessoas: 2, quando: naJanelaAnterior });

    /*
     * É o motivo de o agendamento ser de hora em hora e não de 4 em 4.
     *
     * Com seis bordas por dia, uma execução perdida não pode custar quatro
     * horas sem destaque. De hora em hora, o atraso máximo é de uma hora, e
     * **a janela atual é eleita independentemente do que foi perdido** —
     * esta função nunca depende de a anterior ter rodado.
     *
     * Janela que já fechou não se recupera, e isso é de propósito: o
     * destaque de uma janela passada não é exibido em lugar nenhum.
     */
    expect(await virarCicloPendente()).toBe(1);
    expect(await destaqueDaJanela(c.id)).not.toBeNull();
  });
});

describe("RN11: tópico ativo é o das últimas 24 horas", () => {
  it("resposta de 23 horas atrás conta; de 25, não", async () => {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);

    await topicoCom(c.id, "recente", {
      pessoas: 1,
      quando: new Date(Date.now() - 23 * 60 * 60 * 1000),
    });

    const [antes] = await minhasComunidades(viewerFor(eu.id));
    expect(antes?.topicosAtivos).toBe(1);

    await db.answer.updateMany({
      data: { createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) },
    });

    const [depois] = await minhasComunidades(viewerFor(eu.id));
    expect(depois?.topicosAtivos).toBe(0);
  });

  it("logo depois da meia-noite, o que rolou à noite continua ativo", async () => {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);

    /*
     * Era aqui que a implementação antiga errava: contando só o ciclo de
     * hoje, às 00h05 um tópico movimentado a noite inteira aparecia morto.
     */
    await topicoCom(c.id, "a noite toda", {
      pessoas: 2,
      quando: new Date(Date.now() - 2 * 60 * 60 * 1000),
    });

    const [minha] = await minhasComunidades(viewerFor(eu.id));
    expect(minha?.topicosAtivos).toBe(1);
  });
});

describe("a posição do meu tópico na disputa em curso", () => {
  it("diz em que lugar está", async () => {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);

    await topicoCom(c.id, "líder", { pessoas: 5, quando: new Date() });
    await topicoCom(c.id, "o meu", { pessoas: 3, quando: new Date(), autor: eu });

    const minha = await posicaoDoMeuTopico(viewerFor(eu.id), c.id);
    expect(minha?.posicao).toBe(2);
    expect(minha?.name).toBe("o meu");
    expect(minha?.pessoas).toBe(3);
  });

  it("fora do pódio, não diz nada", async () => {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);

    for (const n of [9, 8, 7]) {
      await topicoCom(c.id, `outro ${n}`, { pessoas: n, quando: new Date() });
    }
    await topicoCom(c.id, "o meu", { pessoas: 1, quando: new Date(), autor: eu });

    // A linha serve para dizer "está perto", não para informar que você é o
    // décimo quarto.
    expect(await posicaoDoMeuTopico(viewerFor(eu.id), c.id)).toBeNull();
  });

  it("sem tópico meu na disputa, não diz nada", async () => {
    const eu = await makeProfile();
    const c = await comunidade("Música", eu);
    await topicoCom(c.id, "de outra pessoa", { pessoas: 2, quando: new Date() });

    expect(await posicaoDoMeuTopico(viewerFor(eu.id), c.id)).toBeNull();
  });
});

describe("o aviso de que o tópico entrou em destaque", () => {
  it("o autor recebe o registro da notificação", async () => {
    const dona = await makeProfile();
    const autora = await makeProfile();
    const c = await comunidade("Música", dona);
    await joinCommunity(viewerFor(autora.id), c.id);

    const { topico } = await topicoCom(c.id, "o eleito", {
      pessoas: 3,
      quando: naJanelaAnterior,
      autor: autora,
    });

    await virarCiclo(janelaAnterior);

    const avisos = await db.notification.findMany({
      where: { profileId: autora.id, kind: "topic_became_hot" },
    });
    expect(avisos).toHaveLength(1);
    // Só ids, nunca nome nem texto (regra de segurança 10).
    expect(avisos[0]?.payload).toMatchObject({ topicId: topico.id, communityId: c.id });
  });

  it("rodar de novo não avisa duas vezes", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Música", dona);
    const { autor } = await topicoCom(c.id, "o eleito", { pessoas: 2, quando: naJanelaAnterior });

    await virarCiclo(janelaAnterior);
    await virarCiclo(janelaAnterior);

    expect(
      await db.notification.count({ where: { profileId: autor.id, kind: "topic_became_hot" } }),
    ).toBe(1);
  });

  /**
   * **Um aviso por dia por pessoa** (decisão do PO, 3 de dezembro de 2026).
   *
   * É a consequência que o ciclo de 4 horas trouxe e que não se vê na tela:
   * a eleição passou de uma para seis por dia, e o aviso de antes — um por
   * vitória — mandaria até seis mensagens pelo mesmo tópico para a mesma
   * pessoa. O destaque deixaria de ser notícia para virar barulho.
   *
   * O teto é por **dia**, não por janela: a janela mede a disputa, o dia
   * mede a paciência de quem recebe.
   */
  it("vencer duas janelas no mesmo dia dá um aviso só", async () => {
    const autora = await makeProfile();
    const c = await comunidade("Música", autora);

    const anterior = janelaAtras(1);

    // Dois tópicos da **mesma** autora, cada um vencedor de uma janela. A
    // RN10 garante que o segundo vence a janela seguinte.
    const { topico: primeiro } = await topicoCom(c.id, "o primeiro", {
      pessoas: 3,
      quando: dentroDe(anterior),
      autor: autora,
    });
    const { topico: segundo } = await topicoCom(c.id, "o segundo", {
      pessoas: 2,
      quando: naJanelaAnterior,
      autor: autora,
    });

    await virarCiclo(anterior);
    await virarCiclo(janelaAnterior);

    // As duas vitórias existem: o teto é do aviso, nunca da eleição.
    expect((await gravadoPara(c.id, janelaAnterior))?.topicId).toBe(primeiro.id);
    expect((await destaqueDaJanela(c.id))?.id).toBe(segundo.id);

    expect(
      await db.notification.count({ where: { profileId: autora.id, kind: "topic_became_hot" } }),
      "a segunda vitória do dia avisou de novo",
    ).toBe(1);
  });

  it("vencer em duas comunidades na mesma janela também dá um aviso só", async () => {
    const autora = await makeProfile();
    const uma = await comunidade("Uma", autora);
    const outra = await comunidade("Outra", autora);

    await topicoCom(uma.id, "aqui", { pessoas: 2, quando: naJanelaAnterior, autor: autora });
    await topicoCom(outra.id, "ali", { pessoas: 2, quando: naJanelaAnterior, autor: autora });

    await virarCiclo(janelaAnterior);

    /*
     * Este caso é o que o `NOT EXISTS` sozinho **não** pega: as duas linhas
     * saem do mesmo comando, e o comando não vê o que ele próprio está
     * inserindo. Quem resolve é o `DISTINCT ON (author_id)` na eleição.
     */
    expect(await destaqueDaJanela(uma.id)).not.toBeNull();
    expect(await destaqueDaJanela(outra.id)).not.toBeNull();
    expect(
      await db.notification.count({ where: { profileId: autora.id, kind: "topic_became_hot" } }),
    ).toBe(1);
  });
});

/**
 * **O aviso diário dos tópicos seguidos continua diário.**
 *
 * Ele pega carona em `hub_ciclo_pendente()`, que passou a rodar seis vezes
 * por dia com efeito. A RN34 diz "aviso diário dos tópicos seguidos", no
 * singular — preso à janela, ele sairia seis vezes, e seria o oposto do que
 * a regra pede.
 *
 * É o segundo motivo para `hub_cycle_date()` ter sobrevivido ao ciclo de 4
 * horas, e o mais fácil de quebrar sem perceber: nada na tela mudaria.
 */
describe("RN34: o aviso diário não virou de 4 horas", () => {
  it("seis viradas no mesmo dia geram um aviso diário só", async () => {
    const dona = await makeProfile();
    const quemSegue = await makeProfile();
    const c = await comunidade("Música", dona);

    const ontem = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const { topico } = await topicoCom(c.id, "seguido", { pessoas: 1, quando: ontem });
    await db.follow.create({
      data: { followerId: quemSegue.id, target: "topic", topicId: topico.id },
    });

    // Seis execuções, como o agendamento faria ao longo de um dia.
    for (let i = 0; i < 6; i += 1) await virarCicloPendente();

    expect(
      await db.notification.count({
        where: { profileId: quemSegue.id, kind: "followed_topics_digest" },
      }),
      "o aviso diário saiu mais de uma vez por dia",
    ).toBe(1);
  });
});

/**
 * O cartão do destaque mostra o que está sendo dito agora.
 *
 * `destaqueDaJanela` passou a devolver a última contribuição e as primeiras
 * caras, porque o cartão do protótipo v6 as mostra. Antes eram só título,
 * abertura e dois números — o que diz que há movimento, mas não diz qual, e
 * é o qual que faz alguém entrar.
 */
describe("o que o cartão do destaque mostra", () => {
  it("devolve a última contribuição, e não a primeira", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Fotografia", dona);
    const { topico } = await topicoCom(c.id, "assunto", { pessoas: 2, quando: naJanelaAnterior });

    const quem = await makeProfile({ name: "Lia Souza", handle: "liasouza" });
    await db.answer.create({
      data: {
        topicId: topico.id,
        authorId: quem.id,
        text: "a última de todas",
        createdAt: new Date(),
      },
    });

    await virarCiclo(janelaAnterior);
    const destaque = await destaqueDaJanela(c.id);

    expect(destaque?.ultima?.texto).toBe("a última de todas");
    expect(destaque?.ultima?.autorHandle).toBe("liasouza");
  });

  it("devolve as caras de quem participou, uma por pessoa", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Cinema", dona);
    const { topico } = await topicoCom(c.id, "assunto", { pessoas: 3, quando: naJanelaAnterior });

    // A mesma pessoa contribuindo duas vezes aparece **uma** no rodapé: as
    // caras contam gente, não contribuições.
    const repetida = await makeProfile();
    for (const texto of ["uma", "outra"]) {
      await db.answer.create({
        data: {
          topicId: topico.id,
          authorId: repetida.id,
          text: texto,
          createdAt: naJanelaAnterior,
        },
      });
    }

    await virarCiclo(janelaAnterior);
    const destaque = await destaqueDaJanela(c.id);

    expect(destaque?.primeirosRostos).toHaveLength(4);
  });

  it("tópico que só tem a abertura não inventa última contribuição", async () => {
    const dona = await makeProfile();
    const c = await comunidade("Teatro", dona);

    /*
     * Um tópico eleito **precisa** ter tido contribuição na janela, senão não
     * há eleição. Então o caso de `ultima` nula é o do tópico cujas
     * contribuições foram todas apagadas — e aí o cartão volta a ser
     * título, abertura e números, que é o que existe.
     */
    const { topico } = await topicoCom(c.id, "assunto", { pessoas: 2, quando: naJanelaAnterior });
    await virarCiclo(janelaAnterior);
    await db.answer.updateMany({ where: { topicId: topico.id }, data: { deletedAt: new Date() } });

    const destaque = await destaqueDaJanela(c.id);

    expect(destaque?.ultima).toBeNull();
    expect(destaque?.primeirosRostos).toEqual([]);
    expect(destaque?.respostas).toBe(0);
  });
});

/**
 * RN34: o aviso de Hot Topic respeita o interruptor.
 *
 * **Este teste existe porque os outros cinco não serviam.** Os testes de
 * `topic_became_hot` em `notificacoes.db.test.ts` chamam `avisar()`, que
 * confere a preferência — mas quem cria esse aviso de verdade é
 * `hub_virar_ciclo()`, em SQL, que **não chama `avisar()`**. Eles provavam
 * uma porta que o caminho real não usa, e o interruptor ficou decorativo da
 * F15 até 4 de novembro: desligar não fazia nada.
 *
 * Por isso aqui a virada é chamada de verdade, e `avisar()` não aparece.
 */
describe("RN34: o aviso do destaque respeita o interruptor", () => {
  async function virouDestaqueOntem(nomeDaComunidade: string, dona: { id: string }) {
    const c = await comunidade(nomeDaComunidade, dona);
    await topicoCom(c.id, "assunto", { pessoas: 3, quando: naJanelaAnterior, autor: dona });
    await virarCiclo(janelaAnterior);
    return c;
  }

  const avisosDoDestaque = (profileId: string) =>
    db.notification.count({ where: { profileId, kind: "topic_became_hot" } });

  it("desligado, virar o ciclo não cria o aviso", async () => {
    const dona = await makeProfile();
    await db.profile.update({ where: { id: dona.id }, data: { notifyTopicBecameHot: false } });

    const c = await virouDestaqueOntem("Sem Aviso", dona);

    expect(await avisosDoDestaque(dona.id)).toBe(0);
    // E o destaque **existe**: o interruptor é sobre o aviso, não sobre a
    // eleição. Quem desligou continua ganhando o topo da comunidade.
    expect(await destaqueDaJanela(c.id)).not.toBeNull();
  });

  it("ligado, continua criando", async () => {
    const dona = await makeProfile();
    const c = await virouDestaqueOntem("Com Aviso", dona);

    expect(await avisosDoDestaque(dona.id)).toBe(1);
    expect(await destaqueDaJanela(c.id)).not.toBeNull();
  });

  it("o interruptor de outra pessoa não interfere", async () => {
    const dona = await makeProfile();
    const outra = await makeProfile();
    await db.profile.update({ where: { id: outra.id }, data: { notifyTopicBecameHot: false } });

    await virouDestaqueOntem("De Quem", dona);

    expect(await avisosDoDestaque(dona.id)).toBe(1);
    expect(await avisosDoDestaque(outra.id)).toBe(0);
  });
});
