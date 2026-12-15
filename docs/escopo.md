# Hub: Escopo do MVP

Oct 2, 2026 · @Phelipp Bruns

## Visão e tese

O Hub é uma rede social que transforma interesses em relações. Ele começa pelo interesse compartilhado, não pela pessoa nem pelo conteúdo que ela publica.

A cadeia que o produto sustenta é: Interesse → Comunidade → Tópico → Resposta → Afinidade → Conversa → Relação.

**Tese:** o problema não é a falta de conteúdo. É a falta de experiências sociais que transformem conteúdo em conexão.

**Resultado buscado:** participação, pertencimento, afinidade e relação. Tempo de consumo não é meta.

**Posicionamento:** o Hub não compete com Instagram ou TikTok em volume de conteúdo. Também não copia Reddit, Discord, Letterboxd ou Strava. A diferença é descobrir pessoas pelo que elas pensam e pela forma como participam, não pelo perfil.

**Frase da marca:** Conecte-se pelo que realmente importa.

Este documento substitui o escopo de 30 de setembro de 2026, que descrevia o modelo de pergunta do dia por canal.

## Problema

As redes atuais conectam pessoas a conteúdo com eficiência, mas isso não gera, por si só, conexão social significativa. As pesquisas analisadas apontam:

- Pessoas buscam conexão com quem tem interesses semelhantes.
- Existe demanda por conexões mais genuínas.
- Comunidades são percebidas como espaços de conversa mais significativa e respeitosa.
- Pertencimento depende de participar, influenciar e compartilhar experiências, não só de estar presente.
- Redes baseadas em exposição e performance estimulam comparação e comportamento performático.
- O excesso de feed gera consumo sem produzir relações.

As pesquisas citadas estão no documento de conceito HUB v2 e ainda não têm referência formal neste escopo.

## Estrutura

O conteúdo se organiza em três níveis, e a Cabine fica fora da hierarquia como espaço privado. Comunidade conecta. Tópico provoca. Resposta participa. Cabine aproxima.

Havia um quarto nível acima, o Universo, que organizava as comunidades por grande área. Ele **saiu do produto na F12.1**, em 15 de outubro de 2026: cobrava de quem ia criar uma comunidade a escolha de uma gaveta antes de falar do assunto. Toda comunidade vive hoje num Universo único e invisível, o Hubverso, que existe só no banco.

| Nível | Ícone | Cor | Quem cria | Exemplo |
| --- | --- | --- | --- | --- |
| Comunidade | # | Roxo (lavender) | Qualquer usuário | Música Eletrônica |
| Tópico | \* | Preto (ink) | Qualquer membro da comunidade | primeira festa |
| Resposta | sem ícone | Branco (paper) | Qualquer membro | Um set de 6 horas num galpão |
| Cabine | ícone de conversa | sem cor fixa | Quem convida, com aceite | Lia e Jo |

Os ícones aparecem ao lado do nome, nunca dentro dele: "Música Eletrônica", não "#música eletrônica". A cor de cada nível é fixa em toda a rede.

## Glossário

| Termo | Definição |
| --- | --- |
| Hubverso | O Universo único e invisível em que toda comunidade vive. Existe só no banco, desde a F12.1, para a coluna `universe_id` continuar fazendo sentido. Não aparece em tela nenhuma. |
| Comunidade | Unidade social principal. Espaço que o usuário segue e onde participa. |
| Tópico | Discussão proposta por um membro dentro de uma comunidade, com nome e descrição. |
| Resposta | Participação de uma pessoa em um tópico. É o conteúdo principal do Hub. |
| Ciclo | Janela de **4 horas** que vira nas horas cheias (00h, 04h, 08h, 12h, 16h e 20h, horário de Brasília). Define qual tópico fica em destaque na janela seguinte. Era de 24 horas, virando às 00h, até 3 de dezembro de 2026. |
| Em destaque | Tópico com mais pessoas diferentes respondendo no ciclo anterior. Fica no topo da comunidade durante a janela. O produto o chamava de **Hot Topic** até 3 de dezembro de 2026; o nome saiu da tela junto com o ciclo diário, porque "do dia" deixou de ser verdade. |
| Tópico ativo | Tópico com ao menos uma resposta nas últimas 24 horas. |
| Seguir | Acompanhar uma comunidade, um tópico ou uma pessoa. Seguir um tópico, pelo ícone de olho, salva o tópico na Coleção do perfil e mostra as novidades dele no Início. |
| Cabine | Conversa privada entre 2 e 5 pessoas, iniciada por convite aceito. |
| Convite | Pedido para entrar em uma Cabine. Fica aberto até ser aceito ou recusado. |
| Dias ativos | Dias com ao menos uma resposta ou um tópico criado. |
| Moderador | Membro com poder de remover conteúdo e banir membros de uma comunidade. |
| Minhas comunidades | Lista das comunidades que o usuário segue. |

## Princípios de produto

1. **Comunidades são o centro.** Tudo parte de uma comunidade: tópico, encontro e enquete nascem dentro de uma, e é por elas que alguém chega ao Hub. **Desde 3 de dezembro de 2026 o Início também mostra post de blog de quem a pessoa segue**, que não nasce em comunidade nenhuma — o princípio deixou de proibir conteúdo de pessoas e passou a dizer de onde o Hub parte. A virada e o que ela custa estão em `docs/vacilos.md`.
2. **Participação, não popularidade.** A estrela é a única medida de apreço do Hub, e é **da contribuição, nunca da pessoa**: não soma no perfil, não vira ranking e não decide o destaque. O número de seguidores aparece no perfil; o número de pessoas seguidas, só para o dono. Os contadores do perfil medem participação. Até 5 de novembro de 2026 este princípio proibia qualquer contador por resposta; a virada, e por que a linha ficou onde ficou, está em `docs/vacilos.md`.
3. **A lista termina.** Não há feed infinito e não há "carregar mais". O Início é um feed cronológico com teto de 40 itens e janela de no máximo 30 dias, e acaba em "Você está em dia" — menos para quem não acompanha nada, que não tem com o que estar em dia.
4. **Interesses vêm antes de pessoas.** Usuários seguem comunidades, tópicos e pessoas. O Início é **ordenado pelo tempo**, não por pessoa nem por algoritmo, e a maior parte dele vem de comunidade: três das seis fontes do feed são tópico, e só uma é post. Era "organizado pelas comunidades" até 3 de dezembro de 2026, quando o Início virou feed.
5. **Identidade real.** Todo conteúdo mostra o nome real do autor. A foto é opcional.
6. **Sem links.** Nenhum texto do Hub aceita links, inclusive endereços digitados.
7. **A comunidade influencia o destaque.** O destaque sai da participação dos membros, não de um algoritmo.
8. **Menos, porém melhor.** Cada tela precisa justificar sua existência no MVP.

## Ritual e ciclo do destaque

O motivo para voltar é o ciclo: a cada **4 horas**, cada comunidade ganha um novo tópico em destaque, escolhido pela participação dos membros.

Era um ciclo por dia, às 00h, até 3 de dezembro de 2026. O PO encurtou a janela para seis viradas diárias: quem abre o Hub de manhã e de noite encontra assuntos diferentes, e um tópico que esquentou às três da tarde não espera a meia-noite para aparecer. O que isso cobra está escrito nas regras abaixo e no `docs/vacilos.md`.

**Ritual**

1. A pessoa entra em uma comunidade e passa a acompanhá-la.
2. Membros criam tópicos sobre o que querem discutir.
3. As pessoas respondem aos tópicos ao longo do dia.
4. A cada virada de 4 horas, o tópico com mais pessoas diferentes respondendo vira o destaque da janela seguinte.
5. O destaque fica no topo da comunidade. Os demais tópicos ficam abaixo, por número de respostas por padrão ou em ordem cronológica.
6. As respostas revelam perspectivas e afinidades.
7. Uma resposta desperta interesse, e alguém visita o perfil de quem respondeu.
8. Uma pessoa convida outra, ou mais pessoas, para uma Cabine.
9. O ciclo se renova, e outro tópico pode assumir o destaque.

**Regras do ciclo**

- Conta pessoas diferentes, não respostas. Uma pessoa pode responder várias vezes, mas vale uma vez.
- O ciclo vira nas horas cheias para todos, não em 4 horas corridas contadas de cada pessoa.
- O destaque não pode vencer o ciclo seguinte. Com a janela de 4 horas isso impede **quatro horas**, não um dia: o tópico realmente dominante alterna com o segundo colocado ao longo do dia.
- **O ciclo e os limites diários são relógios diferentes.** Os 10 tópicos por pessoa por dia (RN07) e os 10 convites por dia (RN21) continuam contando o **dia**, não a janela. Confundir os dois os transformaria em 60 por dia.
- Cada pessoa cria no máximo 10 tópicos por dia em cada comunidade.

## Escopo funcional

O MVP cobre sete etapas da jornada, da entrada à segurança. Celular e web têm as mesmas funções; a web usa navegação lateral e um painel de contexto à direita. O MVP é uma aplicação web responsiva instalável (PWA), feita com Next.js, Prisma e Supabase. A construção começa pela versão de computador; a versão de celular, no mesmo código, vem depois que os fluxos forem validados na web.

### Entrada

1. Tela inicial com a frase da marca, Criar conta, Entrar e link para Termos e privacidade. Link compartilhado abre uma página de convite: comunidade, membros e tópico visíveis, respostas bloqueadas até o cadastro.
2. Login com email e senha, com Google como opção abaixo. Recuperação de senha por código enviado ao email.
3. Cadastro com nome, email, verificação de idade sem autodeclaração e aceite dos Termos de uso e da Política de privacidade.
4. Onboarding com explicação do funcionamento em três passos, escolha de ao menos 3 comunidades e pedido de permissão de notificações. Quem chega por convite já tem a comunidade do convite marcada e volta ao tópico ao terminar.

### Início

Um feed, de cima para baixo:

1. Título "Início".
2. Chips **Tudo, Tópicos, Eventos e Blog**, presos no topo ao rolar, com a escolha na URL.
3. O feed, um cartão por item. O cartão de **tópico** mostra a pastilha de tipo, a comunidade em pílula com a marca `#`, o nome, o fragmento da última contribuição com foto e `@` de quem escreveu, quem contribuiu, o selo de contribuições novas e os totais. O de **encontro** mostra o bloco de data, o nome, o dia, a hora e o local, o gatilho e os confirmados. O de **post** mostra a foto de quem escreveu com o selo de blog, o nome, o título, duas linhas de resumo e a prévia da foto.
4. O **tópico em destaque** no cartão escuro, na posição cronológica dele, com a explicação logo abaixo.
5. Divisor "Mais cedo nesta semana".
6. Marca de fim "Você está em dia", com uma nota embaixo.
7. **Recomendações do Hub**, sempre depois do fim, com o link Explorar, a frase "Descubra e explore o que movimenta o Hub além da sua rede.", um menu próprio (**Tudo, Tópicos, Eventos**, na URL como `?rec=`, com Dica em cada um) e, no "Tudo", o destaque da rede nesta janela de ciclo, os tópicos mais movimentados do Hub, os encontros mais movimentados e a lista de comunidades para entrar. O destaque da rede **pula as comunidades de que você é membro** — o delas já está no topo do feed, no mesmo cartão escuro.

Quando a contribuição do fragmento é só mídia, o cartão mostra a etiqueta "GIF" ou "Imagem" no lugar do texto. Os três tipos usam a mesma lavanda em graus de tingimento, e **quem diz o tipo é a pastilha do ícone**, não a cor do fundo — no tema claro o tingimento quase não se vê, porque a página já é lavanda.

### Descoberta

1. Explorar, item próprio da navegação, com busca única e filtros Tudo, Comunidades, Tópicos e Pessoas. Cada comunidade da lista tem a marca # para entrar direto. A busca tem tela de resultado com comunidades e pessoas.
3. Página da comunidade: foto de capa no topo, com o nome e a marca # na mesma linha — ela é o botão de entrar e sair. A capa **é** o botão de trocar a imagem para quem modera: não há botão permanente nem aviso de formatos escrito na tela. Abaixo da capa, uma linha com membros, tópicos, contribuições e a data de criação. Em seguida vêm as **abas Início, Enquetes, Eventos e Membros**, presas no topo ao rolar, com a escolha na URL (`?aba=`) e nunca num segmento de rota — um `/c/<slug>/membros` seria irmão estático de `/c/<slug>/<topico>` e tornaria inalcançável o tópico de mesmo endereço (RN36). O Início traz o cartão **Sobre** (descrição, regras recolhidas e quem criou) e a lista de tópicos, cuja **primeira linha é o tópico em destaque**, no cartão escuro — ele é fixado no topo quando está no resultado, e não aparece quando o filtro ou a busca o excluíram. O bloco **Primeiros passos** saiu em 7 de novembro de 2026: o estado vazio da lista e o botão de criar dizem o mesmo em menos espaço. A aba Enquetes mostra as abertas e as encerradas, e traz no rótulo o número das abertas que a pessoa ainda não votou. A aba Eventos separa os próximos dos anteriores pela hora de começar, e traz no rótulo quantos ainda vão acontecer. A aba Membros tem busca, os filtros Todos, Moderação e Novos, os selos Criadora, Moderação e Entrou esta semana, e o botão Seguir; quem modera convida outra pessoa para moderar a partir dela, e o convite é que vale (RN06). **Sair não pede confirmação**, com duas exceções: quem modera e tem outras pessoas dentro é avisado de que entrega a moderação (RN06), e quem é a última pessoa é avisado de que a comunidade será apagada (RN35). Quem modera troca e ajusta a capa na própria tela, sem sair dela — com as quatro setas, o `−` e o `+`, a barra de aproximação e o OK, **e dá para enquadrar só pelo teclado**; o ajuste calcula na forma medida da capa, nunca numa proporção fixa, e tem na capa o botão **Moderar** com o número de denúncias esperando decisão. Ele abre uma **janela** com duas seções: Denúncias e Comunidade — nesta, quem modera edita nome, descrição curta, Sobre e regras. **Renomear não muda o endereço**: ele já foi compartilhado. O endereço `/c/<comunidade>/moderar` continua existindo. A capa tem botão de compartilhar, e tanto ele quanto o menu de três pontos abrem como menu suspenso. Clicar num tópico o abre **num modal centrado sobre a tela**, com o fundo escurecido e a página de origem visível atrás — a mesma forma do fluxo de criação, por decisão do PO em 11 de dezembro de 2026. O endereço vira `/c/<comunidade>?t=<tópico>`, que é compartilhável e abre a comunidade com o tópico aberto. O endereço do tópico sozinho, `/c/<comunidade>/<tópico>`, continua existindo e é o **canônico** — com sessão ele redireciona para o modal; sem conta, mostra a tela de convite. A tela cheia do tópico deixou de existir em 6 de novembro de 2026, e o painel à direita em 11 de dezembro. Enquanto o modal está aberto, **nada atrás dele recebe clique** — nem a lista, nem as abas, nem a busca: trocar de tópico ou de aba passa por fechar. Fechar devolve a pessoa ao mesmo lugar, com a aba e a busca preservadas, e `Esc` e o clique no véu fazem o mesmo; se houver texto escrito e não enviado, o Hub pergunta antes de descartar. Dentro do modal, a caixa de contribuir fica colada no rodapé, sempre à vista, e uma linha marca onde começam as contribuições novas desde a última visita. A lista de tópicos tem os filtros **Em alta, Recentes, Seguindo e Com novidades (n)** como chips com nome — os dois ícones de ordenação sem rótulo saíram. A busca **aparece sempre**, e procura no nome do tópico **e no texto das contribuições** — quando o achado está numa contribuição, o cartão mostra o trecho que casou. Cada cartão mostra a última contribuição com avatar e @, quantas pessoas, quantas contribuições, quando, e quantas são novas desde a última visita. À direita há uma coluna com o resumo da comunidade — membros e atividade —, que é **desta página** e não uma rota do app inteiro.
4. Menu da comunidade com moderadores, denunciar e moderar. Não há ajuste de notificações por comunidade no MVP.

### Participação

1. Página do tópico: descrição em destaque, separada das respostas, pessoas e respostas, ícone de olho para seguir e salvar o tópico, e botão de compartilhar.
2. Responder com até 240 caracteres, um GIF ou até 3 imagens. O autor pode apagar a própria resposta; não há edição.
3. Criar tópico com nome, descrição, GIF ou 1 imagem. O autor pode apagar o tópico enquanto ele tiver menos de 5 respostas de outras pessoas.

### Afinidade e Cabine

1. Perfil de outra pessoa com @, número de seguidores, descrição, contadores, ícone de olho para seguir e botão Cabine lado a lado, ocupando a linha inteira, e abas Respostas e Comunidades, nessa ordem. Tópicos criados aparecem na aba Respostas, marcados como tópico. A aba Comunidades lista as comunidades da pessoa e marca as que vocês têm em comum. Ao seguir, o olho fica sobre fundo lavanda, como no tópico. O menu de três pontos tem Denunciar perfil, Bloquear e Silenciar no Início.
2. Nova Cabine: mensagem do convite opcional, busca e sugestões com base nas suas comunidades, com até 4 pessoas.
3. Convite com a mensagem de quem convidou, as comunidades em comum, Aceitar, Recusar e Bloquear.
4. Lista de Cabines com convites e conversas.
5. Conversa com GIF ou 1 imagem por mensagem e menu com convidar, denunciar, bloquear e sair.

### Minha área

1. Perfil próprio, com menu de três pontos para Editar perfil e Configurações, @, seguidores, descrição, contadores e abas Respostas, Comunidades e Coleção. A Coleção reúne todos os tópicos seguidos, inclusive os parados, só o dono vê e pode ser organizada por comunidade ou em ordem cronológica.
2. Minhas comunidades com miniatura da capa, membros e tópicos ativos de cada uma, busca por texto, ordem alfabética e comunidades fixadas no topo.
3. Criar comunidade com nome, intro e foto de capa enviada pela pessoa.
4. Central de notificações.
5. Configurações: conta, privacidade, ordem padrão, histórico de atividade, seus dados, notificações e excluir conta.

### Segurança

1. Denúncia com motivos fixos e bloqueio no mesmo fluxo. Lista de pessoas bloqueadas nas configurações.
2. Moderação da comunidade: denúncias; membros com busca e remover; moderadores com adicionar e remover.
3. Termos e privacidade com resumo em linguagem simples.

## Mapa de telas

O MVP tem 28 telas e uma página de estados do sistema, organizadas por feature. Todas existem em celular e web no protótipo hub-telas-final.html.

| Nº | Feature | Tela | Função |
| --- | --- | --- | --- |
| 1 | Entrada / Onboarding | Tela inicial | Marca, Criar conta, Entrar |
| 2 | Entrada / Onboarding | Convite por link | Comunidade, membros e tópico visíveis; respostas só após cadastro |
| 3 | Entrada / Onboarding | Login e cadastro | Email e senha, Google como opção; verificação de idade; aceite dos termos |
| 4 | Entrada / Onboarding | Esqueci a senha | Código por email e nova senha |
| 5 | Entrada / Onboarding | Onboarding | Como funciona, 3 comunidades, convite, notificações |
| 6 | Início / Feed | Início | Feed cronológico de tópicos, encontros e posts, com chips de filtro e Recomendações no fim |
| 7 | Início / Feed | Início vazio | Uma frase só, global ("Ainda tem muito para descobrir."), e as Recomendações logo abaixo — que é também o Início de quem acabou de se cadastrar |
| 8 | Início / Feed | Central de notificações | Avisos do Hub |
| 9 | Descoberta / Explorar | Explorar comunidades | Busca, filtros e a lista de comunidades |
| 10 | Descoberta / Explorar | Resultado da busca | Comunidades e pessoas |
| 11 | ~~Descoberta / Explorar~~ | ~~Página do Universo~~ | Apagada na F12.1. O número fica para não renumerar as outras |
| 12 | Comunidades / Tópicos / Respostas | Minhas comunidades | Membros e tópicos ativos |
| 13 | Comunidades / Tópicos / Respostas | Criar comunidade | Nome, intro e foto de capa |
| 14 | Comunidades / Tópicos / Respostas | Página da comunidade | Capa, entrar e sair, destaque, tópicos, busca, compartilhar |
| 15 | Comunidades / Tópicos / Respostas | Tópico | Descrição, respostas com foto ou GIF, apagar |
| 16 | Comunidades / Tópicos / Respostas | Criar tópico | Nome, descrição, mídia |
| 17 | Cabine | Lista de Cabines | Convites e conversas |
| 18 | Cabine | Nova Cabine | Selecionar pessoas |
| 19 | Cabine | Convite para Cabine | Aceitar ou recusar |
| 20 | Cabine | Cabine | Conversa privada e itens compartilhados |
| 21 | Perfis | Perfil próprio | Respostas, Comunidades, Coleção |
| 22 | Perfis | Editar perfil | Foto, nome, @, descrição |
| 23 | Perfis | Pessoas que você segue | Lista privada, deixar de seguir |
| 24 | Perfis | Perfil de outra pessoa | Seguir, Cabine, Respostas, Comunidades |
| 25 | Perfis | Configurações | Conta, privacidade, dados, pessoas bloqueadas, excluir conta |
| 26 | Segurança | Denúncia e bloqueio | Motivos e bloqueio |
| 27 | Segurança | Moderação da comunidade | Denúncias, membros, moderadores |
| 28 | Segurança | Termos e privacidade | Resumo e texto legal |
| 29 | Sistema | Estados do sistema | Ícones, carregando, erro, vazios, fim de lista e outros |

## Regras de negócio

São 38 regras. Elas substituem integralmente as RN01 a RN23 do escopo anterior.

| Código | Regra | Área |
| --- | --- | --- |
| RN01 | A hierarquia é comunidade, tópico e resposta. Os ícones {, # e \* ficam ao lado do nome, nunca dentro dele. **O Universo saiu do produto na F12.1** (15 de outubro de 2026): toda comunidade vive num Universo único e invisível, o Hubverso, que existe só no banco para a coluna continuar fazendo sentido. | Estrutura |
| RN02 | ~~Universos são criados e moderados somente pela plataforma.~~ **Sem efeito desde a F12.1**: não há Universo a criar nem a moderar. O número fica reservado para não renumerar as outras. | Estrutura |
| RN03 | Toda comunidade exige nome, intro de até 240 caracteres e capa. Sem capa enviada, usa a capa padrão do Hub. Universo saiu da exigência na F12.1. | Comunidades |
| RN04 | Não podem existir duas comunidades com o mesmo nome. A comparação ignora maiúsculas, acentos, espaços e plural simples. A checagem roda no envio. | Comunidades |
| RN05 | A comunidade fica disponível em Explorar ao atingir 20 membros. Antes disso, só aparece na busca. | Comunidades |
| RN06 | Quem cria a comunidade é moderador e pode nomear outros. Quando um moderador sai e **ainda há outras pessoas**, a moderação passa automaticamente para o membro mais ativo da comunidade, e ele é avisado disso antes de sair. Sem ninguém restante, vale a RN35. | Moderação |
| RN07 | Qualquer membro cria tópicos, com limite de **10 por pessoa por dia em cada comunidade**. Era 1 até 15 de novembro de 2026; o PO subiu o número em vez de tirar o limite, porque ele não existe só para conter volume — é ele que impede uma pessoa de ocupar a lista inteira de uma comunidade num dia, e o ciclo sairia de uma lista com dono. O número mora em `hub_topicos_por_dia()` no banco e em `TOPICOS_POR_DIA` no app, e há teste que reprova se discordarem. | Tópicos |
| RN08 | Todo tópico tem nome e descrição de até 240 caracteres, com GIF ou 1 imagem opcional. O autor pode apagar o tópico enquanto ele tiver menos de 5 respostas de outras pessoas, sem contar as do próprio autor; elas também são apagadas, com aviso antes. A partir de 5 respostas, o tópico não pode mais ser apagado pelo autor, só pela moderação. O limite pode mudar conforme a escala. | Tópicos |
| RN09 | **O ciclo vira a cada 4 horas.** O tópico em destaque é o tópico com mais pessoas diferentes respondendo no ciclo anterior. As viradas caem nas horas cheias do fuso do ciclo — 00h, 04h, 08h, 12h, 16h e 20h —, e quem as calcula é `hub_ciclo_atual()` no banco. Era um ciclo por dia, virando às 00h, até 3 de dezembro de 2026. **`hub_cycle_date()` não é esta janela**: ela é o dia, e sustenta a RN07, a RN21 e o aviso diário da RN34. | Ciclo |
| RN10 | O tópico em destaque de um ciclo não pode vencer o ciclo seguinte. Com a janela de 4 horas, o impedimento dura **uma janela**, não um dia: o mesmo tópico pode voltar ao destaque na terceira. | Ciclo |
| RN11 | Tópico ativo é o tópico com ao menos uma resposta nas últimas 24 horas. | Ciclo |
| RN12 | Os demais tópicos aparecem por número de respostas por padrão. O usuário pode trocar para ordem cronológica. | Tópicos |
| RN13 | A resposta tem até 240 caracteres, com um GIF ou até 3 imagens. GIF e imagem são excludentes, e o GIF é um só. O texto é opcional quando há GIF ou imagem — mídia sozinha já é resposta; vazia dos dois lados, não. Não existem respostas dentro de respostas. | Respostas |
| RN14 | A resposta não pode ser editada. Para corrigir, o autor apaga e responde de novo. O autor pode apagar a própria resposta a qualquer momento. | Respostas |
| RN15 | **A estrela**, e onde ela para. Cada pessoa dá no máximo **uma estrela por contribuição**, inclusive na própria; dar de novo retira. O número aparece no cartão da contribuição e ordena a lista. **Não existe lista de quem deu**, não há soma de estrelas no perfil, e a estrela **não** entra no ciclo — o destaque continua sendo o tópico com mais pessoas diferentes respondendo. **A estrela não gera notificação**: receber "fulano deu estrela" transformaria o apreço num placar que persegue quem escreveu. Apagar a contribuição apaga as estrelas dela. Todo tópico mostra o número de pessoas e de contribuições. | Respostas |
| RN16 | Links são bloqueados em todo texto, inclusive endereços digitados por extenso. **A única exceção é o campo Links do perfil** (RN27), com até 3 endereços http ou https; o título de cada um continua sendo texto, e também não aceita link. Compartilhar comunidades e tópicos é permitido: o botão de compartilhar envia para uma Cabine ou gera um link que abre o Hub. Quem abre o link sem conta vê a comunidade, os membros e o tópico; as respostas só aparecem depois do cadastro. | Todas |
| RN17 | Todo conteúdo exibe nome real, @ e foto do autor, ou avatar padrão quando não há foto, com acesso ao perfil. O @ é único na plataforma. | Todas |
| RN18 | Usuários seguem comunidades, tópicos e pessoas. Seguir um tópico usa o ícone de olho e salva o tópico na Coleção, lista privada do dono, que pode ser organizada por comunidade ou em ordem cronológica. Seguir é sempre manual: responder não segue o tópico, e tópicos respondidos e não seguidos ficam só na aba Respostas. | Seguir |
| RN19 | **O Início é um feed cronológico e finito**, com **um item por objeto** e seis fontes: (1) tópico que a pessoa segue com contribuição nova de outra pessoa; (2) tópico de comunidade seguida, no máximo **3 por comunidade** na janela; (3) tópico em que alguém que ela segue contribuiu ou criou; (4) **encontro** de comunidade que ela segue, ou em que alguém que ela segue confirmou presença — pelos dois caminhos, e só enquanto não começou (desde 15 de dezembro de 2026; até então exigia a confirmação, e a troca está no `vacilos.md` 47, com o custo: o feed cresce e o teto de 40 corta mais cedo); (5) **post de blog** de pessoa que ela segue; (6) o **tópico em destaque** da janela, entre as comunidades de que ela é membro, que a consulta devolve na posição cronológica dele e **a tela fixa no topo** (desde 5 de dezembro de 2026; era na posição cronológica por dois dias, e a volta está no `vacilos.md` 28 — a página da comunidade sempre pôs o Hot Topic acima da lista). A ordem é a última atividade, da mais recente para a mais antiga, sem algoritmo de relevância. A janela vai **desde a última visita, com no mínimo 7 dias e no máximo 30**, e o feed tem teto de **40 itens**. Os chips de filtro são **Tudo, Tópicos, Eventos e Blog**, presos no topo, com a escolha na URL (`?filtro=`) e um ativo por vez; tocar no ativo volta para Tudo. Cada um explica o próprio conceito numa Dica ao parar o mouse — menos "Tudo", que não filtra nada. Entre o título e os chips há uma linha de explicação da tela, que **só aparece quando há conteúdo**. Um divisor marca onde começa o que é anterior à última visita. O feed termina em "Você está em dia", e **só depois do fim** vêm as **Recomendações do Hub** — nenhuma recomendação aparece antes. Com o feed vazio os chips somem, e a frase é **uma só, global** desde 15 de dezembro de 2026 ("Ainda tem muito para descobrir."): ela serve a quem não acompanha nada e a quem teve semana quieta porque fala do Hub, não do estado de quem lê. Eram duas de 3 a 15 de dezembro (`vacilos.md` 48). O fim da lista é igualmente uma frase só: "Você está em dia. Sua próxima descoberta pode estar logo abaixo." Os cartões alternam **duas cores por posição** — a cor não diz o tipo, quem diz é a pastilha com o ícone —, e o cartão de destaque fica de fora da alternância, com fundo próprio (`vacilos.md` 49). Era quatro seções com teto até 3 de dezembro de 2026. **O que o feed mostra está aqui; o que faz um item sair dele está na RN42.** | Início |
| RN42 | **O Início é uma fila que se consome.** O cartão **sai do feed quando a pessoa abre o destino dele** — a marca é gravada quando a página do tópico, do encontro ou do post **carrega**, nunca no clique: clique que não chega a lugar nenhum não faz o item sumir. Um **×** em cada cartão dispensa sem abrir, e vale o mesmo que ler. **O tópico volta** quando outra pessoa contribui depois da marca; a contribuição da própria pessoa nunca o traz de volta. **O encontro volta** a cada nova confirmação de presença de quem ela segue — confirmação conta como contribuição —, e **sai de vez quando a hora dele passa**, lido ou não, porque deixou de ser convite. **O post não volta**: nada acontece num post depois de publicado, e editar é ação do autor. **O tópico em destaque sai e dá lugar ao seguinte**, entre as comunidades de que a pessoa é membro; lidos todos, ela fica sem cartão escuro até o ciclo virar. Ler o mesmo item duas vezes **não** empurra a marca para frente, senão o que chegou no meio sumiria sem nunca ter sido visto. A marca de visita ao Início é **uma por dia**, no primeiro acesso: ela posiciona o divisor e **não** controla o conteúdo — a tela consulta o banco a cada carregamento. | Início |
| RN20 | A Cabine é uma conversa privada de 2 a 5 pessoas. Começa quando o convidado aceita — **ou na hora, quando as duas pessoas já se seguem**. Só existe uma conversa aberta por par de pessoas. O ícone de Cabine no perfil leva direto à conversa: à que já existe, à que começa agora, ou a uma nova com o convite pendente — nunca a um formulário de escolher pessoas. | Cabine |
| RN21 | Só é possível convidar quem divide ao menos uma comunidade com você, ou quem se segue com você. O limite é de 10 convites por dia, contando os pendentes, e **um convite pendente por pessoa**. | Cabine |
| RN22 | O convite pode levar uma mensagem de até 240 caracteres, sem links, que aparece para quem recebe. Quando a Cabine nasce de um clique no perfil, o convite sai sem texto e **a primeira mensagem escrita vira a mensagem do convite** — só a primeira, e só enquanto ele estiver pendente. O convite fica aberto até ser aceito ou recusado. A recusa é silenciosa. Quem convidou pode cancelar. | Cabine |
| RN23 | Cada pessoa define quem pode convidá-la: membros das suas comunidades ou ninguém. | Cabine |
| RN24 | Numa conversa de duas pessoas, a saída é **apagar a conversa**: ela some da lista de quem apagou e as mensagens anteriores deixam de aparecer só para essa pessoa; a outra continua com o histórico. Se a outra escrever depois, a conversa volta, começando do que é novo — apagar limpa o passado, não fecha a porta; para fechar existe bloquear. Quando as duas apagaram e não sobrou nada depois das marcas, a Cabine é apagada de verdade. Em grupo (3 a 5), qualquer participante pode **sair**; com uma pessoa restante a Cabine se encerra, e quem sai volta só por novo convite. | Cabine |
| RN25 | Cada mensagem de Cabine aceita GIF ou 1 imagem, além de comunidades e tópicos compartilhados. | Cabine |
| RN26 | Bloquear alguém tira você das Cabines em comum, sem aviso, e impede novos convites. A lista de pessoas bloqueadas fica nas configurações, com opção de desbloquear. | Segurança |
| RN27 | O perfil mostra a foto no formato do Hub, o @ em destaque, o nome abaixo, o número de seguidores, o Sobre mim de até 120 caracteres sem links, até 3 links, os contadores e as abas Contribuições e Comunidades. A Coleção é privada, organiza por comunidade ou em ordem cronológica (o agrupamento por Universo saiu na F12.1) e continua em `/perfil?aba=colecao` — mas **não tem porta no perfil** desde 10 de dezembro de 2026: era aba até novembro, foi para o menu de três pontos do dono, e o PO tirou o menu para pô-la em outro lugar. Para o visitante, as comunidades em comum vêm primeiro, num grupo próprio; cada comunidade mostra quantas pessoas e quantos tópicos ativos tem, sendo tópico ativo o que recebeu resposta nas últimas 24 horas. O dono escolhe a cor de fundo da própria página entre 8, guardada como chave, e pode ocultar seguidores e seguindo — ocultado, o número não chega ao cliente do visitante. O número de pessoas seguidas aparece só no perfil próprio, ao lado dos seguidores, e abre a lista. A lista também abre por Ver todas, no Início. Cada contribuição no perfil mostra o tópico e a pergunta. | Perfil |
| RN28 | **Contribuição é uma resposta ou um tópico criado — em todo lugar.** Os contadores do perfil são **posts**, contribuições e comunidades, nessa ordem, numa linha de texto, e cada número bate com a lista da aba. Posts entrou na frente em 10 de dezembro de 2026, e conta o que a aba Blog mostra para quem está olhando. A linha da comunidade mostra um número só de contribuições, e não tópicos e contribuições lado a lado: os dois juntos contariam cada tópico duas vezes na mesma frase. A tela nunca diz "resposta". O indicador 'dias ativos' saiu na F18: media assiduidade, que é o oposto do que o Hub promete. No perfil próprio, seguidores e seguindo abrem a lista: são as suas pessoas, e as duas listas são privadas. No perfil de outra pessoa, seguidores é só número e não abre lista, para evitar comparação entre perfis. | Perfil |
| RN29 | A idade mínima é de 16 anos, com verificação sem autodeclaração. Login com Google não substitui a verificação. O cadastro exige concordar com os Termos de uso e a Política de privacidade. | Conta |
| RN30 | A foto de perfil é opcional e aparece num hexágono orgânico, a forma do Hub. Sem foto, o Hub mostra as iniciais. A pessoa posiciona e aproxima a foto; a imagem é guardada inteira e o enquadramento é guardado como fração do quadro, conferido no servidor contra as medidas lidas dos bytes, de modo que nunca sobre área vazia dentro da forma. O Google pode preencher nome e foto. | Conta |
| RN31 | O onboarding é uma apresentação de sete cards: seis mostram o Hub funcionando e o sétimo exige ao menos 3 comunidades, escolhidas numa lista só — o agrupamento por Universo saiu na F12.1. O botão de concluir só aparece depois de ver os sete cards **e** escolher as 3. Quem chega por convite já tem a comunidade do convite selecionada e volta ao tópico ao terminar. O onboarding termina pedindo permissão de notificações. Quem já concluiu pode rever a apresentação pela marca do Hub, e aí são seis cards: a escolha não se repete. | Conta |
| RN32 | O usuário pode baixar uma cópia dos seus dados e excluir a conta pelas configurações. Ao excluir, escolhe entre manter respostas e tópicos como "Conta excluída" ou apagar tudo. Cabines, perfil e Coleção são apagados nos dois casos. | Conta |
| RN33 | O moderador remove respostas e tópicos, remove membros (que podem voltar) e bane membros (que não podem voltar). Também adiciona moderadores entre os membros, por convite que precisa ser aceito, e remove moderadores, exceto quem criou a comunidade. Quem é removido da moderação continua membro e é avisado. Banir da plataforma é ação exclusiva do Hub. O autor recebe notificação com o motivo quando uma resposta ou tópico é removido. | Moderação |
| RN41 | O **corpo do post do blog aceita endereços**, ao contrário do resto do Hub (RN16). Post é texto de autor, não resposta de conversa, e a RN16 existe para barrar spam em contribuição. **No editor de blocos do MVP eles ficam como texto**; quando o editor de texto rico entrar, viram link que abre em nova aba com `rel="noopener noreferrer nofollow"` e só aceita `http` e `https` — o desenho já sabe fazer isso. | Perfil |
| RN40 | Cada pessoa tem **um status de cada vez** no perfil, em cinco tipos: Ouvindo, Lendo, Assistindo, **Jogando** e Trabalhando em — os quatro primeiros são lazer e o trabalho fecha a lista, e os cinco cabem **numa linha só** na tela de escolha. Todos aparecem com prefixo e vão até **20 caracteres** — eram 40 até 10 de dezembro de 2026, e o contador do editor mostra o limite do tipo escolhido. Em 10 de dezembro de 2026 entrou o Jogando e saiu o **Personalizado**, que era o único sem prefixo e o único que ia a 60 caracteres: status escolhido antes disso continua sendo desenhado, mas não se escolhe mais. Trocar o status manda o anterior para o **histórico, que guarda os 8 últimos**. O status é público e não expira sozinho. | Perfil |
| RN39 | Cada pessoa escreve posts no blog do próprio perfil e **fixa no máximo 3**, que aparecem no topo da lista na ordem em que foram fixados. Título de até 100 caracteres e corpo de até **1.000** — eram 5.000 até 13 de dezembro de 2026, e o limite novo **vale só para post novo**: post escrito antes continua editável no tamanho que já tinha, e só não cresce. O corpo é escrito em **blocos** — parágrafo, **título**, **subtítulo**, lista, citação e link — e guardado como documento estruturado, **nunca como HTML**. Os dois degraus de cabeçalho entraram em 10 de dezembro de 2026; até ali havia um só. O título do post é o `h1`, o Título do corpo é `h2` e o Subtítulo é `h3`, na escala **24 / 18 / 14** fixada pelo PO no mesmo dia. **Link sai sublinhado e na cor da ação** — roxo no claro, amarelo no escuro. Um post leva no máximo **10 fotos**, numa faixa, e dá para escolher várias de uma vez. **O corpo não aceita GIF** desde 10 de dezembro de 2026; o GIF continua na contribuição e na Cabine. A **capa não é campo**: a primeira imagem do post é a capa, e a prévia da lista usa ela. **Post se edita**, ao contrário de contribuição (RN14): contribuição é fala numa conversa e corrigi-la muda o que os outros responderam; post é texto de autor. A data da lista continua sendo a de publicação. Post não tem rascunho. | Perfil |
| RN38 | A comunidade tem encontros, online ou presenciais: nome de até 80 caracteres, data e hora no futuro, descrição de até 300 e vagas opcionais de 2 a 500. Presencial exige local; online não tem local e pode ter a sala. Qualquer membro cria. **O link da sala não é entregue pelo servidor a quem não confirmou presença.** Lotado é conferido no servidor, não só na tela. Não existe "adicionar à agenda". | Comunidades |
| RN37 | A comunidade tem enquetes: pergunta de até 120 caracteres, de 2 a 4 opções de até 40, sem repetidas, e duração de 1, 3 ou 7 dias. Qualquer membro cria. **O resultado não é entregue pelo servidor a quem ainda não votou numa enquete aberta** — nem a contagem por opção, nem o total. Encerrada, o resultado é de todos. Cada pessoa tem um voto, garantido por chave no banco, e pode trocá-lo enquanto a enquete está aberta. | Comunidades |
| RN36 | A comunidade tem **descrição curta** (sob a capa) e **sobre** (no cartão Sobre), que são campos diferentes. Tem até 5 regras, uma por linha, escritas por quem modera. Elas ficam recolhidas no cartão Sobre e **são mostradas antes de entrar**: com regras escritas, a marca # abre uma folha com elas e o botão de entrar; sem regras, entrar continua sendo um clique. Endereço de tópico nunca colide com rota irmã de `/c/<comunidade>/` — o nome continua valendo e o endereço ganha um número. | Comunidades |
| RN35 | Comunidade que fica sem nenhum membro é excluída no mesmo instante em que a última pessoa sai. A exclusão é lógica: o endereço deixa de abrir, e o histórico de moderação continua existindo. | Comunidades |
| RN34 | Notificações ligadas por padrão: seu tópico entrou em destaque — **no máximo uma vez por dia por pessoa**, porque com seis viradas diárias o aviso por vitória viraria barulho —, convites e mensagens de Cabine, aviso diário dos tópicos seguidos, que continua **diário**. Desligada por padrão: novos tópicos nas comunidades. | Notificações |

## Identidade visual e design system

A interface é calma e plana, com uma cor fixa por nível da hierarquia. As regras completas estão no [design system do Hub](https://claude.ai/artifact/U8p7QzxvuAHdnqY7sjwkXn).

| Token | Valor | Uso principal |
| --- | --- | --- |
| ink | #1E1A33 | Texto, botão primário, tópico, cartão de Hot Topic |
| inkMuted | #565170 | Texto secundário e metadados |
| paper | #FFFFFF | Cartões de resposta, campos |
| surfacePage | #F1EEFF | Fundo de página |
| lavender | #A69CFB | Comunidade, chip selecionado |
| sun | #FFD95E | Botão Responder do Hot Topic (era também a cor do Universo, que saiu na F12.1) |
| error | #B42318 | Erro e ações destrutivas |
| success | #146C43 | Confirmações |

- **Tipografia:** Bricolage Grotesque, uma família só, peso 800 nos títulos.
- **Forma:** botões em pílula, cantos de 12 e 18 px, sem sombra. No celular, a barra inferior mostra só ícones; na web, ícones com rótulo. A navegação tem Início (casa), Explorar (lupa), Comunidades (#, só as comunidades da pessoa), e Cabine usa um balão de conversa com reticências. O filtro "mais respostas" usa barras decrescentes. Tópicos usam um asterisco desenhado de cinco braços largos, na marca e nos nomes. O olho em contorno segue tópicos e pessoas; ativo, fica sobre fundo lavanda. Em listas, comunidades aparecem com miniatura da capa.
- **Componentes:** Botão, Chip, Marca de nível, Barra de navegação, Cartão de Hot Topic, Cartão de resposta.
- **Hot Topic:** o cartão não leva selo; o título de seção "Hot Topics" identifica o destaque.
- **Descrição do tópico:** fica em cartão escuro, sempre diferente das respostas.
- **Acessibilidade:** todo texto sobre cor usa ink, exceto sobre ink e error. Lavanda contra o fundo tem 2,1:1, então estado selecionado sempre leva ✓.

## Hipótese, objetivos e métricas

**Hipótese do MVP:** se as pessoas tiverem um contexto de interesse, uma comunidade, um tópico relevante, uma forma de influenciar o destaque e uma forma natural de descobrir pessoas pelas respostas, haverá participação recorrente, e parte dessas interações virará relação.

**Objetivo:** provar a sequência participação, pertencimento, afinidade e relação, sem usar tempo de tela como meta.

Os valores de corte de cada métrica precisam ser definidos antes do lançamento, para que o resultado não seja interpretado depois de visto.

| Métrica | O que mede | Como medir |
| --- | --- | --- |
| Participação | Quantas pessoas respondem | Pessoas com ao menos uma resposta sobre usuários ativos no dia |
| Ritual | Quantas voltam no ciclo seguinte | Pessoas que respondem em dois ciclos seguidos |
| Criação | Quantos criam tópicos que geram participação | Tópicos criados e tópicos com ao menos 5 pessoas respondendo |
| Concentração | Peso do Hot Topic na comunidade | Respostas no Hot Topic sobre respostas totais da comunidade no dia |
| Conversa | Respostas que geram interação | Respostas seguidas de outra resposta no mesmo tópico em até 1 hora |
| Afinidade | Interesse em continuar a interação | Acessos a perfis a partir de um tópico ou de uma resposta. O evento registra a origem. |
| Relação | Cabines nascidas de interações | Convites aceitos cuja origem é uma resposta |
| Permanência | Cabines que continuam | Cabines com mensagens 7 dias depois de criadas |
| Retenção | Participação contínua | Pessoas que participam no dia 7, no dia 30 e depois |
| Saúde | Polêmica no destaque | Denúncias em Hot Topics sobre denúncias nos demais tópicos |

As definições de "Conversa" e "Criação" (1 hora e 5 pessoas) são propostas e precisam de validação.

## Riscos e mitigações

O maior risco é o Hot Topic premiar polêmica, porque contradiz a tese de uma rede sem performance.

| Risco | Por que importa | Mitigação |
| --- | --- | --- |
| Hot Topic premia polêmica | Tópicos que provocam briga atraem mais respostas | Medir denúncias em Hot Topics desde o primeiro mês |
| Destaque se perpetua | O tópico no topo recebe mais respostas por estar no topo | RN10: não vence dois ciclos seguidos — e com a janela de 4 horas o revezamento acontece várias vezes por dia |
| Uma pessoa infla o tópico | Respostas repetidas da mesma pessoa | RN09: contar pessoas diferentes |
| Comunidades fantasmas | Criação livre espalha pouca gente em muitos lugares | RN05: 20 membros para Explorar e comunidades curadas no lançamento |
| Cabine como canal de assédio | Sem seguir mútuo, qualquer um poderia convidar | RN21 a RN23 e RN26 |
| Pouco sinal de afinidade | A estrela (RN15) passou a ser a ação explícita que mostra interesse por uma contribuição | Medir acessos ao perfil com origem registrada, e se quem recebe estrela de alguém acaba conversando com essa pessoa |
| ~~Universo e Hot Topic dividem o amarelo~~ | Resolvido pela F12.1: o amarelo ficou só com o Hot Topic | — |
| Moderação de imagens | GIF e imagem em todas as camadas custam mais que texto | Filtro automático e classificação restrita no GIPHY (confirmar opções da API) |
| Links digitados | Endereços escritos por extenso escapam do bloqueio | Detecção de padrões de endereço em todo texto |
| Idade e ECA Digital | A lei proíbe a autodeclaração de idade | RN29 e revisão jurídica |
| Comunidade sem contribuições | Sem participação, não há destaque | Mostrar os tópicos mais recentes no lugar |

**Risco novo:** o número público de seguidores reintroduz uma métrica de popularidade, o que tensiona o princípio 2. Mitigação proposta: medir se perfis com mais seguidores concentram acessos e convites de Cabine.

**E o risco que o feed trouxe, em 3 de dezembro de 2026.** O Início mostrava até 3 interações de pessoas seguidas, com teto por seção; agora é um feed cronológico que inclui post de blog. A distância entre isso e uma rede de performance é **o fim visível**: teto de 40 itens, janela de no máximo 30 dias, nenhuma paginação, e nenhuma recomendação antes de "Você está em dia". Se qualquer um dos quatro cair, o Hub tem um feed social e o princípio 3 é só uma frase. O que medir: quantas pessoas chegam ao fim do feed, e se o tempo por sessão cresce sem o número de contribuições crescer junto.

## Fora do escopo e decisões registradas

O modelo de pergunta do dia foi substituído pelo ciclo do Hot Topic. Os itens abaixo registram o que saiu e por quê.

| Item | Situação |
| --- | --- |
| Pergunta do dia, revelação após responder e votação de tópicos | Substituídos pelo ciclo do destaque |
| Canal | Renomeado para comunidade |
| Feed de publicações de pessoas seguidas | **Entrou em 3 de dezembro de 2026**, e é a decisão que mais mexeu nos princípios: o Início mostra post de blog de quem a pessoa segue, misturado aos tópicos e encontros em ordem cronológica. Continua **sem feed infinito** — teto de 40 itens, janela de 30 dias e fim visível. O Princípio 1 foi reescrito junto, e o que a virada custa está em `docs/vacilos.md`. |
| Curtidas e lista de quem curtiu | A curtida voltou como **estrela** em 5 de novembro de 2026 (RN15), com limites. A **lista de quem deu** continua removida, e é o que separa as duas coisas: sem a lista não há como medir ninguém por quem o aplaudiu. |
| Comentários encadeados | Removidos; respostas ficam direto no tópico |
| Cabine em modo história | Feature posterior |
| Cabine só entre amigos mútuos | Substituída por convite com aceite entre membros de comunidades em comum |
| Terceira aba do perfil | Oculta até ter função definida |
| Histórico de respostas privado | Substituído por respostas públicas no perfil |
| Fixar comunidades | Incluído no MVP: comunidades fixadas no topo de Minhas Comunidades |
| Exportar conteúdo para fora do Hub | Fora do MVP |
| Links em conteúdos | Descartado |
| Baús | Fora do MVP |
| Algoritmo de recomendação avançado | Potencial melhoria |
| Monetização | Fora do MVP |

Ideia registrada para depois do MVP: aba Coleção no perfil, com uma seleção pública de tópicos e respostas feita pelo dono para quem visita.

## Pontos em aberto

Restam 16 pontos. Os três primeiros bloqueiam o lançamento.

- [ ] Método de verificação de idade, a definir com revisão jurídica.
- [x] Idade mínima: **16 anos**, decidido pelo PO em 24 de novembro de 2026 e fixado em `lib/idade.ts`. Fica em aberto a ponta jurídica: o ECA Digital fala em contas "de até 16 anos", o que pode incluir quem tem 16 — se a revisão disser que não serve, o número muda num arquivo só.
- [ ] Comunidades curadas no lançamento. (Universos saíram do produto na F12.1.)
- [x] Fuso horário do ciclo: **horário de Brasília**, em `hub_cycle_timezone()`. As seis viradas diárias caem nas horas cheias desse fuso (00h, 04h, 08h, 12h, 16h e 20h). Fica em aberto o que fazer quando o Hub tiver gente fora do Brasil: o fuso é configuração de servidor, não de pessoa, e às 04h de Brasília são 23h do dia anterior em São Francisco.
- [ ] Valores de corte de cada métrica, definidos antes do lançamento.
- [ ] Como garantir nome real além do preenchimento pelo Google.
- [ ] Função da terceira aba do perfil.
- [ ] Regras escritas de cada comunidade e onde aparecem.
- [ ] Especificação técnica dos eventos de métrica, em especial o acesso ao perfil com origem registrada.

* [ ] Regras do @: caracteres permitidos, troca e o que acontece com o @ antigo.

- [ ] Existe limite de tópicos na Coleção?

* [ ] O que mostrar a quem tem menos de 16 anos ou não conclui a verificação de idade. Fora do MVP por enquanto.
* [ ] Excluir conta: existe prazo para desfazer a exclusão?

- [ ] Critério de "membro mais ativo" para herdar a moderação. Proposta: mais respostas nos últimos 30 dias, excluindo quem teve conteúdo removido no período.

* [ ] Moderação ao sair: manter a passagem automática para o membro mais ativo ou voltar à transferência escolhida pelo moderador.
* [ ] Revisar o limite de 5 respostas para apagar um tópico conforme a escala do Hub.

## Fontes

1. HUB v2, documento de conceito do produto.
2. [Design system do Hub](https://claude.ai/artifact/U8p7QzxvuAHdnqY7sjwkXn).
3. Protótipo de telas hub-telas-final.html, organizado por feature, com 28 de 29 telas aprovadas.
4. [Lei 13.709/2018, LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm), art. 18, direito de eliminação dos dados.
5. Lei 15.211/2025, ECA Digital, sancionada em 17 de setembro de 2025 e em vigor desde 17 de março de 2026, regulamentada pelo Decreto 12.880/2026. A lei veda a autodeclaração como único mecanismo de verificação de idade. Fontes secundárias: [Conjur](https://www.conjur.com.br/?p=890275) e [factsheet Machado Meyer](https://www.machadomeyer.com.br/images/ebooks/Factsheet_ECA_Digital.pdf). O texto da lei e do decreto precisa ser conferido pela revisão jurídica.
