import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * **Nenhuma cor presa ao tema claro.**
 *
 * Desde 30 de novembro de 2026 cada cor do Hub tem um papel, e cada papel tem
 * valor claro e escuro. Os nomes antigos continuam existindo — `ink` é texto,
 * `paper` é superfície — mas eles deixaram de servir para os papéis que
 * cumpriam de carona: botão primário, cartão de destaque, avatar sem foto,
 * véu, selo sobre foto.
 *
 * Usar o nome antigo num desses papéis **não quebra nada e não aparece em
 * teste nenhum**: no claro os valores são idênticos. Só aparece no escuro, e
 * aparece como texto da cor do fundo — para quem abriu o Hub no escuro, não
 * para quem escreveu a linha.
 *
 * Por isso a varredura, e por isso ela é por **nome de classe**: é o que o
 * `grep` enxerga e é o que a próxima feature vai escrever sem pensar.
 *
 * O que ela **não** alcança: duas classes em linhas diferentes do mesmo
 * elemento. Quem pega isso é `e2e/design-system.spec.ts`, que mede a cor
 * computada de todo texto da galeria nos dois temas — e foi ela que achou os
 * três primeiros casos.
 */

const PASTAS = ["app", "features", "design", "lib"];

/**
 * Gerados, retratos e a folha de contato da pasta de referência.
 *
 * `design/tokens.ts` e `tokens.css` são a **fonte** dos nomes, então eles os
 * contêm por definição; `paginas-de-referencia/` é saída do compilador.
 */
const FORA = [
  join("design", "tokens.ts"),
  join("design", "tokens.css"),
  join("design", "paginas-de-referencia"),
  join("design", "referencia", "indice.ts"),
];

/**
 * As classes que deixaram de ter dono, com o papel que cada uma cumpria.
 *
 * A mensagem de reprovação entrega o substituto: quem escrever `bg-ink` numa
 * tela nova precisa saber que o botão primário é `fillPrimary`, e procurar
 * isso no README é um passo que ninguém dá.
 */
const PROIBIDAS: { classe: RegExp; emVezDisso: string }[] = [
  {
    classe: /\bbg-ink\b/,
    emVezDisso:
      "bg-fillPrimary (botão, aba ou filtro selecionado), bg-destaque (cartão do Hot Topic e abertura), bg-avatar (avatar sem foto) ou bg-veu (véu sobre foto)",
  },
  {
    classe: /\bbg-ink\//,
    emVezDisso: "bg-veu/90 ou bg-veu/55 — o véu é fixo nos dois temas, porque escurece uma foto",
  },
  {
    classe: /\b(from|to|via)-ink\//,
    emVezDisso: "from-veu/80 — o degradê da capa escurece uma foto, e foto não tem tema",
  },
  {
    classe: /\btext-paper\b/,
    emVezDisso:
      "text-onPrimary, text-onDestaque, text-onAvatar ou text-onVeu — cada preenchimento tem o seu par",
  },
  {
    classe: /\btext-inkMutedOnDark\b/,
    emVezDisso: "text-onDestaqueMuted — o nome diz o papel, não o meio",
  },
  { classe: /\bborder-inkLine\b/, emVezDisso: "border-destaqueLine" },
  {
    classe: /\bbg-lavender\/40\b/,
    emVezDisso: "bg-lavenderSoft — no escuro, lavanda a 40% acende a tela",
  },
];

/**
 * As exceções, e cada uma com o motivo medido.
 *
 * Lista curta e com linha fixada de propósito: exceção por arquivo inteiro
 * vira porta aberta, e exceção sem número de linha sobrevive à mudança que a
 * tornou inválida.
 */
const EXCECOES: { arquivo: string; classe: string; porque: string }[] = [
  {
    arquivo: join("features", "comunidades", "cabecalho.tsx"),
    classe: "text-paper",
    porque:
      "Texto sobre `error`, que é o único par da tabela que funciona por inversão: 6,6:1 no claro e 6,3:1 no escuro. No escuro `error` fica claro e `paper` escuro, e os dois trocam de lado juntos.",
  },
  {
    arquivo: join("features", "onboarding", "apresentacao", "cards.tsx"),
    classe: "bg-ink",
    porque:
      "O cursor de digitação da demonstração. Ele **é** texto — uma barra vertical de 1 px que imita o cursor —, e texto é exatamente o papel que `ink` continua tendo.",
  },
];

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((entrada) => {
    const caminho = join(pasta, entrada);
    if (FORA.some((fora) => caminho === fora || caminho.startsWith(fora + "/"))) return [];
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    if (!/\.(ts|tsx|css)$/.test(caminho)) return [];
    if (entrada.startsWith(".")) return [];
    /*
      Teste não é tela. Este arquivo cita as classes proibidas como dado — e
      varrer a si mesmo foi a primeira coisa que ele fez, reprovando por
      existir.
    */
    if (/\.test\.(ts|tsx)$/.test(caminho)) return [];
    return [caminho];
  });
}

/**
 * Linhas de código, com os comentários apagados.
 *
 * A varredura é por texto, e o Hub escreve o **porquê** nos comentários —
 * inclusive "ele já teve um círculo cheio em `bg-ink`", que conta a história
 * de uma decisão tomada em 15 de novembro de 2026. Apagar esse comentário
 * para o teste passar seria apagar o motivo.
 *
 * A primeira versão filtrava **linha que começa** com marca de comentário, e
 * reprovou no `nav-rail.tsx`: num bloco de várias linhas, as linhas do meio
 * não começam com nada. Apagar os blocos inteiros é o certo — e trocar por
 * espaço, preservando as quebras, mantém os números de linha úteis na
 * mensagem de reprovação.
 */
function linhasDeCodigo(fonte: string): { numero: number; texto: string }[] {
  const semComentarios = fonte
    // Blocos `/* … */`, inclusive os `{/* … */}` do JSX.
    .replace(/\/\*[\s\S]*?\*\//g, (bloco) => bloco.replace(/[^\n]/g, " "))
    // Linha `// …` até o fim.
    .replace(/\/\/[^\n]*/g, (linha) => " ".repeat(linha.length));

  return semComentarios.split("\n").map((texto, i) => ({ numero: i + 1, texto }));
}

const todos = PASTAS.flatMap(arquivos);

describe("nenhuma cor presa ao tema claro", () => {
  it("encontra os arquivos", () => {
    expect(todos.length).toBeGreaterThan(100);
  });

  it.each(todos)("%s usa o papel, não a cor antiga", (arquivo) => {
    const fonte = readFileSync(arquivo, "utf8");

    const achados = linhasDeCodigo(fonte).flatMap(({ numero, texto }) =>
      PROIBIDAS.filter(({ classe }) => classe.test(texto)).map(({ classe, emVezDisso }) => ({
        linha: numero,
        classe: classe.source,
        trecho: texto.trim().slice(0, 80),
        emVezDisso,
      })),
    );

    const permitidos = achados.filter((achado) =>
      EXCECOES.some(
        (excecao) => excecao.arquivo === arquivo && achado.classe.includes(excecao.classe),
      ),
    );

    expect({ arquivo, achados: achados.filter((a) => !permitidos.includes(a)) }).toEqual({
      arquivo,
      achados: [],
    });
  });

  /*
   * E a isenção não abre a porta: cada exceção tem de continuar existindo no
   * arquivo que a declara. Sem isto, uma exceção sobrevive à linha que a
   * justificava e vira permissão permanente para o arquivo inteiro.
   */
  it.each(EXCECOES)("a exceção de $arquivo ainda é usada", ({ arquivo, classe }) => {
    const fonte = readFileSync(arquivo, "utf8");
    const usa = linhasDeCodigo(fonte).some((linha) => linha.texto.includes(classe));

    expect(usa, `a exceção de ${arquivo} para \`${classe}\` não é mais usada: apague-a`).toBe(true);
  });
});
