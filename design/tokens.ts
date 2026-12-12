/**
 * GERADO POR scripts/generate-tokens.mts — NÃO EDITE À MÃO.
 * Fonte: docs/design-system/tokens.json. Para mudar um valor, mude o JSON e rode `npm run tokens`.
 */

/** Cores do Hub. Cada nível da hierarquia tem a sua, fixa em toda a rede. */
export const color = {
  /** Texto principal. 14,7:1 sobre surfacePage no claro e 17,4:1 no escuro; 16,8:1 e 15,7:1 sobre paper. Só texto e glifo: botão primário é fillPrimary, avatar sem foto é avatar, cartão de destaque é destaque. */
  ink: "#1E1A33",
  /** Texto secundário, metadados, glifos de canal (#) e tópico (*). 6,6:1 sobre surfacePage no claro e 8,1:1 no escuro; 7,5:1 e 7,3:1 sobre paper. Nunca sobre lavender nem sun — ali o texto é onAccent. */
  inkMuted: "#565170",
  /** Superfície elevada: cartão, campo de formulário, painel do tópico, menu. No escuro recua para #1E1A2D e continua 1,1:1 contra surfacePage — separação sutil nos dois temas. */
  paper: "#FFFFFF",
  /** Fundo de página em todas as telas. No escuro é a base mais funda: tudo que importa fica acima dela. */
  surfacePage: "#F1EEFF",
  /** Cartão da contribuição de OUTRA pessoa. 1,1:1 contra paper nos dois temas, de propósito: é separação sutil, e só funciona sobre paper — a tela do tópico é branca por isso. */
  surfaceNeutral: "#F3F3F5",
  /** Cartão da SUA contribuição. No claro é igual a surfacePage, como sempre foi; no escuro ganha matiz lavanda para se diferenciar de surfaceNeutral, mais o anel de shadow.anelProprio como segundo sinal além da cor. */
  surfaceOwn: "#F1EEFF",
  /** O fundo que um cartão ou uma linha de lista ganha com o mouse em cima, nas duas telas inteiras. Separado de lavenderSoft porque aquele é também o fundo da pastilha do tipo e da etiqueta de mídia: no escuro ele valia #2A2545 e o cartão de post vale #2C2844, então o hover dava 1,03:1 e simplesmente não existia. Aqui ele dá 1,21:1 sobre o cartão de post, 1,33 sobre o de evento e 1,46 sobre paper — o mesmo degrau que o claro sempre teve. ink sobre ele: 13,0:1 e 10,4:1. inkMuted sobre ele: 5,8:1 e 4,9:1 — passa nos dois, e o escuro passa por pouco, então texto secundário sobre hover é o limite deste valor. */
  realce: "#E4DFFF",
  /** Preenchimento de ação: botão primário, aba e filtro selecionados, trilha de interruptor ligado, etapa concluída. No escuro inverte para claro — é o papel que `ink` cumpria e não podia continuar cumprindo. */
  fillPrimary: "#1E1A33",
  /** Texto e ícone sobre fillPrimary. 16,8:1 no claro e 15,1:1 no escuro. */
  onPrimary: "#FFFFFF",
  /** Preenchimento neutro sem contorno: campo de busca, botão secundário tingido, filtro NÃO selecionado. ink sobre ele dá 13,6:1 no claro e 13,0:1 no escuro. */
  fillGray: "#E9E5FA",
  /** Cartão do Hot Topic e abertura do tópico. Lavanda funda nos dois temas: era `ink` no claro até 4 de dezembro de 2026, e um cartão preto no meio de uma página lavanda lia como buraco, não como destaque. No escuro ele ganha o filete de shadow.fileteDestaque no topo, senão se dissolveria em surfacePage. */
  destaque: "#2A2046",
  /** Texto sobre destaque. 15,1:1 no claro e 12,7:1 no escuro. */
  onDestaque: "#FFFFFF",
  /** Texto secundário sobre destaque: "abriu este tópico" e a contagem. 9,5:1 no claro e 8,9:1 no escuro. Era inkMutedOnDark, cujo nome dizia o meio e não o papel. */
  onDestaqueMuted: "#CFC9EE",
  /** Filete dentro do cartão de destaque, separando o rodapé. 1,3:1 contra destaque: é divisor decorativo, nunca borda de controle nem texto. Era inkLine. */
  destaqueLine: "#3A3456",
  /** O hover do cartão de destaque. Ele não usa realce porque o fundo dele não é a página: é destaque, uma lavanda funda, e clarear para realce seria trocar o cartão de cor em vez de respondê-lo. 1,26:1 sobre destaque no claro e 1,25 no escuro, que é o degrau dos outros cartões. onDestaque sobre ele: 12,0:1 e 10,1:1. */
  destaqueRealce: "#3B2E61",
  /** Fundo do avatar de iniciais, quando a pessoa não tem foto. Separado de fillPrimary porque o avatar recua e o botão avança — e isso o leva para lados opostos nos dois temas: no claro ele é uma lavanda pálida com as iniciais escuras, no escuro um roxo fundo com as iniciais claras. Com a cor do botão primário, uma lista de cinquenta membros viraria uma parede de discos pretos. */
  avatar: "#DCD6FA",
  /** Iniciais sobre avatar. 12,0:1 no claro e 10,4:1 no escuro. Dentro do cartão de destaque o avatar vira sun com onAccent, senão as iniciais somem no cartão escuro. */
  onAvatar: "#1E1A33",
  /** Igual nos dois temas. Chip selecionado, botão de ícone, marca de comunidade, miniatura. Texto sobre ela é sempre onAccent. Contra surfacePage dá 2,1:1 no claro, então estado selecionado precisa de um segundo sinal além da cor (o ✓ do chip). */
  lavender: "#A69CFB",
  /** Fundo da pastilha do tipo no feed, da etiqueta de mídia e do espaço reservado de mídia. ink sobre ele dá 13,0:1 nos dois temas. É também o fundo do bloco de carregando, que no escuro não pode ser lavanda a 40% — acenderia a tela. **Não é mais o hover**: desde 5 de dezembro de 2026 quem clareia item com o mouse em cima é realce, porque no escuro este valor ficava a 1,03:1 do cartão de post. */
  lavenderSoft: "#E4DFFF",
  /** Ícone lavanda sobre lavenderSoft: a pastilha do tipo no feed e o ícone dos filtros. 3,8:1 no claro e 6,0:1 no escuro, acima dos 3:1 que a WCAG 1.4.11 pede para ícone que carrega sentido. */
  lavenderStrong: "#6C5CE0",
  /** A cor da AÇÃO no Hub: o fundo do botão primário (Salvar, Publicar, Entrar) e o glifo do + na barra lateral. Roxo no claro, amarelo no escuro — decisão do PO em 5 de dezembro de 2026 para o + e repetida em 10 de dezembro para o botão, que é como as duas viraram um token só: dois nomes para a mesma decisão divergem na primeira vez que um deles muda. O pedido original era amarelo nos dois temas, como a logo, e a medida mudou a resposta: sun sobre a página dá 1,20:1 no claro. Aqui dá 4,3:1 contra a página no claro e 13,6:1 no escuro. Não é lavenderStrong com sun: aqueles dois têm outro dono — a pastilha do tipo no feed e o ciclo — e mudá-los levaria a ação junto sem ninguém pedir. */
  acao: "#6C5CE0",
  /** Texto e glifo sobre acao. Branco no claro e ink no escuro, porque a cor de baixo inverte de clara para escura: 4,95:1 e 12,3:1. É o único par do Hub em que o texto troca de lado junto com o tema. */
  onAcao: "#FFFFFF",
  /** Igual nos dois temas. Destaque do ciclo: selo Em destaque, botão Responder dentro do cartão de destaque, avatar dentro do destaque, aviso pendente. Um por tela. Texto sobre ela é onAccent. */
  sun: "#FFD95E",
  /** FIXO nos dois temas. Texto e glifo sobre lavender e sobre sun: 7,0:1 e 12,3:1, iguais no claro e no escuro, porque as duas cores de acento não mudam. É o princípio 5 do design system depois do tema escuro. */
  onAccent: "#1E1A33",
  /** FIXO nos dois temas. Degradê da capa da comunidade e véu atrás de janela e de mídia ampliada. Não acompanha o tema porque o que ele escurece é uma foto, e foto não tem tema. */
  veu: "#1E1A33",
  /** FIXO nos dois temas. Texto e contorno sobre foto: título da capa, selo sobre mídia, rótulo do controle deslizante no ajuste, título da janela de mídia ampliada. Companheiro de veu, e fixo pelo mesmo motivo — o que está por baixo é uma foto, e foto não tem tema. Era text-paper, que no escuro viraria texto escuro sobre a foto escurecida. */
  onVeu: "#FFFFFF",
  /** Material translúcido com desfoque: barra lateral e botões sobre a capa. Com prefers-reduced-transparency vira sólido (campo solido). Fora da tabela de contraste de propósito: translúcido não tem razão medível. */
  vidro: "rgb(255 255 255 / 0.72)",
  /** O mesmo material na cor da página: barra de abas fixa da comunidade e barra do campo da Cabine. Com prefers-reduced-transparency vira sólido. */
  vidroPage: "rgb(241 238 255 / 0.78)",
  /** Divisores decorativos entre linhas de lista e contorno do campo da Cabine. 1,3:1 contra surfacePage no claro e 1,4:1 no escuro: não serve como borda de controle sozinho. */
  line: "#D4CEF2",
  /** Mensagem de erro e ação destrutiva. 6,6:1 sobre paper no claro e 6,3:1 no escuro. Sempre com ícone ou texto, nunca só a cor. Texto SOBRE error é paper, e isso funciona nos dois temas por inversão: 6,6:1 e 6,3:1. */
  error: "#B42318",
  /** Confirmação de ação concluída. 6,5:1 sobre paper no claro e 8,7:1 no escuro. */
  success: "#146C43",
  /** Fundo do balão da Dica. No escuro não é paper: a dica flutua sobre qualquer superfície, então precisa de um fundo próprio que não se confunda com nenhuma delas, mais o filete interno de 8% de branco. */
  dica: "#1E1A33",
  /** Texto da Dica, e o título dela quando tem. 16,8:1 no claro e 10,4:1 no escuro. */
  onDica: "#FFFFFF",
  /** Texto da Dica quando ela tem título: o título fica em onDica e o corpo recua para cá. 10,6:1 no claro e 7,3:1 no escuro. */
  onDicaMuted: "#CFC9EE",
  /** Fundo do cartão de tópico no feed do Início. Igual a paper nos dois temas, e declarado à parte porque é o primeiro degrau de uma escala de três: tingir o cartão por tipo é decisão de produto, e a escala inteira tem de poder mudar num lugar só. */
  cartaoTopico: "#FFFFFF",
  /** Fundo do cartão de evento no feed. Lavanda a 3% sobre paper no claro, 6% no escuro. Contra surfacePage dá 1,11:1 no claro — menos que o paper puro, que dá 1,14 — e 1,20:1 no escuro, que é MAIS que o paper puro: tingir afasta o cartão da página no escuro e o aproxima no claro. É o preço aceito pelo PO em 3 de dezembro de 2026, com a medida na mão. */
  cartaoEvento: "#FCFCFF",
  /** Fundo do cartão de post no feed, o degrau mais tingido. Lavanda a 6% sobre paper no claro, 11% no escuro. Contra surfacePage: 1,09:1 no claro e 1,32:1 no escuro. No claro quem carrega o tipo é a pastilha do ícone, não este fundo. */
  cartaoBlog: "#FAF9FF",
} as const;

export type ColorName = keyof typeof color;

/**
 * Cor de fundo da página de perfil, escolhida por quem é dono (RN27).
 *
 * Separada da paleta porque é outra coisa: são variações claras de
 * superfície, e misturá-las com as 9 cores do sistema faria `fundoVerde`
 * parecer tão fundamental quanto `ink`. O perfil guarda a **chave**, nunca
 * o hex — assim a paleta muda sem migration.
 */
export const fundoDePerfil = {
  /** Padrão. O mesmo surfacePage do resto do Hub — e ele acompanha: quando o escuro subiu um degrau, em 4 de dezembro de 2026, este subiu com ele. Separado de surfacePage no JSON porque é escolha de quem tem o perfil, não cor de sistema; igual a ele no valor porque é o que a palavra padrão promete. */
  fundoLavanda: "#F1EEFF",
  /** Com ele os cartões passam a usar surfacePage: cartão paper sobre fundo paper seria invisível. */
  fundoBranco: "#FFFFFF",
  /** Fundo de perfil. */
  fundoVerde: "#E6F4EA",
  /** Fundo de perfil. */
  fundoAzul: "#E6EFFC",
  /** Fundo de perfil. */
  fundoVermelho: "#FCE8E8",
  /** Fundo de perfil. */
  fundoRoxo: "#F3E6FA",
  /** Fundo de perfil. O cartão paper quase não se destaca sobre ele (1,08): quem separa os cartões é o espaço, não a borda. */
  fundoAmarelo: "#FFF6D6",
  /** O mais escuro que a paleta aceita: inkMuted ainda passa 4,5:1 (4,73), mas erro e sucesso não passariam. */
  fundoPreto: "#CDCDD3",
} as const;

export type FundoDePerfil = keyof typeof fundoDePerfil;

/**
 * O que cada cor significa, em uma frase — a mesma `usage` do `tokens.json`.
 *
 * Existe porque a galeria `/design` mostra a frase ao lado da amostra, e ela
 * precisa da frase **em tempo de execução**: o `usage` do JSON vira comentário
 * JSDoc nos objetos acima, e comentário não existe depois da compilação.
 *
 * É export próprio, e não um campo dentro de `color`, para o empacotador
 * poder descartá-lo nas telas que só querem o valor da cor — que são todas,
 * menos a galeria.
 */
export const colorUsage: Record<string, string> = {
  ink: "Texto principal. 14,7:1 sobre surfacePage no claro e 17,4:1 no escuro; 16,8:1 e 15,7:1 sobre paper. Só texto e glifo: botão primário é fillPrimary, avatar sem foto é avatar, cartão de destaque é destaque.",
  inkMuted:
    "Texto secundário, metadados, glifos de canal (#) e tópico (*). 6,6:1 sobre surfacePage no claro e 8,1:1 no escuro; 7,5:1 e 7,3:1 sobre paper. Nunca sobre lavender nem sun — ali o texto é onAccent.",
  paper:
    "Superfície elevada: cartão, campo de formulário, painel do tópico, menu. No escuro recua para #1E1A2D e continua 1,1:1 contra surfacePage — separação sutil nos dois temas.",
  surfacePage:
    "Fundo de página em todas as telas. No escuro é a base mais funda: tudo que importa fica acima dela.",
  surfaceNeutral:
    "Cartão da contribuição de OUTRA pessoa. 1,1:1 contra paper nos dois temas, de propósito: é separação sutil, e só funciona sobre paper — a tela do tópico é branca por isso.",
  surfaceOwn:
    "Cartão da SUA contribuição. No claro é igual a surfacePage, como sempre foi; no escuro ganha matiz lavanda para se diferenciar de surfaceNeutral, mais o anel de shadow.anelProprio como segundo sinal além da cor.",
  realce:
    "O fundo que um cartão ou uma linha de lista ganha com o mouse em cima, nas duas telas inteiras. Separado de lavenderSoft porque aquele é também o fundo da pastilha do tipo e da etiqueta de mídia: no escuro ele valia #2A2545 e o cartão de post vale #2C2844, então o hover dava 1,03:1 e simplesmente não existia. Aqui ele dá 1,21:1 sobre o cartão de post, 1,33 sobre o de evento e 1,46 sobre paper — o mesmo degrau que o claro sempre teve. ink sobre ele: 13,0:1 e 10,4:1. inkMuted sobre ele: 5,8:1 e 4,9:1 — passa nos dois, e o escuro passa por pouco, então texto secundário sobre hover é o limite deste valor.",
  fillPrimary:
    "Preenchimento de ação: botão primário, aba e filtro selecionados, trilha de interruptor ligado, etapa concluída. No escuro inverte para claro — é o papel que `ink` cumpria e não podia continuar cumprindo.",
  onPrimary: "Texto e ícone sobre fillPrimary. 16,8:1 no claro e 15,1:1 no escuro.",
  fillGray:
    "Preenchimento neutro sem contorno: campo de busca, botão secundário tingido, filtro NÃO selecionado. ink sobre ele dá 13,6:1 no claro e 13,0:1 no escuro.",
  destaque:
    "Cartão do Hot Topic e abertura do tópico. Lavanda funda nos dois temas: era `ink` no claro até 4 de dezembro de 2026, e um cartão preto no meio de uma página lavanda lia como buraco, não como destaque. No escuro ele ganha o filete de shadow.fileteDestaque no topo, senão se dissolveria em surfacePage.",
  onDestaque: "Texto sobre destaque. 15,1:1 no claro e 12,7:1 no escuro.",
  onDestaqueMuted:
    'Texto secundário sobre destaque: "abriu este tópico" e a contagem. 9,5:1 no claro e 8,9:1 no escuro. Era inkMutedOnDark, cujo nome dizia o meio e não o papel.',
  destaqueLine:
    "Filete dentro do cartão de destaque, separando o rodapé. 1,3:1 contra destaque: é divisor decorativo, nunca borda de controle nem texto. Era inkLine.",
  destaqueRealce:
    "O hover do cartão de destaque. Ele não usa realce porque o fundo dele não é a página: é destaque, uma lavanda funda, e clarear para realce seria trocar o cartão de cor em vez de respondê-lo. 1,26:1 sobre destaque no claro e 1,25 no escuro, que é o degrau dos outros cartões. onDestaque sobre ele: 12,0:1 e 10,1:1.",
  avatar:
    "Fundo do avatar de iniciais, quando a pessoa não tem foto. Separado de fillPrimary porque o avatar recua e o botão avança — e isso o leva para lados opostos nos dois temas: no claro ele é uma lavanda pálida com as iniciais escuras, no escuro um roxo fundo com as iniciais claras. Com a cor do botão primário, uma lista de cinquenta membros viraria uma parede de discos pretos.",
  onAvatar:
    "Iniciais sobre avatar. 12,0:1 no claro e 10,4:1 no escuro. Dentro do cartão de destaque o avatar vira sun com onAccent, senão as iniciais somem no cartão escuro.",
  lavender:
    "Igual nos dois temas. Chip selecionado, botão de ícone, marca de comunidade, miniatura. Texto sobre ela é sempre onAccent. Contra surfacePage dá 2,1:1 no claro, então estado selecionado precisa de um segundo sinal além da cor (o ✓ do chip).",
  lavenderSoft:
    "Fundo da pastilha do tipo no feed, da etiqueta de mídia e do espaço reservado de mídia. ink sobre ele dá 13,0:1 nos dois temas. É também o fundo do bloco de carregando, que no escuro não pode ser lavanda a 40% — acenderia a tela. **Não é mais o hover**: desde 5 de dezembro de 2026 quem clareia item com o mouse em cima é realce, porque no escuro este valor ficava a 1,03:1 do cartão de post.",
  lavenderStrong:
    "Ícone lavanda sobre lavenderSoft: a pastilha do tipo no feed e o ícone dos filtros. 3,8:1 no claro e 6,0:1 no escuro, acima dos 3:1 que a WCAG 1.4.11 pede para ícone que carrega sentido.",
  acao: "A cor da AÇÃO no Hub: o fundo do botão primário (Salvar, Publicar, Entrar) e o glifo do + na barra lateral. Roxo no claro, amarelo no escuro — decisão do PO em 5 de dezembro de 2026 para o + e repetida em 10 de dezembro para o botão, que é como as duas viraram um token só: dois nomes para a mesma decisão divergem na primeira vez que um deles muda. O pedido original era amarelo nos dois temas, como a logo, e a medida mudou a resposta: sun sobre a página dá 1,20:1 no claro. Aqui dá 4,3:1 contra a página no claro e 13,6:1 no escuro. Não é lavenderStrong com sun: aqueles dois têm outro dono — a pastilha do tipo no feed e o ciclo — e mudá-los levaria a ação junto sem ninguém pedir.",
  onAcao:
    "Texto e glifo sobre acao. Branco no claro e ink no escuro, porque a cor de baixo inverte de clara para escura: 4,95:1 e 12,3:1. É o único par do Hub em que o texto troca de lado junto com o tema.",
  sun: "Igual nos dois temas. Destaque do ciclo: selo Em destaque, botão Responder dentro do cartão de destaque, avatar dentro do destaque, aviso pendente. Um por tela. Texto sobre ela é onAccent.",
  onAccent:
    "FIXO nos dois temas. Texto e glifo sobre lavender e sobre sun: 7,0:1 e 12,3:1, iguais no claro e no escuro, porque as duas cores de acento não mudam. É o princípio 5 do design system depois do tema escuro.",
  veu: "FIXO nos dois temas. Degradê da capa da comunidade e véu atrás de janela e de mídia ampliada. Não acompanha o tema porque o que ele escurece é uma foto, e foto não tem tema.",
  onVeu:
    "FIXO nos dois temas. Texto e contorno sobre foto: título da capa, selo sobre mídia, rótulo do controle deslizante no ajuste, título da janela de mídia ampliada. Companheiro de veu, e fixo pelo mesmo motivo — o que está por baixo é uma foto, e foto não tem tema. Era text-paper, que no escuro viraria texto escuro sobre a foto escurecida.",
  vidro:
    "Material translúcido com desfoque: barra lateral e botões sobre a capa. Com prefers-reduced-transparency vira sólido (campo solido). Fora da tabela de contraste de propósito: translúcido não tem razão medível.",
  vidroPage:
    "O mesmo material na cor da página: barra de abas fixa da comunidade e barra do campo da Cabine. Com prefers-reduced-transparency vira sólido.",
  line: "Divisores decorativos entre linhas de lista e contorno do campo da Cabine. 1,3:1 contra surfacePage no claro e 1,4:1 no escuro: não serve como borda de controle sozinho.",
  error:
    "Mensagem de erro e ação destrutiva. 6,6:1 sobre paper no claro e 6,3:1 no escuro. Sempre com ícone ou texto, nunca só a cor. Texto SOBRE error é paper, e isso funciona nos dois temas por inversão: 6,6:1 e 6,3:1.",
  success: "Confirmação de ação concluída. 6,5:1 sobre paper no claro e 8,7:1 no escuro.",
  dica: "Fundo do balão da Dica. No escuro não é paper: a dica flutua sobre qualquer superfície, então precisa de um fundo próprio que não se confunda com nenhuma delas, mais o filete interno de 8% de branco.",
  onDica: "Texto da Dica, e o título dela quando tem. 16,8:1 no claro e 10,4:1 no escuro.",
  onDicaMuted:
    "Texto da Dica quando ela tem título: o título fica em onDica e o corpo recua para cá. 10,6:1 no claro e 7,3:1 no escuro.",
  cartaoTopico:
    "Fundo do cartão de tópico no feed do Início. Igual a paper nos dois temas, e declarado à parte porque é o primeiro degrau de uma escala de três: tingir o cartão por tipo é decisão de produto, e a escala inteira tem de poder mudar num lugar só.",
  cartaoEvento:
    "Fundo do cartão de evento no feed. Lavanda a 3% sobre paper no claro, 6% no escuro. Contra surfacePage dá 1,11:1 no claro — menos que o paper puro, que dá 1,14 — e 1,20:1 no escuro, que é MAIS que o paper puro: tingir afasta o cartão da página no escuro e o aproxima no claro. É o preço aceito pelo PO em 3 de dezembro de 2026, com a medida na mão.",
  cartaoBlog:
    "Fundo do cartão de post no feed, o degrau mais tingido. Lavanda a 6% sobre paper no claro, 11% no escuro. Contra surfacePage: 1,09:1 no claro e 1,32:1 no escuro. No claro quem carrega o tipo é a pastilha do ícone, não este fundo.",
  fundoLavanda:
    "Padrão. O mesmo surfacePage do resto do Hub — e ele acompanha: quando o escuro subiu um degrau, em 4 de dezembro de 2026, este subiu com ele. Separado de surfacePage no JSON porque é escolha de quem tem o perfil, não cor de sistema; igual a ele no valor porque é o que a palavra padrão promete.",
  fundoBranco:
    "Com ele os cartões passam a usar surfacePage: cartão paper sobre fundo paper seria invisível.",
  fundoVerde: "Fundo de perfil.",
  fundoAzul: "Fundo de perfil.",
  fundoVermelho: "Fundo de perfil.",
  fundoRoxo: "Fundo de perfil.",
  fundoAmarelo:
    "Fundo de perfil. O cartão paper quase não se destaca sobre ele (1,08): quem separa os cartões é o espaço, não a borda.",
  fundoPreto:
    "O mais escuro que a paleta aceita: inkMuted ainda passa 4,5:1 (4,73), mas erro e sucesso não passariam.",
};

/**
 * As mesmas 45 cores no tema escuro — decidido.
 *
 * Mapa vazio enquanto ninguém preencheu o campo `dark` no JSON, e por isso
 * o tipo é `Record`, não um objeto literal: o teste de contraste olha o
 * tamanho para saber se tem o que medir, em vez de o `typecheck` quebrar no
 * dia em que alguém decidir.
 *
 * O gerador só aceita 0 ou 45 — tema pela metade deixa a cor
 * esquecida com o valor claro, e vira texto claro sobre fundo claro num canto
 * que ninguém abre.
 */
export const colorDark: Record<string, string> = {
  ink: "#F3F1FF",
  inkMuted: "#A9A3C9",
  paper: "#1E1A2D",
  surfacePage: "#14111F",
  surfaceNeutral: "#221F33",
  surfaceOwn: "#332D55",
  realce: "#3A3456",
  fillPrimary: "#F3F1FF",
  onPrimary: "#1E1A33",
  fillGray: "#2A2545",
  destaque: "#2B2550",
  onDestaque: "#F3F1FF",
  onDestaqueMuted: "#CFC9EE",
  destaqueLine: "#463F70",
  destaqueRealce: "#3B3368",
  avatar: "#3A3456",
  onAvatar: "#F3F1FF",
  lavender: "#A69CFB",
  lavenderSoft: "#2A2545",
  lavenderStrong: "#A69CFB",
  acao: "#FFD95E",
  onAcao: "#1E1A33",
  sun: "#FFD95E",
  onAccent: "#1E1A33",
  veu: "#1E1A33",
  onVeu: "#FFFFFF",
  vidro: "rgb(30 26 45 / 0.72)",
  vidroPage: "rgb(20 17 31 / 0.78)",
  line: "#2F2A47",
  error: "#F97066",
  success: "#47CD89",
  dica: "#3A3456",
  onDica: "#F3F1FF",
  onDicaMuted: "#CFC9EE",
  cartaoTopico: "#1E1A2D",
  cartaoEvento: "#25213A",
  cartaoBlog: "#2C2844",
  fundoLavanda: "#14111F",
  fundoBranco: "#101012",
  fundoVerde: "#0A1510",
  fundoAzul: "#0A1120",
  fundoVermelho: "#1A0B0E",
  fundoRoxo: "#140B1C",
  fundoAmarelo: "#161208",
  fundoPreto: "#000000",
};

/** Escala tipográfica. Uma família só: Bricolage Grotesque. */
export const typography = {
  /** A marca na tela de abertura. Só ali. */
  brand: {
    fontSize: "88px",
    lineHeight: "80px",
    fontWeight: 800,
    letterSpacing: "-0.04em",
  },
  /** Título de tela. */
  title: {
    fontSize: "34px",
    lineHeight: "40px",
    fontWeight: 700,
    letterSpacing: "-0.02em",
  },
  /** O nome da comunidade sobre a capa. Maior que title porque ali ele é a tela inteira. */
  coverTitle: {
    fontSize: "40px",
    lineHeight: "46px",
    fontWeight: 800,
    letterSpacing: "-0.02em",
  },
  /** Nome do tópico no cartão e no cartão de Hot Topic. Peso 700, não 800: o 800 passou a ser privilégio da fonte de marca, e aqui o que se lê é a pergunta de alguém. */
  question: {
    fontSize: "22px",
    lineHeight: "28px",
    fontWeight: 700,
    letterSpacing: "-0.01em",
  },
  /** Nome de comunidade no cabeçalho. */
  subtitle: {
    fontSize: "20px",
    lineHeight: "26px",
    fontWeight: 700,
    letterSpacing: "-0.01em",
  },
  /** Abertura do tópico, intro da comunidade, primeira linha de um cartão. 17/24 na fonte do sistema. */
  lead: {
    fontSize: "17px",
    lineHeight: "24px",
    fontWeight: 400,
  },
  /** Texto corrido: contribuição, mensagem da Cabine, descrição. 16 px e não 15 — a fonte do sistema tem altura de x menor que a Bricolage, e no mesmo tamanho ela lia menor. */
  body: {
    fontSize: "16px",
    lineHeight: "22px",
    fontWeight: 400,
  },
  /** O mesmo corpo em 600: nome de pessoa, título de linha de lista. */
  bodyStrong: {
    fontSize: "16px",
    lineHeight: "22px",
    fontWeight: 600,
  },
  /** Texto corrido secundário dentro de cartão: o fragmento da contribuição no feed. */
  bodySm: {
    fontSize: "14px",
    lineHeight: "20px",
    fontWeight: 400,
    letterSpacing: "0em",
  },
  /** Chips, abas, rótulos de seção. */
  label: {
    fontSize: "13px",
    lineHeight: "18px",
    fontWeight: 600,
  },
  /** Título de seção DENTRO do corpo de um post (h2). O h1 é o título do post, que é campo. A escala 24/18/14 foi fixada pelo PO em 10 de dezembro de 2026, olhando o editor no ar: o degrau de cima era bodyStrong, os mesmos 16 px do texto com peso 600, e não lia como título. */
  postTitle: {
    fontSize: "24px",
    lineHeight: "32px",
    fontWeight: 700,
    letterSpacing: "-0.01em",
  },
  /** Subtítulo dentro do corpo de um post (h3), o segundo degrau. Entre o título e o texto: era caption com negrito e saía MENOR que o texto normal, que é o oposto de um degrau. */
  postSubtitle: {
    fontSize: "18px",
    lineHeight: "26px",
    fontWeight: 700,
    letterSpacing: "-0.01em",
  },
  /** Texto corrido de um post. Menor que o body de 16 px do resto do Hub, porque o post é a única tela de leitura longa e os três degraus precisam caber. O PO pediu 12 e escolheu 14 depois da medida: 12 é o tamanho do metadado do Hub, e seria o menor corpo de blog de qualquer plataforma. Entrelinha 22, folgada de propósito para texto longo. */
  postBody: {
    fontSize: "14px",
    lineHeight: "22px",
    fontWeight: 400,
  },
  /** Metadados, legenda da barra de navegação. */
  caption: {
    fontSize: "12px",
    lineHeight: "16px",
    fontWeight: 500,
  },
} as const;

export type TypographyName = keyof typeof typography;

/** Grade de 8 px. */
export const spacing = {
  /** Zero. Existe para que `inset-0`, `gap-0` e companhia funcionem: como a escala padrão do Tailwind foi apagada, um utilitário sem token correspondente é descartado em silêncio. */
  space0: "0px",
  /** Entre ícone e rótulo. */
  space1: "4px",
  /** Entre chips; entre itens de uma linha. */
  space2: "8px",
  /** Respiro interno de cartão; margem lateral de tela. */
  space3: "16px",
  /** Entre blocos de uma tela. */
  space4: "24px",
  /** Margem lateral e de topo do conteúdo na web, e distância entre seções. Segue a grade de 8 px; faltava na escala. */
  space5: "32px",
} as const;

export const radius = {
  /** Chips, campos de texto curtos, marca de nível, cartões de post. */
  radiusSm: "12px",
  /** Cartão da pergunta e cartões de destaque. */
  radiusMd: "18px",
  /** Campo de escrever da Cabine, que cresce junto com o texto. */
  radiusLg: "24px",
  /** Botões, busca, abas da Cabine. */
  radiusPill: "999px",
  /** Caixa de seleção. radiusSm (12px) num quadrado de 20px vira círculo, e caixa redonda se confunde com botão de opção. */
  radiusControl: "6px",
} as const;

/**
 * Medidas dos controles. Ficam no mesmo namespace de espaçamento do Tailwind,
 * então viram utilitário: `size-mark`, `h-toggleH`, `max-w-contentColumn`.
 */
export const size = {
  /** Ícone dentro de mensagem de erro, sucesso ou caixa de seleção. */
  iconSm: "16px",
  /** Altura da pastilha de tipo e do chip compacto de comunidade no cartão do feed, e o disco do # no botão de entrar. */
  chipFeed: "26px",
  /** Ícone padrão, ao lado de texto. */
  icon: "22px",
  /** Ícone da barra de navegação. É também a grade em que todos os ícones são desenhados. */
  iconNav: "24px",
  /** Ícone dos botões que ficam dentro do campo de escrever da Cabine. */
  iconTool: "20px",
  /** Ícone grande, em estado vazio e cabeçalho. */
  iconLg: "34px",
  /** Marca de nível ({, #, asterisco) e o botão # de entrar e sair da comunidade. */
  mark: "32px",
  /** Marca do Hub na barra lateral. Um quarto maior que mark: ela é a logo, não uma marca ao lado de um nome. */
  markNav: "40px",
  /** Altura da palavra "hub" ao lado da marca na barra aberta. É a proporção do logo horizontal: 24 para uma marca de 40. */
  palavraNav: "24px",
  /** Botão só de ícone. */
  control: "42px",
  /** Botão pequeno, chip, estrela, olho de seguir, botão redondo da capa. Subiu de 36 para 40 px em 30 de novembro de 2026: 36 era o limite de onde um alvo de toque ainda é confortável, e numa tela cheia de controles pequenos a diferença de 4 px é a diferença entre acertar e quase. */
  controlSm: "40px",
  /** Foto de perfil em linha de lista. */
  avatar: "30px",
  /** Foto de perfil em cartão de resposta e mensagem. */
  avatarMd: "40px",
  /** Foto de perfil na página de perfil. */
  avatarLg: "72px",
  /** Miniatura da capa da comunidade, no lugar da marca # nas listas. */
  thumb: "36px",
  /** Largura do interruptor. */
  toggleW: "40px",
  /** Altura do interruptor. */
  toggleH: "24px",
  /** Botão que desliza dentro do interruptor. */
  toggleKnob: "18px",
  /** Caixa de seleção. */
  checkbox: "20px",
  /** Largura da coluna de conteúdo na web. Tópico e página da comunidade usam a largura total. */
  contentColumn: "720px",
  /** Coluna das telas de entrada (login, cadastro, recuperação de senha), mais estreita que a de conteúdo. */
  authColumn: "420px",
  /** Largura da barra de navegação lateral recolhida. A metade dela, 30 px, é o eixo em que todo ícone da barra fica centrado: 8 px de margem mais a metade de navItemBox. Eram 84 px até 4 de dezembro de 2026 e 68 até o dia 5 — o PO apertou as duas vezes, olhando a barra no ar. */
  navRail: "60px",
  /** Largura da barra expandida, com os rótulos. Ela cresce por cima do conteúdo: a coluna do layout continua com navRail. */
  navRailOpen: "232px",
  /** Caixa que abre cada linha da barra. Centrada nela, a marca, o ícone e o botão de criar caem sempre no mesmo eixo, recolhida ou expandida. Com navItem valendo os mesmos 44 px, a cápsula do item ativo é um círculo exato na barra recolhida. */
  navItemBox: "44px",
  /** Alvo de toque de cada ícone da navegação e dos botões de criar. */
  navItem: "44px",
  /** Painel de contexto à direita, nas telas que têm um. */
  contextPanel: "260px",
  /** Altura da barra de abas da comunidade, que é grudada. É o `top` da coluna da direita, para ela grudar embaixo das abas e não por cima. Medido, não somado: pílula de 44 px + 8 px de folga em cima e embaixo + 1 px de borda. */
  barraDeAbas: "61px",
  /** Altura máxima do campo de escrever da Cabine: depois disso ele rola em vez de crescer. */
  composeMax: "132px",
  /** Altura máxima da caixa de contribuição: 4 linhas de 22, e depois ela rola. Token próprio e não o composeMax da Cabine, que vale 6 linhas: o PO pediu as duas alturas em datas diferentes e por motivos diferentes, e um token para duas regras diverge na primeira vez que uma delas muda. A caixa NASCE com uma linha e cresce até aqui — decisão do PO em 12 de dezembro de 2026, que desfaz a de 11, quando ela passou a nascer com as 4 de uma vez. */
  composeContribuicao: "88px",
  /** Coluna da lista de Cabines, ao lado da conversa. */
  cabinList: "340px",
  /** Foto de perfil pequena: a pilha do cabeçalho da Cabine e a do lado do balão. */
  avatarSm: "32px",
  /** Cápsula de entrar em lista, contador, botão de enviar da Cabine. Subiu de 32 para 36 px na mesma rodada, e 36 é o piso: abaixo disso o alvo depende da área de toque estendida em volta, que é remendo, não tamanho. */
  controlXs: "36px",
  /** Altura da capa da comunidade, no topo da página dela. 230 px é a medida do protótipo v6: com 180 o nome de 40 px e os botões dos cantos disputavam a mesma faixa. */
  cover: "230px",
  /** Foto no topo da página de perfil, no formato de hexágono orgânico. */
  avatarPerfil: "125px",
  /** Quadro em que a foto de perfil é arrastada e aproximada, em Editar perfil. */
  fotoAjuste: "240px",
  /** Largura máxima da apresentação do onboarding, mais larga que a coluna de conteúdo porque o card tem duas colunas. */
  stageColumn: "1120px",
  /** Altura mínima de um card da apresentação do onboarding. */
  demoCard: "500px",
  /** Altura do painel de demonstração, à direita dentro de cada card da apresentação. */
  demoPanel: "400px",
  /** Marca de nível em tamanho de abertura: a logo do Hub na apresentação do onboarding. */
  markLg: "88px",
  /** A marca # sobre a capa da comunidade, que é o botão de entrar e sair. Maior que mark porque ali ela divide a linha com o nome em 40 px. */
  markCover: "40px",
  /** Botão redondo de ícone sobre a capa e no topo do tópico. 44 px é o alvo de toque mínimo, o mesmo de navItem. */
  btnRound: "44px",
  /** Área de clique dos controles da tela do tópico: estrela, ordenação, compartilhar, fechar e o olho de seguir. */
  controlLg: "48px",
  /** Miniatura quadrada de imagem e GIF na lista de contribuições. */
  mediaThumb: "213px",
  /** Altura da trilha do controle deslizante. 6 px: fina o bastante para o botão dominar, grossa o bastante para o clique na trilha acertar. */
  sliderTrack: "6px",
  /** Diâmetro do botão do controle deslizante. 20 px é o mínimo em que o contorno de foco cabe sem encostar na trilha. */
  sliderKnob: "20px",
  /** Altura mínima da caixa de escrever o post. O código usava `min-h-postEditor` desde a F22 e o token NUNCA EXISTIU: a classe não resolvia para nada, e a caixa ficava na altura do conteúdo — uma linha. Tailwind não reclama de utilitário inexistente, então nada quebrou e ninguém viu. 240 px é mais de 2,5× o que havia, que é o que o PO pediu em 10 de dezembro de 2026. */
  postEditor: "240px",
  /** Prévia do post na lista do blog, na forma orgânica do perfil. 120 px: maior que a miniatura da comunidade (36) porque aqui ela é a imagem do post, e menor que a da contribuição (213) porque divide a linha com duas linhas de texto. */
  postThumb: "120px",
} as const;

/**
 * As sombras do sistema. Não são elevação — o princípio 4 segue de pé.
 *
 * `haloBusca` é o anel de foco da busca preenchida, que não tem contorno;
 * `anelProprio` e `fileteDestaque` são os segundos sinais que o tema escuro
 * exige, onde a cor sozinha ficou sutil demais para carregar significado.
 */
export const shadow = {
  /** Foco da busca preenchida, que não tem contorno. Halo e não outline porque o contorno de 3 px cai no <input> retangular dentro da pílula e aparece como um retângulo cortando o desenho — o mesmo motivo de .hub-campo-busca já existir. */
  haloBusca: "0 0 0 3px rgb(166 156 251 / 0.45)",
  /** No escuro, o segundo sinal da SUA contribuição além da cor de fundo. surfaceOwn e surfaceNeutral ficam a 1,2:1 um do outro, que é separação sutil de propósito — e sutil sozinho não é sinal. */
  anelProprio: "inset 0 0 0 1px rgb(166 156 251 / 0.4)",
  /** No escuro, o filete interno que separa a Dica da tela. O fundo dela é #3A3456 e ela flutua sobre superfícies de #14111F a #332D55 — sobre a mais clara sobra 1,2:1, e a dica se dissolveria. Interno para o princípio 4 continuar valendo: é separação, não elevação. */
  fileteDaDica: "inset 0 0 0 1px rgb(255 255 255 / 0.08)",
  /** A auréola do ícone que fica SOBRE A FOTO da capa, no lugar do disco que ele tinha. O disco saiu do Hub inteiro por decisão do PO em 12 de dezembro de 2026, e no topo da capa isso é o único lugar que dói: o véu da capa é transparente acima de 55%, então ali o ícone fica sobre a foto crua, que pode ser branca. A auréola resolve sem depender da foto — o glifo é onVeu (#FFFFFF, fixo nos dois temas) e a auréola é escura, então o contraste que importa é glifo contra auréola, 18,6:1 (medido), e não glifo contra uma imagem que ninguém controla. É filter e não box-shadow: box-shadow segue a caixa do botão e desenharia de novo o disco que saiu. */
  glifoSobreFoto:
    "drop-shadow(0 0 1px rgb(20 17 31 / 0.95)) drop-shadow(0 1px 3px rgb(20 17 31 / 0.7))",
} as const;

/** A fonte de quem escreve: contribuição, cartão, tópico, rótulo. */
export const fontFamily =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, sans-serif' as const;

/** A fonte de marca: título de tela, e só. */
export const fontFamilyMarca =
  '"Bricolage Grotesque", -apple-system, system-ui, sans-serif' as const;

/**
 * A tabela de pares de contraste do design system, na ordem publicada.
 *
 * `design/contrast.ts` mede cada um e `design/contrast.test.ts` reprova se o
 * valor divergir; o HTML do documento desenha a mesma lista.
 */
export const contrastPairs = [
  { foreground: "ink", background: "surfacePage", expected: 14.7, usage: "qualquer-texto" },
  { foreground: "ink", background: "paper", expected: 16.8, usage: "qualquer-texto" },
  { foreground: "ink", background: "surfaceNeutral", expected: 15.2, usage: "qualquer-texto" },
  { foreground: "ink", background: "surfaceOwn", expected: 14.7, usage: "qualquer-texto" },
  { foreground: "ink", background: "lavenderSoft", expected: 13, usage: "qualquer-texto" },
  { foreground: "ink", background: "fillGray", expected: 13.6, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "surfacePage", expected: 6.6, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "paper", expected: 7.5, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "surfaceNeutral", expected: 6.8, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "surfaceOwn", expected: 6.6, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "fillGray", expected: 6.1, usage: "qualquer-texto" },
  { foreground: "onAccent", background: "lavender", expected: 7, usage: "qualquer-texto" },
  { foreground: "onAccent", background: "sun", expected: 12.3, usage: "qualquer-texto" },
  { foreground: "onPrimary", background: "fillPrimary", expected: 16.8, usage: "qualquer-texto" },
  { foreground: "onDestaque", background: "destaque", expected: 15.1, usage: "qualquer-texto" },
  { foreground: "onDestaqueMuted", background: "destaque", expected: 9.5, usage: "qualquer-texto" },
  { foreground: "onAvatar", background: "avatar", expected: 12, usage: "qualquer-texto" },
  { foreground: "onDica", background: "dica", expected: 16.8, usage: "qualquer-texto" },
  { foreground: "onDicaMuted", background: "dica", expected: 10.6, usage: "qualquer-texto" },
  { foreground: "onVeu", background: "veu", expected: 16.8, usage: "qualquer-texto" },
  { foreground: "paper", background: "error", expected: 6.6, usage: "qualquer-texto" },
  { foreground: "error", background: "paper", expected: 6.6, usage: "qualquer-texto" },
  { foreground: "success", background: "paper", expected: 6.4, usage: "qualquer-texto" },
  { foreground: "surfaceNeutral", background: "paper", expected: 1.1, usage: "superficie-sutil" },
  { foreground: "surfaceOwn", background: "paper", expected: 1.1, usage: "superficie-sutil" },
  { foreground: "paper", background: "surfacePage", expected: 1.1, usage: "superficie-sutil" },
  { foreground: "destaqueLine", background: "destaque", expected: 1.3, usage: "superficie-sutil" },
  { foreground: "line", background: "surfacePage", expected: 1.3, usage: "superficie-sutil" },
  { foreground: "lavender", background: "surfacePage", expected: 2.1, usage: "nao-e-sinal-unico" },
  { foreground: "ink", background: "cartaoTopico", expected: 16.8, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "cartaoTopico", expected: 7.5, usage: "qualquer-texto" },
  { foreground: "ink", background: "cartaoEvento", expected: 16.4, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "cartaoEvento", expected: 7.3, usage: "qualquer-texto" },
  { foreground: "ink", background: "cartaoBlog", expected: 16, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "cartaoBlog", expected: 7.1, usage: "qualquer-texto" },
  {
    foreground: "cartaoTopico",
    background: "surfacePage",
    expected: 1.1,
    usage: "superficie-sutil",
  },
  {
    foreground: "cartaoEvento",
    background: "surfacePage",
    expected: 1.1,
    usage: "superficie-sutil",
  },
  { foreground: "cartaoBlog", background: "surfacePage", expected: 1.1, usage: "superficie-sutil" },
  {
    foreground: "lavenderStrong",
    background: "lavenderSoft",
    expected: 3.8,
    usage: "sinal-grafico",
  },
  { foreground: "ink", background: "realce", expected: 13, usage: "qualquer-texto" },
  { foreground: "inkMuted", background: "realce", expected: 5.8, usage: "qualquer-texto" },
  { foreground: "realce", background: "paper", expected: 1.3, usage: "superficie-sutil" },
  { foreground: "onDestaque", background: "destaqueRealce", expected: 12, usage: "qualquer-texto" },
  { foreground: "acao", background: "surfacePage", expected: 4.3, usage: "sinal-grafico" },
  { foreground: "onAcao", background: "acao", expected: 4.9, usage: "qualquer-texto" },
  { foreground: "acao", background: "paper", expected: 4.9, usage: "qualquer-texto" },
] as const;
