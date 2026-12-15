# Pendências do Hub

Atualizado em 24 de novembro de 2026, na limpeza que tirou daqui tudo que
já tinha sido feito.

O que falta para o Hub existir. Separado pelo que **impede o lançamento**, pelo
que é **decisão sua**, pelo que é **dívida técnica** e pela **fila de features**.

Para o que já foi construído e como mexer nele, veja [CLAUDE.md](../CLAUDE.md).
Para as regras de negócio, [escopo.md](escopo.md). Para as decisões de produto
que já custaram algo, [vacilos.md](vacilos.md).

---

## 1. Impede o lançamento

Quatro coisas. Nenhuma é de código: todas dependem de decisão ou de contrato.

### 1.1 Verificação de idade de verdade

**Hoje o Hub aceita a data que a pessoa digita.** É autodeclaração, exatamente
o que a RN29 proíbe. Está assim por decisão registrada sua, para permitir
testes, e o sistema avisa alto no registro de cada deploy.

O que falta: escolher o provedor, com revisão jurídica. O código já está
preparado — `AgeVerifier` é uma interface, e o perfil guarda `birthDate`,
`ageVerificationStatus`, `ageVerificationMethod` e `ageVerifiedAt`. Quando o
provedor entrar, dá para achar quem passou por autodeclaração e pedir a
verificação de verdade, **sem refazer cadastro de ninguém**.

Para desligar a autodeclaração: remover `AGE_VERIFIER` das variáveis da Vercel.
Sem ela, o cadastro é recusado — que é o lado seguro.

### 1.2 ~~Idade mínima: 16, 17 ou 18~~ — **decidido: 16, em 24 de novembro de 2026**

Você decidiu **16**, que é o número que a RN29 e o escopo sempre disseram. O
código dizia 18 desde outubro; agora dizem a mesma coisa.

O número está num lugar só (`lib/idade.ts`), e uma varredura reprova quem
voltar a escrevê-lo numa tela. Antes ele estava em quatro lugares, e era isso
que fazia a divergência durar.

**O que isto não resolve:** continua valendo a autodeclaração (1.1). Quem diz
ter 16 entra, e o Hub não confere. Baixar a idade **aumenta** o número de
pessoas que a RN29 queria proteger e que hoje entram sem verificação — então
1.1 ficou mais urgente, não menos.

**E uma ponta jurídica fica aberta:** o ECA Digital fala em contas "de até 16
anos", o que pode incluir quem tem 16. Se a revisão jurídica disser que 16 não
serve, o número volta a mudar — e agora muda num arquivo só.

### 1.3 Universos e comunidades curadas

Hoje há 19 comunidades como ponto de partida (`npm run conteudo:inicial`),
todas no Hubverso. Quais entram no lançamento é decisão de produto.

Cerâmica foi pedida em 11 de outubro **como Universo**, e cancelada em 15 com
o fim dos Universos. As quatro comunidades que eu tinha acrescentado junto —
Torno, Esmaltes, Queima e Modelagem Manual — saíram também: elas existiam só
para o Universo não ficar vazio, e esse motivo acabou. Se cerâmica interessar
como assunto, voltam como comunidades comuns, uma linha cada.

Ligado a isto: **quem modera as comunidades da plataforma.** Hoje a resposta é
"a conta do Phelipp", o que é um remendo — toda denúncia nas 19 cai no seu
colo. Precisa virar um papel de equipe.

### 1.3.1 Produção está vazia de conteúdo, e isso parece defeito do Início

Medido em 4 de dezembro de 2026: as 19 comunidades existem, a Música
Eletrônica tem 4 membros e **o Hub inteiro tem zero tópicos**. Como o Início é
um feed do que as pessoas que você segue fizeram, ele mostra "Semana quieta
nas suas comunidades" — a tela certa, sem nada para mostrar. Foi assim que o
PO abriu o Início novo e viu uma tela em branco.

`npm run conteudo:demo -- --remoto --para <@>` resolve para conferir: cria uma
conta de teste que escreve nas comunidades que esse `@` já tem, e passa a se
seguir com ele. A conta não entra no Hub e sai com `--remover`.

**Mas isso é andaime, não lançamento.** Hub que abre vazio é Hub que a
primeira pessoa abandona na primeira tela — e a conta de teste não resolve
isso, porque conteúdo de mentira some no dia em que gente de verdade chega. O
que falta decidir é **como as primeiras conversas nascem**: se é a equipe
escrevendo, se é um grupo convidado antes da abertura, ou se o Hub abre só
quando houver gente suficiente para a tela se sustentar sozinha.

### 1.4 O corte de membros está desligado

A RN05 diz que comunidade com menos de 20 membros não aparece em Explorar nem
na página do Universo — só na busca. A regra existe para o Hub não parecer um
cemitério de comunidades vazias.

Em 4 de outubro de 2026 o PO baixou o corte de 20 para **0**: o Hub acabou de
nascer, nenhuma comunidade chega perto de 20 membros, e o corte deixava
Explorar vazio justamente para quem chega primeiro — o contrário do que a
regra quer.

A regra **continua inteira** no código e nos testes, que a exercem com um
corte explícito. Religar é mudar um número em `EXPLORE_MIN_MEMBERS`
([lib/data/communities.ts](../lib/data/communities.ts)), sem mexer em mais
nada.

**A decisão que fica em aberto:** quando religar, e em que número. Vinte foi
escolhido antes de existir gente no Hub. Vale revisitar com dados reais — e
vale decidir se o número volta de uma vez ou sobe aos poucos.

---

## 2. Cadastro: o que ainda depende de você

Dos pedidos de 4 de outubro, **três já estão no ar**: o @ virou obrigatório,
a tela avisa quando ele já existe, e dá para entrar pelo @ ou pelo email no
mesmo campo. Ficaram dois, e os dois são decisão sua.

### Moderação automática de imagem — **em aberto**

Desde a F09 dá para enviar foto. O Hub confere o tipo pelos bytes e tira a
localização, mas **não olha o conteúdo**: nada impede alguém de enviar uma
imagem que não deveria estar numa rede com pessoas de 18 anos recém-feitos.

Hoje a defesa é a denúncia, que chega na F16, e a moderação humana. Isso
basta enquanto o Hub é pequeno e todo mundo se conhece; não basta depois.

Três caminhos, em ordem de custo: serviço de classificação de imagem na hora
do envio; fila de revisão para imagem de conta nova; ou nada automático e
resposta rápida à denúncia. **É decisão sua**, e vale decidir antes de abrir
o Hub para fora do seu círculo.

### Avisar que o email já existe — **custo baixo, mas é uma escolha de segurança**

Tecnicamente é simples. O problema é que isso **contraria uma regra que o Hub
segue de propósito**: nenhuma mensagem de autenticação revela se um email tem
conta. Hoje "email já cadastrado" e "dados inválidos" respondem igual.

O motivo: um formulário que responde "esse email já existe" vira ferramenta de
descobrir **quem** está no Hub. Basta testar uma lista de endereços. Numa rede
sobre interesses — alguns deles íntimos — saber que uma pessoa tem conta já é
informação sobre ela.

**O caminho que resolve os dois lados**, e é o que bancos e redes grandes
fazem: a tela continua dizendo o mesmo para todo mundo, e o Hub **manda um
email para o endereço que já tem conta**: "alguém tentou criar uma conta com
este email; se foi você, entre por aqui; se não foi, ignore." Quem é dono do
email recebe a ajuda. Quem está sondando não descobre nada.

Custo do caminho seguro: médio — depende de ter envio de email configurado, o
que hoje só existe em desenvolvimento (Mailpit).

**Decisão sua:** avisar na tela (rápido, abre a porta de enumeração) ou avisar
por email (seguro, depende de envio de email funcionando).

### Número único no endereço do tópico — **depois**

Hoje, dois tópicos de mesmo nome **na mesma comunidade** ganham um número no
fim do endereço: `primeira-festa` e `primeira-festa-2`. Funciona, mas o
número depende de quem chegou primeiro, e o endereço muda de sentido se o
primeiro for apagado.

Ideia do PO em 10 de outubro: dar um número único a cada tópico e pôr no
endereço, como fazem os fóruns. Fica mais previsível e nunca colide.

Custo baixo, mas **muda endereços que já existem**, então vale fazer de uma
vez com um redirecionamento do formato antigo — o mesmo cuidado que a F08
teve com `/topico/<id>`.

### Termos de uso e Política de privacidade como link — **custo baixo**

Hoje a frase do aceite é texto corrido, sem link. A página
[/termos](../app/(entrada)/termos/page.tsx) já existe e já está na lista de @
reservados, mas o conteúdo é um espaço reservado de 30 linhas.

São duas coisas separadas:

1. **Transformar a frase em link** — meia hora, incluindo o teste de que o
   link abre e volta sem perder o que já foi preenchido.
2. **Colocar o texto real** — depende de você mandar. Vale decidir se Termos e
   Política ficam na mesma página ou em duas, porque o aceite cita as duas.

Mande o texto quando tiver: o encaixe é direto.

---

## 3. Decisões suas, fora do código

| O quê | Situação | Por que importa |
|---|---|---|
| **Senha do banco exposta** | A senha de produção foi colada no chat e **não foi trocada**, a seu pedido | Quem tiver acesso ao histórico tem acesso total ao banco |
| **Chave secreta do Supabase exposta** | Idem, colada no chat e não trocada | Ignora todas as regras de segurança do banco |
| **Confirmação de email desligada** | Desligada para permitir testes | Com ela desligada, dá para criar conta com o email de outra pessoa |
| **Proteção de deploy desligada** | Desligada para o site ficar visível | Os previews de cada PR também ficaram públicos |
| **Login com Google** | Fluxo escrito, botão escondido | Falta criar um OAuth Client no Google Cloud Console |
| **Chave do GIPHY** | Configurada em 10 de outubro, em desenvolvimento e em produção | Sem ela o botão de GIF simplesmente não aparece |
| **Domínio próprio** | Não há | Hoje o endereço é `hub-stg-omega.vercel.app`. O antigo, `hub-livid-omega.vercel.app`, responde 307 e redireciona — endereço que já existiu nunca vira 404, e o verificador de deploy segue o redirecionamento |

Os quatro primeiros são aceitáveis enquanto é só teste. **Nenhum deles pode
continuar assim com gente de verdade no Hub.**

**E um que é de custo, não de segurança** — por isso fica fora da tabela acima,
para não enfraquecer o aviso dela:

| O quê | Situação | Por que importa |
|---|---|---|
| **Licença do OrbStack** | Grátis para uso pessoal, e é o que o Hub é hoje: sem usuários, sem receita | No lançamento a licença passa a exigir **US$ 8 por mês**. A saída sem custo é o Colima (Apache-2.0), que faz o mesmo trabalho com mais configuração à mão |

| **Foto que subiu e nunca foi publicada** | Fica no depósito e na tabela `media_uploads` | Desde 13 de dezembro de 2026 a foto sobe na hora em que é escolhida, antes de o post existir. Quem desiste e fecha a janela deixa o arquivo lá. Não é risco — o depósito é privado e o recibo é inútil sem dono —, é espaço que cresce devagar. A limpeza pede um `pg_cron` que apague recibo com mais de um dia **e** o arquivo dele |
| **A separação do cartão de destaque no escuro** | 2,3:1 contra a página, só pela cor | O contorno saiu em 13 de dezembro de 2026, a seu pedido. Se no ar a separação parecer fraca, o caminho é **clarear o cartão** — mexer na cor, não devolver contorno |
| **O volume do feed com os encontros novos** | Entra todo encontro futuro de comunidade seguida, desde 15 de dezembro de 2026 | O teto de 40 itens não mudou, então o que o volume faz é **cortar mais cedo**: numa conta com muitas comunidades, um encontro pode empurrar para fora um tópico que antes cabia. Ninguém vê isso acontecer. Se incomodar, o caminho é um teto de encontros por comunidade, como já existe para tópicos (3 por janela) |

O motor de contêiner virou OrbStack em 25 de novembro de 2026, depois de o
Docker Desktop travar duas vezes no mesmo dia e segurar 29 GB numa máquina
com 7,5 GB livres. **Vale conferir a cada atualização do CLI do Supabase se o
modo sem contêiner saiu** (`npx supabase --help | grep -i stack`): o binário
3.4.0 já o carrega por dentro, sem expor o comando. No dia em que expuser,
este item deixa de existir.

### 3.1 A varredura de 24 de novembro de 2026

Pedida por você junto com a atualização de segurança do Next. O que ela
achou, e o que ela encerrou.

**Consertado na mesma rodada: o navegador lia o banco quase inteiro.** O
Supabase concede todos os privilégios a `anon` e `authenticated` por padrão,
e a chave publicável está dentro de todo navegador. Sobrava o RLS, que é por
linha e não por coluna — então a política que torna nome, @ e foto públicos
(RN17) entregava **as 27 colunas de `profiles`**, inclusive a data de
nascimento de todo mundo, o método de verificação de idade e as preferências
de notificação. `memberships` saía em massa pelo mesmo caminho. Escrever já
estava barrado; a falha era de leitura. A porta fechou e só a leitura de
`messages` voltou, que é do que a Cabine precisa.

**Encerrado: o `prod.env` de 11 de outubro não vazou credencial nenhuma.** A
Vercel troca os valores sensíveis por um marcador ao exportar — senha do
banco, chave secreta, JWT e chave do GIPHY saíram todos como `[SENSITIVE]`.
O único valor real e sensível era um token temporário da Vercel, que expirou
em 12 de outubro. Este item pode sair de qualquer lista de preocupação.

**Conferido e correto:** nenhum segredo no pacote do navegador; nenhum
`eval` nem HTML de usuário; nenhum SQL montado por concatenação fora dos
testes; RLS ligado em todas as tabelas; cabeçalhos de segurança completos no
ar; depósito de imagens sem política nenhuma (proposital); toda Server
Action confere a sessão, menos as de entrar e criar conta, que por definição
não têm uma; e a limitação de taxa de autenticação existe e é testada —
10 tentativas de login por email em 15 minutos, 5 de cadastro por hora, com
tetos por IP bem mais altos para não punir quem divide uma rede.

---

## 4. Dívida técnica

Coisas que funcionam, mas que vão cobrar caro se ficarem como estão.

### 4.0.1 Dois painéis laterais parecidos — ✅ **fechada em 11 de dezembro de 2026**

Era o painel do tópico e o do post, separados por decisão do PO para não
mexer na tela mais usada do Hub na mesma rodada em que o blog nasceu. O do
post divergia **para melhor**: fechava preservando os parâmetros da URL e
devolvia o foco para a linha aberta.

Fechou por consequência, e não por alguém ter pago a dívida: o PO trocou os
dois painéis pelo **modal**, e tópico, encontro e post passaram a usar a
mesma `Janela`. As duas correções do post valem agora para os três, e a
alça, os dois cookies e `lib/painel.ts` saíram do Hub. Está no `vacilos.md`,
seção 33.

### 4.0.2 Texto rico no resto do Hub — **custo levantado, decisão sua**

Pedido do PO em 15 de novembro, junto com o Tiptap no blog.

**A resposta curta: o Hub já tem uma solução para texto rico fora do blog, e
ela não é o Tiptap.** Toda outra superfície de escrita é uma coluna de texto
puro com a RN16 recusando endereços, desenhada com marcações por sinal —
`@` pessoa, `#` comunidade, `*` tópico — resolvidas contra o banco. O blog é
exceção porque a **RN41 lhe deu licença explícita**; nenhuma outra tem.

As superfícies, e o que cada uma guarda hoje:

| Onde | Coluna | Limite | Desenho |
| --- | --- | --- | --- |
| Contribuição | `VarChar(240)` | 240 | `TextoMarcado` (`@#*` viram link) |
| Mensagem da Cabine | `VarChar(1000)` | 1.000 | texto cru |
| Abertura do tópico | `VarChar(240)` | 240 | texto cru |
| Intro da comunidade | `VarChar(240)` | 240 | texto cru |
| Sobre da comunidade | texto | 500 | texto cru |
| Regras da comunidade | texto, uma por linha | 5 linhas | lista |
| Bio do perfil | `VarChar(120)` | 120 | texto cru |
| Status do perfil | `VarChar(60)` | 60 | texto cru |

**O custo de levar texto rico a qualquer uma delas**, em ordem de peso:

1. **Mudar a RN16 no escopo.** Ela bloqueia links em *todo* texto e enumera
   duas exceções (o campo Links do perfil, pela RN27; o corpo do post, pela
   RN41). Texto rico com botão de link numa contribuição é abrir a terceira —
   e a RN16 existe para barrar spam em conversa. **É decisão de produto, não
   de implementação.**
2. **Migrar a coluna de `VarChar` para `Json`**, e recontar os limites de
   caracteres sobre a árvore em vez do comprimento da string. Cada uma tem
   um `CHECK` ou validação que depende de ser texto.
3. **Reescrever o desenho de cada tela.** Hoje é literalmente `{valor}`
   dentro de um `<p>`.
4. **Conciliar com `TextoMarcado`.** Ele acha `@#*` por **posição na
   string** (`lib/texto/marcacoes.ts` devolve início e fim). Numa árvore de
   nós com marcas, isso é um problema diferente, não um ajuste.

**Estimativa honesta, por superfície:** 3 a 5 dias cada uma, mais a decisão
de produto sobre a RN16 — que é o item caro e não é meu para tomar. A
contribuição é a mais cara das oito, porque é a única com `TextoMarcado`.

**A recomendação:** não fazer, e não por custo. Uma rede sem curtida que
permite negrito e link em qualquer campo convida ao que a RN16 fecha. Se um
dia alguma superfície pedir formatação, a candidata natural é o **Sobre da
comunidade** — é texto de autor, como o post, e não fala numa conversa.

### 4.1 Um banco só para tudo

Produção e os previews de cada PR usam **o mesmo banco**. Um teste num PR mexe
no mesmo lugar que os dados de verdade. Enquanto só há contas de teste, tudo
bem; depois, não.

**Isto já cobrou uma vez.** O `vercel-build` rodava as migrations em qualquer
ambiente, então o build de preview de um PR aplicava a migration **no banco de
produção**, minutos antes do merge e antes de qualquer revisão — inclusive a
parte que apagava e fechava dados. Está no Faustão. O conserto foi barrar a
migration fora da produção ([scripts/migrar-no-deploy.mts](../scripts/migrar-no-deploy.mts)),
o que tapa o buraco maior e deixa o resto: o preview continua **lendo e
escrevendo** nos dados de verdade, e agora também roda contra um banco que
pode estar atrás do código dele.

O caminho é um projeto Supabase separado para homologação.

### 4.2 `prisma migrate dev` não funciona

Ele introspecta o banco e esbarra na chave de `profiles` para `auth.users`, que
é schema do Supabase e não do Prisma (erro P4002). Banco de sombra não resolve.

Por isso **toda migration é escrita à mão**. Funciona e está documentado, mas é
um passo manual a mais e uma chance a mais de erro.

### 4.3 Avisos de dependência sem correção

O `eslint-config-next` depende de `braces`, que tem um aviso alto **sem versão
corrigida publicada**. A CI bloqueia por vulnerabilidade só nas dependências de
produção; a árvore completa roda como aviso.

Revisar quando o Next publicar correção.

### 4.4 Ícones da PWA são provisórios

Quadrados sólidos gerados por script. Os definitivos dependem da identidade
visual.

### 4.5 Jornadas rodam em série

As 30 jornadas rodam uma de cada vez, porque em paralelo disputam banco,
servidor e o limite de autenticação do Supabase. Custa cerca de um minuto. Se a
suíte crescer muito, vai precisar de bancos isolados por trabalhador.

---

### 4.5.2 As quatro máquinas da CI estão desequilibradas — **priorizar depois do merge**

Decidido com o PO em 10 de dezembro de 2026, logo depois de a CI virar três
jobs: fica para a rodada seguinte.

O `--shard` divide as jornadas **pela quantidade de arquivos**, não pela
duração deles — e os arquivos do Hub são muito desiguais. Medido na rodada
48663180985:

| Máquina | Tempo |
| --- | --- |
| Jornadas 1 de 4 | 11 min 39 s |
| Jornadas 3 de 4 | 9 min 22 s |
| Jornadas 4 de 4 | 7 min 6 s |
| Jornadas 2 de 4 | 6 min 31 s |

A rodada dura o que a máquina mais lenta durar, então **a 1 define sozinha**
os 13 minutos de parede enquanto a 2 fica metade do tempo ociosa. O corte em
três jobs já tirou a rodada de 26 para 13 minutos; equilibrar por duração
levaria a cerca de **9**, pelo mesmo custo de máquina.

O caminho é o relatório de duração do Playwright (`--reporter=json` guarda
quanto cada arquivo levou) alimentando uma divisão por peso, em vez de
`--shard` puro. Mexe só no `.github/workflows/ci.yml` e num arquivo de pesos.

**O que não muda:** `workers: 1` dentro de cada máquina, porque as jornadas
compartilham banco, servidor e o limite de autenticação do Supabase — o que
duas máquinas compartilham é nada.

---

### 4.5.3 Os outros controles que exigem participar da comunidade

Aberto em 10 de dezembro de 2026, junto com o conserto do compositor e da
estrela.

`requireActiveMembership` é exigida em cinco lugares: criar tópico,
contribuir, dar estrela, **enquetes** (criar e votar) e **eventos** (marcar e
confirmar presença). Os dois primeiros da lista foram consertados nesta
rodada; enquete e encontro **já abriam** a janela de entrar antes de chamar o
servidor, que é de onde a decisão veio.

O que **não** foi conferido: se os botões de **criar enquete** e **marcar
encontro** aparecem para quem não participa. Se aparecerem, é o mesmo defeito
do compositor — a tela convida e o servidor devolve 500.

A conferência é barata (abrir as duas abas numa comunidade de outra pessoa) e
ficou fora de propósito: a rodada era do defeito que o PO encontrou, e
arrastar duas features para dentro dela atrasaria o conserto que está em
produção quebrado.

**A saída definitiva não é conferir um por um.** É uma varredura como a de
`conversa-de-evento`: toda chamada de `requireActiveMembership` tem de ter, no
ponto da chamada, ou a janela de entrar no caminho da tela, ou o motivo
escrito. Lista central envelhece; o motivo ao lado viaja com o código.

---

### 4.5.1 ~~A CI não roda o tempo real da Cabine~~ — **era falso, e cobrou**

Este item dizia que a CI sobe o Supabase com `-x realtime` e que a jornada
do tempo real se pulava sozinha lá — e pedia um passo seu para corrigir.
**Nada disso é verdade.** A linha 77 de `.github/workflows/ci.yml` exclui
sete serviços, e `realtime` não é nenhum deles: a CI roda a jornada da
Cabine com tempo real de verdade desde que a F13 subiu.

O engano tinha versão no código também, num comentário dentro da própria
jornada, e quase custou caro: em 24 de novembro de 2026 eu usei esse
comentário para explicar por que uma CI vermelha "não contava". Ela
contava, e estava certa — tinha achado um defeito real que a minha máquina
escondia. O comentário foi reescrito na mesma rodada; está no
[Faustão](faustao.md).

**A lição, que vale mais que o item:** nota antiga em documento não é
medida. Quando ela disser que uma conferência não roda, abra o arquivo da
conferência antes de acreditar.

### 4.6 Pedidos do PO em 11 de outubro

Cinco pontos levantados depois de usar o Hub em produção. **Quatro foram
resolvidos:** a foto de perfil que não aparecia fora do perfil e o aviso de
imagem acima de 4 MB, em 15 de outubro; a navegação que parecia lenta,
tratada no mesmo dia com `loading.tsx` em toda rota que consulta o banco; e
o limite de tópicos por dia (4.6.5), que subiu de 1 para 10 em 15 de
novembro.

Sobra um, e ele depende de você.

#### 4.6.4 Fluxo de navegação entre comunidades e tópicos — **precisa de detalhe seu**

Anotado, mas não sei o suficiente para orçar. O que existe hoje: da comunidade
se chega ao tópico clicando no nome; do tópico se volta pelo botão Voltar ou
pelo nome da comunidade no topo; o Hot Topic tem caminho próprio; e desde 11 de
outubro existe o botão de criar tópico dentro da comunidade.

Me diga qual caminho te incomodou — onde você estava, para onde queria ir, e o
que teve de fazer. Com isso eu digo o tamanho. Chutar aqui seria repetir o erro
de orçamento que já está no Vacilos.

### 4.7 Web Push: a metade da F15 que ficou para depois — **um passo seu**

A F15 entregou as notificações **dentro do app**: a central, os seis tipos,
marcar com @ e os interruptores. O que ficou de fora é o aviso chegando no
aparelho com o app fechado.

Ele foi separado porque depende de três coisas que o resto não depende:

1. **Chaves VAPID**, que você precisa gerar e pôr na Vercel — é o que
   identifica o Hub para o navegador de quem recebe;
2. **PWA instalada**: push não chega em aba de navegador comum;
3. **Não dá para testar aqui nem na CI**, porque o service worker só
   registra em produção. Seria código indo para produção sem rede.

O trabalho em si é pequeno — **meio dia** —, porque a parte difícil já está
pronta: `avisar()` é a única porta por onde toda notificação passa, e os
interruptores já são respeitados ali. O push entra nela.

**Quando quiser fazer:** me diga, eu gero o par de chaves e te mostro
exatamente onde colar na Vercel.

### 4.8 A miniatura de 36 px ignora o enquadramento da capa

A capa da comunidade guarda uma âncora desde a F20, e a página grande a
respeita. As **miniaturas quadradas** nas listas (`size-thumb`, 36 px)
continuam recortando no centro.

É de propósito: a âncora foi escolhida numa faixa deitada, e num quadrado a
sobra troca de eixo — o que a pessoa centralizou pode sair do quadro. E
`object-cover` centralizado nunca deixa buraco, em proporção nenhuma.

**O que fazer, se um dia incomodar:** uma função pura
`pontoDeInteresse(medidas, enquadramento, quadro)` em
`lib/midia/enquadramento.ts` devolvendo o centro do recorte em fração da
imagem, usada como `object-position` na miniatura. Mantém a garantia de não
deixar buraco, honra o que a pessoa escolheu olhar, e ignora o zoom, que
num quadrado de 36 px não muda nada visível.

**Tamanho:** meio dia, a maior parte em levar cinco colunas a mais nas
consultas que alimentam as cinco listas.

### 4.9 O que ficou de fora dos reparos do protótipo v6

Os sete PRs foram para produção e o PO abriu a tela com um PDF de dez
correções.

O resto está no PR A (o que estava quebrado e eu reproduzi) e no PR B (o que
faltava).

**O que ficou de fora por decisão dele**, em 31 de outubro:

| Item do protótipo | Decisão |
| --- | --- |
| **Aviso temporário** depois de cada ação ("Voto registrado", "Link copiado") | Adiado. Hoje cada botão troca o próprio texto, que resolve mal mas resolve. Um aviso de verdade é um componente novo, com fila e tempo, e vale fazer uma vez para o Hub inteiro — não só para a comunidade. |
| Selo **Fixado** no tópico | Depois. Precisa de campo no banco e de uma RN, e o Hot Topic já ocupa esse papel — com a vantagem de ser eleito pela participação, não escolhido. |
| **Silenciar notificações** por comunidade | Não entra: o escopo diz que não há no MVP. |
| Bloco **"Desde sua última visita"** | Descartado. No HTML do PO a função existe e nunca é chamada: era rascunho. |

**E uma que é minha, não dele:** o botão de **copiar** aparece ao lado do
link do evento com um "Copiado" que nunca volta a "Copiar". É o mesmo
problema do aviso temporário acima, e sai junto com ele.

**O que ficou de fora do encontro com conversa**, em 26 de novembro de 2026,
quando os comentários entraram:

| Item | Por que ficou fora |
| --- | --- |
| **Editar e apagar o encontro pela tela** | Só a regra de cascata entrou: apagar o evento esconde a conversa. Quando o botão existir, ele deve **cancelar** e não apagar — trinta comentários morreriam com a linha. |
| **Seguir a conversa do encontro** | O Início lista tópicos seguidos por `?t=<slug>`, e o slug da conversa não abre painel. Seguir entra junto com um endereço para a conversa, nunca antes. |
| **A conversa na busca** | Mesma razão: o resultado da busca é um link de tópico. |
| **Prévia de link e tela de convite do encontro** | Exigiria endereço de caminho (`/c/<com>/eventos/<id>`), que custa pasta nova irmã de `[topico]`, entrada nas **duas** listas de slugs reservados — código e banco — e a renumeração dos tópicos que já existem. Hoje o encontro só tem endereço de navegação. |
| **Link na fila de moderação** | Não há link nenhum na fila: ela mostra o nome do tópico como texto. O plano previa consertar um link que não existe. `/topico/<id>` já traduz para o encontro, e é a única tradução que havia para consertar. |

**E uma correção de rumo, em 29 de novembro de 2026.** O encontro abria no
centro, com um título "Evento" e uma seção "Comentários"; o PO corrigiu e ele
passou a abrir no **painel lateral**, o mesmo do tópico. A reversão está no
[vacilos.md](vacilos.md), seção 23. Com ela, duas coisas da tabela acima
mudaram de tamanho:

- **cancelar o encontro** passou a ser o próximo passo óbvio, porque o painel
  tem onde pôr a ação (o menu de três pontos, que hoje não é desenhado) —
  **cancelar**, nunca apagar: a conversa morre com a linha;
- **o endereço canônico do encontro** continua fora, e o custo é o mesmo. Hoje
  compartilhar um encontro dentro do Hub funciona (o cartão da Cabine abre o
  painel); compartilhar **para fora** entrega a tela de convite da comunidade,
  não o encontro.

---

### 4.10 Nove jornadas ainda escrevem o cadastro à mão

O bloco de criar conta — preencher cinco campos, aceitar os Termos, clicar em
Continuar, atravessar o onboarding — está copiado em **nove** specs, cada uma
com a sua cópia de `"senhaboa123"`. Em 25 de novembro de 2026 ele virou helper
em `e2e/apoio-tela.ts` (`criarConta`, `preencherCadastro`, `entrarComSenha`,
`sair`), porque o gerador das páginas de referência precisava dele e copiar
uma décima vez seria o pior momento possível.

**As nove não foram migradas**, de propósito: é diff de nove arquivos que não
entregava nada àquela rodada, e vários desses testes usam variantes próprias
para medir recusas — senha curta, idade abaixo do mínimo, @ repetido.

*O que custa deixar assim:* no dia em que o formulário mudar, nove jornadas
quebram de uma vez e alguém conserta o mesmo erro nove vezes. É exatamente o
argumento que `apoio-tela.ts` já carrega escrito, sobre o seletor que quebrou
em quinze arquivos na F12.1.

*Custo de pagar:* uma passada, com a suíte inteira para confirmar.

### 4.14 O filete lavanda na borda da capa, que eu não consegui reproduzir

A revisão do design system afirma que a camada separada do véu — o `<span>`
com `overflow-hidden` dentro da capa — deixa um filete lavanda na borda
arredondada, e propõe mover o degradê para o fundo da própria capa.

**Não migrei a estrutura, porque a causa foi deduzida de um retrato sem foto de
capa.** Com foto, o véu tem de ficar **sobre** a imagem, e a imagem vive
naquele mesmo `<span>`: pôr o degradê no fundo da capa o deixaria por baixo da
foto, e o véu deixaria de existir onde ele importa. O que entrou foi só a cor
(`veu` em vez de `ink`).

*O que resolve:* abrir a capa com foto num computador e olhar a borda
arredondada. Se o filete estiver lá, o conserto é no recorte, não no degradê —
e o `overflow-hidden` do elemento de fora não volta, porque foi ele que
decepava o menu de três pontos na borda de baixo.

*E o véu mudou desde então*, em 30 de novembro de 2026: ele ia a `veu/20` no
topo e hoje vai a transparente, porque os 20% cobriam a foto inteira sem
proteger nada — o nome fica embaixo. Se o filete era o véu encostando na borda
de cima, ele saiu junto. Vale olhar antes de investigar.

**A 4.14 saiu desta lista em 30 de novembro de 2026.** Era o rótulo
"Aproximação" no alto da faixa de controles da capa, e o PO conferiu na tela:
está certo. Pendência que a pessoa olhou e aprovou não é pendência — deixá-la
aqui faria a lista crescer com coisas resolvidas, que é como uma lista de
pendências para de ser lida.

---

### 4.15 O Destaque global, que ficou para pedido próprio

**Decisão do PO em 3 de dezembro de 2026**, no plano do Início como feed: o
Destaque global entra depois, sozinho. O Início novo saiu completo sem ele —
as Recomendações do Hub mostram a lista de comunidades, que já existia.

O que ele exige, e por que é a peça mais caro do pedido original:

- **tabela nova.** `hot_topics` tem chave `(community_id, cycle_start)`, e um
  vencedor global não tem comunidade. Não há campo "global" para reaproveitar;
- **eleição entre comunidades.** `hub_virar_ciclo` faz `DISTINCT ON
  (community_id)` — ela elege um por comunidade e nunca comparou comunidades
  entre si;
- **"uma comunidade não pode vencer dois dias seguidos"**, que é uma regra
  nova: a RN10 fala de **tópico** e de **ciclo**, não de comunidade e de dia;
- **o filtro de denúncia aberta**, que a eleição de hoje **não** faz. E aqui o
  risco muda de tamanho: o destaque de uma comunidade alcança os membros dela,
  o global alcança o Hub inteiro. É a única tela do Hub que mostra a mesma
  coisa para todo mundo.

O cartão já existe (`HotTopicCard` com o botão de entrar como `action`), e o
visual dele é o mesmo do destaque da janela, com o rótulo "DESTAQUE GLOBAL".
Desde 4 de dezembro o botão também já tem o tom que ele pede
(`BotaoDeEntrar tom="destaque"`), e o modelo aprovado mostra o cartão montado:
`docs/design-system/proposta/telas/inicio-feed-aprovado.html`.

**A proposta está escrita e espera aprovação:**
[docs/prompts/destaque-global.md](prompts/destaque-global.md). Ela responde as
quatro perguntas do PO — a regra de eleição, a espera entre vitórias da mesma
comunidade com seis janelas por dia, o que fazer quando o vencedor é de uma
comunidade de que a pessoa já é membro, e as três telas em que ele entra — e
termina em três decisões que dependem dele.

### 4.16 O divisor do Início — **resolvido na F25**

Levantado em 3 de dezembro de 2026 e fechado em 4 de dezembro, com a fila do
Início. A marca de visita (`profiles.inicio_visto_em`) passou a ser gravada
**uma vez por dia**, no primeiro acesso, e não a cada carregamento — antes,
recarregar o Início apagava o divisor "Mais cedo nesta semana", porque depois
de recarregar nada era novo.

Fica registrado o que **não** mudou junto, porque a confusão é fácil: a tela
continua dinâmica. A marca posiciona o divisor e **não** decide o que a
consulta busca; conteúdo novo aparece a cada carregamento, como sempre.

### 4.17 A descoberta do Início só funciona para quem não tem nada

Levantado em 6 de dezembro de 2026, por pergunta do PO: "a função de
descoberta do Início não ficou nada para trás?". Ficou.

As Recomendações do Hub, depois do "Você está em dia", escolhem a lista por
dois caminhos diferentes — e o bom é o que quase ninguém percorre:

| Quem você é | O que recebe | Como é escolhido |
| --- | --- | --- |
| **Sem nenhuma comunidade** | `paraVoce` | Primeiro as dos Universos que você frequenta, depois por número de membros. É recomendação de verdade. |
| **Membro de alguma** | `comunidadesNovas` | Comunidades criadas nos **últimos 7 dias** (`DIAS_DE_NOVIDADE`), em ordem de criação. |

Ou seja: **quem usa o Hub nunca recebe uma recomendação.** Recebe "o que
nasceu esta semana", que é novidade e não sugestão.

**E isso expira sozinho.** Num Hub em que ninguém cria comunidade há oito
dias, `comunidadesNovas` volta vazia — e `RecomendacoesDoHub`
([app/(app)/inicio/page.tsx](<../app/(app)/inicio/page.tsx>)) devolve `null`
quando a lista é vazia, então **a seção inteira some da tela**. Sem erro, sem
teste vermelho, sem print feio: o fim do Início simplesmente deixa de ter o
que ver depois do "Você está em dia". É a mesma família do 1.3.1 e do destaque
ausente — coisas que não quebram, só deixam de aparecer.

Em 6 de dezembro ela ainda aparecia em produção porque as 19 comunidades da
plataforma são recentes. É uma data, não um estado.

**A correção é pequena, e o código já existe:** quando `comunidadesNovas` não
encher a lista, completar com `paraVoce`. Ela já respeita o corte de membros
da RN05 (hoje em 0, item 1.4) e já ordena por afinidade. Falta só ser chamada
no caso que todo mundo vive.

**O que eu não chamaria de pendência, e fica registrado como leitura:** o
Início recomenda **comunidades** e nunca **pessoas**. O Princípio 1 diz que o
Hub começa pelo interesse e não pela pessoa, e uma lista de "gente para
seguir" no fim do feed seria a primeira peça de rede de perfil dentro de um
produto que escolheu não ser isso. Se um dia virar pedido, entra como proposta
e não como conserto.

### 4.18 ~~A RN19 contradiz o código~~ — **resolvido em 10 de dezembro de 2026**

Fechado na rodada das correções do perfil: a RN19 passou a dizer que a consulta
devolve o destaque na posição cronológica e **a tela o fixa no topo**, com o
ponteiro para o `vacilos.md` 28. O texto abaixo fica como registro do que
aconteceu.

### 4.18.1 O que estava escrito

A RN19 em [escopo.md](escopo.md) ainda diz que o tópico em destaque "entra na
posição cronológica dele e **não** fixo no topo". **O código põe no topo**
desde 5 de dezembro, por decisão do PO, e a reversão está no `vacilos.md` 28.

Registrei a mudança no `vacilos.md` e no `CLAUDE.md` e **esqueci o escopo**,
que é onde as RNs moram — ou seja, o único dos três documentos que alguém lê
para saber qual é a regra.

É barato de corrigir e caro de deixar: quem for implementar o Destaque global
(4.15) vai ler a RN19 para saber onde o cartão entra, e vai ler a frase
errada.

**Vale conferir as vizinhas na mesma passada**, porque a rodada de 5 de
dezembro mexeu em mais de uma coisa que a RN descreve: a RN42 fala do × do
cartão, que mudou de lugar (passou para dentro do cartão de destaque), e a
RN19 fala das Recomendações, que é o 4.17 acima.


### 4.19 A cor de fundo do perfil nos dois temas — **decisão sua, em aberto**

Pedido do PO em 10 de dezembro de 2026, no PDF do perfil: "as cores de fundo
para o modo dark e para o modo claro têm de ser as mesmas", com gosto
declarado pelo amarelo, azul e verde do claro — "elas são leves". Ele tirou o
item da rodada para revisar junto com o visual dos botões.

**A medida, para a revisão não começar do zero.** Cada fundo tem hoje dois
valores em [tokens.json](design-system/tokens.json): `Amarelo` é `#FFF6D6` no
claro e `#161208` no escuro. Os oito, no escuro, são oito quase-pretos — a
cor que se escolhe some.

Copiar o hex claro para o escuro **não resolve sozinho**: no escuro o texto
do perfil é `#F3F1FF`, e ele sobre `#FFF6D6` dá **1,05:1**. O nome, o @, a
bio e os três contadores ficam ilegíveis. A decisão não é sobre o fundo, é
sobre **o que acontece com o texto em cima dele**.

As três saídas levantadas:

1. **O perfil vira uma ilha clara.** A pastel vale nos dois temas e a página
   inteira passa a ser desenhada em tema claro. É o literal do pedido. O
   `tokens.css` já foi escrito para permitir um pedaço de tela com tema
   próprio (as cores são `@theme inline` por isso), mas as regras que moram
   em `html.escuro` — o filete do cartão de destaque, o anel da sua
   contribuição, o brilho reduzido das imagens — continuariam valendo dentro
   da ilha. É a mais cara, e a que mais mexe em código que não é do perfil.
2. **Mesma cor, versão escura.** A paleta encolhe para as três, e no escuro
   cada uma vira a versão profunda da mesma cor, refeita para **parecer** a
   mesma — hoje elas não parecem. Leitura preservada; "mesma cor" vira
   "mesma família".
3. **A cor vale só no claro.** No escuro o perfil usa o fundo padrão do Hub.
   A mais barata e a que mais afasta do pedido.

Em qualquer uma delas: a chave é guardada, nunca o hex, então tirar cores da
paleta **não precisa de migration** — chave desconhecida já cai no padrão
(`fundoDaPagina` em [fundos.ts](../features/perfil/fundos.ts)). E o campo
`valor` de cada fundo ali está **sem uso**: a bolinha do seletor usa a classe
do Tailwind, que segue o tema. Quem mexer na paleta apaga ou usa.


### 4.20 Varrer as jornadas que agem antes de a tela responder

Saiu da rodada do perfil, em 10 de dezembro de 2026, e está contada no
`faustao.md`: a jornada da foto escolhia o arquivo **antes** de o React
assumir o campo. O arquivo entrava no `<input>`, o `change` disparava, e
não havia manipulador para ouvir — sem erro, sem aviso, sem rede vermelha.
Na CI passava, porque a máquina é mais lenta de um jeito que ajuda.

A correção de hoje é pontual: `hidratado()` em `e2e/apoio-tela.ts`, usado
nas duas jornadas da foto do perfil. **Falta a varredura.** Toda rota do Hub
é servidor-primeiro (`force-dynamic`), então qualquer jornada que aja logo
depois de um `goto` corre a mesma corrida — em especial as que **enviam
arquivo**, porque ali a falha é silenciosa: `click` e `fill` pelo menos
tornam a tentar enquanto o elemento não responde, o `setInputFiles` não.

O caminho: achar os `setInputFiles` do `e2e/` e conferir o que acontece
antes de cada um. Onde houver uma interação de cliente no meio (abrir uma
janela, clicar num botão), a corrida já está resolvida por acidente — vale
escrever o motivo ao lado, senão alguém "simplifica" e ela volta.

### 4.21 A janela de **criar** ainda descarta texto calado

Saiu da rodada do modal, em 11 de dezembro de 2026. O critério do PO —
"nenhum texto digitado se perde sem aviso" — foi cumprido onde ele pediu:
no modal do tópico e do encontro, e no editor de post. **A janela de criar
tópico, criar comunidade, criar enquete e criar evento continua fechando
sem perguntar nada**, com `Esc` ou com clique no véu, e levando embora o
que estava escrito.

É o mesmo defeito, na janela vizinha, e a peça que o resolve já existe:
`lib/rascunho.tsx`. O trabalho é, em cada uma, criar o registro, embrulhar o
formulário no `AvisoDeRascunho` e guardar o `fechar()` — o que o editor de
post já faz, e serve de modelo. **Criar tópico é a mais urgente:** ela abre
sobre a lista, com a mão no teclado, e um tópico inteiro escrito cabe nela.

### 4.22 Recarregar a aba com rascunho continua perdendo o texto

Irmã da de cima, e **de outra natureza**. O aviso de 11 de dezembro cobre
fechar o modal, que é navegação dentro do Hub. Recarregar a página, fechar
a aba ou voltar pelo histórico do navegador não passa por `fechar()` — quem
avisaria é `beforeunload`, e ele **não dispara em navegação de cliente**,
que é exatamente como o modal fecha. São dois mecanismos para dois eventos
diferentes, e ligar o segundo tem custo próprio: o navegador mostra uma
frase que não é nossa, e algumas jornadas passariam a travar num diálogo
nativo que o Playwright precisa dispensar à mão.

Vale decidir se queremos, não fazer por simetria.

### 4.23 Até 3 imagens por contribuição — **pedido seu, para a entrega seguinte**

Seu item 8 do PDF das correções do modal: "imagens deve carregar em thumb,
permitido enviar até 3 imagens, similar ao post no perfil". Você decidiu, na
mesma conversa, que ele vem **numa próxima entrega**, e o motivo é o banco: a
tabela de contribuições guarda hoje **uma** imagem (endereço, tipo, medidas e
quadro parado do GIF), e três exigem migração. A miniatura, a faixa, o
reordenar e o limite já existem no post, e são o que se reaproveita — o
trabalho é na camada de dados, não na tela.

A primeira metade do item já está no ar: a imagem da contribuição é
miniatura e o clique amplia desde a F08.

### 4.24 A separação do cartão escuro no tema escuro — **olhe no ar**

O filete amarelo no topo do cartão de abertura saiu, a seu pedido ("eliminar
esse contorno amarelo de todo o sistema, manter somente a cor"). Ele existia
por um motivo medido: no tema escuro o cartão e a página ficam a **2,3:1**, e
era o filete que separava os dois. No lugar entrou a borda neutra que o resto
do Hub usa, que separa sem ser amarela.

Olhe no ar, no escuro. Se a separação parecer fraca, o caminho é **clarear o
cartão** um degrau — não trazer o amarelo de volta.

### 4.25 Não há como seguir uma comunidade depois do onboarding

Medido em 12 de dezembro de 2026, montando a jornada do Início. O feed traz
até 3 tópicos por janela de cada comunidade **seguida** (RN19), e o laço de
seguir comunidade só é criado num lugar: as 3 escolhas do onboarding
(`lib/data/onboarding.ts`). `followCommunity()` existe em
`lib/data/follows.ts` e **ninguém a chama** — nenhuma tela do Hub segue uma
comunidade.

A consequência é direta: toda comunidade que você entra depois do cadastro
— inclusive as que você mesmo cria — **nunca aparece no seu Início**. Para a
pessoa isso parece feed quebrado, e não falta de botão.

Duas saídas, e a escolha é sua:

1. **Entrar passa a seguir** (uma linha em `joinCommunity`, na mesma
   transação que já apaga o seguir na saída);
2. **Botão de seguir na comunidade**, separado de participar — mais fiel à
   RN18, e uma tela a mais.

### 4.26 O cartão de encontro compartilhado na Cabine ainda sai da tela

Entrega 2 do item 11: cinco pontos de entrada passaram a abrir a conversa
por cima da tela, e o cartão de encontro compartilhado dentro de uma Cabine
**não** — ele continua levando para a comunidade. O motivo está escrito ao
lado da chamada em `lib/data/cabins.ts`, como `conversa-fora-da-tela:`, e é
honesto: a Cabine é conversa, e abrir um modal de tópico sobre ela é decisão
de produto que você ainda não tomou.

## 5. Fila de features

Feito: **F00 a F16**, contando a F12.1. Faltam 5 — e o Web Push, que saiu da
F15 e virou rodada própria (seção 4.7).

| | Feature | Depende de | O que entrega |
|---|---|---|---|
| F17 | Configurações e LGPD | F15 | Exportar e excluir conta |
| F18 | Termos e privacidade | F03 | Texto completo — **já destravada**, só falta o texto |
| F19 | Métricas e eventos | F14 | Saber se funciona |
| F20 | Qualidade final da web | todas | Revisão geral, mais a imagem da Cabine (o resto do upload saiu na F09 e na F12) |
| F21 | Versão de celular | F20 | O mesmo código, acima e abaixo de 768 px. **Dois débitos já conhecidos:** **nenhum botão desenha anel de foco** desde 12 de dezembro de 2026 ("contorno dos botões não é necessário, elimine do sistema"), o que deixa o Hub sem pista de onde está o cursor de teclado — campo de texto, link e caixa de seleção continuam com o anel, e a decisão está no `vacilos.md` 38; e o **toque duplo no cartão** para dar estrela (item 3.6 do protótipo v6) não foi implementado — falta impedir o zoom do toque duplo e ignorar o toque durante a rolagem. |

**Atalhos que precisam ser preenchidos:** `/inicio`, `/topico/[id]` e `/termos`
existem como páginas mínimas, só para os caminhos não caírem em 404. O
`/inicio` e o `/topico/[id]` já viraram telas de verdade (F11 e F08); o
`/termos` espera o texto.

---

## 6. Pontos em aberto do escopo

Os 16 de [escopo.md](escopo.md) que ainda não foram decididos. Os três
primeiros já estão na seção 1 deste documento.

- Fuso do ciclo. **Assumi `America/Sao_Paulo`**, que é a premissa escrita no escopo. Está numa função só (`hub_cycle_timezone()`).
- Valores de corte de cada métrica, antes do lançamento.
- Como garantir nome real além do que o Google preenche.
- Função da terceira aba do perfil.
- Regras escritas de cada comunidade e onde aparecem.
- Especificação dos eventos de métrica.
- Regras do @: **assumi 2 a 20 caracteres, minúsculas, números e `_`**. Falta decidir troca de @ e o que acontece com o antigo.
- Existe limite de tópicos na Coleção?
- O que mostrar a quem não conclui a verificação de idade.
- Excluir conta: existe prazo para desfazer?
- Critério de "membro mais ativo" para herdar a moderação. **Implementei a proposta do escopo** — mais respostas nos últimos 30 dias, com o membro mais antigo como desempate.
- Moderação ao sair: passagem automática ou transferência escolhida.
- Revisar o limite de 5 respostas para apagar um tópico.

Onde escrevi "assumi", o código já faz uma escolha e ela está num lugar só,
fácil de trocar.

---

## 7. O que depende de você

Esta seção dizia "seguir para a F07" — uma feature entregue há mais de um
mês. Ela não tenta mais ordenar o trabalho, porque **a ordem é sua**: o que
ela lista é só o que **não anda sem você**, separado do que eu consigo fazer
sozinho.

**Nada disso é código meu esperando:**

| O quê | Onde está | Por que trava |
| --- | --- | --- |
| Escolher o provedor de **verificação de idade** | 1.1 | O mais demorado e o que mais bloqueia o lançamento. Vale começar a conversa jurídica mesmo sem pressa de código. |
| Dar um **dono de moderação** às 19 comunidades da plataforma | 1.3 | Hoje toda denúncia nelas cai na sua conta. |
| Decidir sobre **moderação automática de imagem** | 2 | O Hub confere o tipo e tira a localização, mas não olha o conteúdo. Vale decidir antes de abrir para fora do seu círculo. |
| Decidir o **aviso de email duplicado**: na tela ou por email | 2 | Na tela é rápido e abre a porta de enumeração. Por email é seguro e depende de envio configurado. |
| Mandar o **texto dos Termos e da Política** | F18 | A feature está destravada; falta só o texto. |
| Gerar as **chaves VAPID** do Web Push | 4.7 | Meio dia de trabalho meu, que não começa sem elas. Me diga e eu gero o par e mostro onde colar. |
| Trocar a **senha do banco** e a **chave do Supabase** | 3 | Aceitável enquanto é só teste. Não pode continuar com gente de verdade no Hub. |

**E uma decisão de produto que levantei a seu pedido e não é minha:** texto
rico fora do blog (4.0.2). Minha recomendação é não fazer, e não por custo.

