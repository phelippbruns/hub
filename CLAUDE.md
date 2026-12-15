# Hub

## Visão do produto

O Hub é uma rede social que transforma interesses em relações: começa pelo interesse compartilhado, não pela pessoa.
A cadeia que o produto sustenta é Interesse → Comunidade → Tópico → Resposta → Afinidade → Conversa → Relação.
Comunidade conecta, tópico provoca, resposta participa, cabine aproxima.
Não há curtidas nem feed infinito: o Início **é** um feed, cronológico, e termina em "Você está em dia".
O motivo para voltar é o ciclo — a cada 4 horas, o tópico com mais pessoas diferentes respondendo vira o destaque da comunidade.

Fonte completa: [docs/escopo.md](docs/escopo.md). Backlog e ordem das features: [docs/backlog.md](docs/backlog.md). O que falta: [docs/pendencias.md](docs/pendencias.md).

## Como todo pedido é entregue

Decidido pelo PO em 1º de novembro de 2026. Vale para feature, bug, adição e
correção — qualquer coisa que ele mande.

**Separe o pedido em blocos, e dê a cada bloco critério de aceite claro.** O
plano **termina com os critérios juntos**, para ele aprovar. Ele aprova os
critérios, não só o plano.

**O que agrupa um bloco**, nesta ordem de peso:

1. **A mesma jornada de quem usa** — dois ajustes que a pessoa encontra no
   mesmo caminho se verificam na mesma passada.
2. **Facilidade de implementar** — o barato sai primeiro, e o caro não fica
   refém dele.
3. **Os mesmos arquivos** — dois blocos no mesmo arquivo viram um, senão o
   segundo nasce em conflito.
4. **Código vizinho** — mesma camada, mesma regra, mesmo componente.

**Critério de aceite é falsificável e traz o como-conferir ao lado.** "A capa
fica bonita" não é critério. "Com o menu aberto, o último item cabe na
janela — jornada em 800 px" é.

A regra nasceu de um erro: eu escrevi uma causa em quatro lugares antes de
medi-la, e a medida a derrubou. **Critério de aceite é causa obrigada a se
expor** — escrever o critério força a dizer como se mede, que é o passo que
eu havia pulado. Está no `faustao.md`, seção 6.0.

**Leia [docs/faustao.md](docs/faustao.md) antes de dizer que algo está pronto**
— e **inteiro a cada três rodadas**, como o PO pediu, porque ele tem 1900
linhas e ler sempre é caro. A divisão é: aqui ficam as **regras**, que entram
em toda sessão; lá ficam os **erros**, com a história de cada um: o que
aconteceu, por que passou pelas verificações, como foi resolvido e se já
existe barreira automática. Quase todos passaram por alguma conferência que
parecia suficiente. Erro novo entra lá.

**E [docs/vacilos.md](docs/vacilos.md) antes de decidir ordem de feature, mudar uma RN ou cortar escopo.** É o Faustão do produto: erros de decisão, não de código. Erro técnico quebra e avisa; erro de produto funciona perfeitamente e cobra depois. Decisão nova que contraria uma antiga entra lá.

## Para quem você escreve

**Phelipp é pessoa de produto, não engenheiro.** Ele decide o que o Hub é; não decifra rastro de pilha.

- Lidere pela **decisão e pela consequência**: o que muda para quem usa, o que custa, o que trava se nada for feito.
- Detalhe técnico entra quando muda uma escolha dele — e vem explicado, não como jargão.
- Quando algo depender dele, dê **o passo exato**: onde clicar, o que colar, como saber que deu certo.
- Seja franco sobre o que quebrou e por quê. Ele quer saber dos erros; só não quer traduzi-los.

Isso muda a **comunicação**, não o rigor: teste, verificação no ambiente publicado e Faustão seguem iguais.

## Stack

| Camada         | Tecnologia                                           | Uso no Hub                                                                    |
| -------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- |
| Aplicação      | Next.js (App Router) com TypeScript estrito          | Telas, rotas, Server Components e Server Actions                              |
| Acesso a dados | Prisma                                               | Schema, migrations e consultas no servidor                                    |
| Banco          | Supabase Postgres                                    | Dados, funções de regra, Row Level Security e pg_cron para o ciclo de 4 horas |
| Login          | Supabase Auth com `@supabase/ssr`                    | Email e senha, Google, sessão em cookie seguro                                |
| Arquivos       | Supabase Storage                                     | Capas, fotos de perfil e imagens de respostas                                 |
| Tempo real     | Supabase Realtime                                    | Mensagens da Cabine                                                           |
| Validação      | Zod                                                  | Toda entrada de formulário e de Server Action                                 |
| GIFs           | API do GIPHY chamada pelo servidor                   | Chave nunca exposta ao navegador                                              |
| Notificações   | Web Push com service worker                          | Push na PWA instalada                                                         |
| Estilo         | Tailwind CSS mapeado para os tokens do design system | Nenhuma cor fora dos tokens                                                   |
| Testes         | Vitest para regras, Playwright para jornadas         | Cobrir regras de negócio e fluxos                                             |

O MVP é uma **web responsiva instalável (PWA)**. Apps de loja ficam para depois.

## Estrutura de pastas

```
app/                 rotas, layouts e rotas de metadata (manifest)
features/<nome>/     componentes, actions, regras e testes de cada feature
lib/env.ts           validação Zod das variáveis de ambiente
lib/data/            ÚNICA camada que fala com o Prisma e confere permissão
lib/data/viewer.ts   quem está pedindo: anônimo ou pessoa com sessão
lib/data/errors.ts   erros tipados, e a tradução do erro do banco em RN
lib/data/validation.ts  schemas Zod, inclusive o bloqueio de links (RN16)
lib/data/access.ts   conferências reaproveitadas: bloqueio, membro, comunidade em comum
lib/midia/           conferir imagem pelos bytes, tirar localização, guardar e assinar
lib/texto/           detecção de links (RN16), usada pela tela e pelo servidor
lib/supabase/        clientes @supabase/ssr (server, client, session)
lib/auth/            sessão, verificação de idade, geração do @ e destinos permitidos
design/tokens.ts     tokens GERADOS de docs/design-system/tokens.json
design/tokens.css    os mesmos tokens como tema do Tailwind
design/icons/        ícones em SVG, 2 px numa grade de 24
design/components/   componentes base
design/gallery.tsx   a galeria servida em /design
prisma/              schema e migrations
supabase/            config local, políticas RLS e funções SQL
e2e/                 jornadas no Playwright
docs/                escopo, backlog, design system e protótipo de telas
proxy.ts             Content-Security-Policy com nonce + refresh da sessão
next.config.ts       cabeçalhos de segurança estáticos
```

Uma feature não importa de outra. O que é compartilhado sobe para `design/` (visual) ou `lib/` (lógica).

## As 10 regras de segurança

Valem para toda feature, sem exceção.

1. **Autorização no servidor, sempre.** O Prisma conecta ao banco com permissão ampla e ignora o Row Level Security. Por isso toda leitura e escrita passa por uma camada única de acesso a dados (`lib/data/`) que confere quem está pedindo e se pode. Nenhum componente chama o Prisma direto.
2. **Row Level Security ligado mesmo assim.** Serve de segunda barreira e é obrigatório onde o navegador fala direto com o Supabase, como o Realtime da Cabine e o Storage.
3. **Segredos só no servidor.** Chave de serviço do Supabase, chave do GIPHY e URL do banco nunca em variáveis com prefixo `NEXT_PUBLIC_`. Variáveis de ambiente validadas com Zod na inicialização.
4. **Toda entrada validada com Zod** no servidor, inclusive limites de caracteres, tipos de arquivo e tamanhos, mesmo que a tela já valide.
5. **Server Actions protegidas**: cada uma confere a sessão e a permissão no início, e as regras com limite (tópico por dia, convites por dia) têm limitação de taxa.
6. **Cabeçalhos de segurança**: Content Security Policy, HSTS, X Frame Options e Referrer Policy configurados no next.config.
7. **Uploads seguros**: tipos permitidos, tamanho máximo, URLs assinadas com validade curta e remoção de metadados de localização das fotos.
8. **Sem HTML vindo do usuário**: texto de resposta, tópico e mensagem é sempre renderizado como texto.
9. **Dependências**: Dependabot e npm audit na CI; pull request não passa com vulnerabilidade alta.
10. **Dados mínimos em logs e eventos**: só ids internos, nunca email, nome ou conteúdo.

O `npm audit` bloqueante na CI olha as dependências de produção. A árvore completa roda em seguida, informativa: hoje o ESLint do Next puxa `braces` com um aviso alto e sem correção publicada. Quando um aviso tiver correção, resolva com `overrides` no `package.json`, como já é feito para `mysql2` e `deepmerge-ts`.

Onde cada uma está implementada hoje: 1 em `lib/data/` + regra de lint em `eslint.config.mjs`; 3 em `lib/env.ts`; 6 em `next.config.ts` (estáticos) e `proxy.ts` (CSP com nonce); 9 em `.github/workflows/ci.yml` e `.github/dependabot.yml`. As demais entram com as features que as exercem.

## Regras de código

**Nunca use cor ou tamanho fora dos tokens.** Nenhum hex, nenhum `px` solto, nenhuma classe arbitrária do Tailwind (`text-[#1E1A33]`, `p-[13px]`). Cor, tipografia, espaçamento e raio vêm de [design/tokens.ts](design/tokens.ts), gerado a partir de [docs/design-system/tokens.json](docs/design-system/tokens.json).

Duas defesas sustentam a regra. A primeira é estrutural: [design/tokens.css](design/tokens.css) zera as escalas padrão do Tailwind com `--color-*: initial`, então `bg-red-500` e `p-7` **não existem**. A segunda é [design/tokens.test.ts](design/tokens.test.ts), que falha se aparecer hex, `rgb()` ou valor arbitrário em px/rem no código.

Para mudar um valor, mude o JSON e rode `npm run tokens`. Nunca edite `design/tokens.ts` ou `design/tokens.css` à mão — a CI confere com `npm run tokens:check`.

As medidas de controle (ícone, marca, avatar, miniatura, interruptor, coluna de conteúdo) também são tokens, na seção `size` do JSON, e viram utilitário do Tailwind: `size-mark`, `h-toggleH`, `max-w-contentColumn`. Não existe pixel escrito à mão no código.

**Valor relativo passa, e é a saída quando a medida acompanha o texto.** `size-[1em]` e `size-[0.85em]` não inventam um degrau na escala — eles seguem o `font-size` do contexto, que já é token. É assim que o glifo do botão de entrar mede os 13 px da cápsula `text-label` sem escrever 13 em lugar nenhum. E a varredura lê o arquivo **inteiro, comentário incluído**: escrever a classe proibida para documentá-la reprova igual, e a mensagem do teste aponta o arquivo sem dizer que o achado está num comentário.

**O id de quem está pedindo vem da sessão, nunca do formulário.** `getViewer()` ([lib/auth/session.ts](lib/auth/session.ts)) é a única ponte entre o Supabase Auth e a camada de dados. Server Action que aceitasse um `profileId` do corpo da requisição deixaria qualquer pessoa agir como outra.

**Verificação de idade é plugável e nega por padrão** (RN29). `resolveAgeVerifier()` só devolve o verificador falso com `AGE_VERIFIER=fake`, e [lib/env.ts](lib/env.ts) derruba o build se essa variável aparecer com um Supabase que não é local. Sem provedor configurado, produção **recusa o cadastro** — liberar sem verificar seria descumprir a regra calado.

**Mensagem de erro de autenticação nunca diz se o email existe.** Senha errada e email desconhecido respondem igual; pedir código responde igual nos dois casos. Senão o formulário vira ferramenta de descobrir quem tem conta no Hub.

**Toda função de `lib/data/` recebe o `Viewer` como primeiro argumento.** É o que torna a conferência de permissão obrigatória por construção, em vez de depender de lembrar. A forma é sempre: valida com Zod → confere sessão, permissão e bloqueio → só então chama o Prisma.

```ts
export async function createAnswer(viewer: Viewer, input: unknown) {
  const me = requireProfileId(viewer);           // RN: exige sessão
  const data = createAnswerSchema.parse(input);  // regra de segurança 4
  await requireActiveMembership(me, communityId); // regras 1 e 5
  return prisma.answer.create({ ... });
}
```

**Regra que tem gatilho no banco também tem checagem no app** — mas por motivos diferentes. A checagem no app dá a mensagem boa; o gatilho é quem garante a regra quando duas requisições chegam ao mesmo tempo. Quando o gatilho dispara, `translateDatabaseError` converte o erro do Postgres na RN certa. Nunca remova um dos dois.

**Cite o código da RN em comentários e testes.** Toda regra de negócio implementada leva o código da regra no comentário, e o teste que a cobre leva o código no nome:

```ts
// RN07: cada pessoa cria no máximo 10 tópicos por dia em cada comunidade.
it("RN07: aceita o 10º tópico do dia e recusa o seguinte", async () => { … });
```

As regras RN01 a RN34 estão em [docs/escopo.md](docs/escopo.md).

**As rotas vêm do protótipo.** A barra de endereço de cada tela em [docs/telas.html](docs/telas.html) define a URL: `/c/<comunidade>/<topico>`, `/perfil`, e o perfil de outra pessoa **na raiz** (`/lia`). A `/u/<universo>` do protótipo foi apagada na F12.1, mas o `@u` **continua reservado**: endereço que já existiu nunca volta a ser livre.

**Toda comunidade vive no Hubverso.** O Universo saiu do produto na F12.1: nenhuma tela o mostra e ninguém escolhe um ao criar comunidade. A coluna `universe_id` **continua NOT NULL** — a comunidade tem um pai, ele é que é invisível e único. Quem cria comunidade sem passar Universo cai no Hubverso, procurado pelo slug em `lib/data/communities.ts`. Arrancar a coluna seria semanas de risco por nenhum ganho; se um dia os Universos voltarem, a estrutura está lá.

**`/c/...` abre sem conta, e vira convite.** Desde a F14 a comunidade e o tópico têm endereço público: quem abre sem sessão vê a capa, o nome, os membros, a intro e a pergunta — **nunca o texto das respostas** (RN16). O desfoque na tela é conteúdo de exemplo, não o texto real com um filtro: filtro é cortina, e o texto estaria no HTML.

Três peças sustentam isso, e a lista de rotas mora em **um lugar só** ([lib/auth/rotas-publicas.ts](lib/auth/rotas-publicas.ts)) porque duas divergiriam: o [proxy.ts](proxy.ts) deixa passar e **sobrescreve** o cabeçalho `x-hub-rota` (sobrescrever é o que impede alguém de forjá-lo e se passar por visitante numa tela de dentro); o [app/(app)/layout.tsx](app/layout.tsx) lê esse cabeçalho e desenha a casca de convite, sem barra de navegação; e o proxy também grava o cookie do convite, porque **gravar cookie durante a renderização não é permitido no App Router** — a página tentou e devolveu erro de servidor.

**Notificação respeita o interruptor na hora de criar, nunca na de ler.** `avisar()` em [lib/data/notificacoes.ts](lib/data/notificacoes.ts) é a única porta: ela confere a preferência da pessoa (RN34) e nunca avisa alguém do que a própria pessoa fez. Gravar aviso que alguém desligou e filtrar depois seria guardar o que ninguém pediu — e bastaria uma consulta esquecer o filtro para ele aparecer. O `payload` guarda **só ids** (regra de segurança 10); os nomes são resolvidos na hora de desenhar, o que também os mantém atuais.

**Rota nova de primeiro nível exige @ reservado.** Como o perfil mora na raiz, quem registrasse `@inicio` ficaria inalcançável para sempre — o Next casa rota estática antes de dinâmica e nada avisaria. A lista está em [lib/data/validation.ts](lib/data/validation.ts) e [lib/data/rotas.test.ts](lib/data/rotas.test.ts) varre `app/` e falha se faltar alguma.

**E rota nova irmã do tópico exige slug reservado.** A mesma armadilha um
nível abaixo: `/c/<slug>/novo` e `/c/<slug>/moderar` são estáticas, irmãs de
`/c/<slug>/[topico]`, então um tópico com esse endereço ficava inalcançável.
Quem resolve é o gatilho `topics_set_slug`, que trata endereço reservado como
colisão e numera — o nome "Novo" continua valendo e o endereço vira `novo-2`.
A lista está em `SLUGS_DE_TOPICO_RESERVADOS`
([lib/data/validation.ts](lib/data/validation.ts)) e na função
`hub_slugs_de_topico_reservados()` do banco; [lib/data/rotas-de-topico.test.ts](lib/data/rotas-de-topico.test.ts)
varre `app/(app)/c/[comunidade]/` e falha se as duas listas e as rotas
discordarem.

**As abas da comunidade vão na URL como `?aba=`, nunca como segmento.** É
consequência direta do de cima: cada aba virada em rota multiplicaria a
armadilha. A leitura da aba mora em `features/comunidades/shared.ts`, **sem**
`"use client"` — exportá-la de `abas.tsx`, que é cliente, derrubou a página
inteira com 500, e nem o `typecheck` nem o `lint` viram. O `"use client"`
contamina o arquivo todo, não só o componente.

**Jornada verde pode ser servidor velho.** `playwright.config.ts` traz
`reuseExistingServer: !process.env.CI`: fora da CI, um `npm run start`
deixado de pé por uma execução anterior é reaproveitado **sem rebuild** — e
a rodada testa a tela de antes da mudança, toda verde. Antes de confiar numa
rodada local, confira que nada escuta a porta (`lsof -ti:3000`). Aconteceu, e
está no Faustão.

**Jornada nunca escreve o valor de um token.** Ela importa de
[design/tokens.ts](design/tokens.ts), como `e2e/autenticacao.spec.ts` já
importa `MINIMUM_AGE`. O fundo da página em cada tema sai de `fundoDaPagina()`
([e2e/apoio-tela.ts](e2e/apoio-tela.ts)). O valor copiado é uma segunda fonte
da mesma verdade: `"rgb(14, 12, 24)"` escrito à mão derrubou **seis jornadas**
quando o tema escuro subiu um degrau, duas delas as varreduras de contraste do
escuro — que param na conferência de entrada e, naquela rodada, **não mediram
contraste nenhum**. Varredura que reprova na entrada diz "reprovou", nunca
"não mediu".

**As jornadas rodam em série.** Elas compartilham um banco, um servidor Next e um Supabase com limite de autenticação de verdade; em paralelo falham por 429 ou tempo esgotado, nunca pelo que queriam verificar. `playwright.config.ts` fixa `workers: 1`.

**O ciclo roda no banco, a cada 4 horas, conferido de hora em hora.** A RN09
mudou em 3 de dezembro de 2026: eram 24 horas, viradas às 00h, e agora são seis
janelas por dia, nas horas cheias do fuso do ciclo. `hub_ciclo_pendente()` é
chamada pelo `pg_cron` a cada hora e não faz nada quando a janela atual já foi
eleita. De hora em hora, e não de 4 em 4, por dois motivos: o `pg_cron` agenda
no fuso do servidor (UTC) enquanto o fuso do ciclo é configuração
(`hub_cycle_timezone()`), e uma execução perdida não pode custar **quatro horas
sem destaque**. Janela que já fechou não se recupera, de propósito: o destaque
dela não é exibido em lugar nenhum. `hub_virar_ciclo(inicio)` é idempotente, e
`npm run ciclo:rodar` a chama à mão.

**E são dois relógios, que não podem se confundir.** `hub_ciclo_atual()` é a
**janela** da eleição; `hub_cycle_date()` é o **dia**, e é o dia que sustenta
`topics.cycle_date` (RN07, 10 tópicos por pessoa por dia em cada comunidade),
`cabin_invites.cycle_date` (RN21, 10 convites por dia) e o aviso diário dos
tópicos seguidos (RN34). Trocar a segunda pela primeira transformaria os dois
limites em **60 por dia** sem derrubar nenhum teste, porque os testes de limite
afirmam "o décimo primeiro é recusado" e isso continuaria verdade dentro de cada
janela. Quem guarda isso é o teste "num dia há 6 janelas de ciclo e 1 dia de
limite", em [lib/data/ciclo.db.test.ts](lib/data/ciclo.db.test.ts).

**O Início é um feed cronológico, e o que o separa de uma rede de
performance são quatro travas.** Ele mostra um item por objeto — tópico,
encontro ou post de blog — em ordem de última atividade, com seis fontes
(RN19). As travas são teto de **40 itens**, janela de no máximo **30 dias**,
**nenhuma paginação** e **nenhuma recomendação antes do fim**. Cada uma tem
jornada; se qualquer uma cair, o Princípio 3 vira decoração. A virada que
trouxe post de blog para cá reescreveu os Princípios 1 e 4, e está no
`vacilos.md`.

**Três coisas do feed erram caladas.** A ordem é cronológica e nada mais —
quem escolhe os três tópicos de uma comunidade seguida é a gente na janela,
mas quem os posiciona é o tempo, e confundir as duas coisas passa no teste
errado. O **destaque é fonte da consulta**, não cartão colado na consulta: ele
sai de `feedDoInicio` como item qualquer, na ordem do tempo, e é isso que faz a
marca de lido (RN42) e os filtros valerem para ele sem nenhuma regra escrita de
novo — e ele **não** filtra a conversa de encontro, ao contrário das outras
três fontes de tópico. E o **cartão comum não mostra a abertura** do tópico; só
o cartão escuro do destaque mostra, porque no comum quem ocupa esse lugar é o
fragmento da última contribuição.

**Mas na tela o destaque fica no topo**, desde 5 de dezembro de 2026, e quem o
fixa é `features/inicio/feed.tsx` — nunca a consulta. Era na posição
cronológica por dois dias, e a volta é decisão do PO, registrada no
`vacilos.md`: a página da comunidade sempre pôs o Hot Topic acima da lista, e
as duas telas discordavam. Duas coisas erram caladas aqui: o corte do divisor
"Mais cedo nesta semana" é contado **sobre a lista sem o destaque**, senão ele
aparece um item fora de lugar sem nada quebrar; e o × do destaque mora **dentro
do cartão**, o que obriga o link esticado — `HotTopicCard` só desenha âncora
própria quando recebe `href`, e sem ele continua sendo a forma que a comunidade
usa, envolvida pelo `LinkDoTopico`.

**As Recomendações do Hub são uma segunda lista na mesma tela, e isso custou
quinze jornadas.** Desde 15 de dezembro de 2026 elas têm menu próprio
(`?rec=`), frase, destaque da rede, tópicos e encontros globais, além da
lista de comunidades que já existia. Três consequências que não se veem no
código:

- **o feed é uma região nomeada** (`<section aria-label="Feed do Início">`),
  porque as duas listas desenham o **mesmo** `CartaoDoFeed`: um
  `page.locator("article")` passou a casar as duas, e quinze jornadas
  reprovaram de uma vez procurando um cartão e achando sete. O recorte é o
  conserto; `.first()` não é, porque passaria medindo a vitrine com o feed
  vazio;
- **os dois menus repetem os rótulos** Tudo, Tópicos e Eventos, e o que os
  separa é o `aria-label` do grupo. Eles vivem na mesma busca, em parâmetros
  diferentes (`filtro` e `rec`) — num parâmetro só, escolher embaixo apagaria
  a escolha de cima, calado;
- **a vitrine inteira pula as suas comunidades** — o destaque da rede sempre,
  e os tópicos e encontros em alta pelo parâmetro `foraDasMinhas`, que **só o
  Início passa**. O feed logo acima já traz o que se mexe nas suas
  comunidades, e sem o recorte o mesmo cartão aparecia duas vezes na mesma
  rolagem. **Quem achou isso foi o retrato de referência, não um teste**:
  duplicação não quebra nada. O Explorar continua sem o recorte, porque lá
  esconder a conversa mais viva porque você é membro seria esconder o melhor.

**A cor do cartão do feed diz a posição, não o tipo.** `cartaoUm` e
`cartaoDois` alternam, por pedido do PO em 15 de dezembro de 2026; eram três
tons, um por tipo. A troca não perde informação porque o tipo sempre esteve
na **pastilha do ícone** — o registro de 3 de dezembro já media os três
degraus a 1,14 → 1,11 → 1,09 contra a página no claro. A alternância é
contada **sobre a lista desenhada**: o destaque sai da fila e vai para o
topo, e um índice contado sobre a lista crua daria dois cartões iguais
colados sem nada quebrar.

**O mouse em cima clareia o fundo, e isso vale para todo item.** Cartão do
feed, cartão de tópico, linha de post, linha de comunidade, linha de grupo e
linha de Cabine usam `hover:bg-realce` — e o cartão de destaque, que tem fundo
próprio, usa `hover:bg-destaqueRealce`. **Controle é outra coisa**: botão, aba,
pílula e interruptor mantêm o hover deles, porque o item diz "eu abro" e o
controle diz "eu faço". Até 5 de dezembro de 2026 conviviam dois sinais — anel
lavanda nos cartões, fundo nas linhas —, e as Recomendações do Início mostravam
os dois na mesma rolagem. `realce` é token próprio e **não** é `lavenderSoft`:
aquele é o fundo da pastilha do tipo, e no escuro ele valia #2A2545 contra um
cartão de post de #2C2844 — 1,03:1, hover que nunca existiu ali.

**Participar e seguir são duas linhas, e sair apaga as duas.** Decisão do PO
em 4 de dezembro de 2026. `memberships` e `follows` são tabelas diferentes, e
até aqui sair apagava só a primeira — na tela da comunidade isso não mudava
nada, e a conta chegava no **Início**: o feed traz até 3 tópicos por janela de
cada comunidade **seguida**, e o seguir sobrevivente continuava gastando essa
cota com uma comunidade de que a pessoa saiu, sem lugar onde desligar. Quem
apaga é `leaveCommunity` ([lib/data/communities.ts](lib/data/communities.ts)) e
`removerMembro` ([lib/data/moderacao.ts](lib/data/moderacao.ts)), **na mesma
transação** da saída — e a segunda pesa mais, porque quem foi banido
continuaria recebendo os tópicos de onde foi expulso.

**Produção nasce sem conteúdo, e isso parece defeito do feed.** O Início é
cronológico e só mostra o que as pessoas que você segue fizeram, então num Hub
sem tópico nenhum ele mostra "Semana quieta nas suas comunidades" — a tela
certa, sem nada para mostrar. `npm run conteudo:inicial` cria as comunidades;
`npm run conteudo:demo -- --para <@>` cria **uma conta de teste** que escreve
nas comunidades que esse `@` já participa ou segue, e passa a se seguir com
ele. A conta não entra no Hub (`encrypted_password` vazio) e é marcada por um
email em `@demo.hub`, invisível em tela — é por ele que `--remover` acha tudo
de volta. Rodar de novo não duplica: ele apaga o que criou antes.

Dois detalhes do comando custaram tempo e valem como regra. O ajudante
`scripts/conexao.mts` é importado **só no caminho remoto**: ele abre a leitura
do teclado assim que o arquivo é lido, e fora de um terminal fica esperando
uma entrada que nunca termina — o comando local pendura para sempre, sem erro
nenhum. E a eleição do ciclo roda **fora** da transação e só sobre a janela que
acabou de fechar: eleger a atual congelaria o destaque das próximas 4 horas a
partir de uma janela pela metade, e `hub_virar_ciclo` é idempotente, então o
`pg_cron` não corrigiria depois.

**O Início é uma fila que se consome (RN42), e a marca é gravada no destino.**
O cartão sai do feed quando a página do tópico, do encontro ou do post
**carrega** — nunca no clique, porque clique que não chega a lugar nenhum não
pode fazer o item sumir. São três pontos de gravação, e o do encontro usa o id
do **evento**, não o da conversa dele.

A comparação que decide se o item volta é com a **última atividade de outras
pessoas**, nunca com a ocorrência do item: essa inclui a contribuição da
própria pessoa, e aí responder num tópico recém-lido o traria de volta — o
contrário do que foi decidido. Post nunca volta, e encontro sai de vez quando
a hora passa.

**E o × do cartão obrigou o link esticado.** O cartão era um `<Link>`
envolvendo tudo; com um `<button>` dentro, isso é âncora com botão, que o
navegador desfaz do jeito dele. Hoje a âncora é `absolute inset-0`, **irmã**
dos controles, e cada controle leva `relative` — sem ele o clique no × abre o
item **em silêncio**. O teste de profundidade de `<a>` não pega isso; o que
pega é a asserção de que **a âncora é vazia**, em
[design/components/components.test.tsx](design/components/components.test.tsx).

**A marca de visita controla o divisor, nunca o conteúdo.**
`profiles.inicio_visto_em` posiciona a linha "Mais cedo nesta semana" e **não**
decide o que a tela busca: a rota é dinâmica e consulta o banco a cada
carregamento. Ela é lida **antes** de ser escrita, pela mesma razão do modal
do tópico — gravar primeiro devolve "agora" na leitura seguinte, e o divisor
nunca aparece.

**O aviso do destaque é um por dia por pessoa.** Com seis eleições diárias, um
aviso por vitória mandaria até seis mensagens pelo mesmo tópico para a mesma
pessoa. O teto mora na própria eleição, em SQL, e tem duas partes: o `NOT
EXISTS` por dia e o `DISTINCT ON (author_id)` — sem o segundo, vencer em duas
comunidades na mesma janela daria dois avisos, porque o comando não vê o que
ele próprio está inserindo.

**Quem se segue conversa sem convite, e só existe uma conversa por par.**
A RN20 tem duas formas desde a rodada de acabamento: a Cabine começa quando
o convidado aceita **ou** na hora, quando as duas pessoas já se seguem
(`seSeguemMutuamente` em [lib/data/access.ts](lib/data/access.ts)). Bloqueio
(RN26) e "ninguém pode me convidar" (RN23) continuam vencendo o laço mútuo —
quem fechou a porta fechou para todos.

A unicidade é do banco: `cabins.pair_key` guarda os dois ids em ordem, com
índice único **enquanto a Cabine está aberta**. Conversa que vira grupo tem
a chave zerada no mesmo instante — senão o par ficaria trancado para sempre
— e grupo que encolhe para duas pessoas continua sem chave, porque é outra
conversa, com história própria. `cabin_invites` tem a trava irmã: um convite
pendente por pessoa.

**Marcar é `@` para pessoa, `#` para comunidade e `*` para tópico.** Um
analisador só, [lib/texto/marcacoes.ts](lib/texto/marcacoes.ts), e a mesma
promessa nos três: **o que não existe continua texto**, nunca link quebrado.
O `*` resolve **dentro da comunidade onde o texto está** — endereço de tópico
é único por comunidade, não no Hub inteiro. E só o `@` notifica: referência
não é convocação.

**O navegador alcança uma tabela só, e é de leitura.** `anon` não tem
privilégio em tabela nenhuma; `authenticated` tem `SELECT` em `messages` e
mais nada (migration `20261124120000`). O Supabase concede **tudo** por
padrão, e a chave publicável viaja dentro de todo navegador — restava o RLS
como única barreira, e ele é por **linha, nunca por coluna**. Foi assim que
a `profiles_read`, escrita para cumprir a RN17 ("nome, @ e foto são
públicos"), liberou as 27 colunas: `birth_date`,
`age_verification_status`, `invite_policy`, os `notify_*`. Medido em 24 de
novembro de 2026 com a chave publicável e mais nada.

O padrão para **tabelas futuras** também foi revogado, senão a próxima
migration entrega a tabela nova aberta e ninguém é avisado.
[lib/data/privilegios.db.test.ts](lib/data/privilegios.db.test.ts) confere o
estado real e reprova quem reabrir.

**As políticas de RLS continuam todas**, e continuam **medidas**: `asViewer`
([lib/data/testing/db.ts](lib/data/testing/db.ts)) devolve os privilégios
dentro de uma transação e desfaz no `ROLLBACK`. Sem isso a consulta pararia
antes da política, e os treze testes de RLS morreriam com "permission
denied" sem exercitar o que foram escritos para provar. Duas barreiras só
valem quando as duas são conferidas.

**A Cabine é a única tela em que o navegador fala direto com o Supabase.** A conversa assina a tabela `messages` pelo Realtime, com a chave anônima, e **quem autoriza é o RLS** — não a camada de dados. É por isso que `messages_read_member` existe desde a F02: ali ela não é segunda barreira, é a única. Enviar continua sendo Server Action, para a mensagem passar pela validação, pelo bloqueio de links e pela limpeza da imagem antes de existir.

Cinco coisas precisam estar de pé ao mesmo tempo, e a falta de qualquer uma dá o mesmo sintoma — "a mensagem não chega", sem erro nenhum:

1. a tabela publicada em `supabase_realtime` com `REPLICA IDENTITY FULL` (migration da F13);
2. **o serviço de Realtime tendo subido depois dessa publicação.** Ele monta a replicação ao iniciar e não revê a publicação sozinho. Num banco que já estava de pé — a CI, ou sua máquina com o Supabase aberto antes da migration — é preciso reiniciá-lo. As jornadas fazem isso sozinhas em [e2e/global-setup.ts](e2e/global-setup.ts); à mão é `docker restart supabase_realtime_<projeto>`;
3. a CSP liberando o `wss` da origem configurada ([proxy.ts](proxy.ts));
4. a sessão carregada **antes** de assinar o canal, senão ele conecta como anônimo e o RLS barra, corretamente;
5. **o papel `authenticated` conseguindo ler as tabelas que a política consulta**, e não só `messages`. `messages_read_member` chama `hub_is_cabin_member()`, que lê `cabin_members` **como quem perguntou** — a função é `LANGUAGE sql STABLE`, não `SECURITY DEFINER`. Sem esse privilégio a política falha por dentro e o Postgres recusa a consulta inteira; `messages` segue alcançável e a mensagem não chega. É por isso que a migration `20261124120000` concede as **duas**, e que `lib/data/privilegios.db.test.ts` mede o privilégio **suficiente** além do mínimo, numa conexão que não devolve nada (`comoNavegador`), porque `asViewer` concede tudo e esconderia a falta.

E a assinatura não reenvia o que passou: ao chegar em `SUBSCRIBED`, a tela busca de novo o que o servidor tem, senão a mensagem enviada entre abrir e assinar some até alguém recarregar.

**A assinatura entrega colunas, não a mensagem que a tela desenha.** Ela não
passa pelo Prisma nem pela camada de dados: chega `id`, `text`, `author_id`,
`media_kind` — e nada mais. Tudo que a tela mostra e **não é coluna** tem de
ser resolvido no cliente, de propósito:

- **o nome e a foto de quem enviou** vêm da lista de participantes, que a
  página já carregou para o cabeçalho (`quemEnviou` em
  [features/cabines/conversa.tsx](features/cabines/conversa.tsx)). Até 23 de
  novembro de 2026 isso ficava `null`, e **toda mensagem que chegava ao vivo
  aparecia como "Pessoa que saiu do Hub"**;
- **o endereço da imagem** não dá para resolver no cliente — `media_url` é o
  caminho no depósito, e assinar exigiria abrir o depósito. Essa espera o
  servidor, e é a exceção consciente.

Autor que não está na lista — alguém acrescentado ao grupo depois de a tela
abrir — **não vira nome escolhido**: a tela pede `router.refresh()` e o
servidor resolve.

**E defeito assim não se vê pelo estado final: ele se cura.** A busca ao
assinar traz tudo resolvido, então o erro dura o que a rede demorar — um
piscar na máquina de quem desenvolve, um nome parado na tela com o servidor
em São Paulo. A jornada **segura a revalidação** (`page.route` sobre os
pedidos `_rsc`) antes de mandar a mensagem, para a única fonte possível do
nome ser a assinatura. Contar o piscar, sem segurar nada, passa ou reprova
por sorte de temporização — foi tentado, e está no `faustao.md`.

**A imagem é reduzida ao tamanho em que o Hub a desenha, e só isso é
guardado.** Até 8 de novembro de 2026 a foto ia para o depósito como veio,
até 4 MB, e o arquivo inteiro era baixado para pintar um avatar de 30 px —
uma lista de 50 membros podia custar 200 MB. `reduzirImagem`
([lib/midia/reduzir.ts](lib/midia/reduzir.ts)) corta pelo maior lado, por
pasta: capa 2000 px, contribuição 1600, perfil 512. Tudo sai **WebP**.

A ordem é lei: **conferir o tipo pelos bytes e tirar os metadados vem
antes de reduzir.** Invertida, o conferidor olharia o WebP que o `sharp`
acabou de gerar — que sempre passa — e a lista de tipos aceitos sumiria em
silêncio, com o `sharp` abrindo SVG e TIFF numa boa.

E **`guardarImagem` devolve as medidas**, não só o caminho: a imagem
guardada não é a que chegou, então medir os bytes enviados e gravar aquilo
no banco reservaria espaço para um arquivo que não existe mais.

**Assinar endereço é ida à rede, e vai em lote.** Uma lista de 20 membros
fazia 20 pedidos ao depósito. `enderecosDeMidia` usa `createSignedUrls` e
faz um só — casando **pelo caminho**, nunca pela posição, porque a ordem da
resposta não é promessa de ninguém e trocaria a foto de uma pessoa pela de
outra.

**O depósito de imagens é privado, e só o servidor fala com ele.** Nada nele é alcançável por endereço direto: a tela recebe uma URL assinada de validade curta, gerada na hora de desenhar. Não existe política de acesso para `authenticated` no Storage, e isso é **proposital** — é o que garante que nenhuma imagem entra sem passar pela conferência de tipo pelos bytes e pela remoção dos metadados de localização ([lib/midia/imagem.ts](lib/midia/imagem.ts)). Acrescentar uma política ali abriria um caminho que contorna a limpeza.

**Componente de cliente não importa `lib/data/`.** Mesmo indiretamente: um reexport inocente arrasta o Prisma e o `pg` para o pacote do navegador, e o build quebra com _"Can't resolve 'dns'"_, que não diz nada sobre a causa. Constantes que a tela e a camada de dados compartilham moram em `features/<nome>/shared.ts`.

**O Hub inteiro está retratado em `design/paginas-de-referencia/`** — 40
estados de tela em PNG, 6 em HTML que abre do disco, e um mapa que liga cada
tela ao `page.tsx` que a desenha e cada componente às telas em que aparece.
É o ponto de partida para mexer no design, e `npm run referencia` o regera.
Ele **apaga o banco local**, porque roda o seed.

**A tela /design mostra o sistema inteiro.** Antes de criar um componente, olhe [design/components/](design/components/) e a galeria em `/design`. Componente novo entra na galeria junto.

**Toda rota renderiza por requisição.** [app/layout.tsx](app/layout.tsx) marca `export const dynamic = "force-dynamic"` para o app inteiro. Motivo: a CSP exige nonce nos scripts, e o Next só injeta o nonce fora do prerender estático — numa rota estática o navegador bloqueia todos os scripts, sem erro no build e sem teste vermelho. Como quase tudo no Hub é por usuário, o prerender valeria para pouca coisa. Vale só para o HTML: JavaScript, CSS, fontes e imagens continuam no cache da borda.

Não remova essa linha, e não marque rota como estática. O teste `todo script de <rota> leva nonce` ([e2e/design-system.spec.ts](e2e/design-system.spec.ts)) guarda isso — acrescente cada rota nova à lista dele.

**Rota que consulta o banco leva `loading.tsx` — menos a que pode dar 404.** Consequência direta do de cima: se toda navegação espera o servidor, sem `loading.tsx` o Next não tem o que desenhar na espera — a tela anterior fica parada, sem sinal nenhum, até a nova chegar inteira. Dois segundos sem resposta parecem dez, e foi assim que o Hub ganhou fama de lento sem ser. Use `<PaginaCarregando>` dentro de uma `<ContentColumn>`, como fazem as sete rotas que já têm. Formulário e tela de espaço reservado não precisam.

**A exceção é obrigatória:** `loading.tsx` abre um limite de Suspense, e o Next começa a transmitir a resposta **antes** de a página rodar. Numa rota que chama `notFound()` o cabeçalho já foi enviado como 200, e o 404 vira 200 com a tela de não encontrado no meio do fluxo — endereço que não existe passa a dizer que existe. Por isso `/c/<comunidade>`, `/c/<comunidade>/<topico>` e `/<handle>` **não têm** `loading.tsx`. Elas dão o sinal de outro jeito, e é o padrão a seguir em qualquer rota que possa dar 404: a conferência de existência roda na página, antes de tudo, e só os pedaços lentos ficam em `<Suspense>` com `<PaginaCarregando>`. Veja `app/(app)/c/[comunidade]/page.tsx`.

**Só layout de computador até a F21.** Da F00 à F20, implemente apenas o layout acima de 768 px, seguindo a versão web de cada tela em [docs/telas.html](docs/telas.html). Não crie estilos de celular nem breakpoints.

**A exceção é uma, e é cercada por varredura.**
[design/components/janela.tsx](design/components/janela.tsx) tem `sm:`, por
autorização do PO em 11 de dezembro de 2026: abaixo de 640 px a janela vira
folha, encostada no rodapé e nas duas bordas. O degrau é `sm:` porque entre
640 e 768 px o Hub ainda não é suportado — a faixa é de ninguém, então a
exceção não inventa breakpoint novo. (A escala de breakpoints do Tailwind
**não** é zerada por `design/tokens.css`, que zera `--color-*`, `--text-*`,
`--spacing-*`, `--radius-*` e `--font-*`.)

[design/breakpoints.test.ts](design/breakpoints.test.ts) reprova variante
responsiva em qualquer outro arquivo de `app/`, `features/` ou `design/` — e
ele casa a variante **pelos caracteres ao redor**, porque `sm:` e `md:` já
existem como chaves de objeto em `avatar.tsx`, `button.tsx` e
`level-mark.tsx`, que são tamanhos de componente e não breakpoints.

## Comandos

### App

**Rodar a suíte inteira de jornadas é exceção, não rotina.** Decidido
pelo PO em 5 de novembro de 2026, depois de uma rodada em que eu rodei
os 22 minutos localmente **e** a CI rodou tudo de novo, quatro vezes.

Durante o trabalho, só as specs do que foi tocado — e quem decide quais
é um **`grep` pelos consumidores do que mudou**, nunca um palpite. Mexeu
no `Compartilhar`? `grep -rn Compartilhar features app` acha
`cabines.spec.ts` e `comunidades.spec.ts` em dois segundos, e foram
exatamente as duas que quebraram.

**A CI é a rede de segurança, não a segunda conferência.** Ela roda
tudo. Uma CI vermelha com um commit de conserto custa minutos; a suíte
local antes de cada PR custa 22, e a CI roda de novo mesmo assim.

**E ela são três jobs, não um.** Medido em 10 de dezembro de 2026: as
jornadas eram **25 dos 29 minutos** de uma rodada, e todo o resto — lint,
tipos, unidade, auditoria — esperava atrás delas, então um erro de tipo
levava meia hora para aparecer. Hoje `rapido` devolve o primeiro vermelho em
cerca de um minuto, `banco` roda ao lado, e `jornadas` é uma matriz de
**quatro máquinas** com `--shard`.

**`workers: 1` continua valendo, e isso não é contradição.** As jornadas
compartilham banco, servidor e Supabase, e em paralelo falhavam por limite
de autenticação — mas o que duas **máquinas** compartilham é nada: cada uma
sobe o próprio Supabase, aplica as migrations e semeia o próprio banco. A
divisão do `--shard` é **por arquivo**, nunca no meio de um, então um
`describe` que passa estado entre os testes dele continua inteiro.

E o comando do Supabase passou a aparecer **duas vezes** no `ci.yml`.
[lib/ambiente/supabase-local.test.ts](lib/ambiente/supabase-local.test.ts)
compara **todas** as ocorrências, e não só a primeira: lendo uma só, a outra
divergiria à vontade e um job testaria um Hub que o outro não testa.

**A exceção é mudança transversal, e tem critério.** Rode tudo quando o
que mudou é: um **endereço**, um **token**, um **componente do design
system usado em mais de três features**, ou uma **regra da camada de
dados**. Nesses casos o `grep` não alcança — ele acha quem chama, não
quem depende do comportamento.

Os 696 testes de unidade levam 3 segundos e rodam sempre, em todo caso:
`npm run verificar` os inclui.

**Antes de qualquer `push`, rode `npm run verificar`.** Ele roda na ordem
que não tem como mentir: `format` → `tokens:check` → `typecheck` → `lint`
→ `test`. **Formatar depois de testar invalida o teste** — o plugin do
Tailwind no Prettier reordena as classes do `className`, e um snapshot
gravado antes da formatação deixa de bater. Aconteceu duas vezes, está no
Faustão.

```bash
npm run verificar    # formata e então mede: a ordem certa, antes do push
npm run dev          # desenvolvimento em http://localhost:3000
npm run build        # build de produção (falha se faltar variável de ambiente)
npm run start        # servir o build
npm run lint         # ESLint, com as regras de segurança
npm run format       # Prettier
npm run typecheck    # tsc --noEmit
```

### Testes

```bash
npm run tokens       # regerar design/tokens.ts e tokens.css do JSON
npm run test         # Vitest: regras, contraste, snapshots (sem banco)
npm run test:db      # regras no banco e RLS (exige `npm run supabase:start`)
npm run test:e2e     # jornadas; a recuperação de senha lê o email no Mailpit
                     # (http://localhost:54324), então exige o Supabase local
npm run test:watch   # Vitest em modo contínuo
npm run test:e2e     # Playwright: jornadas (sobe o build sozinho)
```

### Banco

```bash
npm run supabase:start   # Supabase local (exige o OrbStack rodando)
npm run supabase:stop    # desligue ao terminar: ele não precisa ficar de pé
npm run db:generate      # gerar o cliente Prisma
npm run db:migrate       # aplicar migrations em desenvolvimento
npm run db:deploy        # aplicar migrations no banco local
npm run db:deploy:remoto # aplicar migrations num banco remoto, pedindo a
                         # conexão e a senha (que não aparece na tela nem
                         # entra no histórico do terminal)
npm run db:seed          # popular com os dados do protótipo (só banco local)
npm run db:studio        # inspecionar os dados
```

**O motor de contêiner é o OrbStack, não o Docker Desktop.** Trocado em 25 de
novembro de 2026, depois de o Docker Desktop travar duas vezes no mesmo dia
devolvendo erro 500 em vez de responder. Numa máquina de 8 GB ele era caro
demais: segurava **29 GB de disco** e uma máquina virtual de tamanho fixo,
enquanto o Hub ainda precisa de um build de produção e de um Chromium ao
mesmo tempo.

O `docker` continua sendo o mesmo comando, e **não é preciso variável nenhuma**
— nem `DOCKER_HOST`. Se ele parar de responder, a pergunta certa é `docker
context ls`: o Docker Desktop deixava `currentContext` fixo em `desktop-linux`,
e com isso o cliente procura um socket que já não existe.

**O OrbStack precisa estar rodando.** Medido: com ele encerrado, `docker info`
não responde nem depois de 30 segundos — ele não sobe sob demanda. `docker
info` continua sendo a conferência certa antes de começar qualquer trabalho que
precise de banco.

**E o Supabase local sobe só o que o Hub usa.** `supabase:start` exclui
`imgproxy`, `studio`, `edge-runtime`, `logflare`, `vector`, `supavisor` e
`postgres-meta` — a mesma lista da CI. São **7 contêineres**, que juntos pedem
cerca de **410 MB** (medido em 25 de novembro). Nenhum teste depende dos
excluídos: os 566 de banco e as jornadas passam assim.

**A igualdade das duas listas deixou de depender de disciplina.**
[lib/ambiente/supabase-local.test.ts](lib/ambiente/supabase-local.test.ts)
reprova se a lista do `package.json` e a do `.github/workflows/ci.yml`
divergirem — e reprova também se alguém escrever um nome que o CLI não
conhece. Essa segunda parte existe por um motivo concreto: **o CLI não falha
com nome inválido**, só imprime um aviso e sobe o serviço assim mesmo. Quem
escrevesse `-x rest` para cortar o PostgREST (o contêiner se chama
`supabase_rest_…`, mas a chave é `postgrest`) teria uma rodada inteira dizendo
"funcionou" com o serviço de pé.

Para abrir o Studio do Supabase quando quiser olhar os dados pela web,
`npm run supabase:start:tudo` sobe o conjunto completo. Para o dia a dia,
`npm run db:studio` (Prisma Studio) resolve sem contêiner nenhum.

**E desligue ao terminar.** `npm run supabase:stop` devolve a memória
inteira; subir de novo leva cerca de um minuto, e o banco é preservado.

### Migrations são escritas à mão

`prisma migrate dev` **não funciona neste projeto**: ele introspecta o banco e
esbarra na chave estrangeira de `profiles` para `auth.users`, que é schema do
Supabase e não do Prisma (erro P4002). Banco de sombra não resolve, porque a
leitura que falha é a do banco de desenvolvimento.

Para mudar o schema: edite `prisma/schema.prisma`, escreva o SQL em
`prisma/migrations/<data>_<nome>/migration.sql` e rode `npm run db:deploy`
seguido de `npm run db:generate`. É o mesmo caminho das funções, gatilhos e
políticas desde a F02.

### Idade mínima

**16 anos**, decidida pelo PO em 24 de novembro de 2026 e fixada em
`MINIMUM_AGE` ([lib/idade.ts](lib/idade.ts)) — que é o número que a RN29 e o
escopo sempre disseram. O código dizia **18** desde outubro, e os dois
discordaram por mais de um mês.

**O número mora num arquivo sem import nenhum**, e não no verificador, porque
três telas o mostram e duas são componentes de cliente — o verificador lê
`process.env` e é código de servidor. A frase das telas é `AVISO_DE_IDADE`, do
mesmo arquivo: estava escrita à mão em três lugares, e foi assim que a
divergência durou. [lib/idade.test.ts](lib/idade.test.ts) varre `app/`,
`features/`, `design/` e `lib/` e reprova quem voltar a escrever "maiores de
N" em texto de tela. Comentário que conta a história passa — apagá-lo apagaria
o motivo.

A verificação usa **só a data declarada** (`AGE_VERIFIER=self_declared`), o que
a RN29 proíbe. É decisão registrada do PO para permitir cadastros de teste, e
precisa sair antes do lançamento. O perfil guarda `birthDate`,
`ageVerificationStatus`, `ageVerificationMethod` e `ageVerifiedAt` justamente
para dar para encontrar depois quem passou por autodeclaração.

### Deploy

```bash
npm run verificar:deploy -- <url>                  # o site publicado responde?
npm run verificar:deploy -- <url> --commit <sha>   # e responde com ESTE código?
```

O endereço de produção é `https://hub-stg-omega.vercel.app`. O `--` é
obrigatório, senão o npm engole a bandeira. Sem `--commit`, o verificador
passa contra o build de ontem: foi assim que um merge verde ficou fora do ar
por uma manhã inteira.

**O deploy de produção aplica as migrations sozinho — e só ele.**
`vercel-build` chama [scripts/migrar-no-deploy.mts](scripts/migrar-no-deploy.mts) antes do `next build`, e a Vercel prefere esse script ao `build`. Sem isso, mergear uma feature com migration deixava o banco remoto atrás do código, e o erro só aparecia quando alguém usava a tela — aconteceu duas vezes.

O script confere `VERCEL_ENV`: **preview não migra**. O ambiente de Preview divide a `DATABASE_URL` com a produção, então rodar migration a partir dele muda o banco de produção no momento em que o pull request é aberto, antes de qualquer revisão — aconteceu uma vez, e está no Faustão. Em troca, o preview de um PR com migration roda contra o banco antigo e pode quebrar nas telas novas; é de propósito. A saída definitiva é um banco separado para o preview, e está em aberto.

Para aplicar à mão num banco remoto, `npm run db:deploy:remoto`.

**Comunidade sem moderador é um buraco.** A RN06 liga a moderação a quem criou, e as comunidades da plataforma nascem sem criador — ou seja, sem ninguém para atender denúncia. `npm run moderacao:atribuir` dá um dono às que estão órfãs, e só a elas. É a ponte até a plataforma ter um dono de moderação próprio.

**Banir da plataforma é script, não tela.** `npm run banir:plataforma` grava
(ou tira) a linha em `platform_bans`, e `getViewer()` passa a tratar a pessoa
como visitante — ela não escreve em lugar nenhum, porque toda escrita começa
por esse `Viewer`. A conta continua existindo: o histórico da moderação
depende dela. Banir de uma comunidade é outra coisa, e essa tem tela
(`/c/<comunidade>/moderar`).

**Denúncia feita dentro da Cabine é sobre a pessoa, nunca sobre a conversa.**
Nenhuma mensagem viaja para a moderação, nem como prova: o servidor não
entrega conversa de Cabine a quem não participa (RN27), e abrir exceção para
a moderação quebraria a promessa para todo mundo — inclusive para quem nunca
denunciou nada. O alvo `message` do enum existe e fica sem uso de propósito.

**Banco novo também precisa de conteúdo.** `npm run conteudo:inicial` acrescenta o Hubverso e as comunidades de partida. Diferente de `npm run db:seed`, que é de desenvolvimento e **trunca tudo**, este só acrescenta — roda quantas vezes quiser, em qualquer ambiente. Sem ele o onboarding é impossível de concluir, porque a RN31 exige escolher 3 comunidades.

**`DIRECT_URL` é o pooler de sessão, não a conexão direta.** `db.PROJETO.supabase.co` só responde em IPv6, e ambientes de build como a Vercel são IPv4: de lá ela falha com `P1001: Can't reach database server`. Funciona da máquina de quem tem IPv6, que é como o erro passa despercebido.

**Nenhum default do Prisma existe no banco.** `@default(uuid())` e
`@updatedAt` são preenchidos pelo **cliente**; as colunas `id` e
`updated_at` não têm default nenhum no Postgres. Todo `INSERT` em SQL cru —
seed, gatilho, migration — precisa escrever as duas, e o `id` sai de
`gen_random_uuid()`. A regra era escrita só para o `updated_at`, e o `id`
cobrou em 25 de novembro de 2026, num gatilho.

**Build verde não é app no ar.** A Vercel marca o deploy como bem-sucedido quando o código compila, não quando o app responde. Da F01 à F03 ela publicou a pasta `public/` como site estático enquanto o Next.js compilado era descartado: toda rota dava 404, com o sinal verde o tempo todo.

[vercel.json](vercel.json) fixa `framework: nextjs` no repositório, para a configuração não depender do painel. E `npm run verificar:deploy` busca as rotas de verdade. **Rode-o, e abra a página, antes de dizer que uma feature está pronta.**

**E fixa `regions: ["gru1"]`, que é São Paulo.** O banco está em `sa-east-1`;
sem essa linha a Vercel monta a página em `iad1`, Washington, e **toda**
consulta atravessa o continente duas vezes. Medido em 8 de novembro de 2026:
a página pública da comunidade, que faz uma consulta só, levava 1,03 s para
responder contra 0,29 s de uma tela que não toca no banco — quase 600 ms de
ida e volta por consulta, em toda tela do Hub.

Não é escolha de painel: o padrão da Vercel é `iad1`, e quem apagasse o
arquivo voltaria para lá sem aviso nenhum. O cabeçalho `x-vercel-id` da
resposta diz onde a função rodou (`gru1::...`), e é assim que se confere.

### Ambiente

Copie `.env.example` para `.env.local` e preencha com os valores do projeto Supabase. `DATABASE_URL` é o pooler (porta 6543); `DIRECT_URL` é a conexão direta (porta 5432), exigida pelas migrations. Nenhum valor real entra no repositório.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

**Criar tópico é janela, e `/novo` redireciona.** O formulário vive em
[features/topicos/criar.tsx](features/topicos/criar.tsx), numa `Janela` sobre
a página da comunidade: a vontade de abrir um assunto nasce lendo a lista, e
sair dela para escrever é uma ida e volta que ninguém pediu. Era uma página
até 31 de outubro, e a troca está no `vacilos.md`.

O endereço `/c/<comunidade>/novo` **continua existindo** e redireciona para
`/c/<comunidade>?novo=1` — endereço que já foi compartilhado nunca vira 404,
e a tela 16 do escopo, o atalho da barra lateral e os links de Primeiros
passos apontam todos para lá. O botão e a janela moram no mesmo componente
porque o estado de aberto é um só; separados, abrir custaria uma volta ao
servidor ou um contexto.

**Todo evento tem uma conversa por baixo, e ela é invisível na lista.**
`topics.event_id` liga as duas, e um gatilho cria a conversa junto com o
evento — no banco porque o seed escreve SQL cru, e evento sem conversa seria
evento sem área de comentários. **O evento é dono do texto**: nome, abertura e
autor da conversa são cópia derivada, escritos só por gatilho, porque dois
donos para o mesmo texto é divergência com data marcada.

Esconder é um predicado — `eventId: null` no Prisma, `event_id IS NULL` no
SQL — e **predicado é coisa que se esquece**. Quem garante é a varredura
[lib/data/conversa-de-evento.test.ts](lib/data/conversa-de-evento.test.ts),
que usa o parser do TypeScript e exige, de toda leitura de `topics`, ou o
filtro ou o motivo escrito **no ponto da consulta**, como
`conversa-de-evento: <motivo>`. Lista central de exceções envelheceria na
primeira edição; o motivo ao lado da consulta viaja com ela.

Quem **não** filtra, de propósito: o **Hot Topic** inteiro — eleição e
exibição (encontro que gera conversa é movimento, e movimento é o que o ciclo
mede) —, a **moderação** (denúncia tem de chegar na fila) e as **leituras por
id**, que são as que fazem a área de comentários existir.

A exibição filtrou por um PR, e o motivo vale guardar: o cartão levava a
`?t=<slug>`, e o slug da conversa é `evento:<id>` — um modal que não abre. O
invariante era **em nenhum commit o Hub mostra um link que não abre**, e a
saída foi soltar a vitrine junto com o endereço, nunca antes dele.

E **o slug da conversa não é porta**: ele existe porque a coluna exige, usa
`:` — que `hub_slug()` não consegue gerar, então nenhum nome digitado por
gente colide — e `/c/<comunidade>/evento:<id>` dá 404. Há **um** caminho para
a conversa, e é `conversaDoEvento()`, pelo id do encontro.

**O encontro abre no modal, e é o mesmo modal do tópico.** Decisão do PO em
29 de novembro de 2026: "deve abrir e se comportar exatamente igual aos
tópicos". `ModalDoTopico` recebe três props que dizem qual dos dois é —
`rotulo` (o que o leitor de tela anuncia), `parametro` (`t` ou `evento`, que é
o que fechar remove) e `apagavel` —, e `CorpoDoTopico` recebe o cartão do
encontro em `cabecalho`, no lugar do cartão de abertura.

Com isso o compositor, a ordem, as estrelas, a mídia, as 20 por vez, a linha
de "novas desde a sua última visita", Esc e compartilhar são os **mesmos
objetos** — RN14, RN15, RN16, as marcações e a fila de moderação valem no
encontro sem nenhuma regra escrita de novo. Quem compõe as duas features é a
página da comunidade, porque uma feature não importa de outra.

Antes disso o encontro ocupava o centro, com um título "Evento", um link
"Todos os eventos" e uma seção "Comentários" — uma **terceira** forma de abrir
conversa, que nenhuma outra tela do Hub usa. A reversão está no `vacilos.md`.

**O cartão inteiro abre o encontro, por link esticado.** Um `<a>` `absolute
inset-0` **irmão** dos controles, nunca um `<a>` envolvendo o cartão: ali
dentro moram o `@` de quem organiza e o endereço da sala, e âncora dentro de
âncora é HTML inválido. Ele vem primeiro no HTML e cada controle leva
`relative` — entre dois elementos posicionados quem vem depois pinta por cima,
e é isso que mantém confirmar presença, copiar e os dois links clicáveis. Sem
o `relative` num deles, o clique passa a abrir o modal **em silêncio**: nada
quebra, a pessoa só deixa de conseguir confirmar presença. Há uma jornada por
controle.

**E a conversa do encontro não se apaga.** Quem organiza é o autor dela, e
autor apaga tópico (RN08) — sem trava, quem marcou o encontro apagaria a área
de comentários dele num clique. A recusa está na tela (o modal não desenha o
menu de três pontos) **e** em `deleteTopic`, porque trava só na tela é trava
que a próxima ação ignora. A moderação continua alcançando (RN33, denúncia tem
de poder agir), e aí o modal mostra o cartão do encontro sem o compositor.

**E quem escolhe entre os dois endereços é `enderecoDeConversa()`**
([lib/rotas.ts](lib/rotas.ts)), num lugar só. É a parte que erraria calada: um
cartão apontando para `?t=evento:<id>` não quebra nada — abre a comunidade sem
modal nenhum, sem erro no servidor e sem jornada vermelha —, o link só deixa
de levar a lugar algum. **E errou:** o cartão de encontro compartilhado numa
Cabine montou o endereço pelo slug por um PR inteiro
([lib/data/cabins.ts](lib/data/cabins.ts)), e a varredura de `lib/rotas.test.ts`
não pegava, porque ele chamava uma função de verdade — só a errada.

Por isso **`enderecoDoTopico()` estoura com slug que tem `:`**, fora de
produção. Nenhum nome digitado por gente gera `:` (o `hub_slug()` do banco não
consegue), então o único slug assim no Hub é `evento:<id>` e chegar ali com um
é sempre defeito de quem chamou. Em produção ele devolve o endereço de sempre:
derrubar a página de quem está lendo por um link errado seria trocar um defeito
pequeno por um grande.

**O destaque que é conversa de encontro fica acima da lista, não dentro
dela.** `topicosDaComunidade` filtra `event_id IS NULL` para sempre, então o
`find()` que fixa o Hot Topic no topo **nunca** o acha: tirar o filtro da
exibição não bastava, e a comunidade perderia o destaque do dia em silêncio
com o cartão já pronto. Ele sai com busca, com "Seguindo" e com "Com
novidades", porque nesses três a pessoa escolheu excluir algo; "Em alta" e
"Recentes" são ordenação, não exclusão.

**A contribuição aceita até 3 imagens, e elas moram numa tabela filha.**
A RN13 mudou em 12 de dezembro de 2026: era uma imagem, e `answers`
guardava a mídia nas próprias colunas. Hoje `answer_media` guarda uma
linha por imagem, com `posicao` — e a ordem é a de escolha, porque três
fotos de uma sequência contam outra história embaralhadas. **`media_kind`
continua coluna de `answers`**, e é isso que sustenta o `CHECK` contra
cartão em branco: a contribuição tem **um** tipo, GIF ou imagem, nunca os
dois, e o GIF é um só. Quem garante a invariante é o Zod
(`createAnswerSchema`), e quem a usa é o banco.

Na tela, três por linha, pela `GradeDeImagens` — o **mesmo** componente do
post, porque foi um pedido só escrito em dois itens do mesmo PDF. Uma
imagem sozinha continua sendo a miniatura de 213 px de sempre; da segunda
em diante ela passa a `preencher` o terço da coluna.

**E o espaço existe antes da imagem.** `answer_media` guarda `width`,
`height` e, só para GIF, `still_url`. Sem as medidas a lista **pula**
quando a imagem chega: o cartão nasce sem altura e ganha duzentos pixels
de uma vez. A
imagem é medida **pelos bytes**, no servidor (`dimensoesDaImagem`) —
confiar no número que o navegador manda deixaria qualquer pessoa errar
o espaço reservado na tela de todo mundo. O GIF vem medido do GIPHY, e
o quadro parado passa pela mesma conferência de domínio que o animado.

**A foto sobe sozinha, antes de a contribuição ou o post existirem.** Até
13 de dezembro de 2026 todas viajavam dentro do envio, e a plataforma corta
a requisição em **4,5 MB**: com o nosso teto de 4 MB por foto, **duas já
estouravam** — `413 Content Too Large`, sem frase na tela e sem nada no
servidor. Hoje cada foto vai numa requisição só dela, na hora em que é
escolhida, e o limite que manda volta a ser o do Hub, com a mensagem do Hub.

**O navegador guarda o id do recibo, nunca o caminho** ([lib/data/envios-de-imagem.ts](lib/data/envios-de-imagem.ts)).
É a mesma impossibilidade que o documento do post já tinha com o índice do
arquivo: caminho vindo do formulário deixaria qualquer pessoa apontar para a
foto de outra, e a tela a assinaria sem piscar. `consumirEnvios` resolve o id
**para o dono dele**, na ordem pedida, e apaga o recibo — que serve uma vez.

E a barreira disso **não pode ser o sintoma**: o corte de 4,5 MB é da
plataforma e não existe no servidor local, então jornada com fotos grandes
publica normalmente aqui. O que as jornadas medem é a **forma** — quantas
requisições, não quão grandes. Está no `faustao.md`.

**A mídia é um controle, não uma ilustração.** Clicar amplia, então ela
é um `<button>` — e o navegador **funde o conteúdo de um botão num nó
só** da árvore de acessibilidade. Por isso quem nomeia é o botão
("Abrir a imagem de Lia") e o `alt` da imagem fica vazio: preenchê-lo
não seria anunciado, e nos lugares em que fosse, duplicaria.

**Antes de `toHaveCount(0)` numa jornada, espere algo positivo
aparecer.** É a única asserção do Playwright satisfeita pelo **nada**, e
nada é o estado inicial de qualquer página — a lista do tópico chega num
`<Suspense>`. Uma barreira escrita assim passa verde com o defeito em
pé; aconteceu três vezes numa sessão só, e está no `faustao.md`.

**O tópico só abre no modal, e `lib/rotas.ts` é quem monta o endereço.**
A tela cheia saiu em 6 de novembro de 2026 e o painel lateral em 11 de
dezembro, as duas por decisão do PO. Duas
funções, e a diferença importa: `enderecoDoTopico()` devolve
`/c/<com>?t=<topico>`, que é **navegar**; `enderecoParaCompartilharTopico()`
devolve `/c/<com>/<topico>`, que é o **canônico** — e esse não muda,
porque é ele que carrega a prévia do link e a tela de convite para quem
abre sem conta. A rota canônica continua existindo: com sessão
redireciona, sem conta mostra o convite.

Eram catorze lugares montando o endereço à mão, e o perigo não é trocar
catorze strings — é a décima quinta, que nasce na feature seguinte. Um
link para o endereço errado **não quebra nada**: ele redireciona e leva a
pessoa pelo caminho longo. `lib/rotas.test.ts` varre `app/`, `features/`,
`lib/` e `design/` e reprova apontando arquivo e linha.

**E a conversa abre na tela em que você está, nunca na comunidade.**
Decisão do PO em 11 de dezembro de 2026: "eu quero ficar na mesma página que
estou e o tópico deve abrir acima dela". O parâmetro viaja **no endereço de
quem linka** — `/inicio?t=<com>/<topico>`, `/<handle>?t=...`,
`/notificacoes?t=...` — e dentro de `/c/<com>` ele continua sendo o `?t=<topico>`
curto de sempre, byte por byte, porque ali a comunidade vem do caminho. Quem
monta é `enderecoDeConversaDaqui(daqui, …)`, e `enderecoDaTela(caminho, busca)`
é quem produz o `daqui` de cada página.

Três coisas sustentam isso, e todas as três erram caladas:

- **cada página monta o `<AbridorDeConversa>`**, porque **layout não recebe
  `searchParams`** no App Router — não há onde centralizar. Tela que ganha
  link de conversa sem montar o abridor **não quebra nada**: o link navega e
  a pessoa cai na comunidade, que é exatamente o defeito de antes. Quem
  guarda é a varredura de [lib/rotas-daqui.test.ts](lib/rotas-daqui.test.ts),
  reprovada contra uma página plantada;
- **`daqui` é prop obrigatória** em todo componente que linka conversa. É o
  compilador como barreira: opcional, o próximo componente nasceria sem ela e
  nenhuma varredura veria;
- **`enderecoDoTopico()` e `enderecoDoEvento()` continuam existindo** para
  quem precisa sair da tela — o redirect do endereço canônico, por exemplo —,
  e ali o motivo vai escrito ao lado, como `conversa-fora-da-tela: <motivo>`.
  A varredura exige o motivo a até 10 linhas do uso.

**Tela cujo estado vive na busca nunca monta endereço do zero.** O tópico
é `?t=<topico>`, então `${caminho}?ordem=novas` **apaga o tópico**. Copie
os parâmetros e mexa só no seu, como em
`features/comunidades/controles-de-topicos.tsx`. E `usePathname()` não
traz a busca: num link de "voltar" ele perde o tópico. Isso derrubou a
ordenação e a denúncia no mesmo dia; está no `faustao.md`.

**A tela do tópico é branca, e o resto do app é lavanda.** Não é estética:
os dois fundos de cartão de contribuição — `surfacePage` na sua,
`surfaceNeutral` nas outras — só se distinguem sobre `paper`. Contra
`paper` dão 1,07:1 e 1,11:1, separação sutil de propósito; sobre o
`surfacePage` do resto do app a sua fica **exatamente da cor da página** e
a dos outros dá 1,0:1, e a lista inteira vira texto corrido. O painel
lateral já era `bg-paper`, e o modal que o substituiu continua sendo; a
página inteira ganhou o mesmo embrulho na rodada do protótipo v6. Os pares
estão medidos em `design/contrast.ts`.

**O modal tem largura fixa, e a alça de arrastar não existe mais.** Ela
morreu em 11 de dezembro de 2026 com o painel lateral, por decisão do PO:
largura fixa é o que mantém "consistente com o fluxo de criação"
verdadeiro. Foram embora `AlcaDoPainel`, `lib/painel.ts`, os dois cookies
(`hub_largura_do_topico` e `hub_largura_do_post`), as duas leituras de
`cookies()` e o token `topicPanel`. A largura é a `contentColumn`, a mesma
de toda `Janela` do Hub.

**E `body[data-painel]` também morreu.** A coluna de resumo da comunidade
era escondida por efeito quando o painel abria, porque o painel _dividia a
largura_ e três faixas estreitas não cabiam. Modal não divide nada:
esconder a coluna agora faria a página atrás do véu reflowar ao abrir e ao
fechar, que é o contrário de devolver a pessoa ao lugar de onde saiu.

**Com o modal aberto, nada atrás dele recebe clique.** Véu que escurece é
véu que intercepta — e isso inclui a barra de abas, a busca, os filtros e a
barra lateral, não só a lista. É consequência do "fundo escurecido" que o
PO pediu, está no `vacilos.md`, e **não aparece em teste nenhum sozinha**:
nada quebra, a pessoa só deixa de conseguir algo que conseguia. Quem a mede
é `quemRecebeOClique()` ([e2e/apoio-tela.ts](e2e/apoio-tela.ts)), com
`elementFromPoint` — `toBeVisible` passa com a página inteira clicável,
porque ela **continua visível**.

**Enter não envia contribuição — Ctrl ou Cmd com Enter, sim.** Mudou no
protótipo v6, junto com a caixa que cresce até 6 linhas: com as duas
coisas, o atalho antigo publicava no meio da frase toda vez que alguém
quisesse um parágrafo. E contribuição não se edita (RN14), então o engano
é definitivo. A jornada confere os dois lados — que Enter **não** publica,
e que Ctrl+Enter publica.

**`w-full` com `shrink-0` no mesmo elemento é um pedido contraditório** —
"me dê tudo e não me tire nada". Num item de flex é uma barra de rolagem
horizontal esperando a janela certa, e a coluna da direita da comunidade
carregava isso junto com um breakpoint que esta página proíbe. Saiu.

**O que esse par custou vale mais que a regra:** eu escrevi, em quatro
lugares, que ele era a causa de quatro prints do PO — e a medida diz que
não. Nada estoura em largura nenhuma, de 1400 a 480 px. Está no
`faustao.md`, e a lição é "causa entra depois da medida".

A jornada "nada sai pela borda direita"
([e2e/comunidades.spec.ts](e2e/comunidades.spec.ts)) roda as quatro abas em
**1280 px e 800 px** e mede `scrollWidth` contra `innerWidth`. Ela é
vigilância, não regressão: nunca viu o defeito vermelho.

**Criar é um `+` só, e abre janela sobre a página.** Eram dois links na
barra — "Criar tópico" e "Criar comunidade" — e os dois levavam embora;
fechar a janela de tópico chegava a jogar a pessoa numa terceira tela. O
menu mora em [app/(app)/criar-menu.tsx](<app/(app)/criar-menu.tsx>) e **não**
numa feature: ele compõe duas, e uma feature não importa de outra. A
`NavRail` é do design system e pela mesma razão recebe o item por **slot**.
A lista de comunidades é carregada quando a janela abre, por Server
Action — a barra está em toda tela, e pagar por ela em cada navegação
alimentaria uma janela que quase nunca abre. `/criar-topico` e
`/comunidades/nova` continuam existindo.

**Todo `MenuSuspenso` leva `ancora`, e há varredura.** Sem ela, clicar no
botão de novo **reabre** o menu que acabou de fechar — para quem usa, o
clique não faz nada. O defeito viveu três anos, foi corrigido num menu em
7 de novembro de 2026 e esquecido nos outros três; em 12 de novembro os
quatro ficaram iguais, e
[design/components/menu-suspenso.test.ts](design/components/menu-suspenso.test.ts) reprova o
quinto que nascer sem ela. O fechar ao tirar o mouse mora no grupo que
envolve **botão e balão** — nos dois, nunca em cada um, porque sair do
botão já dispararia a saída.

**E o balão abre para a esquerda do botão, menos no post.** Todo
`MenuSuspenso` é `right-0`, que o faz crescer para a esquerda — nos quatro
menus da barra e dos cartões o botão encosta na borda direita da janela, e
abrir para o outro lado jogaria o balão fora da tela. No post o botão fica no
meio, e o balão cobria o texto: ele leva `lado="direita"`, por decisão do PO
em 11 de dezembro de 2026. É **uma** exceção, e
[design/components/menu-suspenso.test.ts](design/components/menu-suspenso.test.ts)
exige que ela continue sendo uma — a varredura nomeia o arquivo e reprova o
segundo que nascer.

**E a âncora declara a própria caixa.** O balão é `absolute right-0` e se
pendura na caixa do elemento `relative` que o envolve, que **precisa
incluir o botão**. Um `<span>` nu é elemento de linha, e o Chromium 159
passou a pendurá-lo na caixa de linha: o balão nascia 44 px à esquerda, ao
lado do botão em vez de embaixo, e levar o mouse de um até o outro fechava
o menu debaixo do cursor. Três das quatro âncoras em `<span>` escapavam
**por acidente**, por serem itens de um `flex` — depender disso é o
defeito. Hoje cada uma leva `inline-block`, a varredura reprova a que
nascer sem caixa, e a jornada "todo balão termina na direita do botão"
([e2e/correcoes-v6.spec.ts](e2e/correcoes-v6.spec.ts)) **mede** os quatro:
`toBeVisible` passa com o balão fora de lugar.

**O `@` de uma pessoa é sempre link** ([design/components/handle-link.tsx](design/components/handle-link.tsx)),
**menos dentro de algo que já é clicável**: no cartão de tópico e na lista
de Cabines ele continua texto, porque âncora dentro de âncora é HTML
inválido e o navegador desfaz do jeito dele. Há teste que conta a
profundidade de `<a>` em todos os componentes da galeria.

**A mídia do tópico existe de ponta a ponta desde 12 de novembro de 2026.**
`media_url` era gravado desde a F08 e **nunca lido**: faltavam a ação, que
mandava `media: null` literal, e a exibição, que não existia. `topics`
ganhou `media_width`, `media_height` e `media_still_url` pelo mesmo motivo
de `answers` — sem as medidas o cartão da abertura **pula** quando a
imagem chega.

**O blog mora dentro do perfil, e não numa feature própria.** A regra
"uma feature não importa de outra" decide isso: `features/perfil/tela.tsx`
desenha a lista, então uma pasta `features/blog/` a obrigaria a importar
dela. E é honesto sobre o produto — o blog não tem tela própria, é uma aba
do perfil, e o endereço canônico do post (`/<handle>/<post>`) só
redireciona para lá.

**O post abre em `?post=`, e o perfil sem ele é o de sempre.** Mesma
mecânica do tópico: `enderecoDoPost()` navega, `enderecoParaCompartilharPost()`
é o canônico, e `lib/rotas.test.ts` varre o código. A diferença que custou
uma hora: **o dono tem dois endereços de perfil**. `/<handle>` redireciona
para `/perfil`, e o `redirect` cru comia o `?post=` — o modal sumia em
silêncio. Quem resolve é `enderecoDoPerfil(handle, souEu)`, e o redirect
agora copia a busca. Está no `faustao.md`.

**O post abre na mesma `Janela` do tópico, desde 11 de dezembro de 2026.**
Eram dois painéis irmãos, por decisão do PO de 12 de novembro — o do tópico
não podia mudar, é a tela mais usada do Hub — e a dívida de unificá-los
estava registrada. Ela **fechou por consequência**: o PO trocou os dois
pelo modal, e o que distingue um do outro passou a ser as props.

Os dois defeitos que só o do post corrigia agora valem para os três
(tópico, encontro e post): **fechar preserva os outros parâmetros da URL**,
e **o foco volta para a linha de onde se abriu** — pela prop
`devolverFocoPara`, que recebe uma função. Ela existe porque os dois modais
**não desmontam** ao trocar de item: a captura automática de "quem abriu"
guardaria a linha do anterior. É `data-topico`, `data-evento` e `data-post`
nas linhas, e isso **erra calado** — o foco só cai no lugar errado.

**O endereço canônico do post não vira convite sem conta**, ao contrário do
tópico. `/c/...` é público porque a comunidade é; o perfil não é. E a
lista de rotas públicas funciona por prefixo — liberar `/<handle>/<post>`
liberaria `/<qualquer>/<coisa>`, onde moram `/perfil/editar` e
`/cabines/<id>`. Está no `vacilos.md`.

**O corpo do post é JSON desenhado como React, nunca HTML.** A regra de
segurança 8 continua inteira: nenhuma string de HTML existe em momento
nenhum, e por isso não há sanitizador no projeto. O desenho é
[features/perfil/blog/documento.tsx](features/perfil/blog/documento.tsx) —
negrito, itálico, lista, citação e link, e desde 15 de novembro de 2026 o
Tiptap produz todos eles. O formato guardado não mudou com a troca do
editor: nenhum post migrou.

**A lista do post vive em três lugares, e eles têm de concordar:** o que o
editor oferece ([features/perfil/blog/tiptap.ts](features/perfil/blog/tiptap.ts)),
o que o servidor aceita
([lib/data/documento-do-post.ts](lib/data/documento-do-post.ts)) e o que o
desenho desenha. Nó desconhecido cai no `default: return null` e **some em
silêncio** — oferecer tachado na barra faria a pessoa formatar, publicar, e
o texto voltar sem a formatação, sem erro e sem teste vermelho.
[features/perfil/blog/formato.test.ts](features/perfil/blog/formato.test.ts)
compara as três e reprova.

**E o `src` de cada imagem é construído pelo servidor.** O navegador manda
o **índice** do arquivo no formulário, nunca um caminho. Um nó de imagem
apontando para um servidor qualquer seria buscado pelo navegador de **todo
mundo que lesse o post** — um rastreador de IP dentro do Hub.

Isso **sobreviveu de propósito** à chegada do Tiptap, que entrega o
documento pronto: o nó de imagem carrega o índice, o schema nem declara
`src`, e um forjado é descartado antes de qualquer coisa ler. A alternativa
era trocar uma impossibilidade por uma conferência, e conferência tem furo.
O teste em `lib/data/documento-do-post.test.ts` **tenta forjar** — no
primeiro nível e dentro de uma lista — e exige que o caminho do depósito
vença; a primeira versão dele, em novembro, passava com o defeito instalado
porque só conferia o caso bom.

**Componente de cliente que mexe no editor não força renderização por
tecla.** `useEditorState` existe para isso. Uma versão com `setState` a cada
transação guardou "O que funcionou" como **"u"**: o React remontava mais
rápido do que as teclas chegavam, e o texto se perdia sem erro nenhum. Nas
jornadas, digitar logo depois de clicar num botão da barra tem o mesmo
problema — esperar `aria-pressed` não basta, é preciso esperar o foco voltar
ao `contenteditable`.

**Post se edita; contribuição não (RN14).** São coisas diferentes:
contribuição é fala numa conversa, e corrigir o que já foi dito muda o que
os outros responderam. Post é texto de autor. A data da lista continua
sendo a de publicação — mudar a ordem a cada correção de vírgula faria a
pessoa subir no próprio blog sem ter escrito nada.

**Status é uma linha por status, e o de agora é o de `ended_at` nulo.**
Trocar encerra o anterior e abre outro, que é o que faz o histórico existir
sem tabela separada. Quem garante "um por pessoa" é um **índice único
parcial**, não um gatilho — a regra é "no máximo uma linha sem fim por
pessoa", e é isso que um índice diz. Os tipos e limites moram em
[lib/status.ts](lib/status.ts), sem `"use client"` e sem import, porque a
pílula é cliente e componente de cliente não importa `lib/data/`.

**Controle redondo mede 44 px, e não tem disco.** O tamanho é um só desde
11 de dezembro de 2026; o **disco atrás do ícone saiu do Hub inteiro** em 12,
no PDF "Correções global" — "não é necessário esse círculo em volta dos
ícones (...) e também para todo o sistema". As duas decisões são do PO e não
se contradizem: os botões **nunca** estiveram grandes, e a jornada que mede a
caixa pintada de sete controles já passava. O que fazia um parecer maior que
o outro era o fundo — vidro em uns, amarelo cheio no olho de seguir, contorno
branco de 2 px no olho do cartão escuro.

Tirar o disco é o que resolve sem encolher o alvo de toque. Encolher o
círculo para 36 px chegou a ser planejado e **teria posto o Hub abaixo da
norma por um problema que não era de tamanho**; está no `faustao.md`.

Cada sinal que o disco carregava foi para o **glifo**, e nenhum sumiu calado:
menu aberto e avião com texto vestem a cor da ação, desativado fica em
`inkMuted`, seguir e não seguir trocam a cor do olho. `aria-expanded` e
`aria-pressed` continuam carregando os estados.

**Duas exceções, pela ressalva do próprio pedido** ("quando não é necessário
destacar os botões"): o botão de seguir do perfil e o `+` da barra, onde o
disco **é** o botão e é a ação principal da tela. E **um** lugar precisa de
substituto: sobre a capa da comunidade o véu é transparente no topo, então o
ícone fica sobre a foto crua — ali ele leva `sobreFoto`, que é `onVeu` com a
auréola `glifoSobreFoto`. O contraste que passa a importar é **glifo contra
auréola**, 18,6:1, e não glifo contra uma imagem que ninguém controla.

**E botão não desenha anel de foco**, pela mesma decisão. O contorno que o PO
marcou em dois prints era o anel, aparecendo **com o mouse** porque o botão
recebe o foco de volta ao fechar o seletor de arquivo ou o menu. O custo está
escrito no `vacilos.md` e volta como dívida da F21: campo de texto, link,
caixa de seleção e deslizante **continuam** com o anel, e a jornada de
`e2e/correcoes-do-modal.spec.ts` mede as duas metades — sem a segunda, ela
passaria verde com o sistema de foco inteiro apagado.

**O tamanho continua sendo um só.** Decidido pelo PO em 11
de dezembro de 2026 — "devemos seguir o padrão de tamanho do botão de enviar
imagem e gif, precisamos de padrão". Eram quatro medidas para a mesma coisa
(44 na imagem e no GIF, 40 no enviar e no ordenar, 40 no olho de seguir, 48
na estrela), e o `tamanho="sm"` do `RoundIconButton` **deixou de existir**:
manter uma segunda medida ao lado do padrão convida a divergência de volta. A
única exceção é o × sobre a miniatura da foto (`sobreMiniatura`), que não cabe
em 44 porque a miniatura não cabe.

Duas coisas andam com o tamanho. **Menu aberto não pinta amarelo**: o estado
`ativo` usa `lavenderSoft`, o mesmo realce discreto do "..." da contribuição —
`sun` num disco de 44 px fica mais claro que o cartão atrás e parece
transbordar. E **o anel de foco não tem folga** nos controles redondos
(`rounded-pill:focus-visible { outline-offset: 0 }`): com 2 px de folga ele
desenhava um círculo de 52 px em volta de um botão de 44. A espessura fica,
porque é ela que cumpre a área mínima de acessibilidade.

**O endereço de um post é escrito uma vez.** O gatilho `posts_set_slug` só
gera o slug no INSERT; trocar o título muda o título e nada mais. Enquanto ele
seguia o título, corrigir uma vírgula derrubava todo link `/<handle>/<post>`
já compartilhado — e, com o modal aberto em `?post=<slug>`, fazia o post
**desaparecer da tela** ao publicar: a revalidação chega antes da navegação, o
endereço antigo não casa com post nenhum, e o editor desmonta levando com ele
o `router.push` que levaria ao endereço novo. Está nos dois registros.

**Texto escrito por gente leva `wrap-anywhere`.** `@` de rede social, link
colado e teclado travado produzem "palavras" de duzentos caracteres, e o
navegador não quebra linha no meio de uma sem ser mandado — o texto
atravessa o cartão e sai pela direita. O teste "texto de gente nunca fura o
cartão" ([design/components/components.test.tsx](design/components/components.test.tsx))
desenha cada componente com uma palavra de 220 caracteres e exige
`wrap-anywhere` ou `truncate` em alguma tag que envolva o texto.
