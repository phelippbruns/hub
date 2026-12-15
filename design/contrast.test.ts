import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  coresNoEscuro,
  nomesDeFundoDePerfil,
  pairs,
  ratioFor,
  ratioNoEscuro,
  totalDeCores,
} from "./contrast";
import { color, colorDark, fundoDePerfil } from "./tokens";

/** Limites do WCAG 2 nível AA. */
const AA_TEXTO = 4.5;
const AA_TEXTO_GRANDE = 3;

describe("fórmula de contraste", () => {
  it("dá 21:1 entre preto e branco", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
  });

  it("dá 1:1 para a mesma cor", () => {
    expect(contrastRatio(color.ink, color.ink)).toBeCloseTo(1, 5);
  });
});

describe("tabela de cor do design system", () => {
  it.each(pairs)("$foreground sobre $background bate o valor publicado ($expected:1)", (pair) => {
    // A tabela publica uma casa decimal, então 0,05 de tolerância.
    expect(ratioFor(pair)).toBeCloseTo(pair.expected, 1);
  });

  it.each(pairs.filter((p) => p.usage === "qualquer-texto"))(
    "$foreground sobre $background serve a qualquer texto (AA)",
    (pair) => {
      expect(ratioFor(pair)).toBeGreaterThanOrEqual(AA_TEXTO);
    },
  );

  it.each(pairs.filter((p) => p.usage === "texto-grande"))(
    "$foreground sobre $background só serve a texto de 24px ou mais",
    (pair) => {
      const ratio = ratioFor(pair);
      expect(ratio).toBeGreaterThanOrEqual(AA_TEXTO_GRANDE);
      // Se passasse no AA de texto normal, a restrição do design system estaria errada.
      expect(ratio).toBeLessThan(AA_TEXTO);
    },
  );

  it.each(pairs.filter((p) => p.usage === "superficie-sutil"))(
    "$foreground sobre $background é separação sutil, e continua sutil",
    (pair) => {
      expect(ratioFor(pair)).toBeLessThan(AA_TEXTO_GRANDE);
    },
  );

  /*
   * Piso de 3:1, e **nenhum teto**: ao contrário de `texto-grande`, aqui
   * passar no AA de texto não é defeito nenhum. Um ícone que contrasta como
   * texto só se vê melhor; o que a tabela promete é o piso.
   */
  it.each(pairs.filter((p) => p.usage === "sinal-grafico"))(
    "$foreground sobre $background se vê como componente gráfico (1.4.11)",
    (pair) => {
      expect(ratioFor(pair)).toBeGreaterThanOrEqual(AA_TEXTO_GRANDE);
    },
  );

  it.each(pairs.filter((p) => p.usage === "nao-e-sinal-unico"))(
    "$foreground sobre $background não carrega estado sozinho no claro",
    (pair) => {
      expect(ratioFor(pair)).toBeLessThan(AA_TEXTO_GRANDE);
    },
  );

  /*
   * A medida fatia a string em três canais de dois dígitos. Um token em
   * `rgb()`, em `oklch()` ou em hex de 3 entraria aqui como `NaN`, e `NaN`
   * reprova toda comparação — mas reprova dizendo "esperava 4.5, recebeu NaN",
   * que manda procurar a cor errada em vez da forma errada. `vidro` e
   * `vidroPage` são translúcidos e por isso ficam fora da tabela.
   */
  it("todo token da tabela é hex de 6 dígitos nos dois temas", () => {
    const hex6 = /^#[0-9a-fA-F]{6}$/;
    const fora = [...new Set(pairs.flatMap((p) => [p.foreground, p.background]))].filter(
      (nome) => !hex6.test(color[nome]) || !hex6.test(colorDark[nome] ?? ""),
    );

    expect(fora, "a fórmula de contraste só lê hex de 6 dígitos").toEqual([]);
  });
});

/**
 * **O princípio 5 do design system, nos dois temas.**
 *
 * Ele era "texto sobre cor é sempre `ink`, exceto sobre `ink` e `error`, que
 * levam `paper`". Com o tema escuro isso deixou de ser verdade: `ink` inverte
 * e `lavender` não, então `ink` sobre `lavender` cairia de 7,0:1 para 2,0:1 —
 * e nada reclamaria, porque o par estava escrito para a paleta clara.
 *
 * A forma nova é por papel, e é o que estes testes cobram: **sobre as duas
 * cores de acento o texto é `onAccent`, fixo nos dois temas**, e cada
 * preenchimento tem o seu par `on*`. É a mesma promessa, dita de um jeito que
 * o escuro também pode cumprir.
 */
const SUPERFICIES_DE_TEXTO = [
  "surfacePage",
  "paper",
  "surfaceNeutral",
  "surfaceOwn",
  "lavenderSoft",
  "fillGray",
  // Os dois tons que o cartão do feed alterna. Eram três, um por tipo, até o
  // PO pedir cores alternadas em 15 de dezembro de 2026. Entram aqui pelo
  // mesmo motivo de sempre: o mais tingido é o que chega mais perto de
  // comprometer o texto, e no escuro ele é o mais claro dos dois.
  "cartaoUm",
  "cartaoDois",
] as const;

/** Cada preenchimento e o texto que vai sobre ele. */
const PARES_DE_PAPEL = [
  ["onAccent", "lavender"],
  ["onAccent", "sun"],
  ["onPrimary", "fillPrimary"],
  ["onDestaque", "destaque"],
  ["onDestaqueMuted", "destaque"],
  ["onAvatar", "avatar"],
  ["onDica", "dica"],
  ["onDicaMuted", "dica"],
  ["paper", "error"],
] as const;

describe.each([
  ["claro", color],
  ["escuro", colorDark as Record<string, string>],
])("regra de texto sobre cor, tema %s", (_tema, paleta) => {
  it.each(SUPERFICIES_DE_TEXTO)("ink passa no AA sobre %s", (fundo) => {
    expect(contrastRatio(paleta.ink!, paleta[fundo]!)).toBeGreaterThanOrEqual(AA_TEXTO);
  });

  it.each(SUPERFICIES_DE_TEXTO)("inkMuted passa no AA sobre %s", (fundo) => {
    expect(contrastRatio(paleta.inkMuted!, paleta[fundo]!)).toBeGreaterThanOrEqual(AA_TEXTO);
  });

  it.each(PARES_DE_PAPEL)("%s passa no AA sobre %s", (frente, fundo) => {
    expect(contrastRatio(paleta[frente]!, paleta[fundo]!)).toBeGreaterThanOrEqual(AA_TEXTO);
  });
});

describe("onAccent é fixo, e é isso que o mantém verdadeiro no escuro", () => {
  it.each(["lavender", "sun", "onAccent", "veu"] as const)(
    "%s tem o mesmo valor nos dois temas",
    (nome) => {
      expect(colorDark[nome]).toBe(color[nome]);
    },
  );
});

/**
 * RN27: cada pessoa escolhe a cor de fundo do próprio perfil.
 *
 * As 8 cores ficam fora da paleta principal, então a tabela do README não
 * as cobre. Esta varredura é a barreira: acrescentar uma cor ao JSON que
 * não aguente o texto do perfil quebra aqui, não na tela de alguém.
 *
 * O que fica em cima delas é só ink (nomes, títulos, respostas) e inkMuted
 * (seguidores, metadados). **Erro e sucesso não entram na lista de
 * propósito**: sobre `fundoPreto` eles dão 4,15 e 4,08, e por isso o design
 * system manda que apareçam sempre dentro de um cartão paper.
 */
describe("as cores de fundo do perfil aguentam o texto do perfil", () => {
  const fundos = Object.entries(fundoDePerfil);

  it("são as oito do design system", () => {
    expect(fundos).toHaveLength(8);
  });

  it.each(fundos)("ink passa no AA sobre %s", (_nome, valor) => {
    expect(contrastRatio(color.ink, valor)).toBeGreaterThanOrEqual(AA_TEXTO);
  });

  it.each(fundos)("inkMuted passa no AA sobre %s", (_nome, valor) => {
    expect(contrastRatio(color.inkMuted, valor)).toBeGreaterThanOrEqual(AA_TEXTO);
  });

  /*
   * O cartão tem de se distinguir do fundo, e com fundoBranco o cartão paper
   * seria invisível (1,00). É por isso que ali o cartão vira surfacePage — a
   * tela faz essa troca, e este teste guarda o motivo dela.
   */
  it("cartão paper sobre fundoBranco é invisível, e por isso a tela troca", () => {
    expect(contrastRatio(color.paper, fundoDePerfil.fundoBranco)).toBeLessThan(1.05);
    expect(contrastRatio(color.surfacePage, fundoDePerfil.fundoBranco)).toBeGreaterThan(1.05);
  });

  /*
   * **E a troca vale só no claro.**
   *
   * No escuro ela inverte: `surfacePage` recua para #14111F e `fundoBranco`
   * para #101012, que são 1,02:1 — o cartão ficaria um fio mais escuro que a
   * página e a lista de posts viraria texto corrido. O `paper` escuro dá
   * 1,12:1 ali, a mesma separação sutil que ele tem nos outros sete fundos.
   *
   * Medido em 30 de novembro de 2026 e remedido em 4 de dezembro, quando o
   * escuro subiu um degrau. É o motivo de a tela trocar de cartão só quando o
   * tema é claro.
   */
  it("no escuro a troca se inverte: ali o cartão é paper nos oito fundos", () => {
    const paperEscuro = colorDark.paper!;
    const brancoEscuro = colorDark.fundoBranco!;

    expect(
      contrastRatio(colorDark.surfacePage!, brancoEscuro),
      "surfacePage sobre fundoBranco no escuro: o cartão desaparece",
    ).toBeLessThan(1.05);
    expect(contrastRatio(paperEscuro, brancoEscuro)).toBeGreaterThan(1.05);

    for (const nome of nomesDeFundoDePerfil) {
      expect(contrastRatio(paperEscuro, colorDark[nome]!)).toBeGreaterThan(1.05);
    }
  });
});

/**
 * **O tema escuro, cobrado pelos mesmos limites.**
 *
 * Enquanto ninguém preencheu o campo `dark` do `tokens.json`, só o primeiro
 * teste roda — e ele é o que importa nesse estado: **tudo ou nada**. Tema
 * pela metade deixa a cor esquecida com o valor claro, e isso é texto claro
 * sobre fundo claro num canto que ninguém abre. O gerador já derruba; aqui
 * fica a segunda barreira, porque `tokens.ts` é gerado e `npm run tokens`
 * pode não ter rodado.
 *
 * Quando a paleta escura existir, os blocos abaixo acendem **sozinhos** e
 * passam a medir os mesmos 16 pares e os mesmos 8 fundos de perfil. Uma
 * paleta escura ilegível não entra: o teste diz qual par e qual número.
 *
 * Por que não usar o número publicado no escuro: ele é a medida da paleta
 * clara. Exigir o equivalente escuro obrigaria quem decide a cor a declarar
 * dezesseis medidas à mão antes de ver a primeira tela — e número declarado
 * à mão é o que `design/contrast.ts` existe para não ter.
 */
describe("tema escuro", () => {
  it("existe inteiro ou não existe", () => {
    expect(
      coresNoEscuro === 0 || coresNoEscuro === totalDeCores,
      `o tema escuro tem ${coresNoEscuro} de ${totalDeCores} cores. ` +
        "Pela metade, a cor que falta mantém o valor claro e vira texto claro " +
        "sobre fundo claro. Preencha as que faltam no tokens.json, ou esvazie " +
        "as preenchidas, e rode npm run tokens.",
    ).toBe(true);
  });

  const decidido = coresNoEscuro > 0;

  describe.skipIf(!decidido)("a tabela de cor vale no escuro", () => {
    it.each(pairs.filter((p) => p.usage === "qualquer-texto"))(
      "$foreground sobre $background serve a qualquer texto (AA)",
      (pair) => {
        expect(ratioNoEscuro(pair)).toBeGreaterThanOrEqual(AA_TEXTO);
      },
    );

    it.each(pairs.filter((p) => p.usage === "texto-grande"))(
      "$foreground sobre $background serve a texto grande, e só a ele",
      (pair) => {
        expect(ratioNoEscuro(pair)).toBeGreaterThanOrEqual(AA_TEXTO_GRANDE);
      },
    );

    /*
     * Teto, não piso — e ele viaja para o escuro. `paper` e `surfaceNeutral`
     * se distinguem por 1,1:1 de propósito: é a separação sutil entre o
     * cartão da pessoa e o das outras. Um escuro que as tornasse
     * contrastantes transformaria a lista de contribuições numa grade
     * listrada, e nada reclamaria sem este teto.
     *
     * O teto de `nao-e-sinal-unico` **não** vem para cá, e é medida, não
     * gosto: `lavender` contra `surfacePage` vai de 2,1:1 no claro a 8,1:1 no
     * escuro. Lá o chip selecionado salta, o que é bom — a regra de ter um
     * segundo sinal além da cor continua, mas é regra de desenho.
     */
    it.each(pairs.filter((p) => p.usage === "superficie-sutil"))(
      "$foreground sobre $background continua separação sutil",
      (pair) => {
        expect(ratioNoEscuro(pair)).toBeLessThan(AA_TEXTO_GRANDE);
      },
    );

    /*
     * O piso do glifo viaja, e é aqui que ele tem chance de cair: no escuro
     * `lavenderStrong` e `lavenderSoft` são a mesma lavanda do claro trocada
     * de lado, e uma paleta escura que aproximasse os dois apagaria a
     * pastilha do tipo sem apagar texto nenhum — ninguém reclamaria.
     */
    it.each(pairs.filter((p) => p.usage === "sinal-grafico"))(
      "$foreground sobre $background continua se vendo no escuro",
      (pair) => {
        expect(ratioNoEscuro(pair)).toBeGreaterThanOrEqual(AA_TEXTO_GRANDE);
      },
    );
  });

  describe.skipIf(!decidido)("os fundos de perfil aguentam o texto no escuro", () => {
    it.each(nomesDeFundoDePerfil)("ink passa no AA sobre %s", (nome) => {
      expect(
        contrastRatio(colorDark.ink!, colorDark[nome]!),
        "a pessoa escolhe este fundo; no escuro ele continua tendo de aguentar o nome dela",
      ).toBeGreaterThanOrEqual(AA_TEXTO);
    });

    it.each(nomesDeFundoDePerfil)("inkMuted passa no AA sobre %s", (nome) => {
      expect(contrastRatio(colorDark.inkMuted!, colorDark[nome]!)).toBeGreaterThanOrEqual(AA_TEXTO);
    });
  });
});
