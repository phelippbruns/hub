/**
 * Descoberta (F06): RN05 e busca sem acento.
 *
 * Os dois critérios de aceite da feature moram aqui.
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
  buscarComunidades,
  buscarPessoas,
  buscarTopicos,
  comunidadesDoUniverso,
  comunidadesEmAlta,
  comunidadesNovas,
  destaqueDaRede,
  eventosEmAlta,
  paraVoce,
  topicosEmAlta,
} from "./descoberta";
import {
  EXPLORE_MIN_MEMBERS,
  createCommunity,
  joinCommunity,
  listExploreCommunities,
} from "./communities";
import { createTopic, createAnswer } from "./topics";
import { virarCiclo } from "./ciclo";
import { viewerFor } from "./viewer";

beforeEach(resetDatabase);

/** Cria uma comunidade já com a quantidade de membros pedida. */
async function comunidadeCom(
  universeId: string,
  nome: string,
  membros: number,
): Promise<{ id: string }> {
  const comunidade = await db.community.create({
    data: { universeId, name: nome, nameNormalized: nome, intro: "intro" },
  });

  for (let i = 0; i < membros; i += 1) {
    const pessoa = await makeProfile();
    await db.membership.create({ data: { communityId: comunidade.id, profileId: pessoa.id } });
  }

  return comunidade;
}

/*
 * O corte vale 0 hoje (decisão do PO: o Hub nasceu e ninguém tem 20 membros).
 * Os testes abaixo passam um corte explícito para continuar exercendo a regra
 * — senão desligar o número apagaria junto a prova de que ele funciona.
 */
const CORTE = 20;

describe("RN05: o corte de membros", () => {
  it("hoje o corte está desligado, e isso é decisão de produto", () => {
    // Se alguém mudar este número, que seja de propósito.
    expect(EXPLORE_MIN_MEMBERS).toBe(0);
  });

  it("com o corte desligado, até a comunidade de 1 membro aparece", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    await comunidadeCom(universo.id, "Recém-Nascida", 1);

    const explorar = await paraVoce(viewerFor(eu.id));
    expect(explorar.map((c) => c.name)).toContain("Recém-Nascida");
  });

  it("abaixo do corte não aparece em Explorar, mas aparece na busca", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    await comunidadeCom(universo.id, "Quase Lá", CORTE - 1);

    const explorar = await paraVoce(viewerFor(eu.id), 10, CORTE);
    expect(explorar.map((c) => c.name)).not.toContain("Quase Lá");

    // O corte evita entulhar a descoberta; não serve para esconder.
    const busca = await buscarComunidades(viewerFor(eu.id), "Quase");
    expect(busca.map((c) => c.name)).toContain("Quase Lá");
  });

  it("no corte exato aparece em Explorar", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    await comunidadeCom(universo.id, "Chegou", CORTE);

    const explorar = await paraVoce(viewerFor(eu.id), 10, CORTE);
    expect(explorar.map((c) => c.name)).toContain("Chegou");
  });

  it("o membro que completa o corte faz a comunidade aparecer", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    const comunidade = await comunidadeCom(universo.id, "Na Fronteira", CORTE - 1);

    const antes = await paraVoce(viewerFor(eu.id), 10, CORTE);
    expect(antes.map((c) => c.name)).not.toContain("Na Fronteira");

    const ultimo = await makeProfile();
    await joinCommunity(viewerFor(ultimo.id), comunidade.id);

    const depois = await paraVoce(viewerFor(eu.id), 10, CORTE);
    expect(depois.map((c) => c.name)).toContain("Na Fronteira");
  });

  it("entrar pelo # muda a contagem de membros", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    const comunidade = await comunidadeCom(universo.id, "Entrar Aqui", CORTE);

    await joinCommunity(viewerFor(eu.id), comunidade.id);

    const depois = await db.community.findUniqueOrThrow({ where: { id: comunidade.id } });
    expect(depois.membersCount).toBe(CORTE + 1);
  });

  it("o corte vale também na página do Universo", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    await comunidadeCom(universo.id, "Pequena Demais", CORTE - 1);
    await comunidadeCom(universo.id, "Grande o Bastante", CORTE);

    const { comunidades } = await comunidadesDoUniverso(viewerFor(eu.id), universo.slug, {
      minimoDeMembros: CORTE,
    });
    const nomes = comunidades.map((c) => c.name);

    expect(nomes).toContain("Grande o Bastante");
    expect(nomes).not.toContain("Pequena Demais");
  });

  it("listExploreCommunities aplica o mesmo corte", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    await comunidadeCom(universo.id, "Abaixo", CORTE - 1);
    await comunidadeCom(universo.id, "No Corte", CORTE);

    const lista = await listExploreCommunities(viewerFor(eu.id), undefined, CORTE);
    expect(lista.map((c) => c.name)).toEqual(["No Corte"]);
  });
});

describe("busca sem diferenciar acento", () => {
  it.each([
    ["musica", "Música Eletrônica"],
    ["MUSICA", "Música Eletrônica"],
    ["eletronica", "Música Eletrônica"],
    ["analogica", "Analógica"],
    ["retro", "Retrô"],
  ])("procurar %s acha %s", async (termo, esperado) => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Universo");
    await db.community.createMany({
      data: ["Música Eletrônica", "Analógica", "Retrô"].map((name) => ({
        universeId: universo.id,
        name,
        nameNormalized: name,
        intro: "intro",
      })),
    });

    const achadas = await buscarComunidades(viewerFor(eu.id), termo);
    expect(achadas.map((c) => c.name)).toContain(esperado);
  });

  it("busca vazia não devolve tudo", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Universo");
    await comunidadeCom(universo.id, "Alguma", 20);

    expect(await buscarComunidades(viewerFor(eu.id), "   ")).toEqual([]);
  });

  it("acha tópico por nome, ignorando acento", async () => {
    const lia = await makeProfile();
    const universo = await makeUniverse("Universo");
    const comunidade = await db.community.create({
      data: { universeId: universo.id, name: "Comunidade", nameNormalized: "x", intro: "i" },
    });
    await db.membership.create({ data: { communityId: comunidade.id, profileId: lia.id } });
    await createTopic(viewerFor(lia.id), {
      communityId: comunidade.id,
      name: "música de pista",
      description: "Qual te marcou?",
      media: null,
    });

    const achados = await buscarTopicos(viewerFor(lia.id), "musica");
    expect(achados.map((t) => t.name)).toContain("música de pista");
  });

  it("acha pessoa por nome e por @", async () => {
    const eu = await makeProfile({ handle: "eu" });
    await makeProfile({ handle: "liasouza", name: "Lia Souza" });

    expect((await buscarPessoas(viewerFor(eu.id), "lia")).map((p) => p.handle)).toContain(
      "liasouza",
    );
    expect((await buscarPessoas(viewerFor(eu.id), "Souza")).map((p) => p.handle)).toContain(
      "liasouza",
    );
  });

  it("não aparece a si mesmo na busca de pessoas", async () => {
    const eu = await makeProfile({ handle: "euzinho", name: "Eu Mesmo" });
    expect(await buscarPessoas(viewerFor(eu.id), "Eu Mesmo")).toEqual([]);
  });

  it("RN26: quem está bloqueado não aparece", async () => {
    const eu = await makeProfile({ handle: "eu" });
    const outra = await makeProfile({ handle: "outra", name: "Outra Pessoa" });

    expect(await buscarPessoas(viewerFor(eu.id), "Outra")).toHaveLength(1);

    await db.block.create({ data: { blockerId: eu.id, blockedId: outra.id } });
    expect(await buscarPessoas(viewerFor(eu.id), "Outra")).toEqual([]);
  });
});

describe("o que cada tela mostra", () => {
  it("a pessoa vê comunidades em comum e se já segue", async () => {
    const eu = await makeProfile({ handle: "eu" });
    const lia = await makeProfile({ handle: "lia", name: "Lia Souza" });
    const universo = await makeUniverse("Universo");
    const comunidade = await comunidadeCom(universo.id, "Juntas", 20);

    await joinCommunity(viewerFor(eu.id), comunidade.id);
    await joinCommunity(viewerFor(lia.id), comunidade.id);

    const [achada] = await buscarPessoas(viewerFor(eu.id), "Lia");
    expect(achada?.comunidadesEmComum).toBe(1);
    expect(achada?.seguindo).toBe(false);
  });

  it("a página do Universo conta as respostas de hoje", async () => {
    const lia = await makeProfile();
    const universo = await makeUniverse("Música");
    const comunidade = await comunidadeCom(universo.id, "Com Respostas", 20);
    await joinCommunity(viewerFor(lia.id), comunidade.id);

    const topico = await createTopic(viewerFor(lia.id), {
      communityId: comunidade.id,
      name: "tópico",
      description: "abertura",
      media: null,
    });
    await createAnswer(viewerFor(lia.id), {
      topicId: topico!.id,
      text: "uma resposta de hoje",
      midias: null,
    });

    const { comunidades } = await comunidadesDoUniverso(viewerFor(lia.id), universo.slug);
    expect(comunidades.find((c) => c.name === "Com Respostas")?.respostasHoje).toBe(1);
  });

  it("o Universo só mostra as suas comunidades", async () => {
    const eu = await makeProfile();
    const musica = await makeUniverse("Música");
    const cinema = await makeUniverse("Cinema");
    await comunidadeCom(musica.id, "De Música", 20);
    await comunidadeCom(cinema.id, "De Cinema", 20);

    const { comunidades } = await comunidadesDoUniverso(viewerFor(eu.id), musica.slug);
    expect(comunidades.map((c) => c.name)).toEqual(["De Música"]);
  });

  it("a busca dentro do Universo filtra sem acento", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    await comunidadeCom(universo.id, "Música Eletrônica", 20);
    await comunidadeCom(universo.id, "Vinil", 20);

    const { comunidades } = await comunidadesDoUniverso(viewerFor(eu.id), universo.slug, {
      termo: "eletronica",
    });
    expect(comunidades.map((c) => c.name)).toEqual(["Música Eletrônica"]);
  });

  it("Explorar não sugere comunidade em que já estou", async () => {
    const eu = await makeProfile();
    const universo = await makeUniverse("Música");
    const comunidade = await comunidadeCom(universo.id, "Já Estou", 20);
    await joinCommunity(viewerFor(eu.id), comunidade.id);

    expect((await paraVoce(viewerFor(eu.id))).map((c) => c.name)).not.toContain("Já Estou");
  });
});

/* ------------------------------------------------- a rodada de acabamento */

describe("em alta conta pessoas, não respostas", () => {
  /** Uma comunidade com um tópico e respostas de quem o teste disser. */
  async function comMovimento(
    universeId: string,
    nome: string,
    dona: { id: string },
    quemResponde: { id: string }[],
    respostasPorPessoa = 1,
  ) {
    const comunidade = await db.community.create({
      data: { universeId, name: nome, nameNormalized: nome, intro: "intro", createdById: dona.id },
    });
    await db.membership.create({
      data: { communityId: comunidade.id, profileId: dona.id, role: "moderator" },
    });

    const topico = await createTopic(viewerFor(dona.id), {
      communityId: comunidade.id,
      name: `assunto de ${nome}`,
      description: "Conta aí.",
      media: null,
    });

    for (const pessoa of quemResponde) {
      await joinCommunity(viewerFor(pessoa.id), comunidade.id);
      for (let i = 0; i < respostasPorPessoa; i += 1) {
        await createAnswer(viewerFor(pessoa.id), {
          topicId: topico!.id,
          text: `resposta ${i} de ${pessoa.id.slice(0, 4)}`,
          midias: null,
        });
      }
    }

    return { comunidade, topico: topico! };
  }

  it("a comunidade com mais pessoas diferentes vem primeiro", async () => {
    const universo = await makeUniverse("Som");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    const tres = [await makeProfile(), await makeProfile(), await makeProfile()];
    const uma = [await makeProfile()];

    // Uma pessoa respondendo dez vezes não põe nada em alta — é a mesma
    // régua da RN09, e o motivo é o mesmo: ninguém infla sozinho.
    const movimentada = await comMovimento(universo.id, "Com Tres", dona, tres);
    const inflada = await comMovimento(universo.id, "Com Uma", dona, uma, 10);

    const alta = await comunidadesEmAlta(viewerFor(quemOlha.id));
    expect(alta.at(0)?.id).toBe(movimentada.comunidade.id);
    expect(alta.at(1)?.id).toBe(inflada.comunidade.id);
  });

  it("comunidade sem resposta nenhuma fica de fora", async () => {
    const universo = await makeUniverse("Som");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    await comunidadeCom(universo.id, "Parada", 30);
    await comMovimento(universo.id, "Viva", dona, [await makeProfile()]);

    const alta = await comunidadesEmAlta(viewerFor(quemOlha.id));
    expect(alta.map((c) => c.name)).toEqual(["Viva"]);
  });

  it("a comunidade onde eu já estou não aparece", async () => {
    const universo = await makeUniverse("Som");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    const { comunidade } = await comMovimento(universo.id, "Minha", dona, [await makeProfile()]);
    await joinCommunity(viewerFor(quemOlha.id), comunidade.id);

    // "Em alta" aqui é descoberta: serve para achar onde entrar.
    expect(await comunidadesEmAlta(viewerFor(quemOlha.id))).toEqual([]);
  });

  it("resposta de mais de 7 dias não conta", async () => {
    const universo = await makeUniverse("Som");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    const { comunidade } = await comMovimento(universo.id, "Antiga", dona, [await makeProfile()]);
    await db.answer.updateMany({
      data: { createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) },
    });
    expect(await comunidadesEmAlta(viewerFor(quemOlha.id))).toEqual([]);
    expect(comunidade.id).toBeTruthy();
  });

  it("o tópico com mais pessoas nas últimas 24h vem primeiro", async () => {
    const universo = await makeUniverse("Som");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    const poucas = await comMovimento(universo.id, "Poucas", dona, [await makeProfile()], 5);
    const muitas = await comMovimento(universo.id, "Muitas", dona, [
      await makeProfile(),
      await makeProfile(),
    ]);

    const alta = await topicosEmAlta(viewerFor(quemOlha.id));
    expect(alta.at(0)?.id).toBe(muitas.topico.id);
    expect(alta.at(1)?.id).toBe(poucas.topico.id);
  });

  it("tópico parado há mais de 24h sai da lista", async () => {
    const universo = await makeUniverse("Som");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    await comMovimento(universo.id, "Ontem", dona, [await makeProfile()]);
    await db.answer.updateMany({
      data: { createdAt: new Date(Date.now() - 30 * 60 * 60 * 1000) },
    });

    expect(await topicosEmAlta(viewerFor(quemOlha.id))).toEqual([]);
  });
});

describe("as comunidades novas do Início", () => {
  it("vêm da mais recente para a mais antiga", async () => {
    const universo = await makeUniverse("Som");
    const quemOlha = await makeProfile();

    const primeira = await comunidadeCom(universo.id, "Primeira", 1);
    const segunda = await comunidadeCom(universo.id, "Segunda", 1);
    const terceira = await comunidadeCom(universo.id, "Terceira", 1);

    const novas = await comunidadesNovas(viewerFor(quemOlha.id));

    expect(novas.map((c) => c.id).slice(0, 3)).toEqual([terceira.id, segunda.id, primeira.id]);
  });

  /**
   * **"Nova" é uma data, não uma posição na fila** (pedido do PO, 12 de
   * novembro de 2026).
   *
   * A consulta pegava as 5 mais recentes de **todos os tempos**: num Hub
   * parado, uma comunidade de outubro contava como nova.
   */
  it("comunidade criada hoje aparece; a de 30 dias atrás, não", async () => {
    const universo = await makeUniverse("Som");
    const quemOlha = await makeProfile();

    const recente = await comunidadeCom(universo.id, "Recente", 1);
    const antiga = await comunidadeCom(universo.id, "Antiga", 1);
    await db.$executeRawUnsafe(
      `UPDATE communities SET created_at = now() - interval '30 days' WHERE id = $1::uuid`,
      antiga.id,
    );

    const novas = await comunidadesNovas(viewerFor(quemOlha.id));

    expect(novas.map((c) => c.id)).toContain(recente.id);
    expect(novas.map((c) => c.id)).not.toContain(antiga.id);
  });

  it("a janela é de 7 dias: a de 6 entra, a de 8 não", async () => {
    const universo = await makeUniverse("Som");
    const quemOlha = await makeProfile();

    const dentro = await comunidadeCom(universo.id, "De seis dias", 1);
    const fora = await comunidadeCom(universo.id, "De oito dias", 1);
    await db.$executeRawUnsafe(
      `UPDATE communities SET created_at = now() - interval '6 days' WHERE id = $1::uuid`,
      dentro.id,
    );
    await db.$executeRawUnsafe(
      `UPDATE communities SET created_at = now() - interval '8 days' WHERE id = $1::uuid`,
      fora.id,
    );

    const ids = (await comunidadesNovas(viewerFor(quemOlha.id))).map((c) => c.id);

    expect(ids).toContain(dentro.id);
    expect(ids).not.toContain(fora.id);
  });

  it("sem nada novo, a lista volta vazia — e a seção some da tela", async () => {
    const universo = await makeUniverse("Som");
    const quemOlha = await makeProfile();
    const velha = await comunidadeCom(universo.id, "Velha", 1);
    await db.$executeRawUnsafe(
      `UPDATE communities SET created_at = now() - interval '60 days' WHERE id = $1::uuid`,
      velha.id,
    );

    // Positivo primeiro: a comunidade existe. Senão o vazio abaixo seria
    // satisfeito por um banco sem comunidade nenhuma.
    expect(await db.community.count({ where: { id: velha.id } })).toBe(1);
    expect(await comunidadesNovas(viewerFor(quemOlha.id))).toEqual([]);
  });

  it("não mostra comunidade onde eu já estou", async () => {
    const universo = await makeUniverse("Som");
    const quemOlha = await makeProfile();
    const minha = await comunidadeCom(universo.id, "Minha", 1);

    await joinCommunity(viewerFor(quemOlha.id), minha.id);

    // A seção é para descobrir: o que já é seu aparece no resto do Início.
    expect((await comunidadesNovas(viewerFor(quemOlha.id))).map((c) => c.id)).not.toContain(
      minha.id,
    );
  });

  it("mostra a comunidade recém-criada, com um membro só", async () => {
    const universo = await makeUniverse("Som");
    const quemOlha = await makeProfile();
    const dona = await makeProfile();

    const criada = await createCommunity(viewerFor(dona.id), {
      universeId: universo.id,
      name: "Acabou de nascer",
      intro: "intro",
      coverUrl: null,
    });

    /*
     * Sem o corte da RN05, de propósito: ele existe para o Explorar não
     * virar cemitério de comunidade vazia, e aqui o assunto é justamente
     * o que acabou de nascer.
     */
    expect((await comunidadesNovas(viewerFor(quemOlha.id))).map((c) => c.id)).toContain(criada!.id);
  });

  it("sem comunidade nenhuma de fora, a lista volta vazia", async () => {
    const universo = await makeUniverse("Som");
    const quemOlha = await makeProfile();
    const unica = await comunidadeCom(universo.id, "A única", 1);
    await joinCommunity(viewerFor(quemOlha.id), unica.id);

    // A tela usa isto para **não desenhar** a seção.
    expect(await comunidadesNovas(viewerFor(quemOlha.id))).toEqual([]);
  });
});

/**
 * As três fontes novas das Recomendações do Início (PDF "Início adições",
 * 15 de dezembro de 2026).
 */
describe("as Recomendações do Hub", () => {
  /** Uma comunidade com dona e um encontro futuro. */
  async function comEncontro(
    universeId: string,
    nome: string,
    dona: { id: string },
    opcoes: { daquiAQuantasHoras?: number } = {},
  ) {
    const comunidade = await db.community.create({
      data: { universeId, name: nome, nameNormalized: nome, intro: "intro", createdById: dona.id },
    });
    await db.membership.create({
      data: { communityId: comunidade.id, profileId: dona.id, role: "moderator" },
    });

    const evento = await db.event.create({
      data: {
        communityId: comunidade.id,
        hostId: dona.id,
        title: `encontro de ${nome}`,
        description: "venha",
        format: "online",
        startsAt: new Date(Date.now() + (opcoes.daquiAQuantasHoras ?? 48) * 60 * 60 * 1000),
      },
    });

    return { comunidade, evento };
  }

  it("o encontro com mais confirmações recentes vem primeiro", async () => {
    const universo = await makeUniverse("Agenda");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    const cheio = await comEncontro(universo.id, "Cheio", dona);
    const vazio = await comEncontro(universo.id, "Vazio", dona);

    for (let i = 0; i < 3; i += 1) {
      const pessoa = await makeProfile();
      await db.eventAttendance.create({
        data: { eventId: cheio.evento.id, profileId: pessoa.id },
      });
    }
    const uma = await makeProfile();
    await db.eventAttendance.create({ data: { eventId: vazio.evento.id, profileId: uma.id } });

    const lista = await eventosEmAlta(viewerFor(quemOlha.id));
    expect(lista.map((e) => e.id)).toEqual([cheio.evento.id, vazio.evento.id]);
    expect(lista[0]?.confirmados).toBe(3);
  });

  /**
   * **A metade que erra calada.** "O encontro aparece" passaria com a consulta
   * trazendo tudo, inclusive o que já aconteceu — e um encontro vencido na
   * vitrine é a pessoa clicando para descobrir que perdeu.
   */
  /**
   * O recorte que o retrato achou, e nenhum teste.
   *
   * As Recomendações ficam a um palmo do feed, e o feed já traz o que se
   * mexe nas suas comunidades: sem `foraDasMinhas`, o Início desenhava o
   * **mesmo** cartão duas vezes na mesma rolagem. Duplicação não quebra
   * nada — por isso ela precisa de teste.
   */
  it("com foraDasMinhas, a vitrine pula as comunidades de que sou membro", async () => {
    const universo = await makeUniverse("Palmo");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    const minha = await comEncontro(universo.id, "A minha", dona);
    const alheia = await comEncontro(universo.id, "A dos outros", dona);
    await joinCommunity(viewerFor(quemOlha.id), minha.comunidade.id);

    // Sem o recorte, as duas aparecem — é o comportamento do Explorar.
    const noExplorar = await eventosEmAlta(viewerFor(quemOlha.id));
    expect(noExplorar.map((e) => e.id).sort()).toEqual([minha.evento.id, alheia.evento.id].sort());

    const noInicio = await eventosEmAlta(viewerFor(quemOlha.id), 5, true);
    expect(noInicio.map((e) => e.id)).toEqual([alheia.evento.id]);
  });

  it("encontro que já começou não é recomendação", async () => {
    const universo = await makeUniverse("Ontem");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    const futuro = await comEncontro(universo.id, "Amanha", dona);
    await comEncontro(universo.id, "Ontem", dona, { daquiAQuantasHoras: -48 });

    const lista = await eventosEmAlta(viewerFor(quemOlha.id));
    expect(lista.map((e) => e.id)).toEqual([futuro.evento.id]);
  });

  it("o destaque da rede sai da comunidade de que ninguém precisa ser membro", async () => {
    const universo = await makeUniverse("Rede");
    const dona = await makeProfile();
    const quemOlha = await makeProfile();

    const { comunidade, topico } = await (async () => {
      const comunidade = await db.community.create({
        data: {
          universeId: universo.id,
          name: "Longe",
          nameNormalized: "Longe",
          intro: "intro",
          createdById: dona.id,
        },
      });
      await db.membership.create({
        data: { communityId: comunidade.id, profileId: dona.id, role: "moderator" },
      });
      const t = await createTopic(viewerFor(dona.id), {
        communityId: comunidade.id,
        name: "assunto da rede",
        description: "A pergunta.",
        media: null,
      });
      /*
       * As contribuições são datadas **dentro da janela que fechou**: é
       * essa que a eleição conta, e o resultado dela é gravado na janela
       * atual, que é a que a consulta lê. Com contribuição em now() e a
       * janela atual eleita, o destaque é gravado para a **próxima** — e a
       * consulta volta vazia sem nada ter quebrado.
       */
      const naJanela = await dentroDaJanelaQueFechou();
      for (let i = 0; i < 3; i += 1) {
        const pessoa = await makeProfile();
        await joinCommunity(viewerFor(pessoa.id), comunidade.id);
        await db.answer.create({
          data: {
            topicId: t!.id,
            authorId: pessoa.id,
            text: `contribuicao ${i}`,
            createdAt: naJanela,
          },
        });
      }
      return { comunidade, topico: t! };
    })();

    await virarCiclo(await janelaQueFechou());

    /*
     * **Quem olha não é membro de nada**, e é esse o ponto: o destaque do
     * Início exige ser membro, e este não — senão as Recomendações seriam
     * uma janela para dentro da própria rede, que é o contrário do que elas
     * existem para fazer.
     */
    const destaque = await destaqueDaRede(viewerFor(quemOlha.id));
    expect(destaque?.topicId).toBe(topico.id);
    expect(destaque?.comunidade.nome).toBe("Longe");

    /*
     * **E some para quem é membro.** O destaque das suas comunidades já
     * está no topo do feed, no mesmo cartão escuro — sem este corte o
     * Início desenha o cartão duas vezes na mesma tela, e foi assim que a
     * jornada do destaque reprovou, achando dois.
     */
    await joinCommunity(viewerFor(quemOlha.id), comunidade.id);
    expect(await destaqueDaRede(viewerFor(quemOlha.id))).toBeNull();
  });
});
