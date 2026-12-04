/**
 * O que a tela e o servidor compartilham sobre o feed do Início.
 *
 * **Sem `"use client"`, e isso é lei aqui.** O `"use client"` contamina o
 * arquivo todo, não só o componente — exportar o parser de dentro de
 * `filtros.tsx`, que é cliente, derrubaria a página inteira com 500. Foi o que
 * aconteceu com a leitura da aba da comunidade, e nem o `typecheck` nem o
 * `lint` viram. O irmão deste arquivo é `features/comunidades/shared.ts`, que
 * existe pelo mesmo motivo.
 */

/** Os quatro chips, na ordem em que aparecem. */
export const FILTROS_DO_FEED = ["todos", "topico", "evento", "blog"] as const;
export type FiltroDoFeed = (typeof FILTROS_DO_FEED)[number];

/**
 * O filtro que a busca pede, ou "todos".
 *
 * Valor inválido cai em "todos" em vez de dar erro: o parâmetro vem da URL, e
 * um endereço colado errado tem de abrir a tela, não quebrá-la.
 */
export function filtroDoFeed(valor: string | undefined): FiltroDoFeed {
  return FILTROS_DO_FEED.includes(valor as FiltroDoFeed) ? (valor as FiltroDoFeed) : "todos";
}

/**
 * Os chips, com o rótulo junto.
 *
 * Lista de pares e **não** um `Record` indexado por variável: o lint do Hub
 * barra `ROTULO[opcao]` (`security/detect-object-injection`) e tem razão em
 * princípio — indexar objeto por valor que vem de fora é como se chega a
 * `__proto__`. Aqui o valor é de um tipo de quatro casos, mas a lista de
 * pares diz a mesma coisa sem exceção de lint, e ainda fixa a ordem em que
 * os chips aparecem.
 */
export const OPCOES_DO_FEED: { valor: FiltroDoFeed; rotulo: string }[] = [
  { valor: "todos", rotulo: "Tudo" },
  { valor: "topico", rotulo: "Tópicos" },
  { valor: "evento", rotulo: "Eventos" },
  { valor: "blog", rotulo: "Blog" },
];

/**
 * A frase de cada filtro sem resultado.
 *
 * **Uma por filtro**, porque "nada aqui" não diz à pessoa o que fazer: quem
 * filtrou por Eventos e não achou nada precisa saber que o feed depende de
 * alguém que ela segue confirmar presença (RN38), não que o Hub está vazio.
 *
 * E todas apontam para fora: o fim do feed é o único lugar do Hub que convida
 * a descobrir, e um estado vazio que só diz "vazio" desperdiça o momento em
 * que a pessoa está justamente procurando o que fazer.
 */
export function vazioDoFiltro(filtro: FiltroDoFeed): string {
  switch (filtro) {
    case "topico":
      return "Nenhum tópico que você segue teve contribuição nova nesta semana. As Recomendações abaixo têm comunidades para entrar.";
    case "evento":
      return "Nenhum encontro movimentado por quem você segue nesta semana. Entre em mais comunidades abaixo e você verá os encontros delas.";
    case "blog":
      return "Ninguém que você segue publicou no blog nesta semana. Siga pessoas pelas comunidades abaixo para ler o que elas escrevem.";
    case "todos":
      // "Tudo" vazio é o feed vazio, e tem frase própria em VAZIO_DO_FEED.
      return VAZIO_DO_FEED.semanaQuieta.texto;
  }
}

/**
 * O estado de feed vazio tem **duas frases**, e a diferença é decisão do PO
 * (3 de dezembro de 2026).
 *
 * Quem nunca entrou em nada recebe a instrução. Quem já é membro de cinco
 * comunidades e teve uma semana quieta **não** pode ler "seu Início está
 * vazio": para essa pessoa a frase soa como defeito do Hub, e o conselho
 * "siga comunidades" não serve — ela já segue.
 *
 * As duas empurram para descobrir, que foi o pedido dele.
 */
export const VAZIO_DO_FEED = {
  semComunidade: {
    titulo: "Seu Início ainda está vazio.",
    texto: "Siga comunidades e pessoas para ver tópicos, eventos e posts aqui.",
  },
  semanaQuieta: {
    titulo: "Semana quieta nas suas comunidades.",
    texto:
      "Boa hora para conhecer outras: as Recomendações abaixo mostram o que está nascendo no Hub.",
  },
} as const;
