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

/**
 * A linha que explica o Início, entre o título e os chips.
 *
 * **Só quando há conteúdo**, pedido do PO em 15 de dezembro de 2026. Com o
 * feed vazio quem fala é o estado vazio, que já diz o que fazer — duas
 * explicações empilhadas, uma dizendo "acompanhe o que acontece" e a outra
 * "ainda tem muito para descobrir", são duas respostas para a mesma pergunta.
 */
export const SUBTITULO_DO_INICIO =
  "Acompanhe o que acontece em suas comunidades, descubra novas conversas e conecte-se com pessoas que compartilham seus interesses.";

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
/**
 * A `dica` é a explicação do conceito, e **"Tudo" não tem** — decisão do PO em
 * 15 de dezembro de 2026, que escreveu "N/A" na tabela dele.
 *
 * Sem dica significa **sem gatilho**, não um balão vazio: um alvo registrado
 * com texto em branco abriria um retângulo sem nada dentro, que é pior que
 * nenhuma explicação. Quem decide é o `undefined` aqui, e o `Chip` só vira
 * gatilho quando recebe texto.
 */
export const OPCOES_DO_FEED: { valor: FiltroDoFeed; rotulo: string; dica?: string }[] = [
  { valor: "todos", rotulo: "Tudo" },
  {
    valor: "topico",
    rotulo: "Tópicos",
    dica: "Movimentações e novos tópicos nas suas comunidades.",
  },
  { valor: "evento", rotulo: "Eventos", dica: "Eventos de suas comunidades." },
  { valor: "blog", rotulo: "Blog", dica: "Publicações dos seus amigos." },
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
      return VAZIO_DO_FEED.texto;
  }
}

/**
 * O feed vazio tem **uma frase só, global** — decisão do PO em 15 de dezembro
 * de 2026, no PDF "Início adições".
 *
 * Eram duas desde 3 de dezembro: quem nunca entrou em nada lia a instrução,
 * e quem já era membro de cinco comunidades lia "semana quieta", porque para
 * essa pessoa "seu Início está vazio" soava como defeito do Hub.
 *
 * O texto novo serve às duas porque **não fala do estado da pessoa**, fala do
 * Hub: "ainda tem muito para descobrir" é verdade com zero comunidades e com
 * cinco. Era essa a condição para a frase poder ser uma só, e é ela que faz a
 * troca não reabrir o problema que as duas resolviam.
 */
export const VAZIO_DO_FEED = {
  titulo: "Ainda tem muito para descobrir.",
  texto:
    "Explore comunidades, descubra pessoas e participe de conversas que despertam seu interesse. Este espaço vai reunir somente novidades e conversas das comunidades que você acompanha.",
} as const;

/**
 * Os chips das Recomendações — três, e **sem Blog**.
 *
 * O PDF "Início adições" (15 de dezembro de 2026) dá a elas "as mesmas opções
 * do início e layout, se comportando de maneira diferente": lá os filtros
 * cortam o que você segue, aqui eles escolhem o que o Hub mostra de fora.
 *
 * Blog fica de fora porque não existe "post em alta na rede": a RN39 só traz
 * post de quem você segue, e uma vitrine global de posts seria uma fonte que
 * nenhuma regra do Hub produz hoje.
 */
export const FILTROS_DE_RECOMENDACAO = ["todos", "topico", "evento"] as const;
export type FiltroDeRecomendacao = (typeof FILTROS_DE_RECOMENDACAO)[number];

/**
 * O filtro que a busca pede, ou "todos".
 *
 * **O parâmetro é `rec`, nunca `filtro`.** Os dois menus vivem na mesma tela
 * e na mesma URL; num parâmetro só, escolher embaixo apagaria a escolha de
 * cima — e apagaria calado, porque a tela continuaria desenhando.
 */
export function filtroDeRecomendacao(valor: string | undefined): FiltroDeRecomendacao {
  return FILTROS_DE_RECOMENDACAO.includes(valor as FiltroDeRecomendacao)
    ? (valor as FiltroDeRecomendacao)
    : "todos";
}

/** Os chips das Recomendações, com rótulo e dica, na ordem em que aparecem. */
export const OPCOES_DE_RECOMENDACAO: {
  valor: FiltroDeRecomendacao;
  rotulo: string;
  dica?: string;
}[] = [
  { valor: "todos", rotulo: "Tudo", dica: "Destaques na rede neste ciclo." },
  { valor: "topico", rotulo: "Tópicos", dica: "Tópicos mais movimentados da rede." },
  { valor: "evento", rotulo: "Eventos", dica: "Eventos mais movimentados na rede." },
];

/**
 * A frase das Recomendações.
 *
 * Ela diz o que separa esta seção do feed de cima — "além da sua rede" —, e é
 * por isso que ela aparece **sempre**, ao contrário do subtítulo do Início:
 * aqui não existe estado vazio que explique a seção, porque a seção some
 * inteira quando não há o que recomendar.
 */
export const FRASE_DAS_RECOMENDACOES = "Descubra e explore o que movimenta o Hub além da sua rede.";
