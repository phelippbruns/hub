import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CartaoDoFeed,
  AnswerCard,
  Avatar,
  BottomSheet,
  Button,
  Checkbox,
  Chip,
  CommunityCover,
  CommunityDoor,
  CommunityRow,
  ConfirmSheet,
  EmptyState,
  EndOfList,
  ErrorState,
  FollowButton,
  RoundIconButton,
  ControleDeslizante,
  HotTopicCard,
  LevelMark,
  MidiaDaContribuicao,
  PinButton,
  ProfileHeader,
  SectionTitle,
  Segmented,
  Skeleton,
  SuccessMessage,
  Switch,
  SwitchRow,
  Tabs,
  TextField,
  TopicName,
  Select,
  StarButton,
  TopicOpening,
  PostRow,
  TopicCard,
  TopicRow,
} from "./index";

/**
 * Snapshot de cada componente base. Serve para a mudança visual aparecer na
 * revisão: se o HTML mudou sem querer, o diff mostra.
 */
const cases: Array<[string, React.ReactElement]> = [
  ["botão primário", <Button>Responder</Button>],
  ["botão secundário", <Button variant="secondary">Cancelar</Button>],
  ["botão de destaque", <Button variant="highlight">Responder</Button>],
  [
    "botão desativado com explicação",
    <Button disabled disabledHint="Escolha ao menos 3 comunidades.">
      Continuar
    </Button>,
  ],
  ["chip não selecionado", <Chip label="Cinema" />],
  ["chip selecionado", <Chip label="Música" selected />],
  ["campo de texto com contador", <TextField label="Sua resposta" maxLength={240} />],
  ["marca de Universo", <LevelMark level="universe" />],
  ["marca de comunidade", <LevelMark level="community" />],
  ["marca de tópico", <LevelMark level="topic" />],
  ["porta da comunidade, visitante", <CommunityDoor member={false} />],
  ["porta da comunidade, membro", <CommunityDoor member />],
  [
    "cartão do feed, tópico",
    <CartaoDoFeed
      tipo="topico"
      comunidade="RPG"
      titulo="A pior decisão da campanha"
      quando="há 8 min"
      fragmento={{
        texto: "A gente deixou o bardo negociar com o dragão.",
        autorNome: "Davi Prates",
        autorHandle: "davi",
        avatarUrl: null,
      }}
      novas={4}
      rodape="7 pessoas · 23 contribuições"
    />,
  ],
  [
    "cartão do feed, evento",
    <CartaoDoFeed
      tipo="evento"
      comunidade="Jogos de Tabuleiro"
      titulo="Noite de Catan"
      data={{ semana: "SÁB", dia: "6", mes: "DEZ" }}
      linha="Sábado, 19h · Joinville"
      quando="há 25 min"
      rodape="11 confirmados · 3 que você segue"
    />,
  ],
  [
    "cartão do feed, post",
    <CartaoDoFeed
      tipo="blog"
      autor={{ nome: "Davi Prates", avatarUrl: null }}
      titulo="Terminei sem abrir o mapa"
      resumo="Foram 41 horas e duas crises existenciais."
      quando="há 1 h"
    />,
  ],
  [
    "cartão do feed, clicável e com o × de dispensar",
    <CartaoDoFeed
      tipo="topico"
      href="/c/rpg?t=assunto"
      aoDispensar={<button type="button">×</button>}
      comunidade="RPG"
      titulo="A pior decisão da campanha"
      quando="há 8 min"
      rodape="7 pessoas · 23 contribuições"
    />,
  ],
  [
    "cartão do feed, só mídia no fragmento",
    <CartaoDoFeed
      tipo="topico"
      comunidade="Retrô"
      titulo="O console que você nunca esqueceu"
      quando="há 3 h"
      fragmento={{
        texto: "",
        autorNome: "Theo Lima",
        autorHandle: "theo",
        avatarUrl: null,
        midia: "GIF",
      }}
    />,
  ],
  [
    "cartão de Hot Topic",
    <HotTopicCard
      topic="primeira festa"
      opening="Como foi a primeira festa que te fez gostar de música eletrônica?"
      people={42}
      answers={87}
    />,
  ],
  [
    "cartão de Hot Topic com a última contribuição e as caras",
    <HotTopicCard
      topic="primeira festa"
      opening="Como foi a primeira festa que te fez gostar de música eletrônica?"
      people={42}
      answers={87}
      autor="caiomendes"
      ultima={{
        texto: "Um set de 6 horas num galpão. Saí de lá sabendo que era isso.",
        autorNome: "Lia Souza",
        autorHandle: "liasouza",
        quando: "há 2 h",
      }}
      rostos={[
        { nome: "Lia Souza", avatarUrl: null },
        { nome: "Caio Mendes", avatarUrl: null },
        { nome: "Ana Lima", avatarUrl: null },
      ]}
    />,
  ],
  [
    "cartão de contribuição",
    <AnswerCard author="Lia Souza" handle="liasouza" when="há 2 h">
      Um set de 6 horas num galpão.
    </AnswerCard>,
  ],
  [
    "cartão de contribuição, a minha",
    <AnswerCard author="Lia Souza" handle="liasouza" when="há 2 h" minha>
      Um set de 6 horas num galpão.
    </AnswerCard>,
  ],
  [
    "cartão de contribuição, nova desde a última visita",
    <AnswerCard author="Lia Souza" handle="liasouza" when="há 2 h" nova>
      Um set de 6 horas num galpão.
    </AnswerCard>,
  ],
  [
    "linha de comunidade",
    <CommunityRow name="Música Eletrônica" members={1240} activeTopics={8} />,
  ],
  ["linha de tópico", <TopicRow name="primeira festa" people={42} answers={87} />],
  [
    "abas",
    <Tabs
      label="Seções do perfil"
      activeId="respostas"
      tabs={[
        { id: "respostas", label: "Respostas" },
        { id: "comunidades", label: "Comunidades" },
      ]}
    />,
  ],
  [
    "folha inferior",
    <BottomSheet title="Ordenar tópicos" open>
      <p>conteúdo</p>
    </BottomSheet>,
  ],
  ["caixa de seleção marcada", <Checkbox checked label="Li e aceito os Termos de uso" />],
  ["interruptor ligado", <Switch checked label="Avisar sobre destaque" />],
  ["interruptor desligado", <Switch checked={false} label="Avisar sobre destaque" />],
  ["carregando", <Skeleton className="h-avatarLg w-full" />],
  [
    "erro com tentar de novo",
    <ErrorState message="Não foi possível carregar os tópicos." onRetry={() => undefined} />,
  ],
  ["sucesso", <SuccessMessage>Tópico criado em Música Eletrônica</SuccessMessage>],
  ["vazio", <EmptyState title="Nenhum tópico ainda" description="Crie o primeiro." />],
  ["fim da lista", <EndOfList />],
  // F06: descoberta.
  [
    "filtro segmentado",
    <Segmented
      label="Filtrar resultados"
      atual="comunidades"
      onSelect={() => undefined}
      opcoes={[
        { id: "tudo", label: "Tudo" },
        { id: "comunidades", label: "Comunidades" },
      ]}
    />,
  ],
  ["seguir, desligado", <FollowButton seguindo={false} oQue="Lia Souza" />],
  ["seguir, ligado", <FollowButton seguindo oQue="Lia Souza" />],
  /*
    No cartão escuro do tópico. Era contorno branco sem seguir e círculo
    cheio em sun seguindo; desde 12/12 nenhum dos dois existe, e o que
    distingue é a cor do glifo. O estado não depende só da cor —
    `aria-pressed` e o rótulo mudam junto.
  */
  ["seguir no escuro, desligado", <FollowButton seguindo={false} tom="escuro" oQue="o tópico" />],
  ["seguir no escuro, ligado", <FollowButton seguindo tom="escuro" oQue="o tópico" />],
  ["botão redondo de 44 px", <RoundIconButton label="Compartilhar">{"·"}</RoundIconButton>],
  /* Com a cor da ação: menu aberto, ou avião com texto para enviar. */
  [
    "botão redondo vestindo a ação",
    <RoundIconButton label="Contribuir" acao>
      {"·"}
    </RoundIconButton>,
  ],
  /*
    Sobre a foto da capa: o único lugar em que o glifo ganha auréola, porque
    o véu da capa é transparente no topo e ali não há disco para separá-lo
    da imagem.
  */
  [
    "botão redondo sobre a foto",
    <RoundIconButton label="Mais opções" sobreFoto>
      {"·"}
    </RoundIconButton>,
  ],
  /*
    O primeiro deslizante do design system (PR H). O snapshot guarda o
    desenho; o teste de acessibilidade abaixo guarda o que importa mais —
    que o `−` e o `+` digam de que controle são.
  */
  [
    "controle deslizante",
    <ControleDeslizante
      rotulo="Aproximação"
      valor={1.6}
      minimo={1}
      maximo={3}
      onMudar={() => {}}
    />,
  ],
  ["título de seção", <SectionTitle>Universos</SectionTitle>],
  // O # numa lista diz qual comunidade, não só "a comunidade".
  ["porta da comunidade, com nome", <CommunityDoor member={false} oQue="Vinil" />],
  // F07: comunidades.
  [
    "capa da comunidade",
    <CommunityCover name="Música Eletrônica" coverUrl={null}>
      <CommunityDoor member oQue="Música Eletrônica" />
    </CommunityCover>,
  ],
  ["fixar, desligado", <PinButton fixada={false} oQue="Vinil" />],
  ["fixar, ligado", <PinButton fixada oQue="Vinil" />],
  ["botão destrutivo", <Button variant="danger">Sair da comunidade</Button>],
  // F08: tópicos.
  ["nome de tópico", <TopicName>primeira festa</TopicName>],
  // F12: perfil.
  [
    "topo do perfil, de outra pessoa",
    <ProfileHeader
      nome="Lia Souza"
      handle="liasouza"
      bio="Vinil, serras e pista desde 2010."
      avatarUrl={null}
      seguidores={214}
      posts={4}
      contribuicoes={86}
      comunidades={5}
      links={[{ title: "Instagram", url: "https://instagram.com/lia" }]}
    />,
  ],
  [
    "topo do perfil, próprio",
    <ProfileHeader
      nome="Ana Lima"
      handle="analima"
      bio={null}
      avatarUrl={null}
      seguidores={128}
      seguidoresHref="/perfil/seguidores"
      seguindo={<span>45 seguindo</span>}
      posts={1}
      contribuicoes={1}
      comunidades={1}
    />,
  ],
  [
    // RN27: escondeu os seguidores, então o número não chega nem ao HTML.
    "topo do perfil, com seguidores escondidos",
    <ProfileHeader
      nome="Ana Lima"
      handle="analima"
      bio={null}
      avatarUrl={null}
      seguidores={null}
      posts={0}
      contribuicoes={12}
      comunidades={18}
    />,
  ],
  ["foto de perfil, sem foto", <Avatar nome="Lia Souza" tamanho="perfil" />],
  [
    // O nome tem de aparecer **na tela**, não só no `aria-label`: antes a
    // pessoa lia a explicação sem saber o que ela ligava.
    "linha de ajuste, ligada",
    <SwitchRow nome="Cabine" descricao="Convites para conversar e mensagens novas." checked />,
  ],
  [
    "linha de ajuste, desligada",
    <SwitchRow
      nome="Novos tópicos nas comunidades"
      descricao="Desligado por padrão: uma comunidade ativa abre vários por dia."
      checked={false}
    />,
  ],
  ["foto de perfil, nome de uma palavra só", <Avatar nome="Jo" />],
  [
    "mídia da contribuição",
    <MidiaDaContribuicao
      url="https://media.giphy.com/abc.gif"
      parado="https://media.giphy.com/abc-parado.gif"
      tipo="gif"
      autor="Lia"
      medidas={{ largura: 200, altura: 150 }}
    />,
  ],
  [
    "select de comunidade",
    <Select
      label="Comunidade"
      opcoes={[
        { valor: "vinil", rotulo: "Vinil" },
        { valor: "fotografia", rotulo: "Fotografia" },
      ]}
    />,
  ],
  ["select com erro", <Select label="Comunidade" error="Escolha uma comunidade." opcoes={[]} />],
  ["estrela sem nenhuma", <StarButton estrelada={false} total={0} />],
  ["estrela de outras pessoas", <StarButton estrelada={false} total={7} />],
  ["estrela com a minha", <StarButton estrelada total={8} />],
  [
    "abertura do tópico",
    <TopicOpening
      nome="Primeira festa"
      autor={{ nome: "Caio Mendes" }}
      abertura="Como foi a primeira festa que te fez gostar de música eletrônica?"
      pessoas={86}
      respostas={112}
    />,
  ],
  [
    "abertura sem autor, com uma contribuição só",
    <TopicOpening abertura="Qual pista você quer conhecer?" pessoas={1} respostas={1} />,
  ],
];

/**
 * **O link esticado do cartão do feed não pode engolir os controles.**
 *
 * O cartão inteiro é clicável por um `<a>` `absolute inset-0` **irmão** dos
 * controles, e não por um `<a>` envolvendo o cartão: desde o × de dispensar
 * há um `<button>` aqui dentro, e botão dentro de âncora é HTML inválido — o
 * navegador não reclama, ele desfaz do jeito dele.
 *
 * O teste de profundidade de `<a>` não pega isto: um botão dentro de uma
 * âncora não é âncora aninhada. O que prova é a **âncora estar vazia**.
 */
describe("o link esticado do cartão do feed", () => {
  const html = renderToStaticMarkup(
    <CartaoDoFeed
      tipo="topico"
      href="/c/rpg?t=assunto"
      aoDispensar={<button type="button">x</button>}
      comunidade="RPG"
      titulo="assunto"
      quando="há 8 min"
    />,
  );

  it("a âncora é vazia: nada clicável mora dentro dela", () => {
    const ancora = /<a [^>]*><\/a>/.test(html);
    expect(ancora, "a âncora do cartão tem conteúdo dentro").toBe(true);
  });

  it("o botão de dispensar existe, e fora da âncora", () => {
    expect(html).toContain("<button");
    // Entre `<a ...>` e `</a>` não pode haver botão nenhum.
    expect(/<a [^>]*>[\s\S]*?<button[\s\S]*?<\/a>/.test(html)).toBe(false);
  });

  it("o controle leva relative, senão o link esticado pinta por cima", () => {
    /*
      Entre dois elementos posicionados, quem vem depois pinta por cima — e o
      link vem primeiro no HTML. Sem `relative` no controle, o clique no ×
      abriria o item **em silêncio**: nada quebra, a pessoa só deixa de
      conseguir dispensar.

      A conferência é por `relative` **na lista de classes**, e não pela
      classe sozinha: ela era `class="relative"` exata e passou a reprovar quando o
      embrulho do × ganhou `grid` ao lado, em 4 de dezembro de 2026. Afirmar a
      string inteira é afirmar a lista de classes de um elemento, que muda por
      qualquer motivo — e um teste que reprova por motivo nenhum é um teste
      que a próxima pessoa aprende a ignorar.
    */
    const abreOBotao = html.indexOf("<button");
    const embrulho = html.slice(html.lastIndexOf("<span ", abreOBotao), abreOBotao);
    const classes = /class="([^"]*)"/.exec(embrulho)?.[1]?.split(" ") ?? [];

    expect(classes, "o botão de dispensar não está num elemento `relative`").toContain("relative");
  });
});

describe("snapshot dos componentes", () => {
  it.each(cases)("%s", (_nome, element) => {
    expect(renderToStaticMarkup(element)).toMatchSnapshot();
  });
});

describe("acessibilidade dos controles sem texto", () => {
  it("a porta da comunidade diz o que faz e em que estado está", () => {
    const html = renderToStaticMarkup(<CommunityDoor member />);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("aria-label=");
  });

  it("o interruptor expõe estado em aria-checked, não só na cor", () => {
    expect(renderToStaticMarkup(<Switch checked label="x" />)).toContain('aria-checked="true"');
    expect(renderToStaticMarkup(<Switch checked={false} label="x" />)).toContain(
      'aria-checked="false"',
    );
  });

  it("o chip selecionado traz o ✓ além da cor", () => {
    // Lavender contra surfacePage tem 2,1:1: a cor não pode ser o sinal único.
    expect(renderToStaticMarkup(<Chip label="Música" selected />)).toContain("✓");
  });

  it("o botão desativado explica o que falta", () => {
    const html = renderToStaticMarkup(
      <Button disabled disabledHint="Preencha nome, intro, capa e Universo.">
        Criar comunidade
      </Button>,
    );
    expect(html).toContain("Preencha nome, intro, capa e Universo.");
  });
});

/**
 * Texto de gente quebra linha.
 *
 * O PO mandou um print do cartão Sobre com uma sequência longa sem espaço
 * atravessando o cartão e saindo pela direita. O navegador não quebra linha
 * no meio de uma palavra sem ser mandado, e `@` de rede social, link colado
 * e teclado travado produzem "palavras" de duzentos caracteres todo dia.
 *
 * A barreira olha o HTML desenhado: todo componente que mostra texto escrito
 * por alguém tem de levar `wrap-anywhere` no elemento desse texto. Procurar
 * a classe no código-fonte não serviria — ela precisa estar **no elemento
 * certo**, e um `truncate` no lugar dela também resolve, porque corta em vez
 * de furar.
 */
describe("texto de gente nunca fura o cartão", () => {
  const PALAVRA = "A".repeat(220);

  const casos: [string, React.ReactElement][] = [
    ["abertura do tópico", <TopicOpening abertura={PALAVRA} pessoas={2} respostas={3} />],
    [
      "contribuição",
      <AnswerCard author="Lia" handle="lia" when="há 2 h">
        {PALAVRA}
      </AnswerCard>,
    ],
    ["autor da contribuição", <AnswerCard author={PALAVRA} handle="lia" when="há 2 h" />],
    [
      "cartão em destaque",
      <HotTopicCard topic="Tópico" opening={PALAVRA} people={4} answers={9} />,
    ],
    ["nome da comunidade na capa", <CommunityCover name={PALAVRA} coverUrl={null} />],
    [
      "título do tópico no feed",
      <CartaoDoFeed tipo="topico" comunidade="RPG" titulo={PALAVRA} quando="há 8 min" />,
    ],
    [
      "fragmento no feed",
      <CartaoDoFeed
        tipo="topico"
        comunidade="RPG"
        titulo="curto"
        quando="há 8 min"
        fragmento={{
          texto: PALAVRA,
          autorNome: "Davi",
          autorHandle: PALAVRA,
          avatarUrl: null,
        }}
      />,
    ],
    [
      "título do evento no feed",
      <CartaoDoFeed
        tipo="evento"
        comunidade="Tabuleiro"
        titulo={PALAVRA}
        data={{ semana: "SÁB", dia: "6", mes: "DEZ" }}
        linha={PALAVRA}
        quando="há 25 min"
      />,
    ],
    [
      "resumo do post no feed",
      <CartaoDoFeed
        tipo="blog"
        autor={{ nome: PALAVRA, avatarUrl: null }}
        titulo={PALAVRA}
        resumo={PALAVRA}
        quando="há 1 h"
      />,
    ],
    ["fim da lista com selo", <EndOfList selo>{PALAVRA}</EndOfList>],
    ["nome do tópico na linha", <TopicRow name={PALAVRA} people={1} answers={1} />],
    ["título do post no blog", <PostRow titulo={PALAVRA} resumo="curto" quando="há 2 dias" />],
    ["resumo do post no blog", <PostRow titulo="Post" resumo={PALAVRA} quando="há 2 dias" />],
  ];

  it.each(casos)("%s", (_nome, elemento) => {
    const html = renderToStaticMarkup(elemento);

    /*
     * `overflow-wrap` e `text-overflow` são herdados, então a classe vale
     * em qualquer elemento **que contenha** o texto — não só no mais
     * próximo. Por isso a conferência monta a pilha de tags abertas até o
     * ponto onde o texto aparece e olha todas elas: olhar só a tag mais
     * próxima reprovava o `TopicRow`, onde o asterisco em SVG vem antes do
     * nome dentro do mesmo `<span className="truncate">`.
     */
    const antes = html.slice(0, html.indexOf(PALAVRA));
    const pilha: string[] = [];
    for (const [tag] of antes.matchAll(/<\/?[a-zA-Z][^>]*>/g)) {
      if (tag.startsWith("</")) pilha.pop();
      else if (!tag.endsWith("/>")) pilha.push(tag);
    }

    expect(pilha.join(" "), `as tags que envolvem o texto são: ${pilha.join(" ")}`).toMatch(
      /wrap-anywhere|truncate/,
    );
  });
});

/**
 * A `Janela` — e tudo que a usa, como o `ConfirmSheet` — é desenhada por
 * **portal** no `body` desde 7 de novembro de 2026, para não ficar presa
 * abaixo da barra lateral.
 *
 * Portal precisa de `document`, e estes testes rodam em Node com
 * `renderToStaticMarkup`. O snapshot dela virava `"<div></div>"` — uma
 * linha que passa para sempre e não guarda nada. Saiu, e no lugar fica
 * esta afirmação, que é a verdade verificável aqui: **no servidor, o
 * diálogo não existe**.
 *
 * O conteúdo dele é coberto por jornada, onde há navegador de verdade:
 * "o autor apaga, com confirmação que diz quantas respostas somem"
 * (`e2e/topicos.spec.ts`) lê o texto da confirmação.
 */
describe("a janela é portal, e portal não existe no servidor", () => {
  it("não desenha o diálogo nem o seu texto", () => {
    const html = renderToStaticMarkup(
      <ConfirmSheet
        open
        titulo="Sair de Música Eletrônica?"
        descricao="Seus tópicos e respostas continuam na comunidade."
        confirmar="Sair"
        cancelar="Continuar membro"
        onConfirm={() => undefined}
        onCancel={() => undefined}
      />,
    );

    expect(html).not.toContain("Sair de Música Eletrônica?");
    expect(html).not.toContain('role="dialog"');
  });
});

describe("o botão redondo", () => {
  it("não tem disco em variante nenhuma", () => {
    /*
      **O disco saiu do Hub inteiro** — PO, 12 de dezembro de 2026, no PDF
      "Correções global": "não é necessário esse círculo em volta dos ícones
      (...) e também para todo o sistema".

      Snapshot sozinho não é barreira: qualquer mudança move o snapshot, e
      atualizar snapshot é reflexo. Esta medida diz **o que não pode voltar**,
      e varre as cinco variantes de uma vez — a próxima que nascer com fundo
      reprova aqui, não numa revisão de tela.
    */
    const variantes = {
      padrão: <RoundIconButton label="Opções">{"·"}</RoundIconButton>,
      ativo: (
        <RoundIconButton label="Opções" ativo controla="x">
          {"·"}
        </RoundIconButton>
      ),
      ação: (
        <RoundIconButton label="Contribuir" acao>
          {"·"}
        </RoundIconButton>
      ),
      desativado: (
        <RoundIconButton label="Contribuir" disabled disabledHint="falta texto">
          {"·"}
        </RoundIconButton>
      ),
      "sobre a foto": (
        <RoundIconButton label="Mais opções" sobreFoto>
          {"·"}
        </RoundIconButton>
      ),
    };

    for (const [nome, elemento] of Object.entries(variantes)) {
      const html = renderToStaticMarkup(elemento);
      const fundos = html.match(/\bbg-[\w/-]+/g) ?? [];
      expect(fundos, `a variante "${nome}" voltou a ter disco`).toEqual([]);
    }
  });

  it("sobre a foto o glifo ganha auréola, e o tamanho não muda", () => {
    /*
      A auréola é o que substitui o disco no único lugar que dependia dele:
      o topo da capa, onde o véu é transparente e a foto pode ser branca.
      Sem esta medida ela some em silêncio — nada quebra, o ícone só
      desaparece em metade das capas.

      E o alvo de clique continua 44 px: tirar o disco foi para o botão
      **parecer** do tamanho do ícone, nunca para a mão ter menos onde
      acertar.
    */
    const html = renderToStaticMarkup(
      <RoundIconButton label="Mais opções" sobreFoto>
        {"·"}
      </RoundIconButton>,
    );
    expect(html).toContain("hub-glifo-sobre-foto");
    expect(html).toContain("size-btnRound");
  });
});

describe("o controle deslizante", () => {
  it("o − e o + dizem de que controle são, e param nos limites", () => {
    /*
      "Diminuir" sozinho não diz nada quando há dois deslizantes na tela,
      e quem usa leitor de tela ouve a lista de controles fora de ordem.
      O rótulo entra no nome dos dois botões.
    */
    const html = renderToStaticMarkup(
      <ControleDeslizante
        rotulo="Aproximação"
        valor={1}
        minimo={1}
        maximo={3}
        onMudar={() => {}}
      />,
    );

    expect(html).toContain('aria-label="Diminuir aproximação"');
    expect(html).toContain('aria-label="Aumentar aproximação"');

    // No mínimo, o − está desativado — e **com o porquê**, que é a
    // convenção do projeto para controle desativado.
    expect(html).toContain("Já está no mínimo");
    expect(html).toMatch(/aria-label="Diminuir aproximação"[^>]*disabled|disabled[^>]*Diminuir/);
  });

  it("no máximo, é o + que desativa", () => {
    const html = renderToStaticMarkup(
      <ControleDeslizante
        rotulo="Aproximação"
        valor={3}
        minimo={1}
        maximo={3}
        onMudar={() => {}}
      />,
    );
    expect(html).toContain("Já está no máximo");
  });
});

/**
 * **O `@` leva ao perfil — e nunca dentro de outro link.**
 *
 * Pedido do PO em 12 de novembro de 2026. O risco de cumpri-lo sem pensar é
 * âncora dentro de âncora, que é HTML inválido: o navegador fecha a
 * primeira sozinho, e o que sobra na tela não é o que o código diz. Por
 * isso o `@` do `TopicCard` **continua texto** — ele mora dentro do link
 * que abre o tópico, e quem leva ao perfil ali é o avatar.
 */
describe("o @ é link, menos onde já há um link em volta", () => {
  it("o @ do cartão de contribuição leva ao perfil", () => {
    const html = renderToStaticMarkup(
      <AnswerCard author="Lia Souza" handle="liasouza" when="há 2 h">
        Oi
      </AnswerCard>,
    );

    expect(html).toContain('href="/liasouza"');
  });

  it("o @ do cartão de tópico continua texto", () => {
    const html = renderToStaticMarkup(
      <TopicCard
        name="Tópico"
        people={2}
        answers={3}
        ultima={{
          texto: "oi",
          autorNome: "Lia",
          autorHandle: "liasouza",
          avatarUrl: null,
        }}
      />,
    );

    expect(html).toContain("@liasouza");
    expect(html, "o cartão inteiro já é link: um <a> aqui seria inválido").not.toContain(
      'href="/liasouza"',
    );
  });

  /**
   * A barreira geral: nenhum componente do sistema desenha âncora dentro de
   * âncora. Uma regex sobre o HTML achado é mais grosseira que um analisador,
   * e é exatamente por isso que serve — ela não depende de eu lembrar de
   * conferir o caso novo.
   */
  it.each(cases)("%s não aninha link dentro de link", (_nome, elemento) => {
    const html = renderToStaticMarkup(elemento);

    let profundidade = 0;
    let maior = 0;
    for (const marca of html.match(/<\/?a[\s>]/g) ?? []) {
      profundidade += marca.startsWith("</") ? -1 : 1;
      maior = Math.max(maior, profundidade);
    }

    expect(maior, "âncora dentro de âncora é HTML inválido").toBeLessThanOrEqual(1);
  });
});

/**
 * O cartão de destaque, depois do pedido do PO de 12 de novembro de 2026.
 *
 * Os três itens dele andam juntos e no mesmo arquivo, então ficam no mesmo
 * teste: a foto do meio sai, o rodapé diz o @ de quem criou, e o cartão
 * deixa de ter botão próprio — porque quem abre o tópico passou a ser o
 * cartão inteiro, envolvido pelo link da lista.
 */
describe("o cartão de destaque", () => {
  const comUltima = (
    <HotTopicCard
      topic="Primeira festa"
      opening="Como foi?"
      people={2}
      answers={5}
      autor="phelipp"
      ultima={{ texto: "foi assim", autorNome: "Lia", autorHandle: "liasouza", quando: "há 1 dia" }}
      rostos={[{ nome: "Lia", avatarUrl: null }]}
    />
  );

  it("o rodapé diz o @ de quem criou, não o nome real", () => {
    const html = renderToStaticMarkup(comUltima);

    expect(html).toContain("Criado por @phelipp");
    expect(html, "nome real não é endereço de nada").not.toContain("Tópico de");
  });

  /**
   * A foto do meio saiu porque o cartão **já tem** os rostos no rodapé —
   * eram duas fotos da mesma pessoa, em dois tamanhos, a dois centímetros
   * uma da outra.
   */
  it("o bloco da última contribuição não tem mais foto", () => {
    const html = renderToStaticMarkup(comUltima);
    const bloco = html.slice(html.indexOf("border-sun"), html.indexOf("flex-wrap"));

    expect(bloco).toContain("@liasouza");
    expect(bloco, "a foto de quem escreveu saiu do bloco do meio").not.toContain(
      "hub-forma-perfil",
    );
  });

  /**
   * **A barreira do clique, sem `href`.** Assim o cartão não pode ter link
   * nem botão próprio: quem o envolve é o `LinkDoTopico`, e âncora dentro de
   * âncora é HTML inválido — foi assim que ele passou meses abrindo só pelo
   * canto. É a forma que a página da comunidade usa.
   */
  it("sem href, o cartão não traz link nem botão por dentro", () => {
    const html = renderToStaticMarkup(comUltima);

    expect(html, "quem abre o tópico é o link em volta").not.toContain("<a ");
    expect(html).not.toContain("Contribuir");
  });

  /**
   * **Com `href`, ele vira link esticado** — a forma que o Início usa desde
   * 5 de dezembro de 2026, quando o × passou para dentro do cartão.
   *
   * O teste de profundidade de `<a>` não pega o erro aqui: um botão dentro
   * de uma âncora não é âncora aninhada. O que prova é a **âncora estar
   * vazia** e o × levar `relative` — sem ele o clique no × abre o tópico em
   * silêncio.
   */
  describe("com href, o link esticado", () => {
    const html = renderToStaticMarkup(
      <HotTopicCard
        href="/c/musica?t=primeira-festa"
        aoDispensar={<button type="button">x</button>}
        topic="Primeira festa"
        opening="Como foi?"
        people={2}
        answers={5}
      />,
    );

    it("a âncora é vazia: nada clicável mora dentro dela", () => {
      expect(/<a [^>]*><\/a>/.test(html), "a âncora do cartão tem conteúdo dentro").toBe(true);
    });

    it("o botão de dispensar existe, e fora da âncora", () => {
      expect(html).toContain("<button");
      expect(/<a [^>]*>[\s\S]*?<button[\s\S]*?<\/a>/.test(html)).toBe(false);
    });

    it("o controle leva relative, senão o link esticado pinta por cima", () => {
      const abreOBotao = html.indexOf("<button");
      const embrulho = html.slice(html.lastIndexOf("<span ", abreOBotao), abreOBotao);
      const classes = /class="([^"]*)"/.exec(embrulho)?.[1]?.split(" ") ?? [];

      expect(classes, "o botão de dispensar não está num elemento `relative`").toContain(
        "relative",
      );
    });
  });
});

/**
 * **Nada escrito abaixo de um botão, em lugar nenhum do Hub** (PO, 10 de
 * dezembro de 2026).
 *
 * Custava duas coisas. A visível: o botão virava uma coluna de duas linhas e
 * o irmão ao lado **esticava** para a altura dela, então o par
 * Cancelar/Publicar saía de tamanhos diferentes sem ninguém ter pedido. A
 * outra: uma frase de erro permanente embaixo de todo formulário vazio,
 * antes de a pessoa ter tentado qualquer coisa.
 *
 * O motivo foi para o `title`, que o leitor de tela anuncia e o mouse parado
 * revela. Esta varredura é sobre o `Button`, que é por onde todo botão do
 * Hub passa — o dia em que alguém devolver o `<span>` abaixo dele, ela
 * reprova.
 */
describe("o botão desativado diz o que falta sem ocupar a tela", () => {
  const html = renderToStaticMarkup(
    <Button disabled disabledHint="Escolha ao menos 3 comunidades.">
      Continuar
    </Button>,
  );

  it("o motivo está no title, e não no texto", () => {
    expect(html).toContain('title="Escolha ao menos 3 comunidades."');
    expect(html.replace(/<[^>]*>/g, "")).toBe("Continuar");
  });

  it("o botão é a raiz: não há embrulho que empilhe nada abaixo dele", () => {
    expect(html.startsWith("<button"), `o botão veio embrulhado: ${html.slice(0, 60)}`).toBe(true);
    expect(html.endsWith("</button>")).toBe(true);
  });

  it("desativado é vazado: não empresta a cor da ação a quem não age", () => {
    const classes = /class="([^"]*)"/.exec(html)?.[1]?.split(" ") ?? [];
    expect(classes).toContain("bg-transparent");
    expect(classes.filter((c) => c.startsWith("bg-"))).toEqual(["bg-transparent"]);
  });
});
