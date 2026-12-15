# Vacilos

> Não foi erro de código. Foi erro de decisão.

Erros de **produto e de negócio** deste projeto. O [Faustão](faustao.md) guarda
os erros técnicos: o que o código fez de errado e qual teste passou a impedir.
Aqui ficam os outros — os que nenhum teste pega, porque o código fez
exatamente o que foi pedido.

**Por que existe:** erro técnico quebra e avisa. Erro de produto funciona
perfeitamente e custa dinheiro, tempo ou confiança, às vezes meses depois. Um
campo que ninguém usa, uma regra escrita num documento e outra no código, uma
feature construída na ordem errada, uma decisão tomada duas vezes de formas
opostas. Nada disso fica vermelho.

**Como usar:** antes de decidir ordem de feature, mudar uma RN ou cortar
escopo, passe os olhos aqui. Decisão nova que contraria uma antiga entra como
entrada.

Cada entrada tem cinco partes:

- **o que foi decidido**, e por quem
- **o que isso custou** — em tempo, em retrabalho, em risco ou em experiência
  de quem usa
- **por que não apareceu antes**: a parte que ensina, porque erro de produto
  sempre parece razoável na hora
- **como ficou**
- **o estado**, que diz se o vacilo pode voltar:

| Estado | O que significa |
|---|---|
| 📌 **Fixado** | A decisão está escrita onde quem for decidir de novo vai ler: numa RN do escopo, no prompt da feature no backlog, ou no CLAUDE.md. Decidir ao contrário exige contrariar um documento, não só esquecer. |
| 💭 **Solto** | A decisão vive só na conversa ou na cabeça de alguém. Vai ser tomada de novo, e pode sair diferente. |

**Toda entrada 💭 é dívida.** Quando houver onde escrever, escreva.

---

## 1. Ordem das features

### Universo, a estrutura que virou dívida antes de ser usada

A hierarquia Universo → comunidade → tópico → resposta foi desenhada no
escopo e construída na F06. Em 11 de outubro, com a F12 pronta, o PO decidiu
**eliminar o Universo** — todas as comunidades passam a viver num Universo
único e invisível.

*O que custou:* a F06 construiu três telas em formato de Universo (o Explorar
como lista de Universos, a `/u/<universo>`, o onboarding agrupado por
Universo), e a Coleção na F12 ganhou um agrupamento por Universo. Parte disso
vai para o lixo. A conta foi de 2 a 4 dias para desfazer.

*Por que não apareceu antes:* o Universo resolve um problema real — ele dá
tema à descoberta. O que o uso mostrou é que ele **cobra um pedágio na
criação**: para abrir uma comunidade, a pessoa tem de escolher um Universo
antes de falar do que quer falar. Isso só dói depois que existe gente criando
comunidade, e isso só existiu na F07.

*Como ficou:* virou a [F12.1](backlog.md), antes da F13. O motivo da pressa é
custo, não estética: a F20 (qualidade final) e a F21 (celular) passam por toda
tela, então morrer depois delas significaria construir o layout de celular de
duas telas que seriam apagadas em seguida.

**Regra:** estrutura que cobra uma escolha de quem cria é dívida até que
alguém crie. Antes de inventar um degrau de hierarquia, pergunte quem paga por
ele na hora de criar.

📌 **Fixado** — o escopo da F12.1 registra a decisão e o que fica fora dela
(arrancar a coluna do banco, etiquetas no lugar do Universo).

**Feito em 15 de outubro.** A migration consolidou as 19 comunidades no
Hubverso, o Universo saiu de toda tela, e as linhas antigas de `universes`
ficaram no banco, vazias — reversível de propósito.

### A marca `{` ficou sem dono

Com o Universo fora do produto, a marca amarela `{` perdeu o que
representava. Você pediu a troca das marcas em 11 de outubro — `{` para
comunidade, `#` para tópico, `*` para resposta — e voltou atrás em 15,
mandando manter como está.

*O que custou:* nada em código, porque a reversão veio ainda no plano. O que
sobra é um ponto solto: `level="universe"` **não é usado por nenhuma tela**,
mas continua no componente, na galeria e nos snapshots.

*Por que não apareceu antes:* a troca das marcas e a remoção do Universo
pareciam duas tarefas, e são a mesma. Só ficou claro quando o plano pôs as
duas no mesmo lugar.

*Como ficou:* as três telas que ensinavam a hierarquia — abertura,
boas-vindas e o estado vazio do Início — pararam de mostrar a marca de
Universo, porque ensinar um nível que não existe é prometer o que a pessoa
não vai encontrar. O nível continua no código, intacto, pronto para voltar.

**Regra:** quando um conceito sai do produto, a marca dele não se apaga em
silêncio nem fica exibida por inércia. Ou some das telas, ou o conceito volta.

💭 **Solto** — nada impede alguém de usar `level="universe"` de novo. Um dia
vira 📌 com a troca das marcas, se você decidir fazê-la.

---

## 2. Regra escrita de um jeito, implementada de outro

### ~~Idade mínima: 16 no documento, 18 no código~~ — **resolvido em 24 de novembro de 2026, para 16**

A RN29 diz 16 anos. Em outubro o PO decidiu 18, e o código fixou 18 em
`MINIMUM_AGE`. O documento nunca foi corrigido, e **os dois discordaram por
quarenta dias**.

Em 24 de novembro o PO decidiu **16**, que é o número da RN. Resolveu a
divergência pelo lado do documento.

*O que custou:* quarenta dias de uma armadilha montada, e nada mais — por
sorte. Ninguém implementou nada ligado a idade nesse período. Quem tivesse
implementado leria o escopo, acharia 16, escreveria 16, e **nenhum teste
reclamaria**: o teste conferia o código contra o código.

*E custou uma coisa que eu só vi ao consertar:* o número estava escrito à
mão em **quatro** lugares — a constante, as duas telas de cadastro e os
Termos. Mudar a decisão exigia achar os quatro. Isso é o que faz uma
divergência durar: não é a decisão esquecida, é o número espalhado.

*Por que não apareceu antes:* a decisão de outubro foi tomada numa conversa e
o código mudou na mesma hora. Parecia resolvido, porque o comportamento
estava certo — e comportamento certo é exatamente o que esconde erro de
produto.

*Como ficou:* o número mora em `lib/idade.ts`, sozinho, e a frase das telas
sai dele. [lib/idade.test.ts](../lib/idade.test.ts) varre o código e reprova
quem escrever "maiores de N" em texto de tela — **vista reprovando** com o 18
de volta numa das telas.

**Regra:** decisão que contraria uma RN tem de mudar a RN **ou** o código no
mesmo dia, e dizer qual dos dois. Código certo com documento errado é uma
armadilha com data marcada. E número que é regra de negócio mora num lugar
só — espalhado, ele transforma "mudar de ideia" numa caçada.

📌 **Amarrado** — o número num lugar só, com varredura. O que **continua
solto** é a ligação entre o texto da RN29 e a constante: se alguém editar o
"16" da tabela do escopo, nada reclama. Um teste que lesse a linha da RN29 e
a comparasse com `MINIMUM_AGE` fecharia isso.

### Verificação de idade por autodeclaração, que a própria regra proíbe

A RN29 exige verificação de idade de verdade. O Hub aceita a data que a pessoa
digita, por decisão registrada do PO, para permitir cadastros de teste.

*O que custou:* é o maior dos riscos abertos hoje. Uma rede com conteúdo para
adultos que não verifica idade é exposição legal, não detalhe de produto.

*Por que não apareceu antes:* a decisão foi certa para a fase — sem ela não
daria para testar nada. O perigo não é a decisão, é ela **sobreviver ao
lançamento** sem ninguém notar.

*Como ficou:* o verificador é plugável e **nega por padrão**; `AGE_VERIFIER` só
aceita o verificador falso com Supabase local, e o build cai se alguém tentar
em produção. O perfil guarda `ageVerificationMethod`, justamente para dar para
encontrar depois quem passou por autodeclaração.

**Regra:** atalho de fase tem de ser construído de um jeito que **cobre
alguém** para sair. Nega por padrão, e deixa rastro de quem passou pelo
atalho.

📌 **Fixado** — o `lib/env.ts` derruba o build e a pendência 1.1 é bloqueio de
lançamento.

---

## 3. Segurança trocada por conveniência

### Senha de produção no chat, e a decisão de não trocar

A senha do banco de produção e a chave secreta do Supabase foram colados no
chat. Avisei; o PO decidiu não trocar, por ser um ambiente de teste e um
histórico privado.

*O que custou:* nada ainda. O custo é uma dívida que vence sozinha: **a hora
de trocar é antes de existir dado de gente real**, e depois dessa hora o custo
deixa de ser "um comando" e passa a ser "notificar quem foi afetado".

*Por que não apareceu antes:* a conta estava certa para o momento — o banco só
tem dados de teste. O que falta não é a decisão, é a **data de validade**
dela.

*Como ficou:* registrado nas [pendências](pendencias.md), seção 3, junto com a
confirmação de email desligada e a proteção de deploy desligada — as três são
atalhos da mesma natureza.

**Regra:** atalho de segurança precisa de um gatilho de saída, não só de um
registro. "Antes do primeiro usuário de verdade" é um gatilho; "depois" não é.

💭 **Solto** — só a lista de pendências protege, e lista não avisa sozinha.

---

## 4. Feature pedida pela metade

### Marcar pessoas com @ sem notificação é enfeite

O PO pediu marcar pessoas com `@` nas respostas. Pintar o `@` e linkar o
perfil é a parte visível e barata.

*O que custou:* nada, porque a conta foi feita antes de construir. Se tivesse
sido construída sozinha, teria entregado uma funcionalidade que **não faz
nada**: quem é marcado não fica sabendo, então marcar não convida ninguém para
a conversa.

*Por que não apareceu antes:* a parte que dá sentido à feature não aparece no
pedido. Marcar é o que se vê; notificar é o que faz funcionar.

*Como ficou:* entrou na [F15](backlog.md), junto com as notificações, com as
quatro partes escritas no prompt da feature — incluindo a decisão de produto
de que marcar vale só entre membros da mesma comunidade e respeita bloqueio.

**Regra:** antes de aceitar uma feature, pergunte o que acontece depois do
clique. Se a resposta for "nada", o escopo está pela metade.

📌 **Fixado** — o prompt da F15 carrega as quatro partes e os critérios de
aceite.

---

## 5. Orçamento dado sem ler o código

### 6 a 9 horas que eram 2 a 3

Perguntado quanto custaria a F12.1, respondi "6 a 9 horas", contando uma
reescrita da camada de descoberta. Quando o PO perguntou se não dava para
fazer mais simples, eu abri o arquivo: `comunidadesDoUniverso()` **já** lista
comunidades por atividade, com busca. Tirar uma linha de SQL dela entrega o
Explorar inteiro. A reescrita que eu havia orçado não existia.

*O que custou:* por pouco, uma decisão de produto errada. Com 6 a 9 horas na
mesa, adiar era uma escolha defensável; com 2 a 3, não é. Um número inflado
não é conservador — ele **muda a decisão** de quem está decidindo.

*Por que não apareceu antes:* eu orcei pela superfície, contando arquivos que
mencionam "universo" — 35 de produto, 18 de teste. O número era verdadeiro e a
conclusão errada: a maioria é encanamento que não muda, e 69 das 144 menções
nos testes são andaime de setup.

*Como ficou:* o tamanho corrigido no [backlog](backlog.md), com o motivo
escrito, para o próximo orçamento não repetir o atalho.

**Regra:** estimativa sem abrir os arquivos é chute vestido de número. Antes
de dar prazo, ler as duas ou três funções que o trabalho realmente toca —
contar menções não é ler.

💭 **Solto** — nada impede um orçamento de superfície. O que protege é o
hábito de perguntar "quais funções mudam?" antes de "quantos arquivos citam?".

---

## 6. Função que existe e não funciona

### A busca de pessoas que só filtrava a primeira página

A tela de nova Cabine trazia as primeiras pessoas por ordem alfabética e
tinha um campo "Buscar pessoas". O campo filtrava **a lista que já estava na
tela** — então procurar alguém que não estivesse entre os primeiros nomes
não encontrava nada.

*O que custou:* nada, porque a jornada pegou antes de ir para produção. Mas
o modo de falhar é o pior que existe: o campo responde, a lista muda, e a
pessoa conclui que quem ela procura não está no Hub.

*Por que não apareceu antes:* com poucos dados, filtrar no navegador é
indistinguível de buscar de verdade. O teste só reprovou porque o seed tem
gente suficiente para a pessoa procurada ficar fora das primeiras.

*Como ficou:* a busca virou ida ao servidor, com espera de 250 ms para não
consultar a cada tecla, e a jornada passou a procurar pelo campo em vez de
clicar na lista.

**Regra:** filtro no navegador só vale quando **tudo** está no navegador. Se
a lista é paginada ou limitada, filtrar o que veio é uma busca que mente.

💭 **Solto** — nada impede o mesmo atalho numa tela nova. O que protege é
testar com dados em quantidade, não com dois registros.

---

## 7. Caminho que ninguém abriu

### Criar tópico sem porta na comunidade

Da F08 à F12, criar tópico só era possível pelo atalho da barra lateral, que
pergunta em qual comunidade. A rota `/c/<slug>/novo` existia e funcionava, mas
nenhuma tela levava até ela.

*O que custou:* quatro features de um caminho principal do produto escondido.
O Hub existe para alguém abrir um assunto; a vontade de abrir nasce **lendo a
comunidade**, com ela já escolhida — e era exatamente dali que não dava.

*Por que não apareceu antes:* o teste de criar tópico navegava direto para a
rota (`page.goto`), porque era o caminho curto de escrever. Teste verde,
botão inexistente. É o mesmo tipo de cegueira do Faustão: a barreira conferia
que a rota responde, não que alguém chega nela.

*Como ficou:* botão no título "Tópicos" e no estado vazio, só para membros, com
uma jornada que **clica** em vez de navegar.

**Regra:** rota sem link não existe. Toda rota nova precisa de um teste que
chegue nela clicando, não digitando o endereço.

💭 **Solto** — nada varre `app/` procurando rota sem link que aponte para ela.
Um teste assim tornaria isto 📌.

---

## 8. Regra que protegia demais

### A Cabine pedia licença a quem já era próximo

Até esta rodada, duas pessoas que **se seguem** precisavam de convite,
aceite e espera para trocar uma frase. A RN20 dizia "a Cabine só começa
quando o convidado aceita", sem exceção.

*O que custou:* o caminho mais curto do produto era o mais longo. A cadeia
que o Hub sustenta termina em Conversa, e o último passo tinha um pedágio
justamente entre as pessoas que já haviam dito sim uma à outra — seguir é
dizer sim. Quem testa o Hub com um amigo sentia o atrito logo na primeira
tentativa.

*Por que a regra estava assim:* ela protege de verdade, e contra o pior
risco da feature — a Cabine virar canal de assédio. A tabela de riscos do
próprio escopo já apontava o seguir mútuo como o caminho seguro ("sem seguir
mútuo, qualquer um poderia convidar"), e mesmo assim a RN nasceu sem essa
porta. O convite foi escrito como se fosse a única defesa possível.

*Como ficou:* a RN20 ganhou a segunda forma — começa ao aceitar **ou** quando
as duas se seguem. O que **não** mudou é o que importa: bloqueio (RN26) e
"ninguém pode me convidar" (RN23) continuam valendo com laço mútuo. Quem
fechou a porta fechou para todos.

**Regra:** proteção que trata consentimento forte e consentimento nenhum do
mesmo jeito não é proteção, é atrito. Quando uma regra exige permissão,
pergunte se já não existe um sinal de permissão mais forte na mesa.

📌 **Fixado** — a mudança está na RN20 e na RN21, e os testes de banco cobrem
os dois lados: o atalho funciona, e bloqueio e RN23 continuam vencendo.

---

## 9. Ordem escolhida sem decidir

### A resposta mais nova no fim da fila

As respostas nasceram em ordem cronológica crescente na F09 — a mais velha
em cima. Ninguém decidiu isso: é o padrão de quem escreve `orderBy: asc` sem
pensar, e ficou.

*O que custou:* num tópico com quarenta respostas, quem volta para ver o que
chegou rola tudo. O Hub é feito para voltar todo dia — o ciclo das 00h existe
para isso — e a tela premiava quem nunca tinha voltado.

*Por que não apareceu antes:* nenhum tópico de teste passou de dez respostas.
O defeito não quebra nada; ele só cansa, e cansaço não aparece em teste.

*Como ficou:* a mais nova em cima, por padrão, com **Mais antigas** ao lado
para quem quiser ler como conversa, do começo. As duas opções têm nome
escrito, não ícone: a diferença entre elas é o sentido da leitura, e isso
nenhum desenho de seta explica.

**Regra:** ordem de lista é decisão de produto, não detalhe de consulta. Toda
lista nova responde a uma pergunta antes de existir: quem chega aqui está
procurando o quê?

💭 **Solto** — a escolha não é lembrada por pessoa. Isso é a F17 ("Ordem
padrão"), e guardar preferência agora duplicaria aquele trabalho.

---

## 10. Tela que só fala do que você já tem

### O Início não mostrava nada que viesse de fora

Hot Topics das suas comunidades, o que as pessoas que você segue fizeram,
as suas últimas interações, os tópicos que você segue. Tudo verdadeiro,
tudo útil — e tudo de dentro do que a pessoa já escolheu. A tela que o Hub
pede para abrir todo dia não tinha **nenhuma** porta para o que apareceu
no Hub desde ontem.

*O que custou:* comunidade nova nascia invisível. Quem criava dependia de
mandar o link; quem poderia entrar só encontrava se fosse procurar no
Explorar — e ninguém abre o Explorar para descobrir o que não sabe que
existe. O Hub tem uma cadeia que começa no interesse, e o primeiro elo
dela não tinha vitrine.

*Por que não apareceu antes:* a RN19 lista o conteúdo do Início, e a lista
estava sendo cumprida à risca. Regra cumprida não chama atenção — ela só
congela a decisão de quem a escreveu, e aquela decisão era sobre uma rede
que ainda não tinha comunidades sendo criadas.

*Como ficou:* "Novas no Hub" no fim da tela, depois do que é seu e antes do
"você está em dia", com até cinco comunidades que você não frequenta. A
RN19 foi reescrita.

**Regra:** tela de retorno diária precisa de pelo menos uma janela para
fora do que a pessoa já segue — senão o produto só devolve o que ela já
trouxe, e fica menor a cada visita.

📌 **Fixado** — está na RN19 e em teste de banco: a seção existe, respeita
quem já é membro e some quando não há nada novo.

---

## 11. Atalho que leva a uma porta fechada

### A marca do Hub ia para uma tela que se recusava a abrir

A apresentação em carrossel trouxe um pedido junto: a marca do Hub, no topo
da barra lateral, deve levar a ela. Feito — `/inicio` virou `/boas-vindas`,
o teste passou, o build passou.

Só que `/boas-vindas` tinha, desde a F03, uma guarda: quem já concluiu o
onboarding é mandado para o Início. E **todo mundo que vê a barra lateral
já concluiu o onboarding** — a barra só existe dentro do app. O clique na
marca saía de `/inicio`, passava por `/boas-vindas` e voltava para
`/inicio`. O atalho novo fazia exatamente o que o antigo fazia, com um
redirecionamento no meio.

*O que custou:* nada ainda — apareceu ao percorrer a tela à mão, no último
passo da verificação, depois de a suíte inteira passar verde.

*Por que não apareceu antes:* nenhum teste olhava o destino. O que se
pediu foi "a marca leva ao carrossel", e era isso que o código fazia: o
`href` estava certo. Quem redirecionava era a outra ponta, que ninguém
tinha motivo para reler — ela não mudou.

*Como ficou:* `/boas-vindas` deixou de expulsar quem já concluiu. Para essa
pessoa a tela vira **revisão**: os mesmos seis cards de apresentação, sem o
sétimo (escolher comunidades de novo seria desfazer o que ela escolheu
desde então), e o fim é um caminho de volta ao Início. É também o que o
protótipo já dizia, com o botão "Rever como o Hub funciona".

E vale dizer em voz alta o que mudou para quem usa: **a marca não é mais o
atalho para a home.** Em quase todo site ela é, e é o que a pessoa clica
quando se perde. O Início continua um item abaixo, mas quem tem o hábito
vai estranhar.

**Regra:** mudar para onde um link aponta é metade da mudança. A outra
metade é abrir o destino e conferir que ele recebe quem chega — guarda de
rota é invisível de fora, e nenhum teste de `href` a enxerga.

👁 **Solto** — o novo destino tem teste de jornada, mas nada impede que uma
guarda futura volte a fechar a porta sem ninguém notar.

---

## 12. Regra absoluta que o produto precisava furar

### "Links são bloqueados em todo texto" não tinha onde a pessoa dizer quem é

A RN16 é uma das regras mais antigas do Hub, e é boa: sem ela, toda resposta
vira anúncio, todo tópico vira isca, e a moderação passa a ser sobre spam em
vez de ser sobre conversa.

Só que ela era **absoluta**, e o perfil é o lugar onde uma pessoa diz quem
é fora daqui. Sem nenhuma porta, o Hub pedia que as pessoas se conhecessem
pelas respostas e ao mesmo tempo proibia a única frase que resolve isso:
"meu trabalho está aqui".

*O que custou:* o jeito de contornar já estava acontecendo — endereço
escrito por extenso, com espaços, no Sobre mim. O bloqueio pega "site.com",
e as pessoas escrevem "site ponto com". A regra não impedia o link; impedia
que ele fosse clicável e seguro.

*Por que estava assim:* a RN16 nasceu certa para resposta, tópico e
mensagem, que é onde o spam mora, e foi escrita como "todo texto" porque na
época não havia campo nenhum que fosse só da pessoa. A regra não envelheceu
— o produto cresceu em volta dela.

*Como ficou:* o campo Links do perfil, com até 3 endereços, é a **única**
exceção da rede. E a exceção é estreita de propósito: só `http` e `https`
(`javascript:` executa código na página de quem clica, `data:` serve uma
página falsa no nosso domínio), o título continua sendo texto comum que
**também** não aceita endereço — senão ele seria a porta dos fundos —, e o
link abre em outra aba com `noopener` e `noreferrer`. O limite de 3 é a
chave primária da tabela, não uma contagem no código.

**Regra:** quando uma regra de segurança atrapalha o produto, a saída não é
afrouxá-la em todo lugar nem mantê-la e ver as pessoas contornando. É abrir
**um** lugar, escrever por que é aquele, e estreitar a exceção até ela só
servir ao caso que a justificou.

📌 **Fixado** — a RN16 e a RN27 foram reescritas, e `lib/data/perfil.db.test.ts`
cobre os dois lados: o que o campo aceita e o que ele recusa, inclusive
`javascript:`, o quarto link e o endereço escondido no título.

---

## 13. Regra que protegia a pessoa dos próprios dados

### "Seguidores não abre lista" valia até no seu próprio perfil

A RN28 dizia que o número de seguidores é informativo e não abre lista,
"para evitar comparação entre perfis". A regra é boa e o motivo é o
Princípio 2: o Hub não tem curtida nem contador por resposta justamente
para ninguém medir ninguém.

Só que ela estava escrita sem sujeito, e por isso valia também **no seu
próprio perfil** — onde não há perfil nenhum para comparar. A pessoa via
"2 seguidores" e não tinha como saber quem eram. Quem ela seguia, sim,
abria lista; quem a seguia, não.

*O que custou:* nada grave, mas a assimetria não tinha explicação. Saber
quem te acompanha é o tipo de coisa que qualquer pessoa espera poder ver, e
a ausência parecia defeito, não decisão.

*Por que passou:* a regra foi escrita olhando o perfil de outra pessoa, que
é onde o risco mora, e generalizada sem reparar que o perfil próprio é o
mesmo componente. O teste que a protegia conferia exatamente o caso certo
("seguidores é número, e não abre lista" no perfil alheio) e por isso nunca
acusou nada.

*Como ficou:* no perfil próprio, seguidores e seguindo abrem lista; as duas
são privadas e recusadas no servidor para qualquer outra pessoa. No perfil
de outra, nada muda: número, sem lista.

**Regra:** regra que diz "não mostre X" precisa dizer **para quem**. Sem
sujeito ela acaba valendo contra o próprio dono — que é a única pessoa para
quem o dado nunca foi perigoso.

📌 **Fixado** — a RN28 foi reescrita, `getFollowers` recusa quem não é o
dono, e há teste de banco e de jornada dos dois lados.

---

## 14. A primeira tela prometia o que o produto não faz

### "Dá para editar por 5 minutos" nunca foi verdade

O card de Tópicos do onboarding dizia, desde que nasceu: *"acesse o tópico
e deixe sua contribuição. Dá para editar por 5 minutos."*

A RN14 diz o contrário, e sempre disse: *"A resposta não pode ser editada.
Para corrigir, o autor apaga e responde de novo."* Não existia nenhuma
edição no código — nem action, nem coluna, nem política de banco. O menu da
própria resposta tem só "Apagar resposta", com o texto "Para corrigir,
apague e responda de novo" logo ali.

*O que custou:* a **primeira** tela que alguém vê no Hub ensinava uma
função inexistente. Quem acreditasse ia escrever com menos cuidado,
contando com um conserto que não existe, e descobriria no pior momento —
depois de publicar.

*Por que passou:* o texto do onboarding veio do protótipo, e protótipo é
desenho, não contrato. Ninguém conferiu cada frase contra a RN
correspondente, porque texto de tela não parece código — e nenhum teste lê
texto de tela procurando promessa.

*Como ficou:* a frase saiu. A jornada do onboarding agora reprova se ela
voltar.

**Regra:** texto de onboarding é promessa, e promessa se confere contra a
regra, uma por uma. Quando o protótipo descreve um comportamento, ele é
pedido de feature — não descrição do que existe.

📌 **Fixado** — `e2e/onboarding.spec.ts` procura a frase e reprova se ela
reaparecer.

**Voltou em outro lugar.** Em 5 de novembro a mesma promessa apareceu em
`docs/design-system/README.md`, onde estava desde antes e eu não tinha
olhado. Saiu de lá também, e o README agora diz a RN14 em letra. O erro de
ofício — apagar a frase sem varrer as cópias dela — está no `faustao.md`.
Em 5 de novembro o PO voltou a pedir a edição em 5 minutos, no protótipo
v6 da tela do tópico, e **recusou** quando eu mostrei esta entrada: a RN14
fica como está.

---

## 15. Texto que envelheceu junto com a regra

### A tela de criar comunidade falava de um corte que estava desligado

"A comunidade fica disponível na aba Explorar ao atingir 20 membros."

A RN05 existe e está inteira no código — mas `EXPLORE_MIN_MEMBERS` vale
**0** desde 4 de outubro, por decisão sua: com o Hub recém-nascido, o corte
deixava o Explorar vazio justamente para quem chegava primeiro. Toda
comunidade aparece desde o primeiro membro.

*O que custou:* quem criava comunidade achava que ela estava escondida, e
não estava. Pior: desanimava de divulgar, esperando um número que não era
exigido.

*Por que passou:* a constante foi zerada com um comentário cuidadoso
explicando o porquê — e o **texto da tela** ficou. Mudar o valor de uma
regra e esquecer a frase que a descreve é fácil justamente quando a frase
mora longe do código que ela descreve.

*Como ficou:* o texto saiu, e com ele o teste que o guardava — ele
afirmava que a tela dizia aquilo, ou seja, **protegia a mentira**.

**Regra:** quando uma regra é desligada por configuração, procure o texto
que a anuncia. A regra dorme no código; a frase continua acordada na tela.

👁 **Solto** — não há como um teste saber que uma frase virou mentira. O
que existe é o hábito: mexeu num limite, procure quem o cita.

## 16. Confirmação que protegia de nada, e o buraco que ela escondia

### "Sair pede confirmação" valia até para quem só tinha entrado

*O que estava escrito:* o escopo dizia, na descrição da página da
comunidade, **"Sair pede confirmação"**. Sem exceção. Implementado assim
desde a F07: tocar na marca # abria uma folha com "Continuar membro" e
"Sair".

*O que o PO decidiu, em 29 de outubro:* a confirmação sai. A razão é curta
e correta — **a comunidade é pública**. Entrar e sair não custa nada, não
perde conteúdo e não avisa ninguém; perguntar "tem certeza?" para uma ação
reversível e gratuita é atrito que treina a pessoa a clicar em "Sim" sem
ler, e aí a confirmação que **importa** também passa batida.

*O que a conversa descobriu:* a confirmação protegia de uma coisa de
verdade, e de outra que ninguém tinha visto.

A que ela protegia é a RN06: quando um moderador sai, a moderação passa
para o membro mais ativo, **e isso não tem volta**. Era a última linha da
descrição da folha, e sumiria junto com ela.

A que ninguém tinha visto é a comunidade de uma pessoa só. Nela o moderador
é o único membro, não há herdeiro a escolher, e sair deixava um endereço
vivo com zero membros, sem quem o moderasse e sem quem o lesse — atendendo
denúncia que ninguém atenderia. Ninguém tinha escrito o que fazer nesse
caso porque ninguém tinha olhado para ele.

*O que ficou:* sair é um clique, e duas exceções perguntam — a entrega da
moderação e a exclusão da comunidade vazia, que virou a **RN35**. Nos dois
casos o texto diz **o que acontece**, não "tem certeza?": o que a pessoa
precisa saber é o que ela perde.

**A lição:** antes de tirar uma confirmação, leia o que ela dizia. Ela é o
único lugar do produto onde alguém já escreveu as consequências de uma
ação — e, se alguma delas não couber em "é reversível e gratuito", é ela
que precisa de regra, não de folha.

## 17. Estrutura do Hub inteiro a serviço de uma tela

### O painel de contexto existia para uma página só

*O que havia:* uma terceira coluna no layout de todas as 23 telas
autenticadas, alimentada por **rota paralela** (`app/(app)/@painel/`), com
um `default.tsx` devolvendo nada, um `empty:hidden` para a coluna sumir, e
uma coluna no banco (`profiles.hide_context_panel`) guardando a preferência
de cada pessoa de escondê-la.

*Quem usava:* a página da comunidade. Só ela. O painel mostrava a descrição,
a contagem de membros, uma explicação de como o Hot Topic funciona e os
tópicos seguidos naquela comunidade.

*O que o PO decidiu:* o painel sai, e as informações descem para baixo da
capa.

*O que isso revelou:* a estrutura custava mais que o conteúdo. Rota
paralela é das coisas mais difíceis de entender no App Router — ela tem
regras próprias de `default`, de revalidação (`revalidatePath(..., "layout")`)
e de como se comporta em navegação —, e o Hub carregava tudo isso, em toda
tela, para desenhar quatro blocos de texto numa.

A justificativa original está no código e era boa: o painel precisava
continuar visível com uma folha aberta, e folha que empurra conteúdo o
faria sumir. Ela deixou de valer quando as folhas viraram menus suspensos
na mesma rodada — e ninguém teria reparado, porque a estrutura não reclama.

**A lição:** quando uma peça de infraestrutura serve a **um** lugar,
pergunte se o motivo dela ainda existe. O motivo some antes da peça, e em
silêncio.

## O endereço da comunidade seguia o nome, e ninguém tinha decidido isso

**O que era:** o gatilho `communities_slug` recalculava o endereço a cada
renomeação, e um teste de banco afirmava isso — "renomear muda o
endereço". Sem comentário, sem razão escrita.

**Por que ninguém notou:** da F07 até 31 de outubro, **nada no produto
renomeava uma comunidade**. O nome era escrito na criação e ficava. O
teste não documentava uma decisão; documentava o que o código fazia.

**O que a mudança revelou:** a janela de moderar trouxe a primeira tela que
renomeia. Com o gatilho como estava, corrigir um acento no nome mudaria
`/c/<endereco>` e **quebraria todo link já compartilhado** — inclusive os
convites da F14, que são o mecanismo de crescimento do Hub.

**O que ficou:** renomear mantém o endereço. É a mesma regra que o
CLAUDE.md já escrevia sobre o `@u`: endereço que já existiu nunca volta a
ser livre. O teste foi reescrito ao contrário, com a razão junto.

**A lição:** teste que descreve comportamento não é o mesmo que teste que
protege decisão. Quando um deles for reescrito, pergunte qual dos dois ele
era — e se a resposta for "ninguém sabe", é porque a decisão nunca foi
tomada.

👁 **Decisão nova, tomada em 31 de outubro.** Se o PO preferir que o
endereço acompanhe o nome, é inverter uma condição no gatilho — mas aí
vale decidir também o que acontece com os links antigos.

## Criar tópico era uma página, e eu declarei que continuaria

**O que era:** `/c/<comunidade>/novo`, uma tela própria com título, "na
comunidade de X" e o formulário. No PR 6 eu escrevi, em texto, que ela
continuaria sendo página: "é um endereço que o escopo documenta (tela 16), e
o atalho da barra lateral depende dele".

**Por que estava errado:** os dois argumentos eram verdadeiros e nenhum dos
dois era sobre quem usa. O endereço continua existindo — só redireciona. O
atalho continua funcionando — só chega noutro lugar. O que eu nunca
perguntei foi o que acontece com **a pessoa**: a vontade de abrir um assunto
nasce lendo a lista de tópicos, e sair da lista para escrever e voltar a ela
é uma ida e volta que ninguém pediu. O protótipo do PO mostrava a janela
desde o começo; eu tratei a estrutura do código como se fosse a decisão.

**O que ficou:** janela sobre a comunidade, com a lista atrás. `/novo`
redireciona para `/c/<comunidade>?novo=1`, e quem chega de fora vê a janela
em cima da lista, nunca uma tela órfã.

**A lição:** "o endereço existe" e "o atalho funciona" são razões de
estrutura, e estrutura se muda. Quando eu justifico manter uma tela só com
razões de estrutura, é sinal de que não tenho nenhuma razão de uso — e é aí
que vale perguntar ao PO em vez de declarar.

👁 **Decisão do PO em 31 de outubro**, por print do protótipo.

## O segundo campo do tópico não era uma descrição

**O que era:** o campo chamava "Descrição", e o schema o chamava
`description`. O protótipo do PO chama "Primeira contribuição", e a tela do
tópico desenha esse texto no cartão escuro do topo.

**O que isso revelou:** o rótulo errado vinha ensinando a coisa errada.
"Descrição" pede um resumo — "tópico sobre fotografia noturna" —, e o que a
tela faz com o texto é usá-lo para **começar a conversa**. Quem escreve um
resumo escreve algo que ninguém responde.

**O que ficou:** o rótulo é **"Abertura"**, com o exemplo "Comece a
conversa: o que te fez abrir este tópico?". A RN08 não mudou: continua
obrigatório, continua 240 caracteres. O protótipo o fazia opcional, com 500,
e isso deixaria o tópico nascer só com um título — o cartão escuro ficaria
vazio, e é ele que provoca.

**A lição:** rótulo de campo é instrução de escrita, não etiqueta. Quando o
nome do campo e o uso do texto discordam, quem obedece é a pessoa que
escreve — e ela escreve o que o rótulo pediu.

---

## 18. O princípio que eu teria defendido até o fim

### A estrela entrou, e o Princípio 2 continuou de pé

**Quando:** 5 de novembro de 2026, no protótipo v6 da tela do tópico.

A RN15 dizia, desde o primeiro dia: *"Não há curtidas nem contador por
resposta."* O Princípio 2 do escopo se chama **"Participação, não
popularidade"**, e a RN15 era a frase dele. O schema do Prisma, a camada
de dados e dois componentes do design system traziam a regra em
comentário: *"nunca curtida"*.

O PO mandou o protótipo pedindo **estrela em cada contribuição**, com
contador, ordenação por mais estrelas, e ordenação por estrelas como
padrão. É a curtida, com outro nome e outro desenho.

*O que eu fiz:* parei antes de escrever a primeira linha e mostrei o
conflito — a regra, o princípio e a frase inteira. Ofereci três saídas:
virar a regra, guardar o número só para o autor, ou não fazer. **Ele
escolheu virar a regra.**

*O que custou não fazer:* nada, e é esse o ponto desta entrada. Se eu
tivesse implementado calado, o Hub teria hoje uma regra escrita em quatro
arquivos dizendo o contrário do que o produto faz — e a próxima pessoa a
ler o escopo acreditaria no escopo. Se eu tivesse recusado em nome do
princípio, teria trocado uma decisão do dono do produto pela minha leitura
de um documento que ele mesmo escreveu.

*Como ficou, e onde a linha parou:* a estrela entrou com **quatro
limites**, e cada um deles existe para proteger exatamente o que o
Princípio 2 protegia:

| O limite | O que ele impede |
| --- | --- |
| Uma por pessoa por contribuição | Que intensidade vire volume |
| **Não existe lista de quem deu** | Que alguém seja medido por quem o aplaudiu — é o limite que mais importa |
| Não soma no perfil | Que a estrela vire placar de pessoa |
| Não entra no ciclo das 00h | Que o Hot Topic vire concurso de popularidade em vez de medida de conversa |

Os três primeiros estão no banco e nas consultas; o quarto é a ausência
deliberada de um `JOIN` em `hub_virar_ciclo()`. O Hot Topic continua sendo
**o tópico com mais pessoas diferentes respondendo**.

A diferença entre a curtida que o Hub recusou e a estrela que ele aceitou
é uma só, e cabe numa frase: **a estrela mede a contribuição, a curtida
mede quem a escreveu.** O que faz a segunda acontecer é a lista de quem
curtiu, e essa não existe.

**Regra:** quando o pedido contraria uma regra escrita, o trabalho não é
obedecer nem recusar — é **mostrar a regra, a consequência de virá-la e
onde dá para parar**, e deixar a decisão com quem é dono dela. E quando a
decisão vier, reescrever a regra no mesmo dia: regra que sobrevive ao
produto é pior que regra nenhuma, porque ela é lida como verdade.

📌 **Fixado** — a RN15, o Princípio 2 e a linha "Curtidas e lista de quem
curtiu" do escopo foram reescritos. `lib/data/estrelas.db.test.ts` cobre
os quatro limites, e a consulta da lista traz **só a minha** estrela, não
as dos outros — a lista de quem deu não é escondida na tela, ela não sai
do banco.

## 19. Uma decisão de layout virou uma regra de busca

### O Hot Topic deixou de ser seção, e a regra da busca mudou junto

**Quando:** 7 de novembro de 2026. O PO pediu, por escrito: *"Ele deve
ficar na mesma lista, ao topo, com a cor de cartão escuro."*

Era uma frase sobre **onde o cartão fica**. Mas o destaque tinha uma
regra própria por ser seção: enquanto ele vivia **acima** da lista,
buscar um tópico o **escondia** — seção que ignora a busca confunde o
resultado, e a jornada `buscar tópicos esconde o destaque` existia desde
a F10 para garantir isso.

Virando linha da lista, essa regra deixou de fazer sentido: ele agora é
um item do resultado, e a regra do resultado é a da lista — aparece
quando a busca o acha. A jornada antiga ficou **vermelha**, e foi assim
que eu descobri que havia uma decisão escondida dentro do pedido.

*O que eu fiz:* troquei a regra e a escrevi aqui, em vez de só consertar
o teste. A nova é mais simples de explicar e tem o comportamento que o PO
veria como certo: buscando "assunto", o destaque aparece; buscando
"cerveja", não aparece nenhum tópico, destaque incluído.

*E o limite que ficou de pé:* ele é **fixado** no topo do que já veio,
nunca injetado. Filtrar por "Seguindo" sem seguir o Hot Topic não o traz
de volta — filtro que mostra o que excluiu é o filtro mentindo. Essa
parte não mudou, e tem jornada própria.

**Regra:** pedido de layout pode carregar regra de comportamento. Quando
um elemento muda de lugar na hierarquia — de seção para item, de página
para painel —, ele **herda as regras do novo lugar** e perde as do
antigo. Vale perguntar quais eram, antes que um teste vermelho pergunte.

📌 **Fixado** — a jornada virou "buscando, o destaque só aparece quando
está no resultado", e confere os dois lados. A fixação-nunca-injeção tem
a sua: o filtro "Seguindo" não o traz.

### E "Primeiros passos" saiu sem substituto

Pedido do mesmo dia, item 1: o bloco de sugestões da comunidade nova sai.

Ele existia para resolver a tela vazia — comunidade recém-criada não tem
tópico nenhum, e o bloco dava três títulos prontos para clicar. Saindo
ele, **o que sobra é o estado vazio da lista**, que diz "Nenhum tópico
ainda / Seja a primeira pessoa a abrir um assunto aqui" e tem o botão de
criar logo acima.

*O que eu avisei:* que o caminho encurtou mas não desapareceu, e que o
`?nome=` — o parâmetro que só o bloco usava — **continua aceito**, porque
endereço que já existiu nunca vira 404 e alguém pode ter guardado um.

**Regra:** tirar um atalho não é tirar o problema que ele resolvia. Antes
de apagar, olhe o que fica no lugar — e se o que fica for suficiente,
diga em uma linha por quê, para a próxima pessoa não o reintroduzir
achando que foi esquecimento.

## 20. Velocidade mudou uma regra que ninguém tinha escrito

### Arquivo que não abre deixou de ser publicado

*8 de novembro de 2026, Bloco B da rodada de velocidade.*

O Hub passou a **reduzir** a imagem antes de guardá-la, e reduzir exige
decodificar. Com isso, um arquivo que tem a assinatura de JPEG nos
primeiros bytes mas não é imagem nenhuma deixou de ser aceito: ele morre
no envio, com "Não foi possível ler esta imagem. Tente outra."

**Antes ele era publicado.** A contribuição nascia mostrando "Imagem
indisponível", para sempre — contribuição não se edita (RN14), então o
engano era definitivo, e o arquivo ficava ocupando o depósito.

*Como eu descobri:* não decidi isto. Uma jornada reprovou, e a jornada
estava certa sobre o comportamento **antigo** — ela enviava justamente um
JPEG falso, de propósito, para exercitar o estado "Imagem indisponível".
A mudança de desempenho mudou uma regra de produto de carona.

*O que eu fiz:* mantive a mudança, porque recusar no envio é melhor que
publicar quebrado — erro apanhado na hora é uma frase, apanhado depois é
permanente. E o estado "Imagem indisponível" **continua existindo** e
continua necessário: a imagem pode sumir do depósito depois de publicada.
Ele só deixou de ser alcançável enviando lixo.

**Regra:** mudança técnica que passa a **recusar** o que antes era aceito
é mudança de produto, mesmo quando o objetivo era desempenho. Quando uma
jornada reprova numa rodada de otimização, a primeira pergunta não é
"como faço o teste passar" — é **"que regra eu mudei sem perceber, e ela
é melhor?"**. Se for melhor, ela entra aqui. Se não for, quem muda é o
código.

## 21. O Blog e o Status entraram fora da fila

### Escopo novo na frente do que trava o lançamento

*Decidido pelo PO em 9 de novembro de 2026.*

Blog e Status **não estavam no backlog**. A F12 entregou "Perfil, seguir e
Coleção", e a fila ia do F17 (Configurações e LGPD) ao F21 (celular).

*O que eu avisei, e ele decidiu com o custo à vista:* entrar na frente
adia **F17 e F18**, que são os dois que travam um lançamento público —
LGPD e Termos não são features, são obrigação, e a F18 depende de texto
que só ele escreve.

*Por que a decisão é defensável:* o Hub ainda não lançou, e Blog e Status
são a aposta de produto que ele quer testar antes de polir o resto. Adiar
uma obrigação legal é barato enquanto não há público; fica caro no dia em
que houver.

**Regra:** escopo novo na frente da fila é escolha legítima, e ela tem de
ser feita **sabendo o que empurra**. O que não pode é a fila mudar sem
ninguém dizer em voz alta o que ficou para trás.

---

### O perfil ganhou painel, e a F12 dizia que não teria

*12 de novembro de 2026, Bloco 6.*

A F12 decidiu: "na web, os perfis ficam centralizados… e **sem painel
lateral**". O post do blog abre num painel lateral.

*A ressalva que faz as duas coisas conviverem:* **sem post aberto, o
perfil é exatamente o de antes.** O painel é irmão da coluna e só nasce
quando há `?post=` no endereço — é como a comunidade já funciona com
`?t=`. A F12 continua valendo para o perfil; ela só não previa que o
perfil teria conteúdo que se abre.

O PO corrigiu meu plano justamente aqui: a primeira versão dizia "o
perfil vira duas colunas", e ele respondeu "o perfil continua do jeito
que está, somente quando abre o post que ele vai para lateral". A jornada
"sem post aberto, a coluna do perfil continua centralizada" guarda isso.

**Regra:** quando uma decisão antiga parece atrapalhar uma nova, procure
a ressalva antes de revogá-la. "Vale, menos neste estado" costuma ser
mais verdadeiro — e mais barato — do que "não vale mais".

---

### O link do post não abre para quem não tem conta

*12 de novembro de 2026, Bloco 6.*

O plano dizia que o endereço canônico do post viraria **convite** sem
conta, como o do tópico. Mudei durante a implementação.

*Por quê:* `/c/...` é compartilhável porque **a comunidade é pública** —
quem abre sem conta vê a capa, o nome e a pergunta. O **perfil não é
público**, e nunca foi. Abrir o post deixaria alguém ler o que uma pessoa
escreveu sem poder ver quem ela é.

*E teria um custo técnico que eu não tinha visto ao planejar:* a lista de
rotas públicas funciona por **prefixo**. Liberar `/<handle>/<post>`
liberaria `/<qualquer>/<coisa>`, que é onde moram `/perfil/editar` e
`/cabines/<id>`.

Hoje quem recebe o link sem ter conta vai para a tela de entrar, como já
acontece com um link de perfil.

**Regra:** "faça igual ao que já existe" só vale quando a razão de
existir é a mesma. O tópico é público porque a comunidade é; o post é de
uma pessoa, e pessoa no Hub não é pública.

---

### O editor de texto rico virou dívida, e a dívida é barata

*12 de novembro de 2026, Bloco 7 do Blog.*

O plano aprovado trazia o Tiptap: negrito, itálico, lista, citação, link e
imagem no meio do texto. O PO perguntou se dava para fazer algo mais
simples no MVP, e a resposta foi sim — por um motivo que só ficou claro
depois do Bloco 6.

**O caro e o arriscado já estavam feitos.** O formato de guardar (JSON
estruturado), o desenho de JSON para React sem nunca gerar HTML, a
assinatura das imagens e a regra da prévia saíram no bloco anterior. O que
faltava era só a superfície de escrever.

*O que entrou:* um editor de **blocos** — uma caixa por parágrafo, mais
botões para acrescentar subtítulo, imagem e GIF, com reordenar e tirar.

*O que ficou de fora:* negrito, itálico, lista, citação e link.

*Por que a dívida é barata, e isto é o ponto:* o formato guardado é
**idêntico** ao que o editor completo produziria, e o renderizador já sabe
desenhar tudo que falta — ele só não tem quem produza. Ligar o Tiptap
depois é acrescentar uma superfície de escrita: **sem migração de dado, sem
mexer no desenho, sem mexer na leitura.**

*E o MVP ganhou uma coisa que o Tiptap não daria:* com blocos, o navegador
manda o **índice** do arquivo e o servidor constrói o `src`. Com um editor
de texto rico o documento viria pronto do navegador, e um nó de imagem
forjado apontando para um servidor qualquer seria buscado pelo navegador de
todo mundo que lesse o post — um rastreador de IP dentro do Hub. A
validação existiria para barrar isso; aqui o caminho não existe.

**Regra:** antes de aceitar uma dependência grande, pergunte **o que dela é
mesmo necessário agora**. Quando o formato de dados é estável e o desenho
já está pronto, o editor é a parte mais trocável do sistema — e a mais cara
de construir cedo demais.

## 22. Quinze correções, e três eram o mesmo defeito

*12 de novembro de 2026, depois de o PO usar o Hub com o Blog no ar.*

### "Clico e não acontece nada" era um componente só

Três itens do documento do PO — a comunidade no Início, a comunidade no
Explorar e o tópico em destaque — eram **a mesma coisa**: elementos que
pareciam clicáveis e não eram.

Os dois primeiros eram **a mesma linha**
(`features/descoberta/linhas.tsx`), usada em quatro seções. As irmãs dela,
no mesmo arquivo, já eram link desde sempre; só a de comunidade ficou de
fora. Consertar um arquivo consertou o Início, as duas seções do Explorar
e a Busca — esta última sem ninguém ter reclamado.

**Regra:** quando o PO relata o mesmo sintoma em telas diferentes, a
primeira pergunta é se é a mesma peça. Duas queixas podem ser um
conserto; e o terceiro lugar, que ninguém viu ainda, vem junto de graça.

---

### Reclamação de uma tela, inconsistência do sistema

O PO reclamou do menu de três pontos **do tópico**. O levantamento achou
três comportamentos diferentes na mesma casa: a contribuição fechava nos
dois gestos, o cabeçalho da comunidade num só, e o tópico em nenhum.

A peça que resolve (`ancora`) existia desde 7 de novembro — tinha sido
posta num menu e esquecida nos outros três.

*O que ficou:* uma varredura que reprova todo `MenuSuspenso` sem
`ancora`. O quarto menu não nasce errado.

**Regra:** quando um comportamento do sistema está errado numa tela,
conte quantas telas têm a mesma peça antes de consertar uma. E se a
correção for uma prop que dá para esquecer, a varredura custa meia hora e
vale para sempre.

---

### "Os botões não funcionam" eram três peças, e a terceira era invisível

O PO reportou os botões de imagem e GIF desativados na criação de tópico,
com a observação de que "essa feature já existe".

Faltavam três coisas: o formulário, a Server Action — que mandava
`media: null` literal — e **a exibição, que nunca existiu**. `media_url`
era gravado desde a F08 e **nunca lido de volta**.

*Por que isso importa:* ligar só os botões teria parecido funcionar. A
imagem subiria, o banco guardaria, e ela sumiria — o pior tipo de
conserto, porque só aparece quando alguém abre o tópico depois.

**Regra:** antes de "ligar" uma feature que já existe pela metade, siga o
dado até a tela. Guardar não é mostrar, e a metade que falta costuma ser
a de depois do banco.

---

### Duas correções que não eram correção

De quinze itens, dois saíram de escopo com o PO:

- **"Para você" com perfis e tópicos** é feature, não conserto: sugerir
  pessoas não existe no Hub, e "quem seguir" é a decisão de produto mais
  delicada de uma rede social.
- **"Últimas interações em ordem cronológica"** já estava certo. O que
  mexia na lista era um filtro que tira os repetidos, e o PO decidiu
  mantê-lo.

**Regra:** antes de consertar, confira se está quebrado. Dois dos quinze
itens viraram cinco minutos de leitura em vez de um dia de trabalho — e
um deles teria sido trabalho **errado**.

---

## 23. O encontro ganhou uma terceira forma de abrir conversa

### Eu inventei uma tela, e nenhuma outra do Hub funcionava assim

O PO pediu, em PDF: "eventos funcionando como tópicos, com uma área de
comentários dentro". Eu entreguei em quatro PRs, e no segundo o encontro
passou a **ocupar o centro** da comunidade, com um título "Evento", um link
"Todos os eventos" e, no quarto PR, uma seção chamada "Comentários".

Funcionava. Tinha 24 jornadas verdes, 30 testes de banco, retrato no catálogo
de referência. E em 29 de novembro de 2026 ele olhou e disse: "a implementação
de contribuições nos eventos está errada, ela deve abrir e se comportar
exatamente igual aos tópicos. (…) quando clicar no card de um evento deve-se
abrir o card lateral".

**O que eu errei não foi o código.** Foi ter lido "como tópicos" como uma
descrição do *modelo de dados* — e ali eu acertei, a conversa é um tópico de
verdade — em vez de uma descrição da *tela*. O Hub tem uma forma de abrir
conversa: o painel lateral, com a lista ao lado. Tópico abre assim. Post abre
assim. Eu criei uma terceira, e a única justificativa que escrevi para ela era
interna: "assim a coluna da direita permanece".

*Por que isso importa:* a coluna permanecer era um ganho que **eu** valorizei,
e ele aprovou como critério sem que nenhum dos dois tivesse olhado o que o
preço era. O preço era uma tela que não se parece com nenhuma outra — e numa
rede social a pessoa não lê a tela, ela reconhece. Reconhecer é o que faz
clicar sem pensar.

E custou mais do que teria custado acertar: o painel foi 2 horas; a terceira
forma foram dois PRs, um retrato, uma seção de documentação e cinco jornadas
que tiveram de ser reescritas.

**O que a reversão mostrou que eu não tinha visto.** Com o encontro no painel,
três coisas que a terceira forma escondia apareceram de graça: a conversa
compartilhada numa Cabine abre o encontro (eu tinha deixado o cartão apontando
para o vazio), a largura se arrasta com o mesmo cookie do tópico, e Esc fecha.
Nenhuma dessas eu teria escrito para uma tela nova — elas vieram porque o
componente já as tinha.

**Regra:** quando o pedido diz "igual a X", a resposta certa é **o componente
de X**, não uma tela que se comporte parecido. Se a reutilização não couber,
isso é a notícia a dar — e quem decide o preço é ele, não eu. E critério de
aceite que descreve um ganho interno ("a coluna permanece") merece a pergunta
que eu não fiz: isso é o que você quer, ou é o que eu consegui?

---

## 24. O ciclo diário virou de 4 horas, e isso toca mais do que o ciclo

### A RN09 mudou, e dois limites quase mudaram com ela

Em 3 de dezembro de 2026, perguntado se o Destaque do dia contava
contribuições ou pessoas diferentes, o PO respondeu reescrevendo a regra: **"O
ciclo vira a cada 4 horas. O tópico em destaque é o tópico com mais pessoas
diferentes respondendo no ciclo anterior."** Eram 24 horas, viradas às 00h,
desde a F10.

*O que isso custou:* quatro arquivos de banco, três specs de jornada, dois
documentos e o nome do destaque em toda a tela. Mas o custo que importa é o
que **não** aconteceu, e por um fio.

*Por que não apareceu antes:* `hub_cycle_date()` parecia ser "o relógio do
ciclo". Ela não é. Ela é o relógio de **três** coisas, e só uma delas é o
ciclo:

- `topics.cycle_date`, que sustenta o índice único da **RN07** — 10 tópicos
  por pessoa por dia em cada comunidade;
- `cabin_invites.cycle_date`, que sustenta a **RN21** — 10 convites por dia;
- o aviso diário dos tópicos seguidos, da **RN34**, que pega carona na mesma
  função agendada.

Trocar essa função para janelas de 4 horas era a mudança de uma linha e a mais
óbvia de todas. Ela teria transformado a RN07 e a RN21 em **60 tópicos e 60
convites por dia**, e o aviso diário em **seis avisos por dia** — e a suíte
inteira continuaria verde, porque os testes de limite afirmam "o décimo
primeiro é recusado", e isso continua verdade dentro de cada janela. Nenhum
teste do Hub afirmava a **duração** da janela.

*Como ficou:* duas noções com nomes diferentes. `hub_ciclo_atual()` é a
janela; `hub_cycle_date()` continua sendo o dia, e o comentário dela no banco
agora diz o que ela sustenta. O teste "num dia há 6 janelas de ciclo e 1 dia de
limite" mede as duas de uma vez e reprova quem as fundir.

**E duas consequências que o pedido não mencionava, decididas na hora:**

1. **O aviso virou um por dia por pessoa.** Seis eleições por dia com um aviso
   por vitória mandariam seis mensagens pelo mesmo tópico para a mesma pessoa.
   O destaque deixaria de ser notícia para virar barulho — e o interruptor da
   RN34, que a pessoa não desligou, seria a única saída.
2. **A RN10 ficou seis vezes mais curta.** "Não vence o ciclo seguinte" era um
   dia de folga e passou a ser quatro horas: o tópico realmente dominante de
   uma comunidade alterna com o segundo colocado três vezes ao dia. Não é
   defeito, é a regra funcionando na janela nova — mas é um comportamento que
   ninguém pediu e que vale estar escrito antes de alguém reportá-lo como bug.

**Regra:** quando uma mudança troca a **duração** de uma janela, a primeira
pergunta não é "onde essa janela é calculada", é **"quem mais usa essa
função"**. Relógio compartilhado é dependência invisível: ele não aparece no
diff, não aparece no teste e só aparece na fatura.

**Estado:** 📌 Fixado. A separação dos dois relógios está na RN09, no
`CLAUDE.md`, no comentário das duas funções no banco e num teste que mede a
duração de cada uma.

---

## 25. O Início virou feed, e o Princípio 1 teve de ceder

### "O conteúdo de pessoas não define o Início" — até definir

Em 3 de dezembro de 2026 o PO pediu o Início como **feed cronológico**, com
tópicos, encontros e **posts de blog de quem a pessoa segue**, um item por
objeto. Era quatro seções com teto desde a F11.

Eu levantei o conflito antes de implementar, e ele decidiu: **faz como o
protótipo.** Então o post ficou.

*O que isso custou:* dois princípios reescritos, a RN19 inteira, e a linha de
"fora do escopo" que dizia, desde o começo do projeto, que o Hub **não** teria
feed de publicações de pessoas seguidas. Em código foi mais barato do que em
documento.

*Por que não apareceu antes:* o Princípio 1 — "comunidades são o centro, o
conteúdo de pessoas não define o Início" — nasceu contra um inimigo concreto:
a rede onde a pessoa com mais seguidores ocupa a tela de todo mundo. Post de
blog no Hub não é isso: ele é de quem **você** escolheu seguir, não de quem
tem mais audiência, e o blog existe dentro do perfil desde a F22. O princípio
proibia uma categoria para impedir um comportamento, e a categoria entrou sem
o comportamento vir junto.

Isso só fica visível quando alguém pede a categoria. Até lá, o princípio
parece uma regra sobre conteúdo, e ele é uma regra sobre **poder na tela**.

*Como ficou:* o Princípio 1 deixou de proibir conteúdo de pessoas e passou a
dizer de onde o Hub parte. O Princípio 4 deixou de dizer "organizado pelas
comunidades" e passou a dizer "ordenado pelo tempo" — com a conta ao lado:
três das seis fontes do feed são tópico, uma é post.

**O que segura o princípio de virar frase vazia** são quatro coisas, e elas
são a verdadeira linha entre isto e uma rede de performance:

1. teto de **40 itens**;
2. janela de no máximo **30 dias**;
3. **nenhuma paginação** — não há "carregar mais";
4. **nenhuma recomendação antes do fim** do feed.

Se qualquer uma cair, o Hub tem um feed social e o Princípio 3 é decoração.
As quatro têm jornada medindo.

**Regra:** princípio que proíbe uma **categoria** merece a pergunta "qual
comportamento isso existia para impedir?" antes de ser invocado contra um
pedido. Se o comportamento não vem com a categoria, o princípio está mal
escrito — e reescrevê-lo é mais honesto do que vetar o pedido citando-o.

**Estado:** 📌 Fixado. Os dois princípios reescritos, a RN19 nova, e as quatro
travas do fim da lista com jornada cada.

---

## 26. Sair da comunidade não parava de segui-la, e a conta só aparecia no Início

**4 de dezembro de 2026.** O PO abriu o Início em produção e viu a tela
vazia. Ao destrinchar por quê, apareceu uma pergunta que estava em aberto
desde a F25 e que eu tinha deixado com ele: *sair de uma comunidade deveria
parar de segui-la?* Ele decidiu: **sim.**

*O que estava acontecendo:* participar e seguir são duas linhas diferentes no
banco — `memberships` e `follows`. Sair apagava a primeira e deixava a
segunda. Ninguém reclamava, porque **na tela da comunidade nada mudava**: a
pessoa saía, o botão virava "Participar", e pronto.

*Onde a conta chegava:* no Início. O feed traz até 3 tópicos por janela de
cada comunidade **seguida** (RN19), e o seguir sobrevivente continuava
trazendo os de uma comunidade de que a pessoa tinha saído. Para sempre, e sem
lugar onde desligar — a tela de onde se tira o seguir é a da comunidade de
que ela acabou de sair.

*Por que não apareceu antes:* porque até a F24 o Início mostrava comunidades
em seções com teto, e um seguir a mais se perdia no meio. O feed cronológico
é que transformou "seguir" numa **cota de tela**: três cartões por janela,
tomados de quem não deveria estar lá.

*O que mais veio junto:* a mesma falta valia para quem a moderação **remove
ou bane** — e ali ela pesa mais, porque quem foi expulso continuava
recebendo os tópicos daquela comunidade. Os dois caminhos passaram a apagar
o seguir, na mesma transação da saída.

**Regra:** quando duas tabelas representam dois lados de um mesmo vínculo,
pergunte onde a divergência entre elas **aparece** — e aceite que a resposta
pode ser uma tela que ainda não existe. Esta ficou invisível por meses e
nasceu visível no dia em que o Início virou feed.

**Estado:** 📌 Fixado. `leaveCommunity` e `removerMembro` apagam o seguir na
mesma transação, com três testes de banco — sair, sair sem nunca ter seguido,
e os dois caminhos da moderação.

---

## 27. O rótulo do destaque foi decidido duas vezes em dois dias, em sentidos opostos

**4 de dezembro de 2026.** O PO abriu o Início no ar, montou um modelo visual
a partir dos componentes reais e aprovou o resultado. Dentro do modelo, o
cartão de destaque dizia **"DESTAQUE DO DIA"** — que é exatamente o rótulo que
ele havia **tirado no dia 3**, ao reescrever a RN09 e trocar o ciclo diário por
seis janelas de 4 horas.

*O que o modelo trazia junto:* a legenda que o Início desenha logo abaixo do
cartão, e que diz "O tópico com mais pessoas contribuindo nas suas comunidades
**nas últimas 4 horas**". As duas coisas no mesmo print, uma embaixo da outra,
dizendo prazos diferentes sobre o mesmo cartão.

*Por que o modelo pedia o rótulo velho:* porque ele foi montado a partir do
**desenho**, não da regra. Quem desenha o cartão escolhe o rótulo pelo peso
visual — "DESTAQUE DO DIA" tem três palavras e enche a linha ao lado da
estrela, "EM DESTAQUE" tem duas e parece curto. A regra que proíbe não está na
tela; está numa RN e num comentário.

*O custo real, se tivesse passado:* ~18 verificações de jornada trocadas de
texto nos dois sentidos em dois dias, e o mesmo tópico com dois nomes em duas
telas — "DESTAQUE DO DIA" no Início e "EM DESTAQUE" na comunidade —, porque o
modelo só cobria uma delas.

*Como ficou:* o PO manteve **"EM DESTAQUE"** e descartou esse pedaço do
modelo. A estrela entrou; o rótulo não mudou. É o único pedaço daquele modelo
que não virou código.

**Regra:** modelo visual aprovado é referência de **desenho**, não de **texto
de regra**. Antes de aplicar um, separe o que ele decide (espaçamento, cor,
hierarquia, forma) do que ele apenas repete de uma versão anterior da tela — e
confira cada palavra de rótulo contra a RN que a governa. Um print não sabe
que uma RN mudou ontem.

**Estado:** 📌 Fixado. O motivo está no comentário do `HotTopicCard`, que já
carregava a história do rótulo desde 3 de dezembro, e no cabeçalho do modelo
guardado em `docs/design-system/proposta/telas/inicio-feed-aprovado.html`.

---

## 28. A posição do destaque foi decidida duas vezes em dois dias, e a segunda desfez a primeira

**5 de dezembro de 2026.** Em 3 de dezembro o Início virou feed, e ficou
decidido que o destaque da janela entra **na posição cronológica**, nunca fixo
no topo. A decisão foi escrita em três lugares — no `CLAUDE.md`, no comentário
de `features/inicio/feed.tsx` e no nome de um teste de banco, com "(pedido do
PO)" ao lado. Dois dias depois, com a tela no ar e conteúdo de verdade dentro
dela, o PO abriu o Início e pediu o contrário: **o destaque é a primeira coisa
da tela.**

*Por que a primeira decisão parecia certa:* o Princípio 3 diz que o Início é
cronológico, e colar um cartão no topo é o primeiro passo de todo feed que
deixa de ser. O argumento escrito na época — "colado no topo, o feed mentiria
sobre a ordem, que é a única promessa que ele faz" — é verdadeiro sobre
**recomendação**, e foi aplicado a uma coisa que não é recomendação.

*Por que ela estava errada:* o destaque não é um item entre outros. Ele é o
motivo de voltar — o ciclo de 4 horas é a única coisa do Hub que marca hora —,
e no feed de verdade ele apareceu em terceiro lugar, abaixo de dois tópicos sem
nenhuma contribuição. A ordem cronológica estava correta e o resultado era o
contrário do que a RN09 existe para fazer.

*O que ninguém notou nos dois dias:* **a página da comunidade sempre fez
assim.** O Hot Topic fica acima da lista, não dentro dela, e isso está escrito
no `CLAUDE.md` desde antes do feed. As duas telas do Hub que mostram o destaque
discordavam sobre onde ele fica, e a discordância passou por uma revisão
inteira sem ser vista, porque cada uma foi lida sozinha.

*Como ficou:* o destaque vai para o topo, e **quem o fixa é a tela**
(`features/inicio/feed.tsx`), não a consulta. `feedDoInicio` continua
devolvendo-o em ordem cronológica, como item qualquer — é isso que faz a marca
de lido (RN42), o × e os filtros valerem para ele sem nenhuma regra escrita de
novo. O teste de banco que afirmava a ordem **continua verde e continua
certo**: ele afirma a camada de dados, e o comentário dele agora diz isso, para
ninguém o "corrigir" achando que ficou mentindo.

**Regra:** antes de escrever "nunca" sobre a posição de um elemento, procure a
outra tela que mostra o mesmo elemento. Duas telas que discordam sobre onde
uma coisa fica não dão erro, não dão teste vermelho e não dão print feio — elas
só ensinam coisas diferentes à mesma pessoa, em dias diferentes.

**Estado:** 📌 Fixado, com o porquê no `CLAUDE.md` e no comentário do teste de
banco.

---

## 29. O Hub tinha dois jeitos de dizer "o mouse está em cima"

**5 de dezembro de 2026.** Cartão ganhava um anel lavanda de 2 px; linha de
lista clareava o fundo. As duas coisas conviviam desde sempre, e ninguém as
tinha visto juntas — até o Início ganhar as Recomendações do Hub no fim da
página, que são linhas de lista logo abaixo dos cartões do feed. Na mesma
rolagem, o mesmo gesto produz dois sinais diferentes.

*O que a medida mostrou, e que era pior:* o hover das linhas usava
`lavenderSoft`, que no tema escuro vale `#2A2545`. O cartão de post vale
`#2C2844`. **1,03:1** — no escuro aquele hover nunca existiu, em lugar nenhum.
No claro o mesmo token dá 1,23 a 1,29 sobre os cartões, que é o degrau certo, e
foi por isso que ele passou um mês sem ninguém reclamar: metade das revisões
acontece no tema em que ele funciona.

*A escolha do PO:* **fundo para tudo**, não anel. Eu avisei que o fundo apaga o
tingimento que diz o tipo do cartão (tópico, evento, post) enquanto o mouse
está em cima; ele manteve, e o custo é pequeno porque o tingimento nunca foi o
sinal — a pastilha com o ícone é, e ela não muda no hover. Isso já estava
escrito no próprio componente.

*Como ficou:* token próprio, `realce` (`#E4DFFF` / `#3A3456`), medido para dar
o mesmo degrau nos dois temas: 1,21 sobre o cartão de post no escuro, contra
1,03 de antes. E `destaqueRealce` para o cartão escuro do ciclo, que tem fundo
próprio e não podia clarear para a mesma cor. `lavenderSoft` **não** mudou de
valor: ele é também o fundo da pastilha do tipo e da etiqueta de mídia, e mexer
nele mudaria as duas.

**Regra:** a regra é **item clareia o fundo, controle mantém o hover dele** — o
item diz "eu abro", o controle diz "eu faço". E um token que serve a dois
propósitos é dois tokens esperando divergir: quando o segundo uso aparecer,
dê-lhe nome próprio antes de precisar mudar o valor.

**Estado:** 📌 Fixado, com a regra no `CLAUDE.md` e os dois tokens publicados
na tabela de contraste.

---

## 30. A cor do botão principal foi pedida três vezes em quatro dias, em três cores

**10 de dezembro de 2026.** O PO mandou um PDF com doze correções no perfil.
Duas delas davam respostas **diferentes para o mesmo botão**, a três páginas de
distância uma da outra:

- p.1: "Salvar deveria ser **amarelo, da cor da logo**, aplicar para todo o
  design system";
- p.2: "o botão de publicar deveria ser **laranja no modo dark e roxo no modo
  claro**".

Salvar e Publicar são o mesmo papel. E não era a primeira vez: em 5 de
dezembro, perguntado até onde o amarelo iria, ele havia respondido "mantenha
como está" — ou seja, três respostas em quatro dias.

*Por que isso não é desatenção dele:* as três são a **mesma intuição** —
"o botão principal tem de saltar, e o amarelo da logo é a cor do Hub" —
atravessando dois temas em que o amarelo se comporta de forma oposta. No
escuro ele salta; no claro, sobre uma página quase branca, ele dá **1,20:1** e
some. Quem olha a tela no escuro pede amarelo; quem olha no claro pede roxo. A
intuição estava certa das duas vezes, e o que faltava era a medida.

*Como ficou:* roxo no claro, amarelo da logo no escuro, num token só — e o
mesmo token que o `+` da barra já usava desde 5 de dezembro. **As duas eram a
mesma decisão com nomes diferentes**, e dois nomes para uma decisão divergem na
primeira vez que um deles muda.

**Regra:** pedido de cor que atravessa os dois temas não se responde com uma
cor. Meça nos dois **antes** de escolher, e traga o número junto com a
pergunta — "amarelo dá 1,20:1 no claro" encerra a conversa que três rodadas de
opinião não encerraram. E quando dois pedidos diferentes chegarem à mesma
resposta, desconfie de que são um só: provavelmente há um token esperando ser
fundido.

**Estado:** 📌 Fixado, com o par publicado na tabela de contraste e o porquê na
nota de uso do token.

---

## 31. O botão certo, na cor certa — e eu pus a cor no estado errado, duas vezes

**Data:** 10 de dezembro de 2026
**Decisão:** o roxo é o sinal de que **dá para clicar**, e nada se escreve abaixo de um botão

Horas depois de a cor nova subir, o PO mandou dois prints — Novo post e Seu
status — com a mesma frase: "os botões estão errados". Nos dois, o botão
principal estava **desativado**, porque faltava o título num e o texto no
outro.

*Primeira tentativa:* eu medi e achei um defeito real. O desativado era
`bg-line` com texto apagado, e contra o `fillGray` do Cancelar ao lado dá
**1,23:1** — a mesma pílula duas vezes, com a hierarquia invertida, porque só
o Cancelar tinha texto escuro. Troquei por "a própria cor, apagada".

*E errei de novo.* O PO voltou: "o botão de publicar deve ficar roxo, da cor
que combinamos, não está, e o botão deve ficar ativo somente quando o usuário
escrever algo". O roxo, para ele, **é** o sinal de que dá para clicar. Pôr a
cor da ação num botão que não age, mesmo apagada, é dizer a coisa errada mais
baixo. A medida do contraste estava certa e a conclusão que tirei dela não:
eu resolvi "os dois fundos se confundem" escolhendo o fundo errado.

*Como ficou:* desativado é **vazado** — contorno, sem preenchimento nenhum.
Não se confunde com o Cancelar, que é cheio, e não empresta a cor da ação.

*E a frase embaixo do botão saiu do Hub inteiro*, no mesmo pedido: "não
coloque texto abaixo dos botões em nenhuma parte do sistema". Ela custava
duas coisas. A que ele viu: o botão virava uma coluna de duas linhas e o
irmão ao lado **esticava** para a altura dela — era daí que vinha a
desproporção entre Cancelar e Publicar. A outra: um erro permanente embaixo
de todo formulário vazio, antes de a pessoa ter tentado qualquer coisa. O
motivo foi para o `title`, que o leitor de tela anuncia e o mouse parado
revela.

**Regra:** antes de escolher a aparência de um estado, pergunte **o que
aquele estado precisa dizer**. "Desativado" não é "primário mais fraco": é
outra mensagem, e merece outra forma. Medir o contraste responde se dois
fundos se distinguem, nunca qual dos dois é o certo.

**Estado:** 📌 Fixado no `Button` — que é por onde todo botão do Hub passa —
com três testes: o motivo no `title`, o botão como raiz sem embrulho, e
nenhum preenchimento no desativado.

## 32. A Coleção perdeu a porta pela segunda vez, e desta vez de propósito

**10 de dezembro de 2026.** No PDF do perfil, o PO pediu: "ocultar o atalho
de Coleção do perfil, vamos colocar em outro lugar posteriormente".

É a **segunda** vez que a Coleção perde um lugar. Em 12 de novembro ela
deixou de ser aba — o Blog tomou o lugar dela na fila, porque três abas são
o que cabe — e ganhou um menu de três pontos feito **só para ela**. Está
escrito na época, no `acoes-do-perfil.tsx`: "a Coleção continua precisando
de uma porta".

Agora ela fica sem nenhuma, e isso não é descuido: o pedido diz "vamos
colocar em outro lugar posteriormente". O que some é o atalho, não a
funcionalidade — `/perfil?aba=colecao` continua abrindo, o componente
continua de pé, e o endereço continua no `lib/rotas.ts`.

*O que custou, e por que vale registrar:* o menu de três pontos do dono
**existia só para a Coleção**. Tirar o item e deixar o menu teria produzido
um `...` que abre uma caixa vazia — pior do que não ter menu. Quem lê o
pedido como "esconda o item" chega nisso; quem pergunta "o que mais mora
aqui?" tira os dois.

**Regra:** esconder um item é uma pergunta sobre o que sobra. Se o item era
o único morador do contêiner, o contêiner vai junto — e o endereço fica,
sempre, porque endereço que já existiu nunca vira 404.

**Estado:** ⏳ Em aberto até o PO decidir o lugar novo. Registrado em
`docs/pendencias.md`, e as jornadas afirmam hoje o **contrário** do que
afirmavam ontem: o menu não existe, e o endereço continua abrindo.

## 33. O painel lateral do tópico foi decidido duas vezes, e a segunda o apagou

**11 de dezembro de 2026.** O PO pediu: "o tópico deve abrir num modal
centralizado sobre a tela de origem, com o fundo escurecido — a mesma
experiência do fluxo de criação".

O pedido desfaz **duas** decisões registradas dele mesmo:

- **6 de novembro:** a tela cheia do tópico saiu, e o painel lateral passou
  a ser a única forma de abrir um tópico. O endereço canônico
  (`/c/<com>/<topico>`) continuou existindo e passou a redirecionar.
- **29 de novembro:** o encontro, que tinha ganhado uma terceira forma de
  abrir conversa, **voltou** para o painel — "deve abrir e se comportar
  exatamente igual aos tópicos", registrado na seção 23 desta página. A
  razão era que o Hub tem **uma** forma de abrir conversa.

A razão de 29 de novembro continua valendo, e é por isso que esta rodada
não é uma reversão da anterior: o Hub continua com uma forma só, e ela
mudou. Tópico, encontro e post abrem na mesma `Janela`, com as mesmas
peças, e a dívida de unificar os dois painéis — registrada em 12 de
novembro, pendência 4.0.1 — **fechou por consequência**.

*O que se perdeu, e o PO soube antes de aprovar:*

1. **A lista de trás deixou de ser clicável.** Com o painel ao lado dava
   para ler um tópico e clicar no seguinte sem fechar nada; a jornada
   chamava isso de "o ponto inteiro desta tela". Véu que escurece é véu que
   intercepta o clique — e isso vale para a lista, a **barra de abas**, a
   busca, os filtros e a barra lateral, não só para a lista. Pular de um
   tópico para o outro passa a exigir fechar.
2. **A alça de arrastar a largura morreu**, com os dois cookies que
   guardavam a escolha por pessoa. Foi decisão do PO nesta mesma conversa —
   largura fixa é o que mantém "consistente com o fluxo de criação"
   verdadeiro.
3. **Fechar esquece a ordem e a profundidade da leitura** (`?ordem=`,
   `?ate=`), também por decisão dele: cada conversa começa limpa.
4. **O `replace` do `LinkDoTopico` virou código morto.** Ele existia para
   pular de tópico em tópico sem encher o histórico, e esse salto não
   existe mais. Ficou no arquivo, com o motivo escrito ao lado: a condição
   é barata, e ela documenta o que se perdeu.

*O que custou, e por que vale registrar:* eu inventariei seis pontos de
entrada porque o PO listou seis, e **os seis convergem num renderizador
só**. Varrer por função de endereço antes de planejar transformou "mexer em
seis telas" em "trocar a casca em um arquivo". A conta oposta também vale:
no mesmo inventário eu repassei quatro "links errados" do plano **sem
medi-los**, e dois não existiam.

**Regra:** antes de dimensionar trabalho por quantas telas o pedido cita,
pergunte quantas **as telas compartilham**. E consequência de véu é
consequência de produto: ela não aparece em teste nenhum, porque nada
quebra — a pessoa só deixa de conseguir uma coisa que conseguia.

**Estado:** ✅ Feito. O painel lateral não existe em lugar nenhum do Hub, e
as jornadas afirmam hoje o contrário do que afirmavam ontem em três
lugares: a lista fica visível e inerte, a coluna de resumo **não**
desaparece mais ao abrir, e trocar de aba passa por fechar.

## 34. O empate de estrelas trocou de lado, e a contribuição nova foi para o fim

**11 de dezembro de 2026.** O PO, no PDF das correções do modal: "ao
efetuar uma contribuição ela deve ser a última do grid".

Isso desfaz o **item 5.2 do protótipo**, que pedia o empate na mais
recente. A ordem principal não mudou — continua por estrelas (RN15) —; o
que mudou é quem ganha o empate, e com ele a leitura de **todo tópico em
que ninguém deu estrela**, que agora corre do começo para o fim em vez do
contrário.

*Por que o PO está certo:* a contribuição que a pessoa acabou de escrever
chegava **no topo**, acima de tudo o que ela leu para decidir o que
escrever. Ela via a si mesma antes da conversa. Com o empate pela mais
antiga, a sua cai logo acima de "Você chegou ao fim das contribuições", que
é onde ela estava olhando.

*O que custa:* um tópico antigo e sem estrela nenhuma inverte de leitura, e
ninguém é avisado. Não há aviso possível — é ordenação, não conteúdo.

**Estado:** ✅ Feito. Uma linha em `lib/data/topics.ts`, com o índice do
banco conferido, e uma jornada que afirma as duas coisas: que a sua é a
última, e que três estrelas continuam vencendo a idade.

## 35. O endereço do post deixou de seguir o título

**11 de dezembro de 2026.** Decisão minha dentro de uma correção do PO, e
ela desfaz a de **12 de novembro**, quando o gatilho `posts_set_slug` foi
escrito para regerar o endereço a cada troca de título.

O sintoma era de tela: com o modal do post aberto, corrigir o título e
publicar fazia **o post desaparecer** — a cadeia inteira está no
`faustao.md`. Mas o motivo de mudar a regra, e não só a tela, é de produto:
`/<handle>/<post>` é o endereço canônico, o que se cola numa conversa e o
que carrega a prévia do link. Enquanto o slug seguia o título, **um acerto
de vírgula derrubava todos os links já compartilhados daquele post** — em
silêncio, e sem a pessoa ter como saber.

O Hub já decidiu isso duas vezes em outro lugar: @ que já existiu nunca
volta a ser livre, e endereço de tópico que já foi compartilhado nunca vira
404. O post era a exceção, e era a única coisa editável do Hub.

*O que se perde:* um post renomeado fica com um endereço que não combina com
o título. É o preço, e é o lado certo da troca — endereço é para achar, não
para descrever.

**Estado:** ✅ Feito. Migration `20261211220000_slug_do_post_nao_muda`, e o
teste de banco afirma hoje o contrário do que afirmava ontem.

## 36. O menu de três pontos abre para a direita, e só no post

**11 de dezembro de 2026.** O PO: "drop de 3 pontos do perfil deve abrir à
direita, padrão do sistema". Medido, o padrão do sistema é o contrário —
todos os quatro menus do Hub são `right-0`, o que os faz crescer **para a
esquerda** do botão. Perguntei, e ele decidiu: só o do post muda.

A razão é a posição do botão, não o gosto: nos outros quatro ele encosta na
borda direita da janela, e abrir para a direita jogaria o balão fora da
tela. No post o botão fica no meio, e o balão crescia por cima do texto.

*O que custa:* duas regras para a mesma coisa, que é como uma divergência
começa. Por isso a varredura de `menu-suspenso.test.ts` passou a conferir o
**lado** junto com a âncora: hoje ela exige que o `lado="direita"` exista
em exatamente um arquivo, e reprova o segundo que nascer sem decisão
registrada.

**Estado:** ✅ Feito, com a frase "Posts fixados aparecem no topo do seu
blog" fora do menu — a regra continua valendo, ela só deixou de ocupar
espaço.

---

## 37. "Nenhum ponto de entrada precisa mudar" — escrito antes de olhar o Início

**11 de dezembro de 2026.** No plano do modal eu escrevi, com confiança, que
nenhum dos seis pontos de entrada precisava mudar: todos montam o mesmo
endereço e convergem num renderizador só. A convergência é verdade. **E é
exatamente por ela que abrir um tópico do Início levava para a comunidade** —
o endereço era `/c/<com>?t=<topico>`, e quem desenha o modal é a página da
comunidade. Clicar era navegar.

O critério 2 daquele plano era "abre no modal **sobre a tela de origem**", e
eu o cumpri só dentro da comunidade. Quem encontrou foi o PO, no ar, e virou
o item 11 do PDF dele.

*O que custa:* o item mais importante da lista dele era uma correção minha
disfarçada de escopo novo — e o plano tinha um critério que dizia isso, sem
jornada que o medisse. Critério sem como-conferir ao lado é intenção.

*O que ficou:* a conversa abre no endereço de quem linka
(`/inicio?t=<com>/<topico>`), cada página monta o abridor porque layout não
recebe `searchParams`, e duas varreduras guardam a parte que erra calada. Seis
jornadas, uma por ponto de entrada.

**Estado:** ✅ Feito.

---

## 38. O disco dos botões, e o anel de foco que foi junto

**12 de dezembro de 2026.** O PO mandou o PDF "Correções global" e escreveu
o mesmo pedido em três lugares: "os botões estão muito grandes" (item 2),
"contorno dos botões não é necessário, elimine do sistema" (item 3) e "não é
necessário esse círculo em volta dos ícones (...) e também para todo o
sistema" (item 8).

*E os botões não estavam grandes.* Fechar, compartilhar, imagem, GIF,
enviar, ordenar, estrela e o olho mediam **todos 44 px**, e a jornada que
mede isso passava — eu a escrevi no dia anterior. O que fazia um parecer
maior que o outro era o **disco atrás dele**: vidro translúcido na maioria,
amarelo cheio no olho seguindo, contorno branco de 2 px no olho do cartão
escuro. A medida estava certa e media a coisa errada.

*O que isso evitou:* o plano do dia anterior ia encolher o círculo de 44
para 36 px, decisão que o PO havia tomado com a informação que eu tinha
dado. Tirar o disco resolve os três itens **sem** encolher o alvo de toque —
o Hub teria ido para baixo da norma de acessibilidade por um problema que
não era de tamanho.

*A parte que custa:* o item 3 fala de contorno, e o contorno que aparecia
nos dois prints dele **era o anel de foco**. Ele aparece com o mouse porque
o botão recebe o foco de volta quando o seletor de arquivo ou o menu fecham.
Eu levantei o custo — quem navega por teclado perde a única pista de onde
está — e ele escolheu eliminar mesmo assim.

**O que ficou:** nenhum botão de ícone tem disco, e nenhum botão desenha
anel de foco. **Campo de texto, link, caixa de seleção e deslizante
continuam com o anel**, e o campo de contribuição mantém a borda na cor da
ação que o próprio PO pediu em 11 de dezembro — a decisão dele e os dois
prints são sobre botões.

Duas exceções ao disco, pela ressalva que ele mesmo escreveu ("quando não é
necessário destacar os botões"): o botão de seguir do perfil e o `+` da
barra. Nos dois o disco **é** o botão, e é a ação principal da tela.

E o que o disco dizia foi para o glifo, nenhum sinal sumiu calado: menu
aberto e avião com texto vestem a cor da ação, desativado fica em
`inkMuted`, seguir e não seguir trocam a cor do olho. `aria-expanded` e
`aria-pressed` continuam carregando os estados para quem não vê cor nenhuma.

**Estado:** ✅ Feito. A dívida do anel de foco volta na F21, junto com o
alvo de toque.

---

## 39. A caixa de contribuição mudou de altura três vezes em cinco semanas

**12 de dezembro de 2026.** O PO, no PDF "Correções global", item 7: "a
caixa de texto deve ter o tamanho padrão de 1 linha, conforme o usuário
digita a caixa expande, podendo chegar ao tamanho máximo de 4 linhas".

É a **terceira** altura para a mesma caixa: 2 linhas no protótipo v6, 4
fixas em 11 de dezembro ("tamanho compatível com 240 caracteres e permitir a
visualização de todo o texto"), e agora 1 que cresce até 4.

*Por que as três são a mesma intuição:* ele quer que a caixa seja do tamanho
do que está escrito nela. Em 11 de dezembro o que estava na frente era o
texto longo sendo cortado; hoje é a caixa vazia ocupando um quarto da área
de leitura numa tela em que a conversa é o assunto. As duas estão certas, e
o que faltava era a caixa **crescer** — que é exatamente o que ele pediu
agora.

*E o item 5 vem junto:* "eliminar o contador de dígitos". Ele também foi
decidido em 11 de dezembro — "0 de 240 deve ficar logo abaixo da caixa de
texto" —, e os dois pedidos são um só: a caixa vazia era quatro linhas mais
um contador dizendo zero.

*O que custa:* com uma linha, 240 caracteres **não** cabem sem rolar, que
era justamente o motivo das quatro. Perguntado, o PO escolheu que o aviso
apareça **ao chegar em 240**, e disse onde: embaixo da caixa e acima da
fileira de botões, com folga entre as duas.

**Estado:** ✅ Feito. Teto em token próprio (`composeContribuicao`, 88 px) e
não no `composeMax` da Cabine, que continua valendo 6 linhas: um token para
duas regras diverge na primeira vez que uma delas muda.

---

## 40. O empate de estrelas trocou de lado de novo — e desta vez só metade

**12 de dezembro de 2026.** O PO, no item 6 do PDF "Correções global":
"havendo empate em estrelas se organiza pelo mais recente primeiro. Uma
contribuição sem estrelas fica abaixo das que têm estrelas, organizadas por
ordem de envio".

A primeira frase desfaz o **vacilo 34**, de um dia antes, que tinha levado o
empate para a mais antiga. A segunda **mantém** o motivo daquela decisão:
a contribuição que a pessoa acabou de escrever nasce sem estrela, e entre as
sem estrela quem chega por último fica por último.

*Por que as duas convivem:* elas governam metades diferentes da lista. A de
11 de dezembro foi pedida olhando **a própria contribuição recém-enviada**,
que aparecia no topo; a de 12 foi pedida olhando **duas contribuições
estreladas há uma semana e há um dia**, com a antiga em cima. Nos dois casos
o pedido é "o que é mais novo entre iguais fica mais perto de mim" — e para a
sua própria, "mais perto" é o fim da lista, onde você estava olhando.

*O que custou implementar:* o `orderBy` do Prisma ordena por campo e
direção, e isto são **duas direções de tempo na mesma lista**. A ordenação
desceu para SQL — uma expressão só, que nega o instante quando há estrela —
e os ids ordenados voltam para o Prisma buscar o conteúdo.

*A parte que erraria calada:* `WHERE id IN (...)` **não promete ordem**. O
banco devolveria contribuições de verdade, numa ordem qualquer, e nada
quebraria. Por isso a ordem decidida no SQL é reaplicada em memória, em vez
de confiada ao `IN`.

**Estado:** ✅ Feito, com dois testes de banco que afirmam as duas metades —
e um terceiro, que já existia, cujo **título dizia "mais recente" enquanto
afirmava "mais antiga"** desde a virada de 11 de dezembro. Os dois voltaram a
concordar.

---

## 41. "Membro" em lista virou amarelo — numa lista só

**12 de dezembro de 2026.** O PO, no item 1 do PDF "Correções global": "o
ícone de entrar deve ser alterado para membro, o roxo deve se tornar o
amarelo".

Isso desfaz a decisão de **30 de novembro de 2026**, registrada no próprio
`botao-de-entrar.tsx`: em lista, o membro é discreto, porque quem é membro
de seis comunidades numa lista de dez veria seis amarelos e o amarelo
deixaria de significar "olhe aqui" — a regra de **um `sun` por tela**.

*Como as duas convivem:* o amarelo entrou como prop, e quem a passa é só a
lista de **Recomendações do Hub**. Ali a consulta traz exclusivamente
comunidades de que a pessoa **não** é membro, então o amarelo nunca marca
"você é membro": marca "você acabou de entrar nesta". Um por tela, por
construção, e não por disciplina. Em Explorar e na Busca, onde membro e não
membro convivem na mesma rolagem, nada muda.

*E dois terços do item já funcionavam.* "O ícone deve ser alterado para
membro" e "ela não deve sumir" já eram verdade — medi antes de mexer, e
está no `faustao.md` porque eu havia escrito a causa errada no plano.

**Estado:** ✅ Feito. Três asserções na jornada: uma de regressão (o
amarelo) e duas de vigilância, que nunca viram o defeito vermelho.

## 42. A RN13 passou de 1 para 3 imagens, e a mídia saiu das colunas

**12 de dezembro de 2026.** O PO, no item 8 do PDF "Correções global": "é
permitido enviar até 3 imagens, similar ao post no perfil".

A RN13 dizia "com GIF ou 1 imagem" desde o escopo original. É a primeira
mudança de regra de negócio desta rodada — as outras oito eram desenho — e
a única com migration.

*O que ela custou por baixo:* a mídia da contribuição morava nas colunas de
`answers` (`media_url`, `media_width`, `media_height`, `media_still_url`),
e uma coluna só guarda uma imagem. Virou `answer_media`, uma linha por
imagem, com `posicao` — a ordem é a de escolha, porque três fotos de uma
sequência contam outra história embaralhadas. A migration transporta o que
existia na mesma transação, e um teste de banco vigia o invariante que
sobra: `media_kind` preenchido e nenhuma linha filha é imagem perdida.

*O que não mudou, de propósito:* **GIF e imagem continuam excludentes, e o
GIF é um só.** Não foi pedido, e três movimentos competindo entre si é o
que o Princípio 3 recusa. O post do perfil aceita 10 porque lá a foto é
parte de um texto de autor; na contribuição ela é uma fala.

*E `media_kind` continuou coluna de `answers`.* É ela que sustenta o
`CHECK` contra cartão em branco. Passá-la para a tabela filha transformaria
"a contribuição tem um tipo" em algo que o banco não consegue afirmar.

**Estado:** ✅ Feito. Três imagens na ordem, a quarta recusada nas duas
barreiras — a tela e `createAnswer` —, e as três por linha medidas por
posição, não por visibilidade.

## 43. O tempo de leitura saiu da tela, e a data foi para o fim

**12 de dezembro de 2026.** O PO, no item 9 do mesmo PDF: "não é necessário
o tempo de leitura, a ordem deve ser Titulo, texto do post, data".

A linha de contexto — "há 2 dias · 4 min de leitura" — ficava **acima** do
título desde que o post nasceu, e com ela o leitor encontrava o contexto
antes de saber do que se tratava. O tempo de leitura em si era promessa de
blog: útil numa lista de muitos posts, não dentro do que a pessoa já abriu.

*O que ficou:* a coluna `read_minutes` e o cálculo. Apagar coluna por um
texto que saiu da tela é migration por nada, e ela é a base de qualquer
prévia futura. Este era o **único** lugar que a mostrava — a lista do
perfil já tinha perdido a sua em 10 de dezembro.

*E a ordem se mede pela posição, não pelo HTML.* Um `order` do CSS mudaria
o que a pessoa lê sem mudar o DOM, e é a tela que o PO está olhando.

**Estado:** ✅ Feito.

## 44. O limite do post caiu de 5.000 para 1.000 — e só para post novo

**13 de dezembro de 2026.** O PO, no item 5 do PDF "Correções entrega": "o
limite de dígitos do post deve ser de 1000 caracteres".

Eram 5.000 desde que o blog nasceu, na F18. O número não tinha história: era
"um texto de autor cabe nisso", escrito sem ninguém ter escrito um post
longo ainda.

*A pergunta que o número abriu:* e quem já tem post maior que 1.000? Eu
levei as duas saídas ao PO, com a tela de cada uma, e ele escolheu **"o
limite vale só para post novo"**.

*Como isso virou regra sem virar buraco:* o limite de um post que já existe
passa a ser **o tamanho que ele já tem** — ele não perde texto, continua
editável, e só não cresce. Sem esse teto, bastaria mandar o `postId` de um
post de 3.200 caracteres para publicar texto de qualquer tamanho, e o limite
não valeria para ninguém que tivesse um post grande. O teto absoluto de
5.000 ficou no schema por isso.

**Estado:** ✅ Feito. Três testes de banco: o novo para em 1.000, o antigo
continua editável, e o antigo não cresce.

## 45. A borda do cartão de destaque saiu — a terceira coisa no mesmo lugar

**13 de dezembro de 2026.** O PO, no item 2: "essa borda branca nos cards de
destaque não é necessária, deixe sem borda, use isso como padrão no sistema,
a borda ainda continua".

"Ainda continua" porque **foram três coisas no mesmo lugar**, e eu só tinha
tirado duas:

1. o filete `sun` de 2 px no topo, que saiu em 11 de dezembro ("eliminar
   esse contorno amarelo de todo o sistema");
2. o anel neutro de 1 px que **entrou no lugar dele** naquele mesmo dia —
   e é o que ele viu no print;
3. agora, nada.

*O que isso custa, medido:* o cartão escuro contra a página dá **2,3:1** no
escuro. É separação real, mais fraca que com o anel. Se no ar ficar fraca
demais, o caminho é **clarear o cartão** — mexer na cor, não devolver
contorno.

*A lição, que não é de código:* substituir um sinal que o PO mandou tirar
por outro sinal no mesmo lugar é não ter tirado. O pedido era sobre o
contorno, não sobre a cor dele.

**Estado:** ✅ Feito. A jornada do tema afirma `box-shadow: none` no escuro,
onde antes afirmava a presença da borda.

## 46. O avião de enviar ficou sólido, não ganhou disco de volta

**13 de dezembro de 2026.** O PO, no item 3: "o botão de enviar deve ser
preenchido com a cor correspondente".

A frase tinha duas leituras, e elas dão telas diferentes: o **glifo** sólido,
ou o **disco** de volta atrás dele. Perguntei com as duas desenhadas, e ele
escolheu o glifo.

*Por que a pergunta valia a interrupção:* o disco saiu do Hub inteiro em 12
de dezembro, a pedido dele — e a ressalva daquele pedido era "quando não é
necessário destacar os botões". Enviar é a ação principal da caixa, então o
disco de volta ali seria coerente com a ressalva. Era uma decisão de
produto, não de implementação.

*O que ficou:* traço para "ainda não", sólido para "sim", que é o mesmo par
da estrela. Dois jeitos de dizer "cheio" na mesma tela seriam dois jeitos de
errar.

**Estado:** ✅ Feito. A jornada mede o `fill` do desenho, e não a cor — a
cor já mudava antes deste pedido, então medir a cor passaria verde com o
avião continuando vazado.

## 47. O encontro de comunidade seguida entra no feed — e o feed cresce

**15 de dezembro de 2026.** O PDF "Início adições", item 2: "Eventos =
Eventos relacionados as comunidades que o usuário segue".

Isso **desfaz** a decisão de 3 de dezembro, escrita na própria consulta:
"evento novo de comunidade seguida, sem ação de quem eu sigo, **não entra** —
senão toda comunidade ativa viraria uma agenda no meu Início". Levei a
contradição ao PO com as duas opções desenhadas, e ele escolheu a do PDF.

*O que isso custa:* o feed cresce. O teto de 40 itens e a janela de 30 dias
não mudaram — são duas das quatro travas do Princípio 3 —, então o que o
volume novo faz é **cortar mais cedo**: numa conta com muitas comunidades, o
encontro de uma delas pode empurrar para fora um tópico que antes cabia. É o
tipo de perda que ninguém vê acontecer.

*O que segurou a parte perigosa:* o caminho novo só traz encontro **futuro**,
e não por uma condição nova — o filtro `starts_at > now()` já existia no
SELECT final, de 4 de dezembro, e vale para os dois caminhos. Repeti-lo no
ramo novo seria uma segunda fonte da mesma verdade.

**Estado:** ✅ Feito. Três testes de banco: o encontro entra sem confirmação,
o de comunidade que eu não sigo continua fora, e o que já começou não entra
por este caminho.

## 48. O feed vazio voltou a ter um texto só

**15 de dezembro de 2026.** O PDF, item 3 da página do onboarding: "O texto
de início vazio **global** deve ser: Ainda tem muito para descobrir…".

Eram **dois** desde 3 de dezembro, e a razão era boa: quem é membro de cinco
comunidades e teve uma semana parada não pode ler "seu Início está vazio",
porque para essa pessoa a frase soa como defeito do Hub.

*Por que a volta não reabre o problema:* o texto novo **não fala do estado da
pessoa**, fala do Hub. "Ainda tem muito para descobrir" é verdade com zero
comunidades e com cinco. Era essa a condição para a frase poder ser uma só, e
é por isso que a troca não é só obedecer ao pedido.

*E a de "Você está em dia" encolheu junto:* eram duas linhas, e viraram uma
frase — "Você está em dia. Sua próxima descoberta pode estar logo abaixo."
A nota de segunda linha saiu do componente, e o selo redondo ganhou prop
própria: amarrado à nota, ele teria sumido do Início sem ninguém pedir.

**Estado:** ✅ Feito. A jornada da semana quieta monta justamente o caso que
tinha frase própria e afirma que ele lê o texto novo.

## 49. A cor do cartão do feed deixou de dizer o tipo

**15 de dezembro de 2026.** O PDF, "Cores dos cards": "os cards devem ter
cores alternadas para facilitar a visualização tanto no modo claro quanto no
modo escuro. Alterne entre as cores já existentes no DS. O visual do card em
destaque continua o mesmo."

Eram **três** tons, um por tipo, desde 3 de dezembro. A troca é por posição:
`cartaoUm` e `cartaoDois` se revezam, e o degrau do meio (`cartaoEvento`)
saiu — numa alternância de dois, um terceiro tom não tem onde aparecer.

*Por que isso não perde informação:* o tipo **nunca** dependeu da cor. O
próprio registro de 3 de dezembro media os três degraus contra a página no
claro em 1,14 → 1,11 → 1,09, diferenças que ninguém distingue, e concluía
que "a pastilha com o ícone é o sinal". A decisão de hoje só para de fingir
que a cor dizia alguma coisa.

*A parte que erraria calada:* a alternância é contada sobre a **lista
desenhada**, não sobre a que veio do banco. O destaque sai da fila e vai para
o topo, então um índice contado sobre a lista crua daria dois cartões da
mesma cor seguidos sem nada quebrar — o mesmo erro que o corte do divisor
"Mais cedo nesta semana" já teve.

**Estado:** ✅ Feito. A jornada mede a cor computada de cada cartão do feed,
nos dois temas, e reprova dois vizinhos iguais. Derrubada antes de ser aceita:
com os dois tons iguais, ela fica vermelha.

## 50. As Recomendações viraram uma seção, e o cartão escuro quase apareceu duas vezes

**15 de dezembro de 2026.** O PDF deu às Recomendações o mesmo menu do feed,
uma frase e um cartão de destaque "dentro da rede".

*O que a primeira versão fez:* o destaque da rede saía de qualquer
comunidade, inclusive das suas. Como o destaque das **suas** comunidades já
está no topo do feed, no mesmo cartão escuro, o Início desenhava o cartão
**duas vezes na mesma tela** — e quem achou foi a jornada do destaque, que
reprovou por achar dois onde esperava um.

*A correção, e por que ela é de produto:* a seção se apresenta como "o que
movimenta o Hub **além da sua rede**", frase do próprio PDF. O destaque da
rede passa a pular as comunidades de que você é membro. Isso **não** vale
para os tópicos em alta: lá são cinco cartões comuns, e esconder a conversa
mais viva do Hub porque você é membro seria esconder o melhor.

*E o mesmo erro tinha um irmão um nível abaixo*, que **nenhum teste achou**:
os tópicos e os encontros em alta também vinham das suas comunidades, e o
retrato de referência mostrou o Início desenhando "Qual filme você viu
sozinho e nunca esqueceu" duas vezes na mesma rolagem — uma no feed, outra
na vitrine. Quem achou foi olhar a tela. As duas listas ganharam o mesmo
recorte, e **só na Recomendação**: no Explorar elas continuam trazendo tudo.

**Estado:** ✅ Feito. Dois testes de banco: o destaque some assim que a
pessoa entra na comunidade, e a vitrine com o recorte pula o que o Explorar
sem recorte mostra.
