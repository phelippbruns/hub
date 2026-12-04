# Hub

Hub é uma rede social de comunidades por interesse. O caminho que a interface sustenta é interesse, comunidade, tópico, resposta, afinidade, conversa e relação. A interface é calma e plana, e não tem feed infinito: o Início termina em "Você está em dia". A identidade fica concentrada em três lugares: os ícones de tipo ({, #, *), a tipografia Bricolage Grotesque em peso alto e a cor fixa de cada nível da hierarquia.

**Onde cada coisa mora.** Quatro lugares, e só um deles é editável.

| Lugar | O que é | Como se muda |
| --- | --- | --- |
| [tokens.json](tokens.json) | A **alavanca**. Cor, tipografia, espaçamento, raio, as 44 medidas e a tabela de contraste. | Mude aqui e rode `npm run tokens`. |
| [index.html](index.html) | A **leitura**: a fundação inteira desenhada, que abre com dois cliques, sem servidor. | Gerado. Nunca edite à mão — `npm run tokens:check` reprova na CI. |
| `/design` no app | A **prova viva**: os componentes rodando o código de verdade. | Mude o componente. |
| O documento navegável do design system | A versão para **compartilhar e decidir**, com os componentes e os ícones. | Atualizado junto com este README. |

`design/tokens.ts` e `design/tokens.css` também são gerados do mesmo JSON. Nenhum hex, nenhum pixel e nenhum raio é escrito à mão no código.

Este sistema segue o documento HUB v2. Ele substitui o modelo anterior de pergunta do dia, revelação e votação.

## Estrutura

Comunidade conecta. Tópico provoca. Resposta participa. Cabine aproxima. Comunidades são criadas por quem usa o Hub. Tópicos são criados por membros, com nome e uma abertura. Respostas ficam diretamente no tópico, sem comentários encadeados. Cabines são conversas privadas que começam por convite aceito.

## Ciclo do destaque

O ciclo vira **a cada 4 horas** para todos, nas horas cheias do fuso do ciclo: 00h, 04h, 08h, 12h, 16h e 20h. O tópico com mais pessoas diferentes respondendo numa janela vira o tópico em destaque da janela seguinte, no topo da comunidade. O destaque não vence dois ciclos seguidos — o que, com a janela de 4 horas, significa que o impedimento dura quatro horas e o mesmo tópico pode voltar na terceira. Os demais tópicos ficam abaixo, por número de respostas por padrão, com opção de ordem cronológica.

O rótulo no cartão é **"EM DESTAQUE"**. Era "DESTAQUE DO DIA" até 3 de dezembro de 2026, quando a RN09 passou a 4 horas: o mesmo cartão troca seis vezes por dia, e nenhuma delas é o dia.

**O ciclo não é o relógio dos limites diários.** Os 10 tópicos por pessoa por dia (RN07) e os 10 convites por dia (RN21) contam o dia, por `hub_cycle_date()`; a janela da eleição é `hub_ciclo_atual()`. São funções diferentes de propósito.

Tópico ativo é o tópico com ao menos uma resposta nas últimas 24 horas. É esse número que aparece em "tópicos ativos" nas listas de comunidades.

## Princípios

1. **Participação, não popularidade.** Não há curtidas nem contador por resposta. Tópicos sempre mostram quantas pessoas e quantas respostas têm. O perfil conta contribuições (respostas mais tópicos criados) e comunidades, numa linha de texto e não num placar de caixas. "Dias ativos" saiu na F18: media assiduidade, que é o oposto de participar no seu tempo.
2. **Cada nível tem uma cor fixa, em toda a rede.** Comunidade é `lavender`, tópico é `ink`, e a marca do Hub é `sun`. A regra vale para marcas, chips selecionados e ícones de tipo. O cartão de Hot Topic não leva selo; quem o identifica é o título da seção.

   **`sun` é a ação principal de uma tela**: o Responder dentro do cartão de Hot Topic, a pílula do card atual no Paginador, o "Iniciar Jornada" do onboarding, o Seguir no perfil, e a marca `{` do Hub. Uma por tela — duas competiriam, e aí nenhuma seria a principal.
3. **Ícone de tipo, nome natural.** `{` é a marca do Hub, `#` marca comunidade, `*` marca tópico, cada um na cor do seu nível. **Os três são traçado, não letra**: letra depende das métricas que cada sistema lê da fonte, e foi por isso que a chave apareceu torta três vezes. A chave e a cerquilha vêm dos arquivos de logo em [logo/](logo/) — são o contorno real da Bricolage em peso 800, não uma imitação dele —, e cada uma traz junto a própria posição dentro do quadrado, inclusive o acerto óptico da chave, 7,5 de 1024 à esquerda do centro geométrico. O asterisco continua desenhado à mão, numa grade de 24: nenhum arquivo de logo o define. Os símbolos aparecem como ícones ao lado do nome, nunca dentro dele: "Música Eletrônica", não "#música eletrônica". Em listas, a comunidade aparece com uma miniatura da capa no lugar da marca #. Na página da comunidade, a marca # é o próprio botão de entrar e sair: lavanda para quem está de fora, `sun` para quem é membro.

   **Em lista, entrar é uma cápsula com texto**, não a marca sozinha: dez quadrados lavanda em coluna não dizem o que fazem. Ela traz a marca traçada num disco e o rótulo ao lado — "Entrar" ou "Membro" —, e os dois estados se distinguem por **três sinais, nenhum deles só cor**: o texto muda, o disco passa de cheio a contornado, e `aria-pressed` carrega o estado. O amarelo **não** vai para a lista: seis comunidades de que você é membro numa lista de dez seriam seis amarelos, e aí o `sun` deixa de significar "olhe aqui".
4. **Plano, sem sombra.** A hierarquia vem de cor de fundo e peso tipográfico.

   **Três exceções, e nenhuma é elevação.** O tema escuro trouxe casos em que a cor sozinha deixou de carregar significado, e aí entra um filete — nunca uma sombra projetada. São o anel de foco da busca (`shadow.haloBusca`), o filete `sun` no topo do cartão de destaque e o anel lavanda da sua contribuição (`shadow.anelProprio`), mais o filete interno da Dica. Todos `inset` ou halo de foco, todos no `tokens.json`, e todos existem porque **sutil sozinho não é sinal**: no escuro, a sua contribuição e a dos outros ficam a 1,4:1, que é separação de propósito e não informação.

5. **Texto sobre `lavender` e `sun` é sempre `onAccent`, nos dois temas.** E cada preenchimento tem o seu par: `onPrimary` sobre `fillPrimary`, `onDestaque` sobre `destaque`, `onAvatar` sobre `avatar`, `onVeu` sobre foto.

   Ele era "texto sobre cor é sempre `ink`, exceto sobre `ink` e `error`, que levam `paper`". Com o tema escuro isso deixou de ser verdade e deixou de ser **dizível**: `ink` inverte e `lavender` não, então `ink` sobre `lavender` cairia de 7,0:1 para 2,0:1 — e nada reclamaria, porque o par estava escrito para a paleta clara.

   `onAccent` é **fixo nos dois temas**, e é isso que mantém o princípio verdadeiro: 7,0:1 sobre `lavender` e 12,3:1 sobre `sun`, iguais no claro e no escuro, porque as duas cores de acento não mudam. `paper` sobre `error` continua valendo, e por inversão: 6,6:1 no claro e 6,3:1 no escuro.
6. **A lista termina.** Toda lista do Início acaba com uma marca de fim.

## Voz

Frases curtas, verbo no imperativo nos botões, sentence case. O nome de uma ação se mantém no fluxo: "Responder" gera "Resposta enviada". Vazio convida a agir: "Nenhum tópico ainda. Crie o primeiro." Recusas são silenciosas: quem convidou para uma Cabine não é avisado da recusa.

## Cor

Desde 30 de novembro de 2026 cada cor tem **dois valores**, claro e escuro, e
a tabela é cobrada nos dois. Os pares não falam mais de cores: falam de
**papéis**. `fillPrimary` é o preenchimento de ação, `destaque` é o cartão do
Hot Topic, `avatar` é o fundo do avatar sem foto — três coisas que `ink` fazia
ao mesmo tempo e que no escuro pedem valores diferentes.

### Os três fundos do cartão do feed, e por que a cor não é o sinal

`cartaoTopico`, `cartaoEvento` e `cartaoBlog` são lavanda em três graus, e
existem para o feed do Início distinguir os tipos de item. **A medida importa
mais que a intenção**, e ela foi feita em 3 de dezembro de 2026, contra a
página (`surfacePage`):

| | claro | escuro |
|---|---|---|
| `cartaoTopico` (= `paper`) | 1,14:1 | 1,10:1 |
| `cartaoEvento` (3% / 6% de lavanda) | 1,11:1 | 1,22:1 |
| `cartaoBlog` (6% / 11%) | 1,09:1 | 1,33:1 |

A página do Hub **já é lavanda**, então tingir o cartão de lavanda o
**aproxima** do fundo no claro e o **afasta** no escuro. Os números vão para
lados opostos, e no claro o degrau mais forte separa menos que o cartão branco
puro.

Por isso **quem diz o tipo é a pastilha do ícone**, não o fundo: o asterisco
para tópico, o calendário para evento, a folha para post. O tingimento é
textura, e a regra do princípio 4 vale aqui inteira — cor nunca é sinal único.

O PO escolheu manter o tingimento nos dois temas com esses números na mão, e a
decisão está no `docs/vacilos.md`.

| Par | Claro | Escuro | Uso permitido |
|---|---|---|---|
| `ink` sobre `surfacePage` | 14,7:1 | 17,4:1 | qualquer texto |
| `ink` sobre `paper` | 16,8:1 | 15,7:1 | qualquer texto |
| `ink` sobre `surfaceNeutral` | 15,2:1 | 14,4:1 | qualquer texto |
| `ink` sobre `surfaceOwn` | 14,7:1 | 11,4:1 | qualquer texto |
| `ink` sobre `lavenderSoft` | 13,0:1 | 13,0:1 | qualquer texto |
| `ink` sobre `fillGray` | 13,6:1 | 13,0:1 | qualquer texto |
| `inkMuted` sobre `surfacePage` | 6,6:1 | 8,1:1 | qualquer texto |
| `inkMuted` sobre `paper` | 7,5:1 | 7,3:1 | qualquer texto |
| `inkMuted` sobre `surfaceNeutral` | 6,8:1 | 6,7:1 | qualquer texto |
| `inkMuted` sobre `surfaceOwn` | 6,6:1 | 5,3:1 | qualquer texto |
| `inkMuted` sobre `fillGray` | 6,1:1 | 6,1:1 | qualquer texto |
| `ink` sobre `cartaoTopico` | 16,8:1 | 15,7:1 | qualquer texto |
| `ink` sobre `cartaoEvento` | 16,4:1 | 14,3:1 | qualquer texto |
| `ink` sobre `cartaoBlog` | 16,0:1 | 13,0:1 | qualquer texto |
| `inkMuted` sobre `cartaoTopico` | 7,5:1 | 7,3:1 | qualquer texto |
| `inkMuted` sobre `cartaoEvento` | 7,3:1 | 6,7:1 | qualquer texto |
| `inkMuted` sobre `cartaoBlog` | 7,1:1 | 6,1:1 | qualquer texto |
| `onAccent` sobre `lavender` | 7,0:1 | 7,0:1 | qualquer texto |
| `onAccent` sobre `sun` | 12,3:1 | 12,3:1 | qualquer texto |
| `onPrimary` sobre `fillPrimary` | 16,8:1 | 15,1:1 | qualquer texto |
| `onDestaque` sobre `destaque` | 16,8:1 | 12,7:1 | qualquer texto |
| `onDestaqueMuted` sobre `destaque` | 10,6:1 | 8,9:1 | qualquer texto |
| `onAvatar` sobre `avatar` | 16,8:1 | 10,4:1 | qualquer texto |
| `onDica` sobre `dica` | 16,8:1 | 10,4:1 | qualquer texto |
| `onDicaMuted` sobre `dica` | 10,6:1 | 7,3:1 | qualquer texto |
| `paper` sobre `error` | 6,6:1 | 6,3:1 | qualquer texto |
| `error` sobre `paper` | 6,6:1 | 6,3:1 | qualquer texto |
| `success` sobre `paper` | 6,4:1 | 8,6:1 | qualquer texto |
| `surfaceNeutral` sobre `paper` | 1,1:1 | 1,1:1 | superfície sutil, teto nos dois temas |
| `surfaceOwn` sobre `paper` | 1,1:1 | 1,4:1 | superfície sutil, teto nos dois temas |
| `paper` sobre `surfacePage` | 1,1:1 | 1,1:1 | superfície sutil, teto nos dois temas |
| `destaqueLine` sobre `destaque` | 1,4:1 | 1,5:1 | superfície sutil, teto nos dois temas |
| `line` sobre `surfacePage` | 1,3:1 | 1,4:1 | superfície sutil, teto nos dois temas |
| `lavender` sobre `surfacePage` | 2,1:1 | 8,1:1 | não pode ser o único sinal de estado |

Valores pela fórmula de luminância relativa do WCAG 2. O número do claro é o
publicado em `tokens.json`, e `design/contrast.test.ts` reprova se divergir; o
do escuro é medido e cobrado pelo **limite do uso**, não pelo número — exigir
dezesseis medidas à mão antes de ver a primeira tela é o que `contrast.ts`
existe para não ter.

Os dois tetos não são iguais. `superficie-sutil` é superfície contra
superfície, e o teto **viaja para o escuro**: a separação entre a sua
contribuição e a dos outros é de 1,1:1 de propósito, e um escuro que a
tornasse contrastante viraria grade listrada. `nao-e-sinal-unico` tem teto
**só no claro**: `lavender` contra a página vai de 2,1:1 a 8,1:1 no escuro, e
isso é bom — o que a regra exige é um segundo sinal além da cor, e isso é
regra de desenho, não medida.

Dois pares saíram da tabela nessa rodada, e o motivo vale guardar.
`paper` sobre `lavender` existia como proibição **medida** (2,4:1) e no escuro
inverte para 7,3:1 — legível. `inkMuted` sobre `lavender` era o único
`texto-grande`, e no escuro cai para 1,1:1. Os dois diziam a mesma coisa de
formas que o escuro desmentia; hoje a proibição é uma **regra** e não um
número: texto sobre `lavender` e sobre `sun` é sempre `onAccent`.

## Tipografia

**Duas famílias desde 30 de novembro de 2026, e a divisão é por papel.**

| Família | Onde | Estilos |
| --- | --- | --- |
| **marca** — Bricolage Grotesque, servida do próprio domínio | Título de tela | `brand`, `coverTitle`, `title`, `subtitle` |
| **sistema** — a fonte do aparelho | Tudo que é conversa | `question`, `topicTitle`, `lead`, `body`, `bodyStrong`, `label`, `caption` |

O motivo é de produto: **título de tela tem voz de marca; o que as pessoas
escrevem umas para as outras, não.** O Hub era inteiro em Bricolage, e com isso
a contribuição de alguém tinha a mesma voz do cabeçalho do produto.

A fonte do sistema também chega sem download — então o texto nunca troca de
forma no meio da leitura — e traz os acentos todos, então nome com caractere
fora do latim básico para de cair na fonte seguinte.

**Cada estilo declara a sua família** no campo `familia` do `tokens.json`, e o
`design/tokens.css` gera uma regra por estilo de marca. É por estilo e não por
grupo de propósito: `question` é um estilo de destaque que usa a fonte do
sistema, porque é a pergunta de alguém. O gerador **derruba** quem nascer sem o
campo, e `e2e/design-system.spec.ts` mede a família de cada estilo na tela —
fonte errada não quebra nada, ela só fica errada, e é o tipo de defeito que
atravessa meses.

### A escala

A escala dos quatro estilos de marca **não mudou**. A de texto mudou:

| Estilo | Antes | Agora | Por quê |
| --- | --- | --- | --- |
| `body`, `bodyStrong` | 15/22 | **16/22** | A fonte do sistema tem altura de x menor que a Bricolage; no mesmo tamanho ela lia menor |
| `lead` | 18/27 | **17/24** | Menos distância do corpo, agora que o corpo subiu |
| `question` | 22/26, peso 800 | **22/28, peso 700** | O 800 passou a ser privilégio da fonte de marca |
| `topicTitle` | não existia | **28/34, peso 700** | O nome do tópico **aberto**: mesmo tamanho de `title`, fonte diferente — título de tela é marca, pergunta é conversa |

`lead` é a abertura do tópico dentro do cartão de destaque, e a intro da
comunidade: é a linha longa entre o título e o texto de contribuição que
precisa de hierarquia própria.

Subir `body` de 15 para 16 px mexe em **onde o texto quebra em toda tela**, e é
por isso que a jornada "nada sai pela borda direita" roda as quatro abas da
comunidade em 1280 e 800 px.

## Limites de conteúdo

Resposta e abertura de tópico: 240 caracteres, com GIF ou 1 imagem. Imagem e GIF têm ícones do mesmo tamanho nos campos de texto. Mensagem de Cabine: GIF ou 1 imagem por mensagem. Intro de comunidade: 240 caracteres. Sobre mim do perfil: 120 caracteres.

**Contribuição não se edita** (RN14): para corrigir, o autor apaga e contribui de novo. Esta linha já disse o contrário, e era falso — não existia edição no código, nem coluna, nem action. A mesma frase foi apagada do onboarding em 31 de outubro pelo mesmo motivo (`docs/vacilos.md` #14), e sobreviveu aqui.

**Links são bloqueados em todo texto, inclusive endereços digitados — menos num lugar.** O campo Links do perfil aceita até 3 endereços http ou https, e é a única exceção em toda a rede. O título de cada link continua sendo texto comum e também não aceita endereço, senão ele seria a porta dos fundos da regra. Links do perfil abrem em outra aba, sempre com `rel="noopener noreferrer"`.

## Espessura de borda

Duas, e cada uma diz o que o elemento é.

**1 px no que é campo**: `Input`, `TextField`, senha, código e o campo da
Cabine. Campo é moldura de conteúdo — a 2 px a borda pesava mais que o texto
dentro dela.

**2 px no que é corpo**: botão, chip, caixa de seleção, opção de rádio e marca
de nível. Ali a borda não contorna nada; ela **é** o corpo.

### E uma terceira: sem borda nenhuma

Desde 30 de novembro de 2026, três coisas perderam o contorno — e cada uma
ganhou outra forma de dizer o que é:

| O quê | Em vez da borda |
| --- | --- |
| A busca (`CampoDeBusca`) | Preenchimento `fillGray`, e halo lavanda no foco |
| Botão secundário e filtro não selecionado | Preenchimento `fillGray` |
| Barra lateral e barras fixas | Material `vidro`, translúcido com desfoque |

**Mas campo de formulário mantém o contorno, e isso não é inconsistência.** É
a WCAG 1.4.11: controle que **aceita ou recusa entrada** precisa de limite
visível contra o fundo. A busca não recusa nada, não tem erro e não guarda
valor — ela é navegação. `Input`, `TextField`, senha e código recusam, e por
isso continuam com borda.

Foi o que fez a busca da lista de Cabines mudar de componente: ela era um
`Input`, e teria sido a única busca do Hub com caixa em volta.

O botão secundário guarda uma **borda transparente** de 2 px. Não é resíduo:
com `box-border` a borda entra na altura, e sem ela o secundário ficaria 4 px
mais baixo que o primário — e os dois vivem lado a lado em toda confirmação.

Não há token de espessura, e não precisa haver: são as duas classes
nativas do Tailwind (`border` e `border-2`). Um valor no meio exigiria
token novo para nenhum ganho.

A busca é um componente só, `CampoDeBusca` — ela estava copiada em cinco
telas, e foi assim que quatro ficaram com a borda velha quando a quinta
mudou.

## Cor de fundo do perfil

Cada pessoa escolhe a cor da própria página de perfil entre 8: **Lavanda**
(padrão, o mesmo `surfacePage`), Branco, Verde, Azul, Vermelho, Roxo,
Amarelo e Preto. Elas ficam **fora da paleta** do sistema, numa seção
própria do `tokens.json`: são variações claras de superfície, não cores com
significado — e misturá-las com as nove faria `fundoVerde` parecer tão
fundamental quanto `ink`.

Três regras sustentam a escolha:

1. **A cor pinta a área de conteúdo, nunca a barra de navegação.** A barra é
   do Hub e é a mesma em toda tela; tingi-la faria a navegação mudar de cor
   conforme o perfil visitado.
2. **Os cartões continuam `paper` — menos sobre o fundo Branco**, onde
   passam a ser `surfacePage`. Cartão branco sobre página branca tem 1,00 de
   contraste, ou seja, não existe. Sobre o fundo Amarelo o cartão separa-se
   pouco (1,08): ali quem organiza a tela é o espaço, não a borda.
3. **Texto de erro e de sucesso aparecem sempre dentro de um cartão**, nunca
   direto sobre o fundo da página. Todas as 8 passam 4,5:1 com `ink` e com
   `inkMuted`, mas sobre `fundoPreto` o erro dá 4,15 e o sucesso 4,08 — e
   dentro de um cartão `paper` os dois passam com folga.

O perfil guarda a **chave** (`verde`), nunca o hex, para a paleta poder
mudar sem migration. Chave desconhecida cai no padrão em vez de quebrar a
tela. `design/contrast.test.ts` varre as 8 e reprova qualquer cor nova que
não aguente o texto do perfil.

## Ritmo de espaçamento

Grade de 8 px, igual no celular e na web. No celular: 16 px nas laterais, 12 px entre componentes, 12 px dentro de linhas. Na web: O conteúdo tem 32 px de margem lateral e de topo, com o título alinhado à coluna de conteúdo. Entre componentes, 16 px. Entre seções, 32 px. Dentro de cartões e linhas, 16 px. Telas de conteúdo ficam numa coluna centralizada de 720 px; tópico e página da comunidade usam a largura total.

## Seguir

O mesmo olho em contorno segue tópicos e pessoas. Inativo, fica com contorno `inkMuted`. Ativo, fica sobre fundo `lavender`. Seguir um tópico também o salva na Coleção, aba privada do perfil próprio, que organiza os tópicos por comunidade (marca # lavanda) ou em ordem cronológica (relógio). As novidades dos tópicos seguidos aparecem no Início. Seguir é sempre manual: responder a um tópico não o segue.

## Estados

Carregando usa blocos estáticos em lavanda clara, sem brilho animado. Erro usa `error` com ícone e ação de tentar de novo. Sucesso usa `success`. Botão desativado sempre vem com texto que explica o que falta. Convite pendente mostra "Aguardando" sem prazo.

## O que o modo escuro exigiu

Esta seção era um levantamento: **onde o escuro ia doer**, medido, para a
decisão ser feita com número e não com gosto. A decisão foi tomada em 30 de
novembro de 2026, e agora a seção é o registro dela — com os cinco obstáculos
que o levantamento previu e o que cada um custou de verdade.

### A previsão central estava certa, e era estrutural

O levantamento de 24 de novembro media sete reprovações e dizia que **nenhuma
escolha de 21 hex as resolveria**, porque o problema não era o tom: `sun` e
`lavender` são **destaque**, e destaque é claro nos dois temas — então o texto
sobre elas tem de ser escuro nos dois temas, enquanto `ink` precisa ser claro
no escuro. Uma cor não faz os dois trabalhos.

| Par | Claro | Escuro, na paleta de teste |
| --- | --- | --- |
| `ink` sobre `sun` | 12,26:1 | **1,21:1** |
| `ink` sobre `lavender` | 7,01:1 | **2,90:1** |
| `paper` sobre `lavender` | 2,39:1 | **5,23:1** (inverteu) |

Das duas saídas propostas, foi escolhida a primeira: **um token para "texto
sobre destaque", escuro nos dois temas.** Ele se chama `onAccent` (#1E1A33,
**fixo**), e com ele os dois pares dão 7,0:1 sobre `lavender` e 12,3:1 sobre
`sun` — iguais no claro e no escuro, porque as duas cores de acento não mudam.
A segunda saída, escurecer `sun` e `lavender`, foi recusada pelo motivo que o
levantamento já dizia: amarelo escuro não chama, e `sun` só funciona porque é
o único amarelo da tela.

E `onAccent` não veio sozinho. O que o levantamento chamou de "um token novo"
acabou sendo uma **camada**, porque `ink` não cumpria um papel a mais: cumpria
dez. Botão primário virou `fillPrimary`/`onPrimary`, cartão de destaque virou
`destaque`/`onDestaque`, avatar sem foto virou `avatar`/`onAvatar`, véu da capa
virou `veu` (fixo, porque o que ele escurece é uma foto, e foto não tem tema).

### Os cinco obstáculos, e o que cada um custou

**1. Três superfícies quase iguais — resolvido por um token novo, não por
tom.** `paper`, `surfacePage` e `surfaceNeutral` se separam por 1,1:1 de
propósito, e no escuro três cinzas a 1,1:1 viram mancha. O que a engenharia
exigia era distinguir **a sua contribuição da dos outros**, e no escuro isso
ganhou `surfaceOwn` (#332D55), com matiz lavanda em vez de cinza, mais o anel
de `shadow.anelProprio` como **segundo sinal além da cor**. A regra do produto
continua inteira: a tela do tópico é branca, e os dois fundos de cartão só se
distinguem sobre `paper`.

**2. O princípio 5 inverteu** — é a previsão central, acima.

**3. O trio já provado contra fundo escuro foi o ponto de partida, e os nomes
mudaram.** O cartão de abertura do tópico era `ink` + `paper` +
`inkMutedOnDark`, com filete `inkLine`. Hoje é `destaque` + `onDestaque` +
`onDestaqueMuted`, com filete `destaqueLine` — os mesmos valores no claro, os
mesmos contrastes, nomes que dizem o papel em vez do meio. No escuro
`destaque` não vira preto: fica numa lavanda funda (#2B2550) e ganha o filete
`sun` de 2 px no topo (`shadow.fileteDestaque`), senão se dissolveria em
`surfacePage`, contra a qual tem 2,3:1.

**4. Os oito fundos de perfil: a cor é a cor da pessoa, e o escuro é outro
tom do mesmo matiz.** Era a pergunta de produto que vinha antes da técnica, e
a resposta foi: **nem ilha clara, nem escolha mudada sem pedir**. Cada chave
ganhou um par escuro do mesmo matiz — verde continua verde, só fundo. O perfil
guarda a chave, nunca o hex, então nada migrou.

E ali apareceu o defeito que só a medida pega. A exceção do `fundoBranco` —
onde o cartão é `surfacePage` em vez de `paper`, porque `paper` sobre branco
dá 1,00:1 — **inverte no escuro**: `surfacePage` (#0E0C18) sobre
`fundoBranco` escuro (#101012) dá **1,02:1**, e o cartão desapareceria, com a
lista de posts virando texto corrido. No escuro o cartão é `paper` nos oito
fundos, e `design/contrast.test.ts` mede os dois lados dessa troca.

**5. `sun` foi o que menos sofreu, como previsto.** Ela não mudou de valor:
12,3:1 com `onAccent` nos dois temas, e continua sendo o único amarelo da tela.

### O encanamento, e as três coisas que ele garante

As cores saem num `@theme inline` apontando para `--c-<nome>`, declarado no
`:root` do `design/tokens.css`. `.bg-ink` compila como
`background-color: var(--c-ink)`, e trocar `--c-ink` no `<html>` re-veste o Hub
inteiro — app, galeria `/design` e páginas de referência — sem recompilar nada.

- **é tudo ou nada.** O gerador recusa 1 a 35 dos 36 valores preenchidos: a
  cor esquecida manteria o valor claro e viraria texto claro sobre fundo claro
  num canto que ninguém abre;
- **o contraste é cobrado nos dois temas**, pelos limites por uso, mais o teto
  de `superficie-sutil`. Paleta ilegível não entra: o teste diz qual par e qual
  número;
- **só cor tem tema.** Tipografia, espaçamento, raio e as 46 medidas não mudam
  entre claro e escuro — uma troca de design muda o `value` delas.

**Em CSS escrito à mão, use `var(--c-*)`, nunca `var(--color-*)`.** O Tailwind
descarta o token de tema que nenhuma utilidade referencia: `--color-surfaceOwn`
e `--color-onDica` não estão no CSS compilado hoje, e vão aparecer e
desaparecer conforme as telas usem cada um. `--c-*` está sempre lá, para as 36.
Foi medido, e as três sombras do design novo desapareceram do CSS enquanto
estavam dentro do `@theme` — um `box-shadow` com valor vazio é descartado pelo
navegador sem uma linha de aviso. `design/tokens.test.ts` reprova o nome
antigo.

### Como o tema liga, e por que é uma classe só

**São três escolhas na tela e dois estados no `<html>`.** Sistema (o padrão),
Claro e Escuro; com a classe `escuro`, ou sem ela. "Sistema" não é um valor
guardado — é a **ausência** da chave `hub-tema` no `localStorage`, e quem a
traduz em classe é um script que roda antes da primeira pintura.

A alternativa era o CSS responder a dois gatilhos, a classe e
`prefers-color-scheme`. Ela custa escrever **toda** regra escura duas vezes, e
o tema escuro do Hub não é só troca de cor: tem o filete `sun` do cartão de
destaque, o anel lavanda da sua contribuição e `brightness(.9)` nas imagens. A
primeira regra que alguém esquecesse de duplicar sumiria em silêncio — e
sumiria justamente para quem configurou o computador no escuro e nunca pediu
nada ao Hub, que é o grupo que ninguém testa.

O preço está escrito em `lib/tema.ts`: **sem JavaScript, o Hub é claro.** A
preferência do sistema deixa de ser atendida. Para um app que é todo Server
Components com ilhas de cliente, e em que a Cabine não existe sem JavaScript,
é o lado certo da troca.

**Duas armadilhas do React, as duas medidas:**

- **`suppressHydrationWarning` no `<html>` é obrigatório.** Sem ele o React
  trata a classe que o script pôs como erro de hidratação, reconstrói o DOM a
  partir do que ele renderizou e **apaga a classe**: a tela pisca branca e
  escurece depois, em toda navegação dura;
- **em desenvolvimento, o modo estrito remonta uma vez** e zera os atributos de
  `<html>`, `<head>` e `<body>` para só os que vêm do JSX — apagando a classe.
  Em produção não acontece. Quem conserta é o `useLayoutEffect` do
  `TemaProvider`. Sem ele, o tema escuro funcionaria em produção e falharia na
  máquina de quem desenvolve, que é a pior combinação possível.

**Os dois controles:** o botão da barra lateral é **atalho** e alterna entre
Claro e Escuro; a lista das Configurações é onde "Sistema" existe. Sem a
terceira opção, quem apertasse o botão uma vez ficaria fora do sistema para
sempre, e o Hub pararia de escurecer sozinho ao anoitecer.

A escolha fica **só no navegador**, por decisão do PO em 30 de novembro de
2026. Entrar pelo celular depois de escolher escuro no computador começa de
novo em Sistema.

## A Dica

A explicação de uma função, no lugar em que ela aparece. Os textos, de onde
cada um saiu e o que é dedução estão em [dicas.md](dicas.md); aqui ficam as
regras de **quando** usar uma.

1. **A dica explica; não substitui o rótulo.** Função que precisa de nome
   visível ganha texto, não dica.
2. **Até duas frases curtas**, cerca de 140 caracteres. **Título só quando ela
   explica uma regra** — quando só nomeia a ação, o título vira enfeite.
3. **Nunca guarda informação essencial.** Em botão de ação, no celular, ela só
   abre com toque longo, e quase ninguém descobre o toque longo. Quando a
   explicação é necessária, ela vem num **ⓘ**, que abre com um toque.
4. **Nunca fica dentro de um link.** O cartão do Hot Topic é um link inteiro,
   e botão dentro de âncora é HTML inválido — a explicação dele vai no título
   da seção.

**Uma por vez, e por construção:** existe um balão no documento inteiro,
desenhado pelo `DicaProvider` no layout raiz. Com um balão por gatilho, "só
uma visível" seria uma regra a cumprir.

**Os quatro caminhos** (WCAG 1.4.13): mouse parado abre em 400 ms — ou na
hora, se outra já estiver aberta; Tab abre no foco visível; toque longo de
500 ms em botão de ação; e um toque no ⓘ. Fecha com Esc, ao sair com o mouse,
ao rolar e ao tocar fora — **e o mouse pode entrar no balão** sem ela fechar,
que é o que permite ler uma dica comprida.

Duas coisas que o comportamento dela tem e que não são óbvias, as duas
achadas medindo: rolar fecha o que o **mouse** abriu, e não o que o **teclado**
abriu — com mouse a rolagem é a pessoa indo embora do alvo, com teclado ela
**é** o alvo chegando; e `aria-describedby` só existe **enquanto a dica está
aberta**, senão o leitor de tela anunciaria a explicação em todo foco e o
controle passaria a ter duas frases em vez de um nome.

## Fora deste sistema por enquanto

Modo história da Cabine (feature posterior), conjunto de ícones próprio e
regras de movimento. Os componentes Cartão da Pergunta e Abas da Cabine
ficaram obsoletos com o HUB v2.


## Logo

Os arquivos ficam em [logo/](logo/) e são a fonte do que está em
`design/icons/marks.tsx`:

| Arquivo | O que é |
| --- | --- |
| `hub-logo.svg` | A marca: quadrado `sun` com a chave. |
| `hub-icone-comunidade.svg` | A marca de comunidade: quadrado `lavender` com a cerquilha. |
| `hub-logo-horizontal.svg` | A marca ao lado da palavra "hub". |
| `hub-logo-animado.html` | O protótipo da animação ao passar o mouse. |

Cada símbolo tem dois encaixes no código, e a diferença é só a janela:
`marca` traz o quadrado inteiro de 1024 e põe o símbolo onde o arquivo o
põe; `solto` cola a janela na tinta, para quando o símbolo entra sozinho
num botão que já tem a cor do nível no fundo.

**A marca do Hub na barra lateral é um quarto maior** que uma marca de
nível — 40 contra 32 — porque ali ela não está ao lado de um nome: ela é a
logo. Ao passar o mouse, a chave cresce e a palavra "hub" sai de dentro
dela, com as curvas do protótipo e tempos mais curtos, porque a barra
termina de abrir em 150 ms. As duas param com movimento reduzido.
