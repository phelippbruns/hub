import { describe, expect, it } from "vitest";
import { juntar } from "./juntar-recomendacoes";
import type { ComunidadeNaLista } from "@/lib/data/descoberta";

/**
 * **A lista das Recomendações só cresce.**
 *
 * É aqui que a regra do PO — "ela não deve sumir, somente após o usuário
 * alterar de página" — vira coisa medida. A jornada mede a tela e depende de
 * o React ter aplicado a árvore nova; esta função é o mecanismo, e não
 * depende de tempo nenhum.
 *
 * O teste existe porque a jornada sozinha **já passou com o defeito em pé**,
 * em 12 de dezembro de 2026: ela media logo depois da resposta do `POST`,
 * antes de o redesenho chegar. Está no `faustao.md`.
 */
function comunidade(id: string, membros = 10): ComunidadeNaLista {
  return {
    id,
    slug: id,
    name: `Comunidade ${id}`,
    coverUrl: null,
    membersCount: membros,
    souMembro: false,
    respostasHoje: 0,
  } as ComunidadeNaLista;
}

describe("as Recomendações do Hub não encolhem", () => {
  it("o item que o servidor parou de mandar continua na lista", () => {
    const antes = [comunidade("a"), comunidade("b"), comunidade("c")];

    // É o que acontece ao entrar em "b": a consulta deixa de trazê-la.
    const depois = juntar(antes, [comunidade("a"), comunidade("c")]);

    expect(depois.map((c) => c.id)).toEqual(["a", "b", "c"]);
  });

  it("e fica no mesmo lugar, mesmo que o servidor reordene", () => {
    const antes = [comunidade("a"), comunidade("b"), comunidade("c")];

    const depois = juntar(antes, [comunidade("c"), comunidade("a")]);

    // Linha que pula de lugar debaixo do cursor é o mesmo defeito com outra
    // roupa: o clique vai parar na comunidade errada.
    expect(depois.map((c) => c.id)).toEqual(["a", "b", "c"]);
  });

  it("quem continua vindo chega atualizado", () => {
    const antes = [comunidade("a", 10)];

    const depois = juntar(antes, [comunidade("a", 11)]);

    // A contagem de membros muda ao entrar, e mostrar a de antes seria
    // mentir sobre o que está do outro lado.
    expect(depois.at(0)?.membersCount).toBe(11);
  });

  it("comunidade nova entra no fim", () => {
    const depois = juntar([comunidade("a")], [comunidade("a"), comunidade("z")]);

    expect(depois.map((c) => c.id)).toEqual(["a", "z"]);
  });
});
