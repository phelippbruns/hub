# Faustão

> ERROU!

Erros que eu já cometi neste projeto, e a regra que cada um deixou. Existe
para eu não repetir — e para quem vier depois não tropeçar no mesmo lugar.

**Como usar:** antes de dizer que algo está pronto, passe os olhos na seção 1.
Ao escrever teste, na 2. Ao mexer em ambiente ou banco, na 4.

Aqui são os erros **de código**. Os erros de **produto e de negócio** — ordem
de feature errada, regra escrita de um jeito e implementada de outro, escopo
pela metade — moram em [vacilos.md](vacilos.md).

Cada entrada tem quatro partes:

- **o que aconteceu**
- **por que passou** pelas verificações — a parte que ensina, porque todo erro
  aqui atravessou alguma conferência que eu achava suficiente
- **como resolvi**
- **o estado**, que é o que diz se o erro pode voltar:

| Estado | O que significa |
|---|---|
| 🔒 **Barrado** | Um teste, uma regra de lint ou um passo da CI impede a repetição. O erro não volta sem alguém derrubar a barreira de propósito. |
| 👁 **Atenção** | Só a regra escrita protege. Depende de eu lembrar — e o que depende de lembrar volta. |

**Toda entrada 👁 é dívida.** Quando aparecer um jeito de virar 🔒, vira.

---

## 1. Achar que está pronto

### Build verde não é app no ar

Reportei "Vercel: pass" da F01 à F03. O site respondia **404 em todas as
rotas** o tempo todo: a Vercel rodava `next build` e publicava só a pasta
`public/`, porque o framework estava marcado como "Other".

*Por que passou:* o sinal verde mede se o código compila, não se o app
responde. Tratei um como o outro e nunca abri a página.

*Como resolvi:* `vercel.json` fixa o framework no repositório, e criei
`npm run verificar:deploy <url>`, que busca as rotas e distingue "app quebrado"
de "proteção de acesso na frente".

**Regra:** antes de dizer que está no ar, rodar o verificador **e abrir a
página no navegador**.

👁 **Atenção** — o verificador existe, mas ninguém me obriga a rodá-lo. Vira 🔒
quando entrar como passo da CI contra o deploy de preview.

### Merge verde não é app no ar, e o verificador não pegava

**12 de dezembro de 2026.** A Entrega 2 foi mergeada no `main`, a CI passou
nos seis jobs, e **a Vercel não disparou o build**. Produção continuou
servindo o commit anterior por quase quatro horas. Quem notou foi o PO,
olhando a tela: "ainda clicar no tópico está levando à página da
comunidade" — que era exatamente a feature que não tinha subido.

*Por que passou:* o `verificar:deploy` acima confere que o site
**responde**, nunca que responde **com o seu código**. Contra o build do dia
anterior ele é verde do mesmo jeito. É o mesmo erro da entrada anterior um
degrau adiante: eu troquei "compila" por "está no ar" na F01, e aqui troquei
"está no ar" por "é o meu código que está no ar".

*E eu culpei a feature antes de medir.* A primeira coisa que fiz foi
procurar o defeito no código que acabara de escrever. O que respondeu foi a
API de deployments do GitHub: o commit do merge tinha **zero** deployments.

*Como resolvi:* `next.config.ts` manda `x-hub-commit` com o sha do build, e
`npm run verificar:deploy -- <url> --commit <sha>` reprova nomeando os dois.

**Regra:** "mergeado" e "no ar" são dois estados, e só um deles a pessoa que
usa o Hub consegue ver. Depois de todo merge, rodar o verificador **com o
sha**.

### Eu padronizei o tamanho dos botões, e o problema era o disco

**12 de dezembro de 2026.** Em 11 de dezembro o PO pediu "um padrão de
tamanho para os botões". Eu unifiquei tudo em 44 px, escrevi uma jornada que
mede a caixa pintada de sete controles, e ela passou. No dia seguinte ele
voltou com a **mesma frase**: "os botões estão muito grandes" — e escreveu o
pedido em três itens diferentes do mesmo PDF.

*Por que passou:* a jornada media a caixa, e a caixa estava certa. O que a
pessoa vê não é a caixa: é o **disco** atrás do ícone — vidro em uns,
amarelo cheio no olho de seguir, contorno branco de 2 px no olho do cartão
escuro. Sete botões do mesmo tamanho com cinco fundos diferentes não parecem
sete botões do mesmo tamanho.

*E quase piorou.* O plano do dia 12 ia encolher o círculo de 44 para 36 px —
decisão que o PO tomou com a informação que eu dei. Teria posto o Hub abaixo
do alvo de toque mínimo por um problema que não era de tamanho.

*Como resolvi:* o disco saiu de todo botão de ícone, e os 44 px ficaram. A
varredura nova em `components.test.tsx` mede o **fundo pintado** de cada
variante, não a classe.

**Regra:** quando alguém repete uma queixa que a sua medida diz estar
resolvida, a medida está medindo outra coisa. Pergunte o que a tela mostra
antes de defender o número.

### Escrevi a causa no plano e ela não sobrevivia a um teste

**12 de dezembro de 2026.** O item 1 do PDF do PO tem três frases: o botão
vira "Membro", o roxo vira amarelo, e "ela não deve sumir, somente após o
usuário alterar de página". Eu li a terceira como relato de defeito,
encontrei uma explicação que fechava — toda Server Action invalida a rota, e
a consulta de recomendações exclui quem já é membro — e **escrevi isso no
plano como causa**, com um componente para resolver.

*O que a medida disse:* a linha nunca sumia. Escrevi a jornada, ela passou;
tirei o componente, ela passou igual; **forcei** a revalidação do Início e
ela passou de novo. A resposta de uma Server Action não re-renderiza a rota
em que foi chamada, e o componente que eu tinha acabado de escrever não
mudava nada que alguém pudesse ver.

*O que custou:* um componente, uma jornada desenhada em volta de um defeito
que não existe, e um plano aprovado com uma causa errada dentro. O que não
custou foi tempo de produção, porque a ordem foi: escreveu, mediu, apagou.

**Regra:** a mesma que o `wrap-anywhere` já tinha cobrado — **causa entra
depois da medida**. E uma nova: barreira que passa com a correção removida
não é barreira. Antes de confiar numa jornada nova, tire a correção e veja
ela ficar vermelha; se ficar verde, ou o defeito não existe ou o teste mede
outra coisa.

### Migrations não sobem junto com o código

Duas vezes — F02 e F04 — mergeei uma feature com migration e deixei o banco
remoto atrás. O build passava, o site subia, e o erro só aparecia quando
alguém usava a tela: `The column profiles.onboarded_at does not exist`.

*Por que passou:* funcionava na minha máquina, onde a migration já estava
aplicada.

*Como resolvi:* `vercel-build` roda `prisma migrate deploy` antes do
`next build`. O passo deixou de ser humano.

🔒 **Barrado** — todo deploy aplica as migrations.

### Ler resultado de servidor obsoleto

Investigando a CSP, concluí que o nonce não funcionava e quase reescrevi a
configuração. Eu tinha vários `next start` rodando de testes anteriores e
estava lendo a resposta de um build velho.

*Como resolvi:* passei a matar a porta 3000 antes de cada verificação.

**Regra:** antes de diagnosticar, matar o que está na porta e subir de novo.
Resultado que contraria o código merece primeiro a pergunta "estou medindo a
coisa certa?".

👁 **Atenção** — puro hábito.

### Verde hoje não é verde amanhã: o navegador atualiza sozinho

Em 24 de novembro de 2026 o PR de atualização de dependências reprovou numa
jornada: o menu "..." da contribuição **fugia do cursor**. Clicar no botão e
mover o mouse até "Apagar contribuição" fechava o menu no caminho.

Não havia commit nenhum sobre menu. O que mudou foi o navegador: o
Chromium 159 passou a pendurar um elemento `absolute` na caixa de linha
quando o `relative` é um `<span>`, e o balão nascia 44 px à esquerda —
ao lado do botão em vez de embaixo, tocando-o num ponto só.

| Navegador | Direita do botão | Direita do balão |
| --- | --- | --- |
| Chrome 158 | 1248 | 1248 |
| Chromium 159 | 1248 | 1204 |

*Por que passou:* **nada passou — o defeito ainda não existia.** A suíte
estava verde porque o navegador da Playwright era o Chromium 153. O defeito
ia chegar quando o Chrome do PO atualizasse, sem deploy, sem commit e sem
aviso: um dia o menu funciona, no outro não. A atualização de dependências
foi o que trouxe o Chrome do futuro para dentro da CI, semanas antes.

*Como resolvi:* cada âncora de menu declara a própria caixa
(`relative inline-block`), e a jornada "todo balão termina na direita do
botão" mede os quatro menus da tela — geometria, não visibilidade:
`toBeVisible` passa com o balão a 44 px de onde devia.

**Regra:** atualizar dependências não é limpeza de rotina, é **antecipar o
mundo**. Um PR do Dependabot que reprova pode estar denunciando um defeito
que ainda não chegou — antes de mexer no teste para ele passar, medir no
navegador que ele usa e no navegador de hoje, e comparar.

🔒 **Barrado** — a jornada mede os quatro menus, e a varredura
(`design/components/menu-suspenso.test.ts`) reprova a âncora que nasça sem
caixa própria. As duas foram vistas reprovando com o defeito de volta.

### Eu disse "quatro quebrados" lendo o código; a medida disse um

Na mesma rodada, relatei ao PO que **quatro** menus estavam quebrados, porque
quatro usam `<span>` como âncora. Fui medir: três estavam dentro de um
`flex`, que transforma o filho em bloco e dá caixa própria de graça. **Só um
quebrava.**

*Por que passou:* a leitura era correta sobre o código e errada sobre a tela.
Quatro `<span>` iguais no editor não são quatro `<span>` iguais no
navegador — o pai decide. E a explicação era boa o bastante para eu não
desconfiar dela.

*Como resolvi:* medi os quatro e corrigi o relato na mensagem seguinte. A
correção dos três que escaparam **ficou de pé** — porque escapar por acidente
é o defeito: tirar o `flex` do pai um dia quebraria os três calado.

**Regra:** é a mesma de `w-full shrink-0` e a mesma da seção 8, item 5 —
**causa entra depois da medida.** E uma a mais: contar quantos lugares têm o
formato errado não é contar quantos estão errados.

👁 **Atenção** — é hábito. A barreira da entrada acima cobre o defeito, não
a pressa de explicar.

### Parei de medir quando o número concordou com a teoria

Na mesma rodada, a suíte completa reprovou numa jornada da Cabine — "a
mensagem não chegou pelo Realtime". O grupo de dependências atualizava o
`supabase-js`, e a Cabine é o único lugar em que o navegador fala direto
com o Supabase. Hipótese óbvia.

Rodei uma vez com a versão nova: reprovou. Uma vez com a antiga: passou.
**Relatei que a biblioteca tinha quebrado o tempo real** e fui investigar o
changelog, o protocolo do WebSocket e o código da biblioteca — uns quarenta
minutos. O WebSocket entregava a mensagem, o que me levou a culpar a tela.

Então medi o **tempo** de entrega, três vezes em cada versão:

| Versão | Medidas |
| --- | --- |
| 2.119 (nova) | 795 ms, 815 ms, **2217 ms** |
| 2.117 (antiga) | **reprovou**, 832 ms, 796 ms |

A jornada exige menos de 2 s, que é o critério do produto. A entrega leva uns
800 ms e de vez em quando passa de 2 s — **nas duas versões**. Não havia
defeito na biblioteca nenhum.

> **Correção, 25 de novembro de 2026.** Eu fechei esta entrada culpando "a
> máquina minha, com Docker, build e navegador disputando". **Estava errado,
> e a correção é o resto da lição.** Medindo de novo com a máquina **livre**,
> a primeira entrega depois que o serviço de Realtime sobe custa **10.356
> ms**; a segunda, 785 ms; a terceira, 282 ms. Não é disputa de recurso: é o
> serviço montando a replicação ao receber o primeiro interessado — e o
> `globalSetup` o reinicia antes da suíte, então a primeira entrega da rodada
> é sempre a cara.
>
> Repare no padrão: eu troquei uma explicação que eu não tinha medido ("a
> biblioteca") por **outra que eu também não tinha medido** ("a máquina"), e
> parei porque a segunda soava razoável. Explicação plausível é o disfarce
> favorito de causa não medida.
>
> Resolvido em `e2e/cabines.spec.ts`: o teste manda uma mensagem de
> aquecimento e só então mede. O critério do PO não mudou — "menos de 2
> segundos" é sobre conversa em andamento, não sobre a primeira mensagem
> depois de o servidor reiniciar.

*Por que passou:* porque uma rodada em cada versão deu **exatamente** o
resultado que a hipótese pedia, e eu tratei coincidência como controle. Um
teste com limite de tempo perto da média falha por sorteio: duas amostras
não distinguem "a versão nova é mais lenta" de "esta jornada é instável".

*Como resolvi:* medi o tempo em vez do passa/reprova, e repeti. O número —
800 ms com picos — respondeu as duas perguntas de uma vez.

**Regra:** antes de culpar uma mudança por um teste vermelho, **repetir nos
dois lados**. Uma amostra de cada não é comparação, é anedota. E num teste
com limite de tempo, medir o tempo diz mais do que o veredito: o veredito
esconde se o limite está apertado.

👁 **Atenção** — é hábito. A jornada da Cabine continua com 2 s, que é o
critério do PO, e continua podendo falhar numa máquina ocupada; a CI é quem
decide.

### Ferramenta que demora e falha sem deixar nada para olhar

Escrevendo o gerador das páginas de referência — dez minutos por execução,
com banco, build e navegador —, um clique numa estrela ficou preso. O erro
foi `Test timeout of 900000ms exceeded` e mais nada: quinze minutos para
aprender que algo travou em algum lugar.

A causa não era a estrela. Era a configuração: o padrão de `actionTimeout` e
`navigationTimeout` no Playwright é **zero**, isto é, sem limite. Numa suíte
de testes curtos isso nunca aparece, porque quem estoura primeiro é algum
`expect` de cinco segundos. Numa ferramenta longa, a ação espera o teste
inteiro e devolve um erro que não aponta para nada.

*Por que passou:* porque a suíte de jornadas herda o mesmo padrão e nunca
sofreu com ele — eu copiei a configuração sem perguntar o que ela não tinha.

*Como resolvi:* `actionTimeout: 20_000` e `navigationTimeout: 40_000` na
config da captura. O mesmo clique passou a dizer "element is not enabled" em
vinte segundos. E o capturador passou a **salvar um retrato da tela quando a
âncora falha**, em `test-results/falha-<id>.png`.

Esse segundo remédio foi o que mais rendeu. Antes dele eu gastei seis rodadas
de dois minutos adivinhando rótulo: procurei "Hot Topic" numa tela que diz
**"DESTAQUE DO DIA"**, "Nome da comunidade" num campo que se chama só
"Nome", `/Avançar|Começar/` num botão que é "Próximo card". Todos os três
estavam escritos, com o seletor certo, nas jornadas que já exercitam aquelas
telas.

**Regra:** ferramenta que demora precisa falhar **mostrando**. Limite por
ação, para o erro apontar o lugar; e uma imagem do que estava na tela, para
não ser preciso adivinhar o que ela era. E antes de escrever um seletor
novo, procurar o mesmo seletor na jornada que já passa por ali — adivinhar
rótulo é a forma mais cara de descobrir que ele mudou.

👁 **Atenção** — a config da captura tem os limites; a de jornada continua
sem. Vira 🔒 no dia em que isso for uma regra conferida, e não uma linha que
eu lembrei de escrever.

### O seed não apaga o que eu achei que apagava

Na mesma ferramenta, fixei o @ e o email das contas de captura, para os
quarenta retratos saírem com `@dora` em vez de `@refd9403114`. Funcionou na
primeira execução e quebrou na segunda, no cadastro.

O seed **trunca `profiles`**, então o @ volta a ficar livre a cada execução.
Mas em `auth.users` ele apaga só quem termina em `@hub.test`, e as contas da
captura usam `@teste.hub`: o email sobreviveu, e o cadastro recusou a conta
repetida.

*Por que passou:* "o seed trunca tudo" é verdade o bastante para eu nunca ter
olhado a linha. As duas tabelas têm regras diferentes porque uma é nossa e a
outra é do Supabase.

*Como resolvi:* @ fixo, email com relógio. Está comentado no lugar, com o
motivo, porque é o tipo de coisa que alguém vai querer "arrumar" de novo.

**Regra:** antes de depender de um banco limpo, ler o que a limpeza alcança.
Truncar nossas tabelas não é o mesmo que limpar as do Supabase.

👁 **Atenção** — hábito.

---

## 2. Testes que não testam

### `getByText` verde com a ação recusada

A jornada da notificação precisava de outra pessoa marcando o meu `@` numa
contribuição. Ela escrevia o texto, clicava em Contribuir e eu afirmava
`expect(janela.getByText("oi @meuhandle")).toBeVisible()` — **verde**. Três
passos depois a tela de Notificações vinha vazia, e eu fui investigar a
notificação.

A notificação estava certa. **A contribuição é que nunca existiu:** a segunda
conta não era membro da comunidade, e `createAnswer` a recusou por RN13. O
texto que a asserção encontrou era o que continuava na caixa — `getByText`
casa o conteúdo do elemento, e a caixa de escrever é parte da janela.

*Como resolvi:* a asserção passou a ser `respostaPublicada()`, que procura o
`<article>` do cartão publicado. Com ela a falha aponta o passo que falhou, no
lugar de aparecer como um defeito na feature seguinte.

**Regra:** afirme o **artefato que a ação cria**, nunca o texto que você
acabou de digitar. Campo preenchido é entrada; cartão na lista é resultado. É
a mesma família do `toHaveCount(0)` satisfeito pelo nada — asserção que a
falha também satisfaz.

### Todo teste pelo mesmo caminho

A tela de notificações tem dois botões. **Todos os meus testes clicavam em
"Agora não".** O caminho de "Ativar notificações" travava a tela — botão
desativado, sem mensagem, sem saída — e 30 jornadas verdes não acusaram nada.
Quem encontrou foi o PO, no primeiro cadastro de verdade.

*Como resolvi:* o caminho de ativar agora é testado nas duas permissões,
concedida e negada.

**Regra:** tela com duas saídas precisa de dois testes. Se existe um botão que
nenhum teste aperta, ele não existe para a suíte.

👁 **Atenção** — nada mede cobertura de caminho hoje.

### Teste que passa com e sem a correção

Depois de corrigir aquele travamento, quase mandei o PR sem conferir se o
teste novo pegava o bug.

*Como resolvi:* desfiz a correção, vi os dois testes falharem, e só então
mandei o PR.

**Regra:** ao corrigir um bug, **desfazer a correção e ver o teste falhar**.
Teste que passa dos dois jeitos não testa nada.

👁 **Atenção** — depende de disciplina a cada correção.

### Espera fixa em navegação

Verificando a F05 no deploy, usei `waitForTimeout(900)` entre cliques.
Explorar, Comunidades e Cabine pareceram todos cair no Início — ia reportar
como bug sério. Era a espera: na Vercel cada rota sobe do zero na primeira
visita.

*Como resolvi:* troquei por `waitForURL` e as seis áreas passaram.

**Regra:** `waitForURL` e `expect`, nunca espera por tempo. E antes de chamar
algo de bug no ambiente publicado, desconfiar do teste primeiro.

👁 **Atenção** — uma regra de lint contra `waitForTimeout` em `e2e/` viraria 🔒.

### Os 5 s padrão do Playwright em cima de uma operação lenta

Duas jornadas reprovaram com "esperava /boas-vindas, recebi /criar-conta".
Parece defeito de redirecionamento. Era lentidão: criar conta gasta segundos
no Supabase local, e a suíte inteira em série deixa o servidor pesado. O
botão ainda dizia "Criando…" na captura da falha.

*Por que passou:* o mesmo teste é verde quando roda sozinho. Só na suíte
completa a soma passa dos 5 s padrão — então a falha aparece em arquivos
diferentes a cada vez e parece aleatória.

*Como resolvi:* `cadastroConcluido()` em `e2e/apoio-tela.ts`, com espera
generosa, no lugar dos catorze `toHaveURL(/boas-vindas/)` espalhados. E no
caminho de guardar imagem, esperar o banco antes de olhar a tela, como já
fazia o teste vizinho.

**Regra:** operação que é lenta por natureza — cadastro, upload — não se
verifica com o tempo padrão. E a espera certa vira função, para o próximo
arquivo não voltar aos 5 s.

🔒 **Barrado** — o caminho curto agora é o certo; o padrão de 5 s saiu dos
arquivos.

### "Vinte horas atrás" não é ontem depois das 20h

Duas jornadas do Hot Topic reprovaram na CI — num PR que **só mexia em
documento**. O ciclo não elegia destaque nenhum, e a comunidade aparecia sem
Hot Topic.

A causa é aritmética. O ajudante do teste punha respostas em
`now() - interval '20 hours'` e mandava virar o ciclo de
`hub_cycle_date(now() - interval '20 hours')`. Vinte horas atrás só é **ontem**
quando a hora local é menor que 20. O fuso do ciclo é Brasília; a CI rodou às
23h01 UTC, que são **20h01 em Brasília** — um minuto depois da fronteira.
Passada ela, "ontem" virou hoje, `hub_virar_ciclo` gravou o vencedor em
`dia + 1` (amanhã), e a tela, que procura hoje, não achou nada.

*Por que passou:* a suíte inteira é verde das 00h às 20h. A janela de falha é
de quatro horas por dia, e nenhuma das execuções anteriores caiu nela. Um
teste que depende da hora não parece frágil — parece instável, que é pior,
porque convida a rodar de novo em vez de investigar.

*Como resolvi:* ancorar no **dia do ciclo**, não numa diferença de horas:
`((hub_cycle_date(now()) - 1) + time '12:00') AT TIME ZONE
hub_cycle_timezone()` para o instante, e `hub_cycle_date(now()) - 1` para o
dia. Meio-dia de ontem é ontem a qualquer hora. Corrigido nos dois arquivos
que tinham o padrão, `e2e/ciclo.spec.ts` e `e2e/inicio.spec.ts`.

**Regra:** data em teste se ancora no dia, nunca numa subtração de horas.
Toda vez que aparecer `now() - interval 'N hours'` com intenção de "ontem",
pergunte o que acontece quando a hora local passa de N.

🔒 **Barrado** — o padrão saiu dos dois arquivos; nenhum teste do ciclo usa
mais diferença de horas para dizer "ontem".

### Corrida entre testes

As jornadas em paralelo falhavam, nunca as mesmas duas vezes. Persegui o
sintoma — afrouxei o limite de autenticação do Supabase — antes de achar a
causa: elas compartilham um banco, um servidor e um limite real.

*Como resolvi:* `playwright.config.ts` fixa `workers: 1`. Três execuções
seguidas, 42/42.

🔒 **Barrado** — a configuração não deixa rodar em paralelo.

### Teste disputando com outro teste

O teste de tokens varria `app/` enquanto o de fronteira escrevia arquivos
temporários lá. A contagem oscilava entre execuções.

*Como resolvi:* a varredura de tokens pula arquivos começados por ponto, que
é como os temporários são nomeados.

🔒 **Barrado** — os dois testes não se enxergam mais.

---

### A barreira que o `sharp` satisfazia sozinha

*8 de novembro de 2026, Bloco B da rodada de velocidade.*

Escrevi um teste para guardar a regra "limpar os metadados **antes** de
reduzir a imagem": enviava uma foto com localização e conferia que ela
saía sem. Passou. Desliguei a limpeza para ver a barreira reprovar — e ela
**continuou verde**.

*Por que passou:* o `sharp` reprocessa a imagem inteira, e nisso também
apaga os metadados. O teste media um resultado que duas peças diferentes
produzem, então não dizia nada sobre qual delas estava de pé. Verde com o
defeito instalado, que é o pior estado possível de um teste.

*Como resolvi:* fui atrás do que a ordem protege **de verdade**, e não é o
metadado — é a **lista de tipos aceitos**. O `sharp` abre SVG e TIFF sem
reclamar (conferido, converte os dois), e o Hub aceita só JPEG, PNG e
WebP. Invertida a ordem, o conferidor passaria a olhar o WebP recém-gerado,
que sempre passa, e a lista deixaria de existir em silêncio. A barreira
nova recusa SVG e TIFF, e uma segunda lê o código do depósito e exige que
`prepararImagem` apareça antes de `reduzirImagem`. As duas foram vistas
reprovando.

🔒 **Barrado** — `lib/midia/reduzir.test.ts`.

*A lição, que é a mesma de três entradas acima:* **só desligar o defeito
prova a barreira.** E há um caso novo dentro dela — quando duas peças
produzem o mesmo resultado, um teste de resultado não consegue dizer qual
está funcionando. Nesses casos a barreira tem de olhar o que **só** a peça
certa faz.

---

### Liguei a mídia no ramo que quase ninguém vê

*12 de novembro de 2026, Bloco 7 das correções.*

A imagem do tópico era guardada certo — o teste de banco provava — e **não
aparecia na tela**. Gastei quatro medições subindo a cadeia: o depósito
assinava, a camada de dados devolvia o endereço, a página passava a prop.

O erro estava em `features/topicos/corpo.tsx`: ele tem **dois**
`TopicOpening`, um para quem tem conta e outro para quem não tem (RN16), e
a minha substituição casou o primeiro — o de quem **não** tem conta, que é
o ramo que quase nunca roda.

*Como resolvi:* montar a mídia **uma vez**, numa constante antes dos dois
ramos, e passar a mesma para os dois. Assim não existe "o outro lugar".

🔒 **Barrado** — `e2e/topicos.spec.ts`, vista reprovar com a prop removida
de um dos ramos.

*A lição, que o Faustão já tem em "apaguei a promessa num lugar e deixei
no outro":* **substituição por texto casa a primeira ocorrência, e a
primeira raramente é a que importa.** Antes de editar, `grep -c` no padrão
— se vier mais de um, o conserto é extrair, não repetir.

*E uma lição sobre o diagnóstico:* medir de baixo para cima funcionou, mas
custou caro. Ter rodado `grep -n "<TopicOpening" corpo.tsx` no começo
teria mostrado "dois" na primeira linha.

---

### Esperei o endereço e cliquei no botão de outra tela

*12 de novembro de 2026, Bloco 4 das correções.*

A jornada do menu de três pontos do tópico reprovava com "o item não
existe". Eu tinha acabado de corrigir o menu, e a correção estava certa.

*O que acontecia:* `esperarTopicoNoPainel()` **só espera a URL**. O painel
chega depois, por `<Suspense>`. Nesse intervalo, `getByRole("button", {
name: "Mais opções" })` achava **um** botão — o da capa da comunidade, que
tem exatamente o mesmo rótulo — clicava nele, e o painel ao chegar
remontava a tela e fechava o que havia aberto.

O modo estrito do Playwright não ajudou: com o painel ausente havia um
botão só, então nada era ambíguo. A ambiguidade só existiria **depois**
de a tela terminar de carregar.

*Como resolvi:* esperar o painel existir
(`getByRole("complementary", { name: /^Tópico / })`) e escopar tudo a ele.

*E um segundo tropeço no mesmo teste:* "tirar o mouse fecha" apontava
para o título do tópico — que fica **debaixo do balão do menu**. Passar o
mouse ali pousava no próprio menu. Virou `page.mouse.move(10, 400)`, uma
coordenada longe de qualquer grupo.

🔒 **Barrado** — `e2e/topicos.spec.ts`, as quatro vistas reprovarem com a
`ancora` e o `onMouseLeave` removidos.

*A lição:* **esperar o endereço não é esperar a tela.** Numa página com
`<Suspense>`, a URL muda primeiro e o conteúdo chega depois — e nesse vão
um seletor por rótulo pode acertar o elemento de **outro** componente com
o mesmo nome. Quando o teste fala de uma região, o escopo é a região, não
a página.

*E uma observação que vale guardar:* dois rótulos iguais em telas que se
sobrepõem ("Mais opções" na capa e no painel) são uma armadilha mesmo com
o modo estrito, porque a ambiguidade aparece e desaparece conforme o que
já carregou.

---

### `.first()` pegou o cartão de trás, não a contribuição

*12 de novembro de 2026, Bloco 2 das correções.*

O `@` da contribuição virou link, e a jornada clicava em
`getByRole("link", { name: "@fulano" }).first()`. Reprovava: a URL não
mudava.

*Por quê:* havia **dois** links com esse nome acessível na tela. O
primeiro era o **cartão de tópico atrás do painel** — o `@` dele é texto
dentro do link que abre o tópico, e o nome acessível de um link inclui o
texto que ele envolve. `.first()` clicava nesse, que leva ao mesmo lugar
onde já se estava.

O diagnóstico levou três rodadas porque eu tentei adivinhar antes de
medir. Quando imprimi `count()` e `getAttribute("href")`, a resposta
apareceu na primeira linha: `quantos: 2`, `href: /c/...?t=...`.

*Como resolvi:* escopar ao cartão da contribuição
(`respostaPublicada(page, texto).getByRole(...)`), que é o elemento sobre
o qual o teste fala.

🔒 **Barrado** — `e2e/respostas.spec.ts`.

*A lição:* **`.first()` é uma escolha, não um detalhe.** Ele diz "qualquer
um serve", e quase nunca é verdade — numa tela com lista e painel, o
primeiro de qualquer coisa costuma ser o de trás. E quando um seletor
falha, `count()` e `getAttribute()` custam dez segundos e respondem o que
três hipóteses não respondem.

*E um detalhe que vale guardar:* o nome acessível de um link inclui todo o
texto dentro dele. Um `@` escrito como texto dentro de um cartão clicável
faz aquele cartão atender por `@fulano` — mesmo sem ser um link de perfil.

---

### A substituição que não casou porque o formatador já tinha rodado

*Mesma rodada, minutos antes.*

Para diagnosticar o caso acima, troquei um trecho do teste por um com
`console.log`. O comando disse "ok" e **nada mudou**: o `prettier` havia
quebrado `.first().click()` em três linhas, e eu procurei pela forma de
uma linha.

Rodei a jornada de novo e li o mesmo erro, agora achando que a hipótese
estava errada — quando o que estava errado era eu não ter mexido no
arquivo.

*Como resolvi:* `assert a in s` antes de substituir, que é o que o
`faustao.md` já manda ("editar com a ferramenta que falha alto"). Com ele,
a tentativa seguinte falhou na hora, em vez de passar calada.

*A lição, que é a mesma de sempre e eu repeti:* **substituição sem
asserção é um comando que mente.** O arquivo tinha sido formatado entre
eu lê-lo e eu editá-lo — e essa janela existe em toda edição depois de um
`prettier --write`.

---

### O redirecionamento do próprio perfil comia o parâmetro

*12 de novembro de 2026, Bloco 6 do Blog.*

O post abre em `?post=<slug>`, e a linha da lista levava para
`/<handle>?post=x`. Clicando, **a URL mudava e o painel não abria**.

*Por que:* o dono tem **dois endereços de perfil**. `/<meu handle>` existe
e redireciona para `/perfil` — e o `redirect("/perfil")` estava escrito
cru, sem a busca. O parâmetro era descartado no caminho, e a tela chegava
sem saber que havia um post para abrir.

Nada quebrou: a página carregou normalmente, com o painel fechado. O
endereço na barra até ficava certo por um instante, antes do
redirecionamento.

*Como resolvi:* duas coisas, porque o defeito tinha duas pontas.
`enderecoDoPerfil(handle, souEu)` passou a existir em `lib/rotas.ts` e
devolve `/perfil` para o dono, então o link já nasce no endereço certo. E
o `redirect` de `app/(app)/[handle]/page.tsx` passou a **copiar a busca**,
para um link que alguém guardou continuar funcionando.

🔒 **Barrado** — `lib/rotas.test.ts` ("o post do dono abre em /perfil, não
no @ dele") e a jornada "abrir põe o post na URL e destaca a linha".

*A lição:* **todo `redirect()` para uma tela que lê parâmetros tem de
levá-los junto.** O Hub já tinha essa regra escrita para a tela do tópico
("tela cujo estado vive na busca nunca monta endereço do zero"), e ela
estava escrita do lado de quem *monta* o endereço. Faltava do lado de quem
*redireciona* — e é o mesmo erro.

---

### E o `role="alert"` do Next entrou na conta de novo

*Mesma rodada, poucos minutos depois.*

Escrevi `page.getByRole("alert")` para conferir a frase do quarto post
fixado. Reprovou por ambiguidade: o anunciador de rota do Next
(`#__next-route-announcer__`) também tem `role="alert"`.

*Por que isso dói:* o projeto **já tem** a função `alerta()` em
`e2e/apoio-tela.ts`, criada depois de cair nisso na F07, na F08 e na F09 —
e o comentário dela diz, em letras, que virou função porque o comentário
não bastava. Eu escrevi o seletor cru mesmo assim.

*Como resolvi:* `alerta(page)`, que é o que já existia.

*A lição, e ela é sobre mim:* **ferramenta criada para evitar um erro só
evita o erro se eu a procurar.** O jeito certo era o mais curto de
escrever e eu escrevi o outro — porque escrevi o teste sem olhar o arquivo
de apoio. Antes de escrever jornada nova, ler `apoio-tela.ts` inteiro
custa um minuto.

---

### "O visitante não vê" passou olhando a tela de entrar

*12 de novembro de 2026, Bloco 2 do Blog e Status.*

Escrevi uma jornada para garantir que o convite "Definir status" só
aparece para o dono do perfil. Ela fazia `clearCookies()`, abria
`/<handle>` e conferia que o botão não estava lá. Passou.

*Por que passou:* **o perfil não é rota pública.** Sem sessão, o proxy
manda para `/entrar` — e na tela de entrar não existe botão de status
nenhum. O teste media a ausência de um botão numa página que não era a
página. Verde, e guardando nada.

O irmão dele, escrito na mesma leva, reprovou por isso mesmo e foi quem
me avisou: ele procurava um texto **positivo** ("Torto Arado") e não o
achou. A assimetria é a lição inteira — a asserção positiva falha quando
a página está errada, a negativa não.

*Como resolvi:* visitante no Hub é **outra pessoa com conta**, não
anônimo. A jornada ganhou `trocarDePessoa()`, e toda conferência de
ausência passou a vir depois de uma positiva que prova que a tela certa
carregou: `expect(heading com o @ da pessoa).toBeVisible()`.

🔒 **Barrado** — `e2e/status.spec.ts`, visto reprovar com a regra
`if (!souEu) return null` removida.

*A lição:* a regra do `toHaveCount(0)` já estava escrita no CLAUDE.md, e
eu a cumpri **no lugar errado** — pus a asserção positiva na metade do
teste que olhava o dono, não na que olhava o visitante. **A âncora
positiva pertence a cada troca de contexto**, não a cada teste: toda vez
que a jornada muda de pessoa ou de página, ela precisa provar de novo
onde está.

---

### O teste que contava o certo e media o errado

*8 de novembro de 2026, Bloco C.*

Trocar N pedidos de assinatura por um só não muda **nada** no que aparece
na tela: as mesmas imagens, nos mesmos lugares. Um teste de resultado
passaria com as duas implementações.

*Como resolvi:* o teste **conta chamadas** ao depósito, com um cliente
falso. Dez pessoas, um pedido. E conta o tamanho do lote, para o caminho
repetido não ser assinado oito vezes.

🔒 **Barrado** — `lib/midia/assinatura.test.ts`, visto reprovando com o
`Promise.all` antigo de volta.

*A lição:* **otimização não tem teste de resultado.** Se o certo e o
errado produzem a mesma tela, o teste tem de medir o custo — chamadas,
bytes, pixels — ou não existe.

---

### Estilo computado lido cedo volta vazio, e vazio não é "none"

Três jornadas do tema escuro reprovaram seguidas, e as três diziam a coisa
errada. Esta, por exemplo:

```
Expected: "brightness(0.9)"
Received: ""
```

Uma mensagem assim manda procurar a regra de CSS. E a regra estava certa — o
mesmo `getComputedStyle`, na mesma tela, com o servidor de pé, devolvia
`brightness(0.9)` sem falhar uma vez.

*O que estava acontecendo:* o `locator` do Playwright resolve o elemento assim
que ele está **anexado**. Nesta rota o HTML chega em fluxo, então existe um
instante em que o elemento já está no DOM e a folha de estilo ainda não foi
aplicada. Nesse instante, o estilo computado de uma propriedade que nenhuma
regra alcançou ainda não volta `"none"`: volta **string vazia**.

*Por que passou pela conferência:* o teste irmão, que media o claro, passava —
e passava **por acidente**. Ele já chamava `toBeVisible()` antes, por outro
motivo (a asserção de ausência ser satisfeita pelo nada). Visibilidade exige
layout, layout exige CSS. Então metade dos testes esperava sem saber que
esperava, e a outra metade reprovava.

*Como resolvi:* esperar `toBeVisible()` do alvo, e trocar a leitura única por
`expect.poll`. As duas coisas, não uma: a visibilidade garante que houve
layout, e o `poll` cobre a folha que chega atrasada numa máquina ocupada.

🔒 **Barrado** — `e2e/tema.spec.ts`, as cinco medidas de estilo computado.

*A lição, e ela é mais larga do que o caso:* o `CLAUDE.md` já diz "antes de
`toHaveCount(0)` numa jornada, espere algo positivo aparecer". A versão geral é
**espere algo positivo antes de medir qualquer coisa** — porque a asserção que
o nada satisfaz não é só o `toHaveCount(0)`. Estilo computado vazio, `innerText`
vazio e `getAttribute` nulo têm todos a mesma propriedade: eles são o estado
inicial, e reprovam ou passam por sorte de temporização.

*E uma segunda lição, sobre mim:* eu escrevi, em quatro tentativas seguidas,
que a causa era o `locator.evaluate` serializar string pura de forma diferente
— porque a mesma leitura dentro de um objeto funcionava. Era coincidência de
tempo: o objeto custava uma ida e volta a mais. **Só desmontei a hipótese
quando medi as duas formas lado a lado, na mesma página.** É o mesmo erro da
seção 6.0: causa escrita antes da medida.

### A asserção que afirmava a lista de classes inteira

O cartão do feed tem um link esticado e um × dentro. Entre dois elementos
posicionados quem vem depois pinta por cima, e o link vem primeiro no HTML —
então o × precisa de `relative`, senão o clique nele abre o item **em
silêncio**. O teste que guarda isso fazia:

```ts
expect(html).toContain('class="relative"');
```

Em 4 de dezembro de 2026 o embrulho do × ganhou `grid` ao lado, para colar o
botão na quina do cartão. O atributo passou a ser `class="relative grid"`, e o
teste reprovou — **com o comportamento intacto**: o `relative` estava lá, o
clique no × continuava dispensando, e nada na tela havia mudado para pior.

*Como resolvi:* o teste procura o elemento que envolve o `<button>` e confere
`relative` **na lista de classes** dele. A barreira continua inteira; o que
saiu foi a exigência de que aquele elemento tenha exatamente uma classe.

**Regra:** teste de estrutura afirma **a propriedade**, nunca a lista de
classes de um elemento. `class="x"` exato transforma qualquer acréscimo de
estilo em teste vermelho, e teste que reprova sem defeito nenhum é teste que a
próxima pessoa aprende a desligar — foi o que quase aconteceu aqui, porque a
primeira coisa que me passou pela cabeça foi tirar o `grid`.

🔒 **Barrado** — a asserção nova, em `design/components/components.test.tsx`.

### A varredura de pixel pegou o comentário que a explicava

`design/tokens.test.ts` varre `design/` e reprova valor arbitrário em px numa
classe do Tailwind. O modelo de 4 de dezembro pedia o glifo do botão de entrar
a 13 px, que é valor arbitrário — então a saída foi `1em`, já que a cápsula é
`text-label` e `1em` ali **é** 13 px.

E eu escrevi, no comentário que explica a troca, a classe proibida por extenso
para dizer "não use isto". A varredura lê o arquivo inteiro: ela achou a classe
dentro do comentário e reprovou. A correção certa é fácil — descrever a classe
em palavras em vez de escrevê-la —, mas o caminho até ela não é óbvio, porque a
mensagem do teste aponta o arquivo e a classe, e a classe está num comentário
dez linhas acima daquela que o código usa.

**Regra:** varredura por texto não distingue código de comentário, e isso vale
nos dois sentidos. Nunca escreva o padrão proibido dentro do arquivo varrido,
nem para documentá-lo; e ao ler o relatório de uma varredura, confira **em que
linha** o padrão está antes de mexer no código.

🔒 **Barrado** — o próprio teste, que reprova o comentário como reprovaria a
classe. O comentário no arquivo agora diz que foi assim que a primeira versão
dele reprovou.

### A cor do token copiada para dentro da jornada

O tema escuro subiu um degrau em 4 de dezembro de 2026 — `surfacePage` de
#0E0C18 para #14111F — e **seis jornadas** reprovaram. Todas pela mesma linha,
copiada em dois arquivos:

```ts
const ESCURO = "rgb(14, 12, 24)";
```

Era o `surfacePage` do escuro, escrito à mão como prova de que o tema havia
aplicado. A mensagem que elas davam era "o tema escuro não aplicou", que é o
contrário do que estava acontecendo: ele aplicou, e aplicou o valor novo.

*E duas das seis eram as varreduras de contraste do tema escuro.* Elas
começam conferindo o fundo da página — com razão, porque sem isso a medida
fica satisfeita pelo claro medido duas vezes. O literal as fazia parar ali, e
então **nenhum contraste foi medido**: uma mudança de paleta reprovou a
varredura que existe para julgar mudanças de paleta, sem chegar a julgar. Se
a paleta nova tivesse comprometido texto de verdade, essa é exatamente a
rodada em que eu não teria descoberto.

*Como resolvi:* `fundoDaPagina(tema)` em `e2e/apoio-tela.ts` lê `color` e
`colorDark` de `design/tokens.ts`, que é gerado do JSON. O irmão claro,
`#F1EEFF`, foi junto — ele estava no mesmo arquivo e morderia na mudança
seguinte.

**Regra:** jornada nunca escreve o valor de um token. Ela importa de
`design/tokens.ts`, como já importa `MINIMUM_AGE` de `lib/idade.ts`. Valor de
token copiado é uma segunda fonte da mesma verdade, e a segunda envelhece
calada — até reprovar um teste que não fala daquilo.

**E a regra mais larga, que é a que me pegou:** quando uma varredura reprova
na **conferência de entrada** dela, o relatório diz "reprovou" e não diz "não
mediu". Antes de confiar numa varredura verde depois de consertá-la, confira
que ela chegou a medir algo — foi o que mostrou que a paleta escura nova não
compromete texto nenhum.

🔒 **Barrado** — `fundoDaPagina()`, e o `grep` por `rgb(` em `e2e/` que não
acha mais nenhum valor de paleta.

### O comando dos retratos ficou vermelho por três commits, calado

`npm run referencia` desenha as 41 telas do Hub nos dois temas. Em 4 de
dezembro de 2026 ele reprovou na primeira tela: o Início saía **sem o cartão
de destaque**, e a âncora da captura esperava por ele.

*A causa:* a cena da referência põe a persona a **contribuir** no tópico que
vai ser eleito — e contribuir é abrir o painel do tópico. O Início é uma fila
que se consome (RN42): o cartão sai do feed quando a página do tópico carrega.
Na hora de retratar, o destaque já estava lido.

*Por que ninguém soube:* os retratos tinham sido gerados por último no commit
**anterior** ao da fila. Três commits se passaram, dois deles mexendo no
Início, e o comando que desenha o Hub inteiro ficou vermelho sem nada acusar —
porque nada o roda. Quem o rodou foi esta rodada, por outro motivo.

*Como resolvi:* a cena esvazia a fila das duas personas depois de eleger o
destaque. Ter aberto o painel para escrever é **andaime da cena**, não parte
dela: a cena é "a pessoa chega ao Hub e encontra o destaque", que é o que
qualquer pessoa vê no primeiro acesso do dia. Limpar o andaime não maquia o
produto; deixá-lo é que retrataria um estado que ninguém vive.

**Regra:** ferramenta que ninguém roda não tem estado — ela tem a última vez
que alguém olhou. Antes de confiar numa pasta gerada, compare o commit que a
gerou (`mapa.json` guarda o dele) com o `HEAD`; e quando uma regra de produto
nova consome estado — uma fila, um visto, um limite —, pergunte quais **cenas
de teste** dependiam daquele estado existir.

👁 **Atenção** — nada roda `npm run referencia` fora da mão. Pôr na CI é
decisão em aberto com o PO, e este caso é o argumento.

---

## 3. Português e produto

### "Faltam 1 comunidade"

Concordância errada na interface, pega por um teste.

*Como resolvi:* o texto conjuga conforme o número, e o teste cobre os dois.

**Regra:** singular e plural são casos diferentes, não um `${n} coisa(s)`.

👁 **Atenção** — vale para cada texto novo.

### Tirar o "s" não singulariza português

A RN04 ignora plural ao comparar nomes de comunidade. Minha primeira versão
transformava "Paisagens" em `paisagen`, que não bate com `paisagem` — justo o
caso que a regra existe para pegar.

*Como resolvi:* a singularização virou por palavra e cobre `-s`, `-ns/-m`,
`-res/-ses/-zes` e `-ais/-eis/-ois`, com teste para cada caso usando nomes de
comunidade de verdade.

🔒 **Barrado** para os casos cobertos; os irregulares ficam de fora de
propósito, e isso está escrito na migration.

### Limite que barra um nome real

Pus mínimo de 3 caracteres no `@`. Isso recusa "jo" — e **Jo Ramos está no
protótipo do Hub**.

*Como resolvi:* mínimo baixou para 2 caracteres.

**Regra:** antes de fixar um limite, procurar um caso real que ele barraria.
Os dados do protótipo são o primeiro lugar para procurar.

👁 **Atenção** — vale para cada limite novo.

### Citar número de feature de memória

Escrevi "chega na F05", "é da F09", "F19 traz os termos" em comentários e em
texto de tela. Cinco estavam errados.

*Como resolvi:* corrigi as cinco referências erradas.

**Regra:** conferir no backlog antes de citar. Comentário que aponta para o
lugar errado é pior do que comentário nenhum.

👁 **Atenção** — nada confere comentário.

### Ler o protótipo pelo texto do prompt

Na F05 liguei os ícones da navegação pelo que o prompt descrevia, sem conferir
no protótipo qual item acende em cada tela. A lupa abria `/busca` em vez de
Explorar, e Comunidades abria Explorar em vez de "minhas". Pior: a regra de
"qual ícone está aceso" comparava prefixo de URL, então `/comunidades/minhas`
acendia **dois** ícones ao mesmo tempo.

*Por que passou:* o teste da F05 conferia que o ícone certo estava aceso, e
estava. Nunca conferiu que os outros estavam apagados.

*Como resolvi:* troquei o prefixo por um mapa explícito de telas, com a mais
específica ganhando. O teste agora **conta** quantos ícones estão acesos e
exige exatamente um, em seis telas diferentes.

**Regra:** quando o protótipo mostra o estado, o protótipo decide — não a
descrição. E afirmação sobre destaque se testa contando, não conferindo um.

🔒 **Barrado** — `e2e/navegacao.spec.ts` falha se dois acenderem.

### Utilitário sem token some em silêncio

Pus um véu escuro sobre a capa da comunidade com `absolute inset-0`, para o
nome branco ter contraste sobre qualquer foto. O véu ficou com **0 × 0**: o
`inset-0` não existe neste projeto. `design/tokens.css` apaga a escala padrão
do Tailwind com `--spacing-*: initial` — é o que faz `p-7` não existir — e o
`inset-0` se resolve a partir da mesma base que foi apagada. O navegador
descarta a regra inválida e segue.

Resultado: texto branco sobre lavanda pura, 2,4:1. O próprio design system
diz que isso reprova.

*Por que passou:* build verde, lint verde, 346 testes verdes, snapshot verde —
o snapshot guarda o **HTML**, e o HTML estava certo. O que estava errado era o
CSS que nunca chegou a existir. Nenhuma das barreiras olha pixel.

*Como resolvi:* um token `space0`, porque o problema não era da capa — era de
qualquer `inset-0`, `gap-0` ou `w-0` do projeto. E um teste de jornada que
mede `getComputedStyle` de cinco utilitários de zero e exige `0px` em todos.

**Regra:** quando o design system apaga uma escala, ele apaga mais do que
pretendia. E classe de Tailwind é a única parte do código que erra sem avisar:
nome errado não quebra nada, só não faz nada. Olhar a tela não é conferência
extra — é a única conferência que existe para CSS.

🔒 **Barrado** — `e2e/design-system.spec.ts` mede os zeros no navegador.

---

### O mesmo seletor, o mesmo tropeço, duas features depois

Na F07 escrevi `getByRole("alert")` e o teste casou com **dois** elementos: o
meu aviso e o `role="alert"` vazio que o Next mantém na página para anunciar
troca de rota. Corrigi escopando ao formulário, e escrevi o comentário
explicando.

Na F08 escrevi exatamente o mesmo seletor errado, no mesmo tipo de tela.

*Por que passou:* a correção da F07 virou comentário no arquivo da F07.
Quando escrevi um arquivo de teste novo, o comentário não estava lá para ser
lido — e nada no caminho me lembrou.

*Como resolvi:* escopei ao formulário de novo. **Não virou barreira**, e é
disso que esta entrada serve de aviso: o Faustão só funciona se eu o
consultar antes de escrever teste, que é o que a própria página manda fazer.

👁 **Atenção** — e um lembrete de que esta página existe para ser lida, não
para ser escrita.

---

### Editar por busca de texto depois do formatador

Cinco vezes na F09 e na F10 eu troquei um trecho de código procurando pelo
texto exato — e o Prettier já tinha reordenado as classes do Tailwind ou
juntado as linhas. A troca **não casava e não reclamava**: o comando
terminava com sucesso, e eu seguia achando que a mudança estava feita.

Duas delas só apareceram muito depois: o avatar que não existia na tela, e a
linha "Seu tópico está em 1º" que o teste não achava.

*Por que passou:* substituição que não encontra o texto não é erro para a
ferramenta. É uma edição silenciosamente perdida.

*Como resolvi:* nos casos achados, reli o arquivo e editei pelo conteúdo
real. O hábito que fica: **conferir que a troca aconteceu** — um `grep` pelo
que deveria estar lá — em vez de confiar no silêncio.

**Regra:** editar por texto exato depois de um formatador é apostar que ele
não mexeu ali. Ou leio o arquivo antes, ou confiro depois.

👁 **Atenção** — nada avisa quando uma substituição não casa.

**Repetiu na rodada de acabamento.** Troquei o filtro de um teste logo depois
de rodar o Prettier, sem `assert`: ele tinha juntado as linhas, a troca não
casou, e eu passei uma rodada inteira de 3 minutos analisando a falha de um
conserto que nunca entrou no arquivo. O hábito que fecha isso é mecânico —
**toda substituição por texto leva `assert` ou `grep` depois**, e um script
que troca vários trechos só grava o arquivo se todos casarem. Quando um
deles falhou no meio, o script abortou antes de gravar e desfez em silêncio
as trocas anteriores: foi a segunda rodada perdida pelo mesmo motivo.

---

### "A mensagem não chegou pelo Realtime" era um envio que nunca aconteceu

A jornada do tempo real reprovava com a frase mais clara possível — "a
mensagem não chegou pelo Realtime" — e o Realtime estava inteiro. O banco
não tinha a linha: **a mensagem nunca foi enviada**. O teste clicava em
Enviar na aba que envia **antes de ela hidratar**, e um clique em formulário
de cliente não hidratado não faz nada.

A aba errada estava sendo esperada: o teste aguardava o botão aparecer na
aba que **recebe**, que é a que ele queria observar.

*Por que passou tanto tempo:* a mensagem de erro era convincente e apontava
para o suspeito certo de outras vezes — a CSP, a publicação, o reinício do
serviço. Passei por todos antes de perguntar ao banco se a linha existia.

*Como resolvi:* esperar o botão **na aba que envia**. E a lição de
diagnóstico: quando um teste diz "não chegou", a primeira pergunta é se
chegou a sair — uma consulta ao banco responde em dez segundos e teria
poupado meia hora.

🔒 **Barrado** — a espera está no teste, e o mesmo cuidado entrou na jornada
nova da Cabine.

---

### Esperar um endereço que o próprio formulário já satisfaz

Num teste novo, depois de criar o tópico, esperei "qualquer endereço dentro
da comunidade". Só que o formulário de criar vive em `/c/<slug>/novo`, que
também começa assim: a espera terminava **no mesmo instante**, ainda no
formulário, e o teste seguia com o endereço errado na mão. O sintoma era
"o campo de resposta não existe", que parece defeito da tela do tópico.

*Como resolvi:* esperar o endereço exato do tópico, montado a partir do nome
que o teste escolheu.

**Regra:** espera de navegação tem de ser falsa antes de ser verdadeira. Se
a condição já vale quando a espera começa, ela não está esperando nada.

👁 **Atenção** — vale para todo `waitForURL` com prefixo.

---

### Confirmar um envio com o texto que ainda está na caixa

Confirmei "a mensagem foi enviada" com `getByText(texto)` — e `getByText`
casa com o conteúdo de um `<textarea>`. O envio tinha falhado, o texto
continuava no campo, e o teste ficou verde.

É exatamente o erro que o `respostaPublicada()` existe para evitar desde a
F09 — e eu não usei o remédio na Cabine, porque ele estava escrito para
respostas.

*Como resolvi:* a confirmação passou a ser o **campo esvaziar**, que só
acontece quando o servidor aceita.

**Regra:** nunca confirme uma escrita pelo texto que a pessoa digitou.
Confirme por algo que só o servidor produz — o campo limpo, a linha nova, o
endereço que mudou.

👁 **Atenção** — o `respostaPublicada()` cobre as respostas; na Cabine é
cuidado de quem escreve o teste.

---

### Recarregar antes de o servidor confirmar, de novo

Terceira vez: o teste clica, a tela muda na hora pelo estado otimista, o
teste recarrega — e cancela a requisição que ainda estava indo. Aconteceu na
F06 com entrar na comunidade, na F07 com sair, e agora na F10 com o olho de
seguir.

*Por que passou:* passava **sozinho**. Só na suíte inteira, com o servidor
mais lento, a corrida aparecia. Um teste que depende da máquina estar
descansada não é um teste.

*Como resolvi:* esperar o banco confirmar antes de recarregar, como nas
outras duas vezes.

**Regra:** estado otimista e recarregar não convivem sem uma espera pelo
servidor. E "passa sozinho, falha na suíte" é sempre corrida — nunca azar.

*Aconteceu de novo na F11, a quarta vez.* Virou `esperarNoBanco()` em
`e2e/apoio-banco.ts`, e os três lugares que repetiam o truque à mão passaram
a usá-lo.

🔒 **Barrado** — o jeito certo virou função, como o `alerta()`.

---

### Campo ausente virando `null`

`updateProfile` montava o update com `bio: data.bio ?? null` e
`avatarUrl: data.avatarUrl ?? null`. Parece defensivo e é destrutivo: **campo
que não veio virava apagado**. Como a foto é enviada por um caminho
diferente do nome e da descrição, salvar o formulário de perfil apagaria a
foto — em silêncio.

Também descobri que o `@` simplesmente **não dava para editar**: não estava
no schema de validação, embora a tela 22 o mostre como campo.

*Por que passou:* a função existia desde a F02 e nunca tinha sido chamada
por uma tela. Código sem uso não é código testado — é código suposto.

*Como resolvi:* o update só toca no que veio; ausente quer dizer "não
mexer". E dois testes: um que salva nome sem mandar foto e exige a foto
intacta, outro que troca o `@`.

**Regra:** `?? null` num update não é defesa, é apagamento. Ausente e nulo
são coisas diferentes, e o código precisa dizer qual é qual.

🔒 **Barrado** — o teste salva sem foto e confere que ela ficou.

---

### Trocar o nome da tela e esquecer quem dependia dele

O protótipo chama a tela inicial de **"Hoje"**; eu tinha posto "Início", que
é o nome do item na barra de navegação. Corrigi na F11 — e o teste da F05
que esperava o título antigo quebrou, junto com cinco lugares que clicavam
no botão "Sair" que morava ali.

*Por que passou:* nada disso é erro até alguém rodar a suíte. Eu procurei os
usos com um padrão de busca e achei quatro dos cinco; o que escapou tinha o
texto escrito de outro jeito.

*Como resolvi:* a suíte achou o que faltou. É literalmente para isso que ela
existe.

**Regra:** mudar um texto que a tela mostra é mudar uma interface. Procurar
os usos é obrigatório, e **rodar a suíte inteira é o que confere**, não a
busca.

🔒 **Barrado** — as jornadas quebram quando o texto muda.

---

### Teste que confere o que a pessoa digitou, não o que foi publicado

Escrevi `getByText("minha resposta")` para conferir que a resposta apareceu
na tela. **Isso casa com o conteúdo da caixa de digitar**, não só com a
resposta publicada. O teste ficava verde com o texto ainda no campo, antes
de qualquer envio.

Resultado: quando o envio falhava, o teste passava assim mesmo. E, como o
texto fica no campo depois de uma recusa — correção que eu tinha acabado de
fazer, e que é certa —, o buraco ficou ainda maior.

*Por que passou:* porque o teste é o que deveria pegar, e ele estava medindo
a coisa errada. Só apareceu quando a CI rodou sem o serviço de arquivos: o
envio falhou de verdade, o teste de texto continuou verde, e quem reprovou
foi a asserção **seguinte**.

*Como resolvi:* `respostaPublicada()` em `e2e/apoio-tela.ts`, que procura
dentro do cartão de resposta. Só acha o que foi publicado.

**Regra:** asserção de tela precisa olhar o lugar onde a coisa aparece, não o
texto solto na página. "Está escrito em algum lugar" é fraco demais para
servir de prova.

🔒 **Barrado** — o jeito certo virou função, como o `alerta()`.

---

### A CI não tem o que a minha máquina tem

A F09 passou a enviar imagem. Local, tudo verde. Na CI, o teste de imagem
reprovou: o `supabase start` da CI subia com `-x storage-api`, ou seja,
**sem o serviço de arquivos**.

*Por que passou:* a exclusão estava lá desde o começo, para a CI subir mais
rápido, e nunca tinha feito falta — nenhuma feature usava arquivo. Eu
construí o envio inteiro sem olhar o que a CI liga.

*Como resolvi:* `storage-api` saiu da lista de exclusão, com o comentário
dizendo por que ele precisa subir. E o teste passou a conferir o banco
**antes** da tela, para a mensagem de falha dizer onde quebrou em vez de
"não achei a imagem".

**Regra:** feature que depende de um serviço novo exige olhar o que a CI
sobe. "Funciona na minha máquina" tem uma irmã mais discreta: "a minha
máquina liga tudo".

🔒 **Barrado** — a CI agora sobe o serviço, e o teste falha com motivo.

---

### Limpar o campo antes de o servidor aceitar

No campo de resposta, eu limpava o texto **no clique**. Parece mais rápido.
Só que quando o servidor recusa — uma imagem que não é imagem, por exemplo —
a pessoa perde o que escreveu exatamente na hora em que precisa dele de volta
para corrigir.

*Por que passou:* nenhum teste tentava um envio que falha. Todos testavam o
caminho feliz, de novo.

*Como resolvi:* a ação devolve um contador de envios aceitos, e a tela limpa
só quando esse número muda. E entrou um teste que recusa de propósito e exige
o texto ainda no campo.

**Regra:** estado otimista só vale para o que dá para desfazer. Limpar o que
a pessoa escreveu não dá.

🔒 **Barrado** — `e2e/respostas.spec.ts` recusa de propósito e confere o campo.

---

### `loading.tsx` transformou 404 em 200

Pus `loading.tsx` em onze rotas para a navegação parar de parecer parada. Em
quatro delas, o endereço de uma coisa que não existe **deixou de responder
404** e passou a responder 200 com a tela de não encontrado.

`loading.tsx` abre um limite de Suspense, e o Next começa a transmitir a
resposta antes de a página rodar. Quando a página chama `notFound()`, o
cabeçalho já foi enviado — e cabeçalho enviado não volta atrás. Para quem
olha a tela não muda nada; para um buscador, um verificador de link ou um
teste, o Hub passou a dizer que toda URL existe.

*Por que passou:* lint, tipos, 498 testes de unidade e o build de produção
passaram. Era invisível na tela, e eu não consegui rodar as jornadas na
máquina — o Docker estava parado. Quem pegou foi a jornada "tópico que não
existe não quebra a tela", na CI, que confere o **status** e não o desenho.

*Como resolvi:* tirei o `loading.tsx` das quatro rotas que chamam
`notFound()` — comunidade, tópico, perfil de outra pessoa e Universo — e
escrevi a exceção no CLAUDE.md junto da regra. Para dar sinal nelas sem
perder o 404, o caminho é conferir a existência na página e envolver só os
pedaços lentos em `<Suspense>`, depois da conferência. Ficou anotado.

**Regra:** melhoria de percepção também muda o protocolo. Antes de abrir um
limite de Suspense numa rota, pergunte o que ela responde quando o que foi
pedido não existe.

🔒 **Barrado** — a jornada do 404 já existia e foi ela que pegou; a exceção
está escrita ao lado da regra que a causa.

### A foto de perfil só funcionava na página do perfil

Da F02 à F12, a foto de uma pessoa aparecia na página dela e **em nenhum
outro lugar**: nem na resposta, nem no autor do tópico, nem na busca de
pessoas, nem na lista de quem eu sigo. Quem descobriu foi o PO, usando o Hub
em produção.

O depósito é privado, então `profiles.avatar_url` guarda o **caminho**
(`perfis/x.jpg`) e quem desenha precisa pedir uma URL assinada. Só
`perfilNaTela` pedia. As outras seis consultas entregavam o caminho cru, e o
navegador procurava o arquivo ao lado da página: 404, e nada desenhado.

*Por que passou:* não há erro. Um `background-image` que não resolve é
silêncio — sem aviso no console do servidor, sem teste vermelho, sem nada no
build. E a causa não era distração: **a assinatura morava em cada chamador**,
então toda consulta nova podia esquecer, e o acerto dependia de lembrar. A
mesma forma do véu invisível da F07 e do avatar dentro do link: só olhando a
tela.

*Como resolvi:* `comAvatar()` e `comAvatares()` em `lib/midia/deposito.ts`,
aplicados nas sete consultas que devolvem gente. E
`lib/data/avatares.db.test.ts`, que chama cada uma delas com uma foto gravada
e reprova se o que sai parecer caminho de depósito.

**Regra:** quando o acerto depende de cada chamador lembrar, o erro não é do
chamador — é de onde a regra mora. Transformação obrigatória vira função, e
a lista de quem precisa dela vira teste.

🔒 **Barrado** — `avatares.db.test.ts` varre as consultas que devolvem
pessoas. Consulta nova entra na lista; se esquecer de assinar, reprova.

### Avatar invisível dentro de um link

O avatar da resposta sumiu da tela. A causa: o `<span>` ficou **dentro de um
`<a>`**, e elemento inline ignora largura e altura. Nenhum erro, nenhum
aviso, só um buraco onde devia ter uma bolinha.

*Por que passou:* o snapshot guarda o HTML, e o HTML estava certo. É o mesmo
tipo de cegueira do véu invisível da F07 — as barreiras não olham pixel.

*Como resolvi:* `block` no span, com o comentário dizendo por que ele não é
enfeite.

**Regra:** a mesma da F07, e ela continua valendo: só olhando a tela.

👁 **Atenção** — nada confere layout.

---

### Mídia esticada por mover para dentro de um flex

Com a mídia dentro do cartão da resposta, todo GIF e toda imagem passaram a
ser espichados até a largura do cartão: um GIF de 480 px era desenhado com
1070 px. A causa é uma linha que eu nem toquei — o cartão é `flex flex-col`, e
item de flex em coluna **estica na largura** por padrão.

*Por que passou:* `w-auto` estava lá e não serve de nada em flex. O snapshot
guarda o HTML, e o HTML estava certo; a suíte inteira passou verde, e quem viu
foi o PO, em produção. É a mesma cegueira do véu invisível da F07 e do avatar
dentro do link: **nenhuma barreira olha pixel.**

*Como resolvi:* `self-start` num embrulho dentro do próprio cartão, para
valer para qualquer chamador, e a jornada do GIF passou a **medir** o
desenhado contra o natural (`clientWidth` contra `naturalWidth`). Conferi que
o teste reprova sem a correção: 480 esperado, 1070 recebido.

**Regra:** mover elemento para dentro de um contêiner é mudar o layout dele,
mesmo sem tocar na classe. E layout só se garante medindo — se o teste não lê
um número da tela, ele não está olhando.

🔒 **Barrado** — `e2e/respostas.spec.ts` compara a largura desenhada com a
natural do GIF.

### O mesmo erro de teste, três features seguidas

`getByRole("alert")` casa também com o `<div role="alert">` vazio que o Next
mantém para anunciar troca de rota. Caí nisso na F07, na F08 e na F09.

*Por que passou:* nas duas primeiras vezes eu corrigi **com um comentário no
arquivo**. Quando escrevi o arquivo de teste seguinte, o comentário não
estava lá para ser lido.

*Como resolvi:* virou `alerta()` em `e2e/apoio-tela.ts`, usado por todos os
arquivos. Agora o jeito certo é o mais curto de escrever, que é a única forma
de correção que sobrevive ao esquecimento.

**Regra:** comentário conserta o arquivo; função conserta o hábito. Erro que
se repete merece código, não prosa.

🔒 **Barrado** — o jeito errado deixou de ser o caminho natural.

---

### Mostrar a mesma frase duas vezes

A descrição da comunidade aparecia no painel da direita **e** no meio da tela.
O protótipo manda, com todas as letras, que na web ela fica no painel.

*Por que passou:* implementei o painel e o conteúdo em arquivos diferentes,
em momentos diferentes, e nunca olhei os dois juntos. Nenhum teste reclama de
informação repetida — ela não é erro para o computador.

*Como resolvi:* tirei do conteúdo, com um comentário dizendo que no celular
(F21) ela volta.

**Regra:** quando a tela tem duas regiões, conferir as duas na mesma captura,
não uma de cada vez.

👁 **Atenção** — nada confere repetição.

---

### Testar o caminho da imagem com uma imagem de brinquedo

Enviar **qualquer** foto em produção dava erro 500. A causa: Server Action no
Next tem limite de corpo de **1 MB** por padrão, e o produto prometia 5 MB.
Toda foto de celular era cortada no caminho, antes de chegar na conferência de
bytes — e o erro que a pessoa via não dizia nada.

*Por que passou:* os testes de imagem usam JPEGs montados à mão, de algumas
dezenas de bytes. Eles provam que a localização sai da foto e que arquivo
disfarçado é recusado — e **nenhum deles chega perto do limite**. Vinte e
três testes verdes sobre um caminho que não funcionava para nenhum arquivo
real.

*Como resolvi:* `bodySizeLimit` de 4,5 MB no `next.config.ts` (o teto da
plataforma onde o Hub roda), limite do produto baixado para 4 MB, conferência
no navegador para dar mensagem clara em vez de 500, e um teste que trava o
número em 4 MB ou menos.

**Regra:** teste com arquivo de brinquedo prova a regra, não o caminho. Quando
o que entra é arquivo de gente, o tamanho de verdade é parte do teste.

🔒 **Barrado** — `lib/midia/imagem.test.ts` falha se o limite do produto
subir acima do que a plataforma aceita receber.

---

## 4. Ambiente e operação

### Nove testes vermelhos que eram a máquina, não o código

**4 de dezembro de 2026.** `npm run verificar` reprovou com 9 testes em 4
arquivos, depois de uma rodada verde uma hora antes com as mesmas mudanças
no lugar. A tentação era óbvia: as mudanças da hora anterior quebraram
alguma coisa.

*O que a medida disse:* **nenhuma das 9 era asserção.** Oito eram tempo
esgotado, e a nona — `expected '/v1/gifs/search' to contain '/trending'` —
era o pedido vazado do teste anterior, que havia estourado o tempo no meio
do voo. O número que fechou o caso estava no próprio relatório do Vitest:
os 42 trabalhadores levaram **8,12 s cada** para subir, contra **311 ms** na
rodada verde. O `eslint`, que leva dois minutos, levou vinte. Carga da
máquina: **82**, com 707 mil páginas trocadas para o disco, numa máquina de
8 GB com o Chrome em 180% de CPU somando três processos.

*Como confirmei, em vez de deduzir:* desliguei o Supabase local (750 MB),
esperei a carga cair, e rodei os mesmos arquivos de novo. Sobrou um. Rodei
esse **sozinho**: passou em 5,16 s. Depois a suíte inteira: 2449 verdes em
7,46 s, trabalhadores em 226 ms.

*A armadilha que fica:* o teste `uma foto de 4 MB vira menos de 1% dela como
foto de perfil` tem teto de **5 segundos** e gasta **5,16 s** em condições
boas. Ele passa por pouco, e fica vermelho em qualquer rodada disputada —
inclusive na CI. Está 👁, sem barreira.

**Regra:** antes de procurar a causa de uma suíte vermelha, **separe
asserção de tempo esgotado**. Se não há nenhuma asserção falhando, a
suspeita número um é a máquina, e o jeito de confirmar é rodar o arquivo
sozinho — não ler o diff procurando o que mudou. Ler o diff sempre acha algo
plausível, e aí a causa inventada entra no lugar da medida.

### "Funciona na minha máquina" com IPv6

Configurei `DIRECT_URL` com a conexão direta do Supabase. Funcionava aqui e
falhava no build da Vercel: a conexão direta só responde em **IPv6**, e o
ambiente de build é IPv4.

*Como resolvi:* `DIRECT_URL` passou a ser o pooler de sessão, e o
`.env.example` explica por quê.

**Regra:** conexão de banco para ambiente remoto é o pooler de sessão. E
diferença entre minha máquina e o build é suspeita número um quando algo só
quebra lá.

👁 **Atenção** — documentado, não impedido.

### Senha com caractere especial quebra a URL

`#`, `/`, `:` e `?` têm significado dentro de um endereço. A senha crua
cortava a URL e o Prisma respondia "scheme is not recognized", que não diz
nada sobre a causa.

*Como resolvi:* `npm run db:deploy:remoto` e `npm run conteudo:inicial` pedem
a senha com digitação oculta e codificam sozinhos.

🔒 **Barrado** no caminho das ferramentas. 👁 para SQL escrito à mão.

### `prod.env` escapou do `.gitignore` e foi para o repositório

Puxei as variáveis de produção da Vercel para um arquivo e o destino saiu
errado: em vez da pasta temporária, `prod.env` foi criado na raiz do projeto.
Um `git add -A` depois, ele entrou no commit do PR #39 e está no histórico de
`main`.

*Por que passou:* o `.gitignore` tinha `.env` e `.env.*`. Nenhum dos dois casa
`prod.env` — o padrão cobre `.env.algo`, não `algo.env`. E a proteção de push
do GitHub não barrou porque **não há segredo dentro**: a CLI da Vercel recusou
exportar os 11 valores marcados como Secret e escreveu `[SENSITIVE]` no lugar.
Sobraram as variáveis de configuração, que são as `NEXT_PUBLIC_*` — públicas
por desenho, já servidas no pacote do navegador.

Ou seja: duas barreiras existiam e as duas tinham razão de não disparar. O que
falhou foi o padrão do `.gitignore` ser mais estreito do que a regra que ele
pretende valer ("nenhum valor real no repositório").

*Como resolvi:* `git rm --cached`, `*.env` acrescentado ao `.gitignore`, e
conferido com `git check-ignore` que agora ele é barrado. **Não reescrevi o
histórico**: sem segredo dentro, reescrever `main` custaria mais do que
resolve. Se um valor sensível aparecer na conferência, a conta muda.

**Regra:** padrão de `.gitignore` tem de cobrir a regra inteira, não o nome que
a gente costuma usar. E arquivo gerado por ferramenta vai para a pasta
temporária com **caminho absoluto** — caminho relativo depende do diretório
atual, que muda sem avisar.

🔒 **Barrado** — `*.env` cobre qualquer arquivo que termine em `.env`,
conferido com `git check-ignore`.

### Chave parecida com segredo dentro do repositório

Chumbei a chave do Supabase local no arquivo da CI. O GitHub bloqueou o push —
com razão, mesmo o valor sendo público e idêntico em toda máquina.

*Como resolvi:* a CI lê as chaves do `supabase status` depois de subir.

🔒 **Barrado** — a proteção de push do GitHub recusa segredo no repositório.

### Editar migration que já rodou

Precisei de uma coluna nova e acrescentei o `ALTER TABLE` no fim da
migration que eu tinha escrito dez minutos antes. `npm run db:deploy`
respondeu **"No pending migrations to apply"** e seguiu em frente: o Prisma
controla migration por **pasta**, não por conteúdo, então um arquivo já
aplicado é ignorado para sempre.

*Por que passou:* `typecheck` ficou verde, porque ele lê o `schema.prisma`,
não o banco. O código compilava falando de uma coluna que não existia. Só
um teste de banco pegaria — e eu ainda não tinha escrito o dessa parte.

*Como resolvi:* migration nova, e conferência direta no
`information_schema` para ver a coluna existindo de verdade, em vez de
confiar no "aplicadas com sucesso".

**Regra:** migration aplicada é imutável. Precisou de mais? Pasta nova. E
depois de mexer no banco, pergunte **ao banco** se a mudança está lá — o
schema é a intenção, não o fato.

👁 **Atenção** — nada compara o schema com o banco. Um `prisma migrate diff`
na CI viraria 🔒.

### `INSERT` cru esquecendo `updated_at`

`@updatedAt` do Prisma é preenchido pelo cliente, então a coluna é `NOT NULL`
sem valor padrão. Todo SQL escrito à mão esbarra nisso.

*Como resolvi:* os scripts escrevem a coluna.

**Regra:** `INSERT` fora do Prisma escreve `updated_at`.

👁 **Atenção** — um valor padrão no banco viraria 🔒.

### Apagar a branch base fechou o PR dependente

Mergeei a F00 com `--delete-branch`. O PR da F01 apontava para aquela branch e
o GitHub **fechou** o PR em vez de reapontar.

*Como resolvi:* restaurei a branch, reabri o PR, reapontei para a `main` e só
então apaguei.

**Regra:** com PRs encadeados, reapontar a base antes de apagar a branch.

👁 **Atenção**.

### Deixar o ambiente mexer no repositório

`vercel env pull` acrescentou `.env*` ao fim do `.gitignore`, o que anularia a
exceção do `.env.example`.

*Como resolvi:* reverti a linha antes de commitar.

**Regra:** depois de rodar ferramenta de terceiro, olhar `git status`.

👁 **Atenção**.

---

### O `<head>` é do React, e mexer nele por fora quebra o roteador

O tema escuro precisava acertar a cor da barra do navegador. Escrevi o óbvio:
`aplicarTema` removia os `<meta name="theme-color">` que o Next emite com
`media` e criava um sem.

**Sete jornadas reprovaram, e nenhuma delas falava de `<meta>`.** Falavam disto:

```
Error: locator.click: Test timeout of 90000ms exceeded.
  - waiting for getByRole('button', { name: 'Próximo card' })
```

E o retrato da tela, no momento do estouro, mostrava o formulário de cadastro
com **"Esse @ já está em uso"** — numa base recém-semeada, com um `@` sorteado.

*O que estava acontecendo:* os `<meta>` do `<head>` são nós **do React**. Ele
os renderiza e os reconcilia a cada navegação. Removidos por fora, a árvore
dele passa a discordar do DOM, e a **próxima navegação do cliente falha** — o
roteador para. Então: a conta era criada, o redirecionamento para
`/boas-vindas` chegava (o `waitForURL` passava), e dali a pessoa voltava para a
entrada. O `@` "em uso" era o que a própria jornada tinha acabado de criar.

**Nenhum erro no console.** Em lugar nenhum.

*Por que passou pela conferência:* eu medi o tema com onze jornadas próprias e
elas passaram todas — nenhuma delas **navega** depois de trocar o tema. A
quebra precisa de uma navegação de cliente depois da manipulação, e o tema não
tem nenhuma. Quem tinha era o cadastro, a quatro arquivos de distância.

*Como achei:* por controle, e não por leitura. A mesma jornada no `origin/main`
passava e no commit do tema reprovava — isso provou de quem era a culpa, não o
que era. Depois **desliguei só o bloco do `<meta>`** e a jornada passou. Duas
medidas, uma pergunta cada.

*Como resolvi:* quem desenha o `<meta>` é o React, dentro do `TemaProvider`. E
o `themeColor` saiu do `viewport` do Next, porque dois donos para a mesma
etiqueta é divergência com data marcada — e o navegador usa o **primeiro**
`<meta>` cujo `media` casa, então os do Next sempre ganhariam e o do tema nunca
teria efeito.

🔒 **Barrado** — as jornadas de `e2e/acabamento.spec.ts` e `e2e/autenticacao.spec.ts`
já existiam e foram as que pegaram. A regra nova é de leitura: **o `<head>` é
do React, e quem quer mexer nele renderiza.**

*A lição que vale além do caso:* eu escrevi onze jornadas para o que tinha
construído e nenhuma para o que eu podia ter **derrubado**. Mudança no
`app/layout.tsx` alcança toda rota do Hub — e por isso o `CLAUDE.md` manda
rodar tudo em mudança transversal. Rodei quatro specs, canalizei a saída por
`tail`, perdi o resumo e empurrei dizendo que estava inconclusivo. A CI achou
em 35 minutos o que eu não quis gastar 25 para achar.

*E duas regras de processo, que custaram duas rodadas inteiras:*

**Não canalize a saída de uma suíte por `tail` nem por `head`.** Perdi o
resumo de duas rodadas assim — e `head` é pior: ele fecha o cano, o `npm`
recebe `SIGPIPE` e a rodada fica pendurada. Grave num arquivo e leia o arquivo.

**E não rode suíte em segundo plano enquanto continua trabalhando.** A porta
3000 é uma só: os comandos seguintes derrubaram o servidor que a rodada estava
usando, e dos 47 testes de `comunidades.spec.ts` só 15 chegaram a rodar — com
saída `0`, porque os outros nunca começaram. Resultado que parece verde e não
é. Ou se espera a rodada, ou se deixa para a CI.

### "A formatação não aplica" — ela aplicava, e não aparecia

**10 de dezembro de 2026.** O PO: "as funções de formatação não estão
funcionando. Lista não funciona, negrito e itálico estavam ok, subtítulo e
título não funcionavam. Não aplica a formatação."

Eu não reproduzi de primeira e **disse isso a ele** em vez de escrever uma
causa: a jornada "as cinco formatações sobrevivem a publicar e reabrir"
estava verde, e as outras 52 do blog e do perfil também. Ele respondeu com a
divisão exata — **negrito e itálico sim, subtítulo e lista não** —, e foi ela
que entregou a causa, porque é a divisão entre **marca inline** e **nó de
bloco**.

Reproduzido com três jornadas descartáveis, nas duas ordens em que uma pessoa
pode clicar: as três **aplicavam**. O HTML do editor saía
`<h2>meu subtitulo</h2>` e `<ul><li><p>um item</p></li></ul>`.

*A causa:* o preflight do Tailwind traz
`h1,h2,h3,h4,h5,h6 { font-size: inherit; font-weight: inherit }` e
`ol,ul,menu { list-style: none }`. Dentro do editor — que não tem nenhuma
regra de CSS própria — o subtítulo saía com o peso de um parágrafo e a lista
saía sem marcador e sem recuo. **Negrito e itálico escapavam** porque
`<strong>` e `<em>` carregam peso e inclinação, e o preflight não os zera.

Ou seja: a formatação aplicava, era guardada, era publicada certa e voltava
certa. O que ela não fazia era **parecer** aplicada enquanto a pessoa escreve.

*Por que passou por tudo:* a jornada mede o post **publicado**, onde
`documento.tsx` desenha com classes explícitas e tudo está certo. Nenhuma
jornada media a aparência do editor. O teste `formato.test.ts` compara as três
listas — o que o editor oferece, o que o servidor aceita e o que o desenho
desenha — e as três concordavam: o defeito não era de lista, era de **CSS da
quarta superfície**, o editor, que ninguém tinha na lista.

**Barreira automática:** a jornada "a formatação se vê dentro do editor, não
só depois de publicar", em `e2e/blog.spec.ts`. Ela mede o **peso** do `<h2>` e
o `list-style-type` e o recuo do `<ul>` **dentro do `contenteditable`** — e
não a tag. Pelo peso, e não pelo tamanho: o subtítulo do Hub é `bodyStrong`,
os mesmos 16 px do parágrafo com peso 600, e medir tamanho mediria uma
diferença que o desenho nunca teve. A primeira versão da jornada media tamanho
e reprovou por isso.

**Regra:** "não aplica" nem sempre é "não aplica". Quando o relato separa o
que funciona do que não funciona, essa divisão é a medida mais barata que
existe — aqui ela apontou marca contra nó antes de qualquer código ser lido.
E editor de texto rico é uma **superfície de desenho a mais**: o que o
renderizador veste com classes, o editor não veste com nada.

### Uma classe de Tailwind que não existe não dá erro nenhum

**10 de dezembro de 2026.** O PO pediu "a caixa de texto do post precisa ser
maior, pelo menos 2,5×". Fui medir antes de mudar e achei outra coisa: a caixa
usava `min-h-postEditor`, e **o token `postEditor` nunca foi criado**. A classe
não existia no CSS gerado. Ela não resolvia para nada.

A caixa não estava pequena — ela estava **sem altura mínima**, na altura do
conteúdo, desde a F22.

*Por que passou:* Tailwind não reclama de utilitário inexistente. Ele varre o
código em busca de classes que conhece e ignora o resto, em silêncio. Então:

- o `build` passa;
- o `typecheck` passa, porque `className` é string;
- o `lint` passa;
- `design/tokens.test.ts` passa, porque ele procura valor **arbitrário**
  (`min-h-[240px]`), que é o erro oposto — escrever o número à mão;
- `npm run tokens:check` passa, porque ele compara o JSON com os gerados, e os
  dois concordavam: o token não existia em lugar nenhum;
- nenhuma jornada mede altura de caixa de texto.

Seis conferências, e o defeito é **a ausência de uma linha**. Todas elas
conferem o que está escrito; nenhuma confere o que foi escrito e não existe.

*Como foi resolvido:* o token entrou com 240 px, e o critério de aceite da
rodada passou a ser **a regra existir no CSS construído** — `grep
"min-h-postEditor" design/paginas-de-referencia/ativos/app.css` tem de achar —,
e não "a caixa parece maior".

**Barreira automática:** nenhuma, ainda. A varredura que pegaria isso é o
inverso da que existe: ler toda classe `*-<nome>` escrita no código e exigir
que `<nome>` esteja nos tokens. Fica registrado como o próximo teste a
escrever; é barato e cobre uma família inteira de defeitos invisíveis.

**Regra:** classe de token escrita à mão é uma aposta de que o token existe. A
conferência não é olhar a tela — é procurar a regra no CSS gerado.

---

### Um irmão do componente, com o estilo de ninguém

**Quando:** 10 de dezembro de 2026, na barra de formatação do post.

A barra tem sete botões. Seis saem de um ajudante com dois estados escritos
num lugar só — aceso é fundo cheio, apagado é sem fundo nenhum. O sétimo, o
de Link, é um componente à parte, porque ele abre um `prompt` antes de
aplicar. Ele nasceu com os próprios estilos: `bg-surfacePage` no estado
**apagado**.

O resultado é que ele parecia pressionado o tempo todo, sozinho entre seis
irmãos sem fundo — e o que ele dizia, para quem olhasse, é que havia um link
onde não havia nenhum.

**Por que passou:** `typecheck`, `lint`, a varredura de valores arbitrários e
a de tokens olham se o que está escrito é legítimo, e `bg-surfacePage` é um
token. Nenhuma delas compara um botão com os irmãos dele. A jornada que
existia media o `aria-pressed`, que estava **certo** — era só a cor que
mentia.

**Como foi resolvido:** os dois estados subiram para constantes do módulo, e o
botão de Link passou a usar as mesmas. Jornada nova: com o cursor numa caixa
vazia, o `background-color` computado dos sete tem de ser transparente.
`toBeVisible` passa com o defeito em pé; a cor, não.

**Barreira automática:** sim — "sem formatação aplicada, nenhum botão da barra
parece aceso", em `e2e/blog.spec.ts`.

**A lição:** quando um componente nasce irmão de outro por causa de um
comportamento diferente, ele herda o comportamento novo e **perde o estilo
compartilhado em silêncio**. O estilo que dois componentes dividem tem de
morar fora dos dois.

### Avisar de dentro de um `setState` não avisa

**Quando:** 10 de dezembro de 2026, ao deixar o editor de post aceitar
várias fotos de uma vez.

A conta de quantas fotos cabem precisa da lista atual, então ela foi parar
dentro do atualizador de `setArquivos` — e o aviso "duas ficaram de fora"
junto com ela, num `setProblemaDasFotos` ali no meio.

**A função passada a um `setState` tem de ser pura**, e o React pode
chamá-la mais de uma vez. O aviso simplesmente não aparecia: as fotos
entravam certas, o teto era respeitado, e a frase que explicava o que
faltava nunca chegava à tela.

**Por que passou:** `typecheck`, `lint` e o build não têm o que dizer sobre
isso — é código válido. Os testes de unidade não montam o componente. A
única coisa que viu foi a jornada, porque ela afirma o **texto do aviso**, e
não só a contagem de miniaturas.

**Como foi resolvido:** a conta usa a lista do escopo (`arquivos.length`), o
aviso sai antes, e o atualizador voltou a ser uma linha pura.

**Barreira automática:** sim — a jornada "dá para escolher várias fotos de
uma vez, até 10" afirma a frase.

**E uma segunda, no mesmo teste:** `getByRole("alert")` solto casou **dois**
elementos, porque o Next mantém um `role="alert"` próprio para anunciar
mudança de rota. Asserção de aviso vai sempre **escopada** ao diálogo ou à
seção que a produz.

**A lição:** efeito colateral dentro de um atualizador de estado não falha —
ele some. É a mesma família de `min-h-postEditor`: código que parece certo,
não quebra nada, e não faz o que diz.

## 5. Limites de camada

### A CSP bloqueou o Realtime, e o sintoma foi "a mensagem não chega"

A conversa da Cabine assinava o Supabase e **nada acontecia**. A assinatura
não dava erro; a mensagem simplesmente não aparecia do outro lado.

A causa estava a três camadas de distância: a Content Security Policy
liberava `wss://*.supabase.co`, e o Supabase local é `ws://127.0.0.1:54321`.
O navegador recusava a conexão, e o que sobrava era um canal com estado
`CHANNEL_ERROR: transport failure` — dentro do console, que ninguém olha.

*Por que passou:* lint, tipos, build, 493 testes de unidade e 258 de banco,
todos verdes. O RLS estava certo, a publicação estava certa, o código do
cliente estava certo. **Nada no servidor sabe que o navegador recusou uma
conexão.** Só a jornada que mede o tempo real pega isso, e só se ela existir
antes.

*Como resolvi:* a CSP passou a derivar as origens do
`NEXT_PUBLIC_SUPABASE_URL` configurado, `https` e `wss` da mesma origem. De
quebra ficou mais estreita em produção: antes liberava **qualquer** projeto
Supabase, agora só o nosso.

Depois disso o canal conectava e o evento ainda não chegava: o serviço de
Realtime monta a replicação ao subir e **não revê a publicação sozinho**. A
tabela tinha entrado nela depois. Reiniciar o container resolveu aqui — e a
CI reprovou pelo mesmo motivo, porque lá o Supabase sobe antes das
migrations. O reinício entrou no preparo das jornadas
(`e2e/global-setup.ts`), que vale para a CI e para quem roda na máquina — e
não num passo do workflow, que é o mesmo caso com um lugar a mais para
esquecer.

**Em produção isto importa na primeira vez.** O projeto Supabase já está de
pé quando a migration roda; se a Cabine não entregar mensagem depois do
deploy, é este o motivo, e a saída é reiniciar o Realtime no painel ou
habilitar a tabela ali.

**Regra:** quando o navegador fala direto com outro serviço, a CSP é parte
do caminho e precisa ser conferida junto. E recusa de CSP é silenciosa para
o servidor: o teste que a pega é o que exercita o caminho inteiro, no
navegador.

🔒 **Barrado** — a jornada "a mensagem chega na outra aba sem recarregar"
reprova sem a assinatura. Conferido nos dois sentidos.

### Consertar instabilidade criando instabilidade

Para a CI enxergar a publicação nova, pus um reinício do Realtime no preparo
das jornadas. Resolveu um problema e criou outro: **reiniciar a cada
execução** deixou a jornada passando ou reprovando conforme a sorte, porque
a replicação leva alguns segundos para subir depois que o container se diz
saudável.

*Por que passou:* as três execuções seguidas que eu usei como prova
aconteceram **antes** de eu acrescentar o reinício. Confirmei a correção
contra um estado que a própria correção mudou.

*Como resolvi:* reiniciar **só quando precisa**, e esperar a condição certa
— o slot de replicação existir e estar ativo, que dá para perguntar ao
banco — em vez do "healthy" do container, que vem antes.

**Regra:** quando a correção mexe no ambiente, a prova tem de ser refeita
**depois** dela. E "o serviço está de pé" quase nunca é a mesma coisa que
"o serviço está pronto": procure a condição observável que importa.

🔒 **Barrado** — o preparo espera o slot, e a jornada foi conferida três
vezes seguidas depois da mudança.

### A fresta entre abrir a tela e assinar o canal

A jornada do tempo real passava e reprovava sem padrão. A causa não era o
teste: entre a tela abrir e o canal conectar existe uma fresta — ler a
sessão do cookie e subir o WebSocket leva tempo — e **mensagem enviada
nessa fresta não é reenviada**. O Realtime entrega o que acontece depois da
assinatura; o que passou sumia até alguém recarregar a página.

*Por que passou:* na máquina, abrir e mandar leva mais tempo do que assinar,
então quase sempre funciona. É o tipo de defeito que aparece como "teste
instável" e tenta ser resolvido afrouxando o tempo de espera — o que teria
escondido um buraco real para quem usa.

*Como resolvi:* ao chegar em `SUBSCRIBED`, a tela busca de novo o que o
servidor tem. Fecha a fresta, e de quebra traz a imagem assinada e o autor
resolvido, que o evento cru não carrega.

**Regra:** teste que oscila é hipótese de defeito, não de teste. Antes de
mexer no tempo de espera, perguntar o que acontece com quem usa quando a
máquina está mais lenta que a do teste.

🔒 **Barrado** — a jornada roda em duas abas e foi conferida três vezes
seguidas; sem a busca ao assinar, ela volta a oscilar.

### Gravar cookie durante a renderização

A tela de convite precisava guardar qual tópico trouxe a pessoa, e eu chamei
`guardarConvite()` dentro da página. O App Router não permite: cookie se
grava em Server Action, Route Handler ou proxy — nunca ao renderizar.

O sintoma não ajudou. A página devolveu **"This page couldn't load. A server
error occurred"**, sem dizer o que, enquanto a página da comunidade, que não
grava nada, funcionava ao lado. Por um momento pareceu problema do layout
novo.

*Como resolvi:* quem grava é o proxy, que roda antes de renderizar e já está
decidindo sobre sessão. De quebra o cookie passou a guardar o **caminho** em
vez do id, e o fim do onboarding devolve a pessoa ao endereço exato que ela
abriu.

**Regra:** escrita de cookie é efeito, e efeito não acontece em renderização.
Quando a mesma página funciona num caso e quebra no outro, comece pela
diferença entre os dois caminhos, não pela mudança mais recente.

🔒 **Barrado** — a jornada do convite abre o link sem conta; sem o cookie no
proxy, ela reprova no retorno ao tópico.

### Componente de cliente puxando o banco

Uma constante compartilhada entre a tela e `lib/data/` foi parar num reexport.
O componente de cliente importou, e isso arrastou o Prisma e o `pg` para o
pacote do navegador. O erro foi `Can't resolve 'dns'`, que não diz nada.

*Como resolvi:* a constante foi para `features/<nome>/shared.ts`, e
`lib/data/` importa de lá.

**Regra:** valor compartilhado entre tela e camada de dados mora em
`features/<nome>/shared.ts`. A camada de dados importa de lá, nunca o
contrário.

🔒 **Barrado** na prática — o build quebra. 👁 na clareza: o erro é
`Can't resolve 'dns'`, que não diz nada sobre a causa.

### Constante exportada em arquivo `"use server"`

Num arquivo de Server Actions, **todo export precisa ser função assíncrona**.
Uma constante exportada apaga os exports do módulo inteiro, e o erro do Next
não menciona isso.

*Como resolvi:* constantes e tipos saíram para `shared.ts`.

**Regra:** só actions em `actions.ts`. Constante e tipo vão para `shared.ts`.

🔒 **Barrado** — o build falha. 👁 na clareza: a mensagem do Next não menciona
a causa.

### Edição que não aplicou, e eu nem olhei

Troquei texto num arquivo com um `replace` que não bateu com o conteúdo real.
Segui adiante achando que tinha mudado; quem avisou foi o compilador, dois
passos depois.

*Como resolvi:* passei a conferir com `grep` depois de cada substituição.

**Regra:** edição por substituição de texto se confirma lendo o resultado, não
se presume.

👁 **Atenção**.

---

## 6. Trabalhar gastando menos

Phelipp pediu, em 11 de outubro de 2026, que eu olhasse onde desperdiço
esforço — e que o registro ficasse aqui, junto dos erros, porque é a mesma
natureza: coisa que se repete por falta de hábito.

Estas práticas valem **a partir de agora**. Nenhuma delas corta verificação;
todas cortam repetição.

### 0. O método de entrega, pedido em 1º de novembro de 2026

Phelipp fixou como todo pedido passa a ser organizado. Vale para feature,
bug, adição e correção — qualquer coisa que ele mande.

**Todo pedido é separado em blocos.** Cada bloco tem **critério de aceite
claro**, e o plano termina com os critérios juntos, para ele aprovar. Ele
aprova os critérios, não só o plano.

**O que agrupa um bloco**, nesta ordem de peso:

1. **A mesma jornada de quem usa.** Dois ajustes que a pessoa encontra no
   mesmo caminho vão juntos, porque se verificam na mesma passada.
2. **Facilidade de implementar.** O que é barato sai primeiro e cedo, e o
   caro não fica refém do barato.
3. **Os mesmos arquivos.** Dois blocos que editam o mesmo arquivo viram um,
   senão o segundo nasce em conflito com o primeiro.
4. **Código vizinho.** Mesma camada, mesma regra, mesmo componente.

**Como o critério de aceite é escrito.** Falsificável, e com **o como
conferir ao lado**. "A capa fica bonita" não é critério. "Com o menu aberto,
o último item cabe na janela — jornada em 800 px" é.

> Esta regra nasceu de um erro desta mesma sessão, e é a razão dela. Eu
> escrevi "quatro prints, um defeito de layout na coluna da direita" como
> **causa**, em quatro lugares, e a medida depois derrubou. Se eu tivesse
> escrito aquilo como **critério** — "nenhum botão passa da borda da janela
> em 800 px" —, a frase já me obrigaria a dizer como medir, e eu teria
> medido antes de escrever. Critério de aceite é causa obrigada a se expor.

**Quando ler este arquivo.** Phelipp sugeriu a cada três rodadas, e isso
resolve o problema real: ele tem 1800 linhas e ler inteiro a cada vez é
caro. Então a divisão é esta, e ela importa:

| Onde | O quê | Quando é lido |
| --- | --- | --- |
| `CLAUDE.md` | As **regras** de método, curtas | Toda sessão, sempre |
| Este arquivo | Os **erros**, com a história de cada um | Antes de dizer que algo está pronto, e inteiro a cada três rodadas |

Regra de método que more **só** aqui não é seguida, porque não é lida. Por
isso o método acima está resumido no `CLAUDE.md` também — aqui fica a razão,
lá fica a regra.

### 1. Editar com a ferramenta que falha alto

**O maior desperdício da sessão.** Eu trocava trechos de código procurando
texto exato com um script. Quando o formatador já tinha reordenado as
classes ou juntado as linhas, a troca **não casava e não reclamava** — e eu
seguia achando que a mudança estava feita. Aconteceu pelo menos cinco vezes
na F09, F10 e F11, e duas delas só apareceram muito depois: o avatar
invisível e a linha do ciclo que o teste não achava.

Cada uma custou reler o arquivo, refazer a edição e rodar o portão de novo.

**Prática:** usar a ferramenta de edição que **recusa** quando o texto não
bate, em vez de um script que silencia. Quando for script mesmo, conferir
com um `grep` pelo que deveria estar lá — nunca confiar no silêncio.

### 2. O teste mais estreito que pode falhar

A suíte de jornadas leva de 5 a 9 minutos. Eu a rodei inteira depois de
quase toda mudança, inclusive mudanças que só podiam afetar um arquivo.

**Prática:** rodar **o arquivo de teste afetado** enquanto desenvolvo, e a
suíte inteira **uma vez**, antes do PR. A suíte completa existe para pegar o
que eu não previ — e para isso ela só precisa rodar quando acho que acabei.

### 3. Uma passada de olho por feature, não uma por correção

Abrir a tela é o que achou o véu invisível da F07, o avatar da F09 e a
duplicação da F11 — não abro mão disso. Mas eu capturava e reolhava a tela
**depois de cada ajuste**, e imagem é cara.

**Prática:** juntar os ajustes suspeitos, aplicar todos, e **então** olhar.
Uma captura por tela, por feature. Reolhar só quando a correção foi
justamente no que estava errado na imagem.

### 4. Perguntar ao banco, não construir uma sonda

Várias vezes escrevi um arquivo de teste temporário só para descobrir um
estado — e isso custa escrever, rodar, ler e apagar. Na maioria dos casos a
resposta estava a uma consulta de distância, ou num `--list` do Playwright.

**Prática:** antes de montar sonda, perguntar se uma consulta ao banco ou um
comando de listagem responde. Sonda é para comportamento de navegador, não
para "o que tem na tabela".

### 5. Conferir a branch antes de commitar

Commitei na branch errada e precisei desfazer com cherry-pick e três
merges. O comando que teria evitado custa nada.

**Prática:** `git branch --show-current` antes de qualquer commit numa pilha
de PRs.

### 6. Ler o erro inteiro antes da primeira hipótese

Em mais de um caso eu formulei uma teoria e fui testá-la, quando a mensagem
de erro já dizia a resposta — o "strict mode violation" listava os dois
elementos que casaram, e eu só li a primeira linha.

**Prática:** ler a mensagem até o fim antes de mexer em qualquer coisa. Ela
quase sempre nomeia a causa.

---

Phelipp pediu de novo em 15 de outubro, depois da rodada de acabamento: achar
mais jeito de gastar menos **para sobrar orçamento para construir**. Estas
cinco são o que aquela rodada cobrou caro.

### 7. A suíte inteira roda na CI, não aqui e lá

Rodei as jornadas completas na máquina (9 a 12 minutos) e a CI rodou as
mesmas logo depois. **Duas execuções para um sinal só**, mais a saída longa de
cada uma para ler.

**Prática:** durante o trabalho, só o arquivo de teste afetado. O portão é a
**CI** — rodar a suíte inteira localmente só quando a CI não puder decidir,
como numa jornada que dependa de serviço que ela não tem.

### 8. Conferir o ambiente antes de abrir a rodada, não no meio

O Docker estava parado e eu só descobri **depois** de implementar. Foram para
a CI duas regressões que um `test:db` local teria pego na hora: o 404 virando
200 e o nome do botão de imagem. Custou dois ciclos de CI de 9 minutos, mais
a correção, mais um terceiro ciclo.

**Prática:** `docker info` antes de começar qualquer trabalho que precise de
banco. Custa um segundo, e se estiver parado eu aviso **antes**, não depois.

**E a prática sobreviveu à troca de motor, o que é o teste dela.** Em 25 de
novembro de 2026 o Docker Desktop saiu e entrou o OrbStack — o Desktop travou
duas vezes no mesmo dia, devolvendo erro 500 em vez de responder, e segurava
**29 GB** numa máquina com 7,5 GB livres. `docker info` continua sendo o
comando certo porque ele nunca perguntou "o aplicativo está aberto": ele
pergunta **"o motor responde"**, que é a única pergunta que importa e a única
que vale com qualquer motor.

Medido na troca, e vale saber: o OrbStack **não sobe sob demanda**. Com ele
encerrado, `docker info` não responde nem depois de 30 segundos. Em troca,
encerrado ele não deixa nada rodando — que é o oposto do Desktop, cuja máquina
virtual ficava reservada ligada ou não.

### 9. Log de CI se lê filtrado

Saída de CI tem milhares de linhas e a parte que importa são duas.

**Prática:** `gh run view --log-failed | grep -E "✘|Error:"`, e
`gh run view --json jobs --jq '...conclusion=="failure"'` para saber qual
passo caiu. Nunca despejar o arquivo inteiro.

### 10. Ambiguidade se resolve no plano, não no código

A troca das marcas de nível foi pedida, planejada, orçada — e cancelada. Saiu
barato **porque ainda era texto**. Se eu tivesse implementado antes de
confirmar, teria custado o código e o desfazimento.

**Prática:** toda leitura dupla que eu perceber vira pergunta **antes** de
existir código. Pergunta no plano custa uma frase; no código, custa a feature.

### 11. Provar a correção uma vez, com o teste estreito

Reverter o conserto do GIF e ver o teste reprovar — 480 esperado, 1070
recebido — custou 20 segundos e deu certeza de que o teste guarda alguma
coisa. Vale manter, e é diferente de rodar a suíte: é **um arquivo**, duas
vezes.

**Prática:** quando escrever um teste para um defeito, rodar o arquivo com e
sem a correção. Nunca a suíte.

### 12bis. Mudou rótulo de tela? Os testes entram por ele

A F12.1 estourou o limite de 20 minutos da CI, e o relatório não disse qual
teste travou — ele nem chegou a terminar. Eram **duas** mudanças minhas de
tela, cada uma repetida em muitos arquivos de jornada:

- o grupo do onboarding deixou de se chamar "Comunidades de &lt;Universo&gt;" e
  passou a ser "Comunidades". **Dez** arquivos entravam no app por ali
- o formulário de criar comunidade perdeu o campo Universo. **Seis** arquivos
  ainda o escolhiam

Cada clique ficava esperando um elemento que não existia mais, 30 segundos
por vez. Somados, mais de vinte minutos.

**Prática:** ao mudar rótulo, `aria-label` ou campo de formulário,
`grep` o texto antigo em `e2e/` **antes** de commitar. E, quando o passo
aparecer em mais de dois arquivos, ele vira função em `apoio-tela.ts` — foi o
que aconteceu com `escolherComunidades()` e `preencherNovaComunidade()`, que
se juntaram ao `alerta()` e ao `cadastroConcluido()` pela mesma razão.

**Corolário para a CI:** quando ela estoura o tempo em vez de reprovar, ela
não consegue decidir nada — é o caso previsto na prática 7 para rodar a suíte
aqui. Rodar local **uma vez** custou menos que dois ciclos cegos de 20
minutos.

### 12. `format:check` no repositório inteiro, uma vez, antes do commit

A F12.1 reprovou na CI **só por formatação**: apagar uma função com script
deixou uma linha em branco a mais, e eu tinha rodado o Prettier só nos
arquivos que lembrei de listar. Um ciclo de CI de 9 minutos por uma linha
vazia.

**Prática:** `npm run format:check` sem argumento, uma vez, antes de commitar.
Conferir arquivo por arquivo depende de lembrar a lista — e a lista cresce a
cada edição. É a prática 1 de novo, por outro caminho: não confiar no
silêncio de um script.

### 13. A rodada dirigida durante o trabalho; a inteira uma vez

Na rodada dos reparos do protótipo v6 eu rodei **a suíte inteira de jornadas
três vezes** — 16 minutos cada — quando três arquivos tinham mudado. A
rodada dirigida nesses três levava 4.

A prática 7 já dizia "a suíte inteira roda na CI, não aqui e lá", e eu a
descumpri de um jeito que ela não cobria: não foi "aqui **e** lá", foi aqui
**três vezes**.

**Prática:** durante o trabalho, `npx playwright test <arquivos afetados>`.
A inteira **uma vez**, antes de abrir o PR, com a porta 3000 livre. A CI
roda tudo de novo, em máquina limpa, e é ela a autoridade.

### 14. Um nome de arquivo repetido apagou o trabalho de uma hora

`features/eventos/lista.tsx` e `features/enquetes/lista.tsx` têm o **mesmo
nome de arquivo**. Eu copiei os dois para uma pasta de backup pelo nome
base, num laço, e o segundo sobrescreveu o primeiro. Quando precisei
restaurar, o de eventos não existia mais — e eu reapliquei cinco edições à
mão, do zero.

**Prática:** backup de arquivo guarda o **caminho inteiro**, nunca o nome
base. Neste repositório `lista.tsx`, `actions.ts`, `formulario.tsx` e
`shared.ts` existem em várias features: o nome base não identifica nada.

E a prática melhor, que eu não usei: o trabalho já estava **commitado** na
branch. Reverter um arquivo é `git show <ref>:<caminho>`, que não depende de
backup nenhum.

### 15. Escrever a conclusão em quatro lugares antes de medir

O erro mais caro desta sessão, e ele tem entrada própria na seção 2 pelo
lado do método. Pelo lado do custo: eu escrevi a mesma causa no plano, no
`CLAUDE.md`, num comentário de código e nesta página — **e depois reescrevi
as quatro**, quando a medida derrubou a causa.

Mais cinco rodadas de medição de 1,5 minuto cada, que eu poderia ter feito
em **uma**: eu variei a largura numa rodada, o conteúdo em outra, a versão
do código em outra. Era um laço só, com as três variações dentro.

**Prática:** conclusão entra num lugar só até estar medida. E medição
exploratória se faz **com todas as variações no mesmo laço** — o custo de
uma rodada é subir o servidor, não o que ela mede.

### 16. Ler o arquivo inteiro quando eu precisava de vinte linhas

Repetido a sessão toda: abri componentes de 400 linhas para trocar uma
classe. O `grep -n` diz a linha, e `sed -n 'a,bp'` traz o pedaço.

**Prática:** localizar com `grep -n`, ler a faixa. Arquivo inteiro só quando
vou reescrevê-lo.

### 17. Renomear sem varrer os testes na mesma passada

Eu centralizei o seletor de criar tópico em `apoio-tela.ts` — a prática 12bis
funcionando. E no **mesmo PR** renomeei "Novo encontro" para "Novo evento"
sem centralizar nada, e seis jornadas de eventos reprovaram depois, numa
rodada de 16 minutos.

**Prática:** antes de renomear qualquer texto de tela, `grep` pelo texto
antigo em `e2e/` **na mesma passada da renomeação**. O rename e a varredura
são uma tarefa, não duas.

---

### Descontar no código o que o gatilho do banco já desconta

Na F16, `removerMembro` apagava a linha de `memberships` **e** mandava
`membersCount` diminuir um. O banco tem `memberships_count_sync` desde a F02,
um gatilho que já desconta na exclusão. Resultado: cada remoção tirava **duas
pessoas** da contagem da comunidade.

*Por que passou:* lint, tipos e as 535 regras passaram. A contagem não quebra
nada — ela só fica errada, descendo até zero sem ninguém reclamar. Quem pegou
foi um teste de banco escrito no mesmo dia, que lia a contagem antes e depois.

*Como resolvi:* o desconto ficou **só** onde o gatilho não enxerga. Remover
apaga a linha e deixa o gatilho trabalhar; banir mantém a linha com a data —
não é exclusão, o gatilho não dispara — e aí sim o código desconta, na mesma
transação.

**Regra:** antes de somar ou subtrair um contador, pergunte ao banco quem já
mexe nele: `pg_trigger` sobre a tabela responde em dez segundos. Contador é o
tipo de erro que não derruba nada e fica errado para sempre.

👁 **Atenção** — hoje existem dois testes, um para cada caminho. Barreira de
verdade seria a contagem viver só no gatilho.

---

### Oferecer a porta a quem está banido

Depois de banir alguém da comunidade, a página dela continuava mostrando
"Entrar em <comunidade>" para a pessoa banida. O servidor recusava, como
devia — mas o que a pessoa via era um botão que só devolvia erro.

*Por que passou:* a camada de dados estava certa e tinha teste ("banido não
entra de novo", verde). O que faltava não era a regra: era a tela saber da
regra. `paginaDaComunidade` devolvia `souMembro: false` para banido e para
quem nunca entrou — dois estados diferentes com a mesma resposta.

*Como resolvi:* `estouBanida` virou campo próprio, e no lugar da porta a tela
diz "Você não pode entrar nesta comunidade." A jornada confere os dois: a
frase aparece e a porta não.

**Regra:** quando o servidor passa a recusar alguma coisa, procure a tela que
ainda a oferece. Regra nova no banco quase sempre deixa um botão órfão.

🔒 **Barrado** — a jornada da F16 falha se a porta voltar.


### O preview do pull request alterava o banco de produção

Na rodada de acabamento, o build de produção disse "nenhuma migration
pendente" logo depois do merge. Estranho, porque a rodada trazia uma. Os
registros da Vercel explicaram: o build de **preview**, oito minutos antes
do merge, já tinha aplicado — `Applying migration 20261017120000_cabine_unica`,
às 04:51, com o merge às 04:59.

O ambiente de Preview usa a **mesma** `DATABASE_URL` da produção, e o
`vercel-build` rodava `prisma migrate deploy` sem perguntar onde estava. Na
prática: **abrir um pull request mudava o banco de produção**, antes de
qualquer revisão. E a parte destrutiva daquela migration — fechar conversas
duplicadas, cancelar convites repetidos — rodou nos dados reais no instante
em que o PR foi aberto.

*Por que passou:* o sinal era bom demais. "Nenhuma migration pendente" num
build de produção parece a frase de quem já está em dia, e eu quase a li
como confirmação de sucesso. Foi só estranhar que ela aparecesse numa
rodada **com** migration que o caminho apareceu. Nada reclamava: o preview
migrava e dava verde, e o produto funcionava.

*Como resolvi:* `scripts/migrar-no-deploy.mts` roda as migrations só quando
`VERCEL_ENV=production`, e derruba o build se elas falharem. O preço, que é
escolha consciente: o preview de um PR com migration roda contra o banco
antigo e pode quebrar nas telas novas. Preview quebrado atrapalha uma
revisão; banco de produção alterado por código não revisado é outra
categoria de problema.

**Regra:** antes de dar um comando poder sobre produção, pergunte **de
quantos lugares** ele pode ser disparado. "Roda no deploy" não é um lugar
só — a Vercel tem três ambientes e o mesmo script serve aos três.

🔒 **Barrado** — o guarda está no script, e o ambiente é lido da Vercel, não
de configuração que alguém possa esquecer. A solução definitiva é um banco
separado para o preview (branch database no Supabase), e continua pendente.


### O Playwright reaproveitou um servidor com o código velho

Rodei 36 jornadas na máquina, todas verdes, e subi. A CI reprovou em cinco
delas. O código era o mesmo; o servidor é que não era: `playwright.config.ts`
tem `reuseExistingServer: !process.env.CI`, e um `npm run start` deixado de
pé por uma execução anterior é reaproveitado **sem rebuild**. Eu estava
testando a tela de antes da minha própria mudança.

*Por que passou:* o verde é indistinguível. O relatório não diz de onde o
servidor veio, e a mudança era de marcação — nada quebra, tudo passa,
porque a tela testada ainda era a antiga.

*Como resolvi:* rodei de novo com a porta livre e as cinco reprovaram aqui
também. O hábito que fica: **antes de confiar numa rodada de jornadas,
conferir que nada está escutando a porta** (`lsof -ti:3000`), ou matar o
servidor entre rodadas. Em caso de dúvida, a CI é quem decide, porque lá o
reaproveitamento é desligado.

**Regra:** teste de interface só vale sobre o build que eu acabei de fazer.
Verde de servidor velho é a forma mais convincente de falso verde que este
projeto já produziu.

👁 **Atenção** — nada avisa. A configuração é proposital (acelera o ciclo),
e desligá-la custaria um build por execução.

---

### Esconder atrás de uma aba o que outras telas esperavam encontrar

A lista da Cabine ganhou abas, e os convites foram para dentro de uma. Cinco
jornadas que procuravam o convite logo depois de abrir `/cabines` passaram a
não achar nada — e o erro era "não encontrei o link do convite", que parece
defeito do convite, não da aba.

*Por que passou:* a mudança foi pedida e implementada como visual. Mover
uma coisa para trás de um clique **não é visual**: é um passo a mais no
caminho de quem usa, e todo teste que conhecia o caminho antigo quebra.

*Como resolvi:* as jornadas abrem a aba antes de procurar, por um ajudante
só (`abrirConvites`), para o próximo arquivo não repetir o seletor — é o
mesmo remédio do `escolherComunidades()`.

**Regra:** antes de mover um elemento para dentro de aba, acordeão ou menu,
`grep` pelo texto dele em `e2e/`. Quem o procura hoje vai precisar do clique
novo — e, se forem muitos, talvez ele não devesse se esconder.

👁 **Atenção** — o `grep` é hábito, não barreira.


### Nenhuma imagem enviada aparecia em desenvolvimento

*O que aconteceu:* ao conferir a foto de perfil nova, o hexágono aparecia
preenchido de ink, como se não houvesse foto. O `<img>` estava lá, com o
`src` certo, e `naturalWidth` era **0**.

*A causa:* a CSP dizia `img-src 'self' blob: data: https:`. Em produção o
Supabase é https e está coberto; em desenvolvimento ele é
`http://127.0.0.1:54321`, que não é `self` nem https. O navegador bloqueava
**toda** imagem vinda do depósito — foto de perfil, capa de comunidade e
imagem de resposta —, sem erro na página e sem nada no terminal.

*Por que passou por tudo:* porque ninguém mede pixel. O build passa, o lint
passa, os testes de banco passam (a imagem é guardada de verdade, só não é
desenhada), e as jornadas conferem que o `<img>` existe e que o endereço não
vazou o caminho cru — nunca que a imagem **carregou**. Estava assim desde a
F12, quando as fotos chegaram.

*Como foi resolvido:* a origem do Supabase entra no `img-src`, pela mesma
função que já a põe no `connect-src`. Em produção nada muda; em
desenvolvimento as imagens passam a aparecer.

👁 **Solto** — a barreira de verdade seria uma jornada que confere
`naturalWidth > 0` numa imagem enviada. Fica anotado como dívida: hoje o que
protege é esta página.

**A lição maior:** três camadas de teste confirmavam que a imagem estava
guardada e entregue. Nenhuma confirmava que ela aparecia. Quando o que
importa é visual, alguma coisa tem de olhar o visual — nem que seja uma
pessoa, uma vez, antes de dizer que está pronto.

### A CI estourou o tempo, e não foi por causa de teste nenhum

*O que aconteceu:* o job da CI do perfil v3 foi cancelado em 20m20s. A
primeira leitura foi "a suíte cresceu demais" — 18 jornadas novas de perfil
e 47 testes de banco no arquivo.

*A causa real:* `npx playwright install --with-deps chromium` levou **9
minutos e 47 segundos** naquela rodada, de um teto de 20. Sobraram 7
minutos para as jornadas, que precisam de mais. Todo o resto do job é
rápido: lint em 10 s, tipos em 8 s, testes de unidade em 3 s, testes de
banco em 31 s, Supabase em 1m45.

*Por que a leitura errada era tentadora:* o sintoma ("demorou demais")
apontava para a coisa que eu tinha acabado de fazer crescer. A diferença
entre as duas explicações só aparece olhando **o tempo de cada passo**, e
isso a página do Actions não mostra de cara — é `gh api
repos/OWNER/REPO/actions/jobs/<id>`.

*Como foi resolvido:* cache de `~/.cache/ms-playwright`, com a chave no
`package-lock.json`, e `install-deps` em vez do download completo quando o
cache acerta. O teto subiu para 35 minutos, como folga para o dia em que o
cache errar — não como solução.

👁 **Solto** — nada impede o passo de voltar a inchar; o que protege é
olhar o tempo por passo antes de culpar o que mudou.

**A lição:** quando um limite de tempo estoura, a pergunta não é "o que
ficou mais lento?" e sim **"qual passo levou o tempo?"**. Sem medir, a
culpa cai no que mudou por último, que quase nunca é o culpado.

### O build depende de o Google estar no ar

*O que aconteceu:* a CI de um PR de acabamento ficou vermelha com 15 erros
do Turbopack ao resolver `next/font/google`. Os testes tinham passado —
624 de unidade, 404 de banco —, e o que morreu foi o build do servidor das
jornadas. Reexecutar o mesmo commit, sem tocar em nada, passou.

*A causa:* `design/fonts.ts` usa `next/font/google`. Em runtime isso é
bom: a fonte é servida do nosso domínio, sem requisição ao Google, o que
ajuda a privacidade e a CSP. Mas **o build baixa a fonte**, e o runner
precisa alcançar o Google para compilar. Quando não alcança, o erro que
aparece não fala de rede — fala de "import map" e de "queries have exactly
one entry", que parece defeito do código.

*Por que custou tempo:* o sintoma aponta para o lugar errado. A mensagem
não diz "não consegui baixar a fonte"; diz algo que soa como erro de
configuração do Next, e o reflexo é procurar no que mudou por último.

*Como foi resolvido:* nada — reexecutar bastou. O conserto de verdade é
guardar os arquivos da fonte no repositório e usar `next/font/local`, que
tira a chamada externa do caminho do build. Está em `docs/pendencias.md`.

👁 **Solto** — enquanto a fonte vier do Google no build, qualquer PR pode
ficar vermelho por um motivo que não está no repositório.

**A lição:** build que busca coisa na internet não é reprodutível, por mais
que pareça. Vale a pena saber **quais** dependências externas o build tem,
porque um dia uma delas cai no meio de uma revisão.

**Voltou em 31 de outubro, e desta vez cobrou.** Duas rodadas locais de
quinze minutos e a CI de um pull request morreram com
`next/font/google queries have exactly one entry` — um erro que fala de
"import map" e não diz uma palavra sobre rede. Entre as duas falhas locais
o build passou, o que me fez concluir errado que era oscilação; a CI
falhando logo depois desfez a dúvida.

🔒 **Com barreira, agora** — a fonte mora em `design/fontes/` e o carregador
é `next/font/local`. `design/fontes.test.ts` reprova se alguém importar
`next/font/google` de novo, e confere que o arquivo baixado é mesmo um
woff2 (assinatura `wOF2`), porque um HTML de erro salvo com o nome certo
passaria pelo nome e morreria no navegador.

**A lição que faltava:** dependência externa no caminho do build não é
risco teórico que se anota e adia. Ela não avisa quando vai cobrar, e
cobra no pior momento — aqui, no meio de uma entrega pronta.

### Desenhei a marca em vez de pedir o arquivo

*O que aconteceu:* a chave `{` do Hub tinha aparecido torta três vezes
porque era a **letra** da fonte, e a posição de uma letra vem das métricas
que cada sistema lê do arquivo. O conserto que eu propus e o PO aprovou foi
desenhá-la em SVG. Desenhei, apertei o teste de centro de 1 px para 0,25 px,
e entreguei. Na primeira vez que o PO olhou, ele mandou os arquivos de logo:
`hub-logo.svg`, `hub-icone-comunidade.svg` e o logo horizontal. O desenho
não era a marca — era uma imitação dela, com o traço no peso errado e os
braços no comprimento errado.

*A causa:* eu tratei "a letra está torta" como um problema de posição, e
resolvi a posição. O que estava em jogo era **qual desenho é a marca**, e
isso não é uma decisão de engenharia — é um arquivo que existia e que eu
não pedi.

*Por que passou pelas verificações:* o teste media o **centro**, não o
desenho. Um `{` imitado, centrado ao quarto de pixel, passa igual ao
verdadeiro. Nenhuma verificação automática sabe qual é a marca do Hub.

*Como foi resolvido:* os quatro arquivos entraram em
`docs/design-system/logo/`, e `design/icons/marks.tsx` passou a carregar o
contorno real da Bricolage em peso 800, com a posição que o arquivo dá. O
teste agora mede a **tinta** contra os números do arquivo — centro em 504,49
de 1024, altura de 634,88 —, então trocar o traçado por outro reprova.

🔒 **Com barreira** — o teste compara o desenho com o arquivo, não com o
meio do quadrado.

**A lição:** quando a correção é "como isso fica", pergunte se existe um
arquivo antes de desenhar. Teste de geometria confirma que o desenho está
no lugar; nenhum teste confirma que é o desenho certo.

### A logo quebrou porque `transform` de SVG é CSS

*O que aconteceu:* a animação da marca pedia que a chave crescesse "a
partir do centro", e para isso a classe levava `transform-box: fill-box` e
`transform-origin: center`. Eu pus a classe no próprio `<path>`. O traçado
que veio do arquivo de logo já tem um `transform` — `translate(...)
scale(...)` — e **atributo `transform` de SVG é a propriedade CSS
`transform`**: reancorar a origem reancorou o posicionamento inteiro. A
chave virou um risquinho miúdo num canto do quadrado amarelo. A logo foi
para produção assim.

*A causa:* reproduzi a animação do protótipo sem reproduzir a estrutura
dele. O `hub-logo-animado.html` do PO envolve o traçado num `<g>` e anima o
grupo, justamente por isso — eu li as curvas e os tempos, e passei pela
linha que importava.

*Por que passou pelas verificações:* três testes olhavam perto e nenhum
viu. O de centro media a marca da **tela de abertura**, que não carrega a
classe da animação. O de tamanho media o **quadrado**, que continuava com
40 px. O de animação conferia o **nome** da animação, que estava certo.
Nenhum media a tinta no lugar onde o risco estava. Eu também olhei
capturas de tela, mas as que tirei da marca isolada — e ali estava correta.

*Como foi resolvido:* a animação mora num `<g>` em volta do traçado, e o
teste da barra passa a medir a tinta **dentro da marca que tem a classe**:
altura de 62% do quadrado e centro a -0,733% dele.

🔒 **Com barreira** — o teste mede a tinta onde o risco está, não onde é
cômodo medir.

**A lição:** quando copio um comportamento de um protótipo, a estrutura faz
parte do comportamento. E teste de desenho tem que medir **a instância que
o usuário vê**, não uma parecida: a diferença entre as duas é exatamente
onde o defeito se esconde.

### Três defeitos num formulário, todos sem sintoma

*O que aconteceu:* a capa da comunidade passou a ser enviada e ajustada na
própria tela. Três coisas quebraram no caminho, e **nenhuma das três deu
erro**: a tela parecia funcionar e o banco guardava a coisa errada, ou nada.

1. **O campo de arquivo saía da árvore.** Escolher uma imagem abria o
   ajuste, que era outro caminho de desenho, e o `<input type="file">`
   morava dentro do caminho anterior. O React o removia, o arquivo ia
   junto, e a comunidade nascia sem capa.
2. **Depois, ele voltava — mas vazio.** Pondo o campo nos dois caminhos, o
   React ainda via duas árvores diferentes e **recriava** o elemento. Campo
   de arquivo recriado perde o arquivo escolhido. A correção foi pô-lo
   **fora dos dois**, numa posição estável.
3. **Os três números do enquadramento sumiam no clique do OK.** O OK fecha
   o ajuste e envia o formulário, nessa ordem; o React processa o
   fechamento primeiro, os campos escondidos saem da árvore, e o servidor
   recebia o envio sem eles. `Number(null)` vira 0, `dentroDoLimite`
   devolve o neutro, e a capa voltava para o centro — exatamente como se a
   pessoa não tivesse mexido em nada.

E uma quarta, de outra natureza: **o quadro de ajuste engolia o clique nos
próprios controles.** Ele chama `setPointerCapture` no `pointerdown` para o
arrasto não escapar quando o mouse sai da imagem; com os controles **dentro**
do quadro, o ponteiro era capturado antes de o clique chegar ao botão. O OK
não fazia nada. Nenhum erro, nenhum log.

*Por que passou pelas verificações:* tipos, lint e 628 testes de unidade
passaram em todas as quatro. São defeitos de **montagem do formulário** e
de **eventos do navegador** — não existe tipo que os descreva, e teste de
unidade de componente não envia formulário nem captura ponteiro. Quem pegou
as quatro foi a jornada, e só porque ela conferia **o que o banco guardou**,
não o que a tela mostrava.

*Como foi resolvido:* o campo de arquivo e os três números moram fora dos
caminhos de desenho, numa posição fixa da árvore; o quadro ignora o
`pointerdown` que começa num `[data-controles]`.

🔒 **Com barreira** — a jornada "escolher, arrastar, aproximar e dar OK"
confere `cover_url`, `cover_width = 600` e `cover_zoom > 1` no banco. Cada
um dos quatro defeitos reprova pelo menos uma dessas três colunas.

**A lição:** formulário que muda de cara enquanto é preenchido é um campo
minado, e a mina é sempre a mesma — **o que sai da árvore não é enviado**.
Campo que carrega dado fica fora do que troca. E teste de tela que olha a
tela não serve: ele confirma o que você acabou de desenhar. O que prova é
o que ficou no banco.

### Uma função exportada de arquivo de cliente, chamada no servidor

*O que aconteceu:* as abas da comunidade nasceram em
`features/comunidades/abas.tsx`, que começa com `"use client"`. Junto com o
componente, exportei `abaDaComunidade()`, a função de duas linhas que lê a
aba da URL — e a chamei na página, que é Server Component.

A página inteira passou a responder **"This page couldn't load. A server
error occurred"**. Cinco jornadas novas reprovaram de uma vez, todas na
primeira asserção, nenhuma dizendo nada sobre a causa.

*Por que passou:* `npm run typecheck` verde, `npm run lint` verde. Para o
TypeScript é uma função exportada de um módulo, importada por outro — não
existe tipo que diga "isto só existe no navegador". A fronteira entre
cliente e servidor **não é do sistema de tipos**: ela só existe em tempo de
execução, e o Next só reclama quando a função é chamada de verdade.

*Como foi resolvido:* a função foi para `features/comunidades/shared.ts`,
sem `"use client"`, que é exatamente o que o CLAUDE.md já mandava fazer com
o que a tela e o servidor compartilham. O componente importa o tipo de lá.

👁 **Protegido só pela página** — e é protegido de verdade: qualquer rota que
chame a função pelo servidor devolve 500, e a jornada que abre a comunidade
reprova na hora. O que falta é um aviso **antes** de rodar.

**A lição:** o `"use client"` contamina o arquivo inteiro, não só o
componente. Uma função utilitária pendurada num arquivo de cliente é uma
bomba-relógio que nenhuma ferramenta estática vê — e o sintoma é a tela
inteira morrer, longe da causa. Utilitário compartilhado nasce em
`shared.ts`; se está num arquivo com `"use client"`, ele é do navegador e
de mais ninguém.

### O `next dev` não enxerga rota paralela criada com ele de pé

*O que aconteceu:* criei o encaixe `@topico` e a rota interceptada
`(.)[topico]` com o servidor de desenvolvimento rodando. Abrir um tópico
pela lista passou a devolver **404**: endereço certo, servidor respondendo
200, e a tela em branco com o 404 do Next por cima.

Perdi três rodadas de depuração procurando no código. A causa era o
servidor: o `app-paths-manifest.json` não tinha a rota interceptada. Matar
o processo, apagar `.next` e subir de novo resolveu, sem mudar uma linha.

Aconteceu **três vezes** na mesma tarde, porque a cada ajuste de rota eu
confiava no recarregamento automático de novo.

*Por que passou:* não passou por conferência nenhuma — nenhuma ferramenta
olha o manifesto. O sinal é um 404 que não distingue "esta rota não existe"
de "esta rota ainda não foi compilada".

👁 **Protegido só pela página.**

**A lição:** mexeu em pasta de rota — `@encaixe`, `(.)interceptada`,
`default.tsx`, `layout.tsx` —, reinicie o `next dev` e apague o `.next`
antes de acreditar no que a tela mostra. Recarregamento automático é para
conteúdo de arquivo, não para a árvore de rotas.

### A rota interceptada engoliu as rotas irmãs

*O que aconteceu:* o painel do tópico nasceu como rota interceptada
(`@topico/(.)[topico]`), para o endereço virar `/c/<comunidade>/<topico>` e
a lista continuar visível atrás. Funcionou — e **quebrou "Criar tópico"**.

`(.)[topico]` é um segmento dinâmico: ela casa *qualquer* coisa abaixo de
`/c/<comunidade>/`, inclusive `novo` e `moderar`. Quando a interceptação
casa, o Next mantém o conteúdo anterior atrás do painel — essa é a graça
dela. Então clicar em "Criar tópico" dava o endereço `/c/<slug>/novo` com a
**comunidade** desenhada. A tela de criar simplesmente não abria mais.

Tentei devolver `null` do painel para os endereços reservados. Não adianta:
a interceptação já casou antes de o componente rodar, e quem fica para trás
é o `children`. Também não dá para excluir rotas no nível do sistema de
arquivos.

Outras duas armadilhas da mesma empreitada, no caminho:

- **Empurrar o endereço não desfazia a interceptação.** O X do painel
  chamava `router.push("/c/<comunidade>")` e o clique não fazia nada — nem
  erro, nem mudança de endereço. O encaixe paralelo guarda o último estado
  dele, o Next calculava a mesma árvore e a navegação virava um nada.
- **`waitForURL` não serve para navegação de cliente.** Ele espera um
  evento de `load` que não acontece, e o teste reprova por tempo esgotado —
  um sintoma que parece lentidão, não "o botão é um enfeite". O que mede é
  `expect.poll` sobre `location.pathname`.

*Por que passou:* nenhuma delas tem sintoma honesto. 404 sem causa, clique
que não faz nada, teste que estoura o tempo. E o `next dev` ainda mentia
por cima (entrada anterior).

*Como foi resolvido:* o PO escolheu trocar o endereço do painel. Ele virou
`?t=<endereço>` na própria página da comunidade — sem encaixe paralelo, sem
`default.tsx`, sem interceptação e sem jogo com o histórico.
`/c/<comunidade>/<topico>` continua existindo inteiro, com o 404 dele.

🔒 **Com barreira** — a jornada "a comunidade tem o caminho para criar
tópico" reprova se as rotas irmãs forem engolidas de novo, e cinco jornadas
cobrem abrir, fechar, pular e contribuir pelo painel.

**A lição:** rota interceptada com segmento dinâmico captura os irmãos
dela, e o preço aparece longe — numa tela que nada tem a ver com o painel.
Antes de escolher interceptação, conte quantos irmãos o segmento tem. Aqui
eram dois, e um parâmetro de busca resolvia o mesmo problema sem nenhuma
das quatro armadilhas.

### O gatilho que trocaria o endereço de toda comunidade renomeada

*O que aconteceu:* a janela de moderar trouxe a primeira tela do Hub que
**renomeia** uma comunidade. O primeiro teste de banco dela falhou com
"Comunidade não encontrado" ao reler a comunidade pelo endereço de antes.

O gatilho `communities_slug` roda `BEFORE INSERT OR UPDATE OF name` e
recalcula o slug. Renomear "Animação" para "Animação Brasileira" mudava
`/c/animacao` para `/c/animacao-brasileira` — e **todo link já
compartilhado parava de abrir**, incluindo os convites da F14, que são o
mecanismo de crescimento do produto.

*Por que passou:* o gatilho está no banco desde a F07, correto e inofensivo
por três semanas, porque **nada no produto renomeava uma comunidade**. O
nome era escrito na criação e ficava. Nenhum teste cobria o caminho porque
o caminho não existia; nenhuma revisão o pegaria, porque o código do
gatilho está certo para o que ele foi escrito.

O Hub já era explícito sobre isso em outro lugar — "endereço que já existiu
nunca volta a ser livre", no CLAUDE.md, sobre o `@u`. A regra existia; o
gatilho não a conhecia.

*Como foi resolvido:* o gatilho só calcula o endereço quando ele **não
existe**. A condição era "o nome não mudou"; passou a ser "o slug está
vazio". Zerar o slug continua forçando o recálculo, que é a saída de
emergência que o preenchimento das comunidades antigas usou.

🔒 **Com barreira** — teste de banco ("o endereço não muda junto com o
nome") e jornada ("renomear a comunidade não muda o endereço dela"), que
renomeia pela tela e volta pelo endereço antigo.

**A lição:** abrir uma tela nova ativa caminhos de banco que nunca
rodaram. Antes de escrever a primeira tela que faz algo pela primeira vez
— renomear, apagar, transferir —, leia os gatilhos da tabela e pergunte o
que eles fazem nesse caminho. Um gatilho que nunca disparou não tem
histórico de acerto: tem só ausência de erro.

### Renomear criou um seletor ambíguo, e o verde local era temporização

*O que aconteceu:* a troca de termo da rodada de acabamento renomeou o
campo de "Sua resposta" para "Sua contribuição", e o menu de cada
contribuição para "Opções da sua contribuição".

`getByLabel` casa **por trecho**. Depois que uma contribuição é publicada,
`getByLabel("Sua contribuição")` passa a achar dois elementos: o campo e o
botão do menu do cartão recém-criado. "Opções da sua contribuição" contém
"Sua contribuição".

*Por que passou:* a suíte inteira ficou **verde aqui, duas vezes**, e
reprovou na CI. A asserção corria antes de o cartão aparecer na tela;
nesta máquina ele ainda não existia, na CI já estava lá. Não é um teste
mal escrito que às vezes falha: é um seletor ambíguo que **sempre** estava
errado e só às vezes encontrava o segundo elemento.

Com o nome antigo a ambiguidade não existia — "Opções da sua resposta" e
"Sua resposta"... também casariam. Ela existia desde sempre e nunca tinha
sido exercitada no momento certo.

*Como foi resolvido:* `{ exact: true }` no ajudante `campoDeContribuicao`,
que já era o único caminho dos testes até o campo. A centralização feita
na rodada anterior transformou o conserto em uma linha.

🔒 **Com barreira** — o ajudante é exato, e qualquer teste que precise do
campo passa por ele.

**A lição:** `getByLabel` e `getByRole({ name })` casam por trecho, e
rótulo que é prefixo de outro rótulo é uma bomba de relógio. Quando um
nome novo contiver outro, use `exact`. E verde local que depende de o
elemento **ainda não ter aparecido** não é verde: é uma corrida que você
venceu dessa vez.

### Escrevi a causa no Faustão antes de medi-la, e ela estava errada

*O que aconteceu:* o PO mandou dez prints da tela da comunidade. Quatro
pareciam o mesmo defeito — "Criar ev…", "+ Conv…", "Convidar para mode…",
"Criar tópico" na borda direita. Lendo o código, achei a causa:
`features/comunidades/resumo.tsx` tinha

```
min-[1100px]:max-w-contextPanel flex w-full shrink-0 flex-col
```

e `w-full` com `shrink-0` num item de flex é um pedido contraditório — "me
dê tudo e não me tire nada". Abaixo de 1100 px nenhum teto segurava a
coluna. A história fechava: a página ficaria mais larga que a janela e todo
botão da borda sairia do campo de visão.

Escrevi isso no plano, no `CLAUDE.md`, num comentário do código e **nesta
página**. Depois escrevi a barreira — uma jornada que mede
`scrollWidth` contra `innerWidth` nas quatro abas — e, para conferir que ela
morde, reintroduzi a classe de propósito.

**Ela passou verde.** Com o defeito de volta.

Então medi. Uma jornada temporária, com conteúdo de verdade — comunidade de
nome comprido, tópico, evento de título longo, segundo membro de nome longo
—, varrendo **todo** elemento de `main` em onze larguras, de 1400 a 480 px,
e procurando duas coisas: o que passa da borda da janela e o que está
recortado por `overflow`. No código da rodada e no do `origin/main`, antes
dos meus consertos.

Resultado: **sobra zero em todas**. Nada passava da borda, nada era
recortado além do campo de arquivo oculto e de um texto de leitor de tela.
A causa que eu havia escrito não existe.

*Por que passou:* porque ninguém confere o Faustão. Teste, build e lint
reclamam; uma explicação não. Eu li o código, achei uma contradição real
(`w-full` com `shrink-0` é ruim, e o breakpoint proibido também era), e
**tratei "achei algo errado perto" como "achei a causa"**. As duas coisas se
parecem muito e a diferença só aparece na medida.

E o pior: a barreira passar verde era a informação, e eu quase a chamei de
"barreira verificada". Só não chamei porque reintroduzi o defeito antes de
dizer.

*Como foi resolvido:* a classe contraditória e o breakpoint saíram — eram
errados por conta própria, independentes do print. O resto dos consertos
(botão na `acao` do `SectionTitle`, ações da linha de membro em grupo que
não encolhe, cartão de evento refeito) ficou, porque põem a tela na forma do
protótipo, que é o que o PO pediu. **Mas nenhum deles é "o conserto de um
estouro medido", e esta página não vai dizer que é.**

👁 **Sem barreira para o print original**, porque não sei o que ele mostra.
As duas barreiras que ficaram valem pelo que provam:

- `design/components/components.test.tsx`, "texto de gente nunca fura o
  cartão" — desenha cada componente com uma palavra de 220 caracteres e
  exige `wrap-anywhere` ou `truncate` numa tag que envolva o texto. **Esta
  morde**: conferi tirando a classe.
- `e2e/comunidades.spec.ts`, "nada sai pela borda direita" — percorre as
  quatro abas em 1280 px e 800 px. É vigilância, não regressão: ela nunca
  viu o defeito vermelho, e o comentário dela diz isso.

**A lição, e é dupla.**

A primeira: **barreira que você não viu reprovar não é barreira.** O passo
"reintroduza o defeito e veja vermelho" não é zelo — foi ele que desmontou
um diagnóstico que já estava escrito em quatro lugares. Sem ele, eu teria
entregado a correção errada com a explicação errada e a página de erros
contaminada.

A segunda, maior: **o Faustão só vale se o que está nele foi medido.** Esta
página existe para não repetir erro; uma causa inventada aqui faz o próximo
erro parecer conhecido. Causa entra depois da medida, nunca antes — e
quando não houver medida, entra escrito "não sei", como está aqui.

Isso acrescenta um quinto hábito à seção 8: **explicar em vez de medir.** É
o mais sedutório dos cinco, porque uma boa explicação dá a mesma sensação de
um teste verde e não custa nada.

### Rótulo de tela mudou de novo, e eram onze jornadas

*O que aconteceu:* "Nome" virou "Título" e "Descrição" virou "Abertura" no
formulário de criar tópico, e onze jornadas em oito arquivos entravam pelos
rótulos antigos.

*Por que passou:* não passou — foi previsto. É a terceira vez
(`escolherComunidades`, `campoDeContribuicao`, e agora esta), e o Faustão já
registrava o padrão em "Mudou rótulo de tela? Os testes entram por ele".

*Como foi resolvido:* `criarTopico()` em `e2e/apoio-tela.ts`, e os onze
passam por lá.

🔒 **Com barreira** — pelo mesmo mecanismo das outras duas: um caminho só.

**A lição:** esta entrada existe para registrar que a lição **funcionou**.
A primeira vez custou uma tarde; esta custou dez minutos, porque o remédio
já estava escrito aqui.

### Tecla é evento único: clique se reespera, tecla não

*O que aconteceu:* a jornada do atalho `/` passou **sozinha** e reprovou na
suíte inteira. O teste apertava a tecla e depois esperava o campo ganhar
foco, com `toBeFocused`, que repete por cinco segundos.

*Por que passou:* porque a diferença entre clique e tecla não é óbvia.

Um clique que chega cedo **se reespera**: `locator.click()` aguarda o
elemento existir e estar clicável. Uma tecla não tem elemento — ela é
disparada no documento, uma vez. O atalho mora num `useEffect`, que só
existe depois de a página hidratar; apertada antes disso, a tecla
**simplesmente não aconteceu**, e os cinco segundos de `toBeFocused`
ficaram olhando um campo que nunca receberia foco.

Sozinho o teste passava porque a máquina estava livre e a hidratação chegava
antes. Na suíte, com 240 jornadas em série, não.

*Como foi resolvido:* a tecla foi para **dentro** do laço de espera —
`expect.poll` que aperta e confere, em vez de apertar e depois conferir.
Repetir é seguro porque o próprio atalho se cala quando o foco já está num
campo.

🔒 **Com barreira** — o teste é o próprio guarda, e agora pelo lado certo.

**A lição:** quando o teste depende de algo que **só existe depois da
hidratação** — atalho de teclado, listener de `window`, arrastar —, a ação
vai dentro da espera. A asserção repetida não recupera uma ação que não
aconteceu. Vale para tecla, rolagem e qualquer evento disparado no
documento, não num elemento.

### Mudar o que visitante vê desenterrou uma corrida de três anos

*O que aconteceu:* a jornada "lotado: o botão desaparece" nunca esperou a
terceira pessoa virar membro antes de abrir a aba de eventos. Passou
sempre — porque visitante não via **botão nenhum** na linha de presença, e
uma asserção sobre "Lotado" não distinguia "não sou membro" de "está
lotado".

Quando visitante passou a ver "Confirmar presença" — o botão que abre a
janela de entrar —, a corrida ganhou voz e o teste reprovou.

*Por que passou:* o teste estava errado desde que foi escrito, e **a
ausência de interface o escondia**. Um estado que não desenha nada é um
estado que nenhuma asserção consegue distinguir dos outros.

*Como foi resolvido:* esperar `Membro de` antes de abrir a aba, como a
primeira pessoa da mesma jornada já fazia.

👁 **Atenção** — o padrão não tem barreira: é "entrar na comunidade e seguir
sem esperar". Vale procurar `getByRole("button", { name: /^Entrar em/ })`
seguido de `goto` sem espera no meio.

**A lição:** tela que não desenha nada para um estado esconde os erros
daquele estado. Quando um estado vazio ganha interface, **espere testes
antigos reprovarem** — e leia cada um antes de culpar a mudança: ali foi o
teste que estava errado, não o código novo.

### O teste exercitava a porta que o caminho real não usa

*O que aconteceu:* o interruptor "Seu tópico virou Hot Topic", nas
Configurações, **nunca funcionou**. Desligar não parava de avisar. Ficou
assim da F15 até 4 de novembro de 2026, quando o PO pediu para eu
"verificar se as notificações estão sendo enviadas corretamente" por outro
motivo.

O `CLAUDE.md` diz, em letra: *"`avisar()` é a única porta"* — ela confere a
preferência (RN34) antes de gravar. Só que **o aviso de Hot Topic não passa
por ela**: quem o cria é `hub_virar_ciclo()`, em SQL, para o resultado e o
aviso ficarem na mesma transação. E o `INSERT` de lá não olhava
`notify_topic_became_hot`.

*Por que passou:* por cinco testes que pareciam cobrir exatamente isto.

`lib/data/notificacoes.db.test.ts` tem cinco casos de `topic_became_hot`, e
os cinco chamam `avisar()`. Eles provam que **a porta** confere a
preferência — o que é verdade, e irrelevante, porque este tipo de aviso não
entra pela porta. O teste e o código de produção usavam caminhos
diferentes para a mesma coisa.

E o irmão acertou: na migration do aviso diário, o `INSERT` tem
`AND p.notify_followed_topics` com o comentário "RN34: respeita o
interruptor na hora de criar". Os dois SQL foram escritos com cinco dias de
diferença, e nada ligava um ao outro.

*Como foi resolvido:* migration recriando `hub_virar_ciclo()` com o `JOIN`
em `profiles` e a conferência. A eleição não mudou — quem desligou o aviso
continua ganhando o destaque, só não é avisado.

🔒 **Com barreira** — três casos em `lib/data/ciclo.db.test.ts` que chamam
`hub_virar_ciclo()`, **o caminho real**, e nunca `avisar()`. Conferidos
reprovando: reapliquei a função antiga no banco e o primeiro caso ficou
vermelho na hora.

**A lição:** quando existe uma "única porta" para alguma regra, o teste
dela não prova nada sobre quem **não** entra por ali. A pergunta a fazer de
cada teste é: *o produto chega aqui pelo mesmo caminho?* Se o teste chama
uma função TypeScript e o produto executa SQL, são dois sistemas, e só um
está testado.

E a forma prática: quando uma regra tem mais de um lugar que a implementa
— aqui, dois `INSERT` em SQL que deveriam checar o mesmo interruptor —, o
teste tem de **entrar por cada um deles**. Foi assim que a divergência
sobreviveu a uma suíte de 480 testes.

### Promessa solta em Server Component pode nunca terminar

*O que aconteceu:* a central de notificações fazia
`void marcarNotificacoesComoLidas(viewer)` — dispara e não espera, para não
atrasar a tela. Marcar como lido é o que apaga o ponto do sino.

Num Server Component isso é uma promessa flutuante: o Next **pode encerrar
a resposta antes de ela terminar**, e nada avisa. Quando acontece, o ponto
continua aceso numa tela que a pessoa acabou de ler.

*Por que passou:* na máquina de desenvolvimento e na CI a escrita é rápida,
e termina antes. É falha de corrida — passa quase sempre.

*Como foi resolvido:* `after()`, de `next/server`. Ele existe exatamente
para isto: roda **depois** de a resposta ser enviada, sem atrasar a tela e
sem ser descartado. Confirmado em
`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/after.md`.

👁 **Atenção** — o teste não distingue: ele confere que o ponto apaga, e
com `void` apagava quase sempre. O que protege é a regra, e o padrão a
procurar é `void algumaCoisa(` ou uma chamada `async` sem `await` dentro de
um Server Component.

**A lição:** "não espera" e "roda mesmo assim" são coisas diferentes, e o
`void` só promete a primeira. Quando o trabalho **precisa** acontecer mas
não pode atrasar a resposta, o nome disso é `after()`.

### Apaguei a promessa num lugar e deixei no outro

**Quando:** 5 de novembro de 2026, levantando a tela do tópico.

**O que aconteceu:** em 31 de outubro eu tirei do onboarding a frase *"Dá
para editar por 5 minutos"*, porque é mentira — a RN14 proíbe editar e
nunca existiu código de edição. Escrevi o `vacilos.md` #14, pus jornada
para a frase não voltar, e marquei como resolvido.

A **mesma promessa** continuava em `docs/design-system/README.md`, na
seção de limites de conteúdo: *"Uma resposta pode ser editada por 5
minutos."* Ficou lá cinco dias. Eu só a encontrei porque fui ler a tabela
de tipografia por outro motivo.

**Por que passou:** a jornada que eu escrevi procura a frase **na tela do
onboarding**. É a barreira certa para o lugar que eu tinha olhado, e só
para ele. Eu nunca varri o repositório atrás das outras cópias — tratei
"achei a frase" como "achei a frase".

👁 **Atenção** — `grep` no repositório inteiro, não só no arquivo em que a
frase apareceu. Documento não tem teste, e `docs/` é onde promessa velha
sobrevive mais tempo: ninguém abre o README do design system procurando
regra de negócio.

**A lição:** quando uma frase é falsa, o conserto não é apagá-la — é
**procurar as cópias dela**. Texto se espalha por cópia e cola, e a
barreira que você escreve guarda a tela, nunca a frase.

### Gerei o snapshot e formatei depois

**Quando:** 5 de novembro de 2026, no PR das estrelas. Segunda vez em
duas entregas que o Prettier derruba a CI.

**O que aconteceu:** gerei os snapshots de três componentes novos, rodei
`npm run format:check`, ele acusou um arquivo, rodei `npm run format` — e
**não repeti os testes de unidade**. O plugin do Tailwind no Prettier
reordena as classes do `className`, então o HTML que o componente passou
a renderizar deixou de bater com o snapshot que eu tinha acabado de
gravar. Aqui tudo verde; na CI, três reprovados.

No PR anterior foi a versão mais simples do mesmo erro: criei um arquivo
com um heredoc, nunca passei o Prettier nele, e a CI reprovou na
formatação.

**Por que passou:** eu rodo os comandos na ordem em que me ocorrem, e
cada um deles é verde quando roda. O que falta não é atenção, é **ordem**:
formatar depois de testar invalida o teste, e nada avisa — `format` não
sabe que existe snapshot, e `test` não é rodado de novo.

🛡 **Barreira** — `npm run verificar` roda tudo na ordem que não tem como
mentir: `format` → `tokens:check` → `typecheck` → `lint` → `test`.
Formatar **primeiro**, e só então medir. É o comando a rodar antes de
qualquer `push`; o `CLAUDE.md` o traz na seção de comandos.

**A lição:** quando dois comandos se influenciam, a ordem entre eles é
parte da regra, e regra que mora na cabeça é regra que falha na terceira
vez. Vira script.

### A segunda tela era um esconderijo

**Quando:** 6 de novembro de 2026, tirando a tela cheia do tópico.

**O que aconteceu:** o PO mandou apagar a tela cheia — em todo o Hub o
tópico passa a abrir no painel, ao lado da lista. A mudança era de
navegação, e eu a tratei como tal. Ela desenterrou **três defeitos que já
existiam**, todos no painel, todos invisíveis:

1. **O menu de três pontos do tópico estava coberto** pela barra de abas
   da comunidade. A barra é `sticky z-10`; o painel não tinha camada
   nenhuma, então pintava por baixo. Abrir o menu funcionava; clicar em
   "Apagar tópico" não fazia nada.
2. **Ordenar as contribuições fechava o tópico.** O controle de ordem
   montava a URL do zero (`${endereco}?ordem=...`) e apagava o `?t=`
   junto.
3. **Denunciar fazia perder o tópico.** O link de voltar guardava
   `usePathname()`, que não traz a busca.

**Por que passou:** os três só acontecem no painel, e **o painel tinha um
gêmeo**. Toda jornada que precisava do menu, da ordem ou da denúncia usava
a tela cheia, porque era mais simples de escrever: endereço direto, sem
lista atrás. A tela cheia não era só trabalho em dobro — ela era o
caminho que os testes preferiam, e por isso o painel ficou sem cobertura
nos lugares em que os dois diferiam.

Os 2 e 3 têm a mesma raiz técnica: **montar endereço do zero quando a
tela guarda estado na busca.** `/c/<com>?t=<topico>` é um endereço com
estado, e qualquer `${caminho}?novo=valor` o apaga. O padrão certo já
existia em `features/comunidades/controles-de-topicos.tsx`: copiar os
parâmetros, mexer só no seu.

👁 **Atenção** — quando duas telas mostram a mesma coisa, pergunte **qual
delas os testes usam**. A que eles não usam é onde o defeito mora. E
`usePathname()` nunca basta numa tela cujo estado vive na busca.

**A lição:** interface duplicada não é só custo de manutenção — é um
esconderijo. Apagar a segunda tela foi o que fez três defeitos
aparecerem no mesmo dia.

### `toHaveCount(0)` passa de graça enquanto a tela não chegou

**Quando:** 7 de novembro de 2026, no PR da mídia. **Terceira vez na
mesma sessão** que uma barreira minha não guardava nada.

**O que aconteceu:** escrevi a jornada "sem contribuição, os filtros
somem" assim:

```ts
await esperarTopicoNoPainel(page, "ainda-vazio");
await expect(page.getByRole("group", { name: "Ordem…" })).toHaveCount(0);
```

Reintroduzi o defeito — troquei a condição por `{true ?`, forçando a
pílula a aparecer sempre — e **o teste passou**. A lista chega num
`<Suspense>`: no instante da asserção não havia pílula nenhuma na tela,
porque não havia tela ainda. Contar zero num DOM vazio sempre dá zero.

**Por que passou:** `toHaveCount(0)` é a única asserção do Playwright que
é satisfeita pelo **nada**. Todas as outras esperam alguma coisa
aparecer; esta se contenta com a ausência, e ausência é o estado inicial
de qualquer página.

As outras duas da mesma sessão foram parentes: o duplo clique no menu de
três pontos e na própria estrela, que passavam com e sem a guarda porque
o alvo que eu escolhi nunca exercitava o caminho.

🛡 **Barreira** — a regra é de escrita, e a prova é o ritual: **antes de
`toHaveCount(0)`, espere algo positivo aparecer.** Aqui é o estado vazio
("Nenhuma contribuição ainda") que diz que a lista terminou de carregar.
E toda barreira nova tem de ser **vista reprovar** — foi só isso que
pegou as três.

**A lição:** asserção que pode ser satisfeita pela página em branco não é
asserção. Antes de afirmar que algo **não** está lá, prove que a tela
chegou.

### O teste passava sobre uma imagem quebrada

**Quando:** 7 de novembro de 2026, trocando a mídia da contribuição.

**O que aconteceu:** `e2e/respostas.spec.ts` monta um JPEG **falso** —
bytes suficientes para o servidor reconhecer o tipo e tirar a
localização, mas que nenhum navegador decodifica. A asserção era
`getByRole("img", { name: /Imagem enviada por/ })`, e passava: elemento
de imagem quebrada continua na árvore de acessibilidade, com o `alt`
intacto. **A imagem nunca apareceu na tela em nenhuma rodada.**

Só descobri porque o componente novo troca a imagem que falha por um
aviso — e aí o teste, que procurava a `<img>`, parou de achar.

**Por que passou:** `getByRole("img")` responde pelo **elemento**, não
pelo pixel. Um `<img>` com `src` quebrado é tão "visível" quanto um que
carregou, e `toBeVisible()` concorda.

👁 **Atenção** — quando o teste precisa que a imagem **apareça**, use um
arquivo de verdade (`public/icons/icon-512.png` serve) e meça algo que
só existe depois de carregar: `naturalWidth`, a altura desenhada, o
sumiço do espaço reservado. O fixture falso continua certo para o que
ele foi feito — provar que a localização é removida —, e agora a jornada
afirma o aviso de falha, que é o que ele produz de verdade.

**A lição:** elemento presente não é conteúdo exibido. Teste de imagem
que não mede nada da imagem está testando o HTML, não a tela.

### "É o primeiro da lista" com um item só na lista

**Quando:** 7 de novembro de 2026, fixando o Hot Topic no topo da lista
de tópicos da comunidade.

**O que aconteceu:** escrevi a barreira que mede a ordem no DOM — o
cartão escuro tem de ser o primeiro filho da lista. Ela ficou verde.
Depois arranquei a fixação e ela **continuou verde**: a comunidade do
teste tinha **um** tópico, e com um item só o primeiro é o único.

**Por que passou:** a asserção era verdadeira, só não era sobre o que eu
queria. Ordem de um elemento é propriedade de lista com dois.

👁 **Atenção** — a barreira agora insere um segundo tópico **mais novo**
(direto no banco: a RN07 só deixa um por pessoa por dia) e confere em
`?filtro=recentes`, onde a ordem é a data de criação. Sem a fixação,
quem abre a lista é o novo, e a medida diz "não é o primeiro".

**A lição:** asserção sobre ordem, posição ou escolha precisa de **pelo
menos dois candidatos**. Com um, ela mede a existência e se chama de
ordem.

### Clicar no "..." de novo nunca fechava, e ninguém tinha notado

**Quando:** 7 de novembro de 2026, escrevendo a jornada do balão da
contribuição.

**O que aconteceu:** o plano dizia "clicar abre; clicar de novo fecha —
já funciona". A jornada mostrou que não: `MenuSuspenso` escuta
`mousedown` no documento e fecha quando o alvo está fora da **caixa do
menu**; o botão está fora dela, então o `mousedown` fechava e o `click`
do próprio botão, que chega depois, reabria na mesma batida. Da cadeira,
o segundo clique não fazia nada.

Valia para os três menus do Hub — a contribuição, a Cabine e o cabeçalho
da comunidade — desde a F13.

**Por que passou:** nenhuma jornada afirmava o fechamento **pelo botão**.
As três afirmavam `Esc` e clique fora, que funcionavam. E "escrevi que
já funciona" é a quinta linha da seção 8: explicação em vez de medida.

✅ **Barreira:** `MenuSuspenso` ganhou `ancora`, o grupo que envolve
botão e balão — `mousedown` lá dentro não conta como fora, e quem fecha
é o alternador do botão, um caminho só. A jornada "o balão continua
fechando por clique fora e por clique no botão"
([e2e/correcoes-v6.spec.ts](../e2e/correcoes-v6.spec.ts)) foi vista
reprovar sem a âncora.

**A lição:** menu tem quatro caminhos para fechar — `Esc`, clique fora,
clique no botão e sair com o mouse. Testar dois é testar metade, e a
metade que falta é a que a pessoa usa.

### Medi a barra fechada e chamei de barra aberta

**Quando:** 7 de novembro de 2026, corrigindo o print do PO em que o nome
da comunidade atravessava a barra lateral.

**O que aconteceu:** a barreira pega a caixa da barra e pergunta quem
está naquele ponto. Verde. Arranquei o `isolate` do `<main>`, que é a
correção inteira, e **continuou verde**.

A barra abre por **hover**, em CSS puro: medida sem abrir, ela devolve a
largura do trilho fechado — e ali o conteúdo nem chega, porque a coluna
começa depois. O ponto medido não tinha competição nenhuma.

**Por que passou:** `boundingBox()` responde o estado atual, e o estado
atual era "fechada". Nada no teste dizia que ele dependia de um estado.

✅ **Barreira:** a jornada agora passa o mouse na barra, **espera a
largura crescer** e só então mede — na borda direita, na altura do nome
da comunidade. Sem o `isolate` ela reprova com `H1: Com Barra …`, que é
o print do PO escrito como texto de erro.

**A lição:** quando a correção vale num estado (aberto, focado, rolado),
a barreira tem de **entrar nesse estado e provar que entrou**. Hover em
CSS não aparece em nenhum atributo — a prova é a medida mudar.

### Rodei teste de banco com a suíte de jornadas de pé

**Quando:** 7 de novembro de 2026, verificando o PR G.

**O que aconteceu:** a suíte inteira de jornadas rodava em segundo plano
(24 minutos) e, enquanto esperava, eu rodei testes de banco para provar
uma barreira. Os testes de banco **truncam as tabelas**. Levaram com
eles as comunidades de partida, o onboarding passou a ser impossível de
concluir (a RN31 exige escolher 3) e **toda jornada a partir dali
travou no mesmo lugar** — uma por minuto, cada uma esperando os 60
segundos inteiros.

Vinte e três falhas, nenhuma de código. Descobri lendo as pastas de
`test-results/` em ordem de horário: todas depois das 17h43, todas com o
mesmo retrato de tela parado no carrossel do onboarding.

**Por que passou:** nada reclama. O Playwright não sabe que o banco
mudou debaixo dele, e o Vitest não sabe que alguém está usando o banco.
Os dois terminam com o código de saída que lhes cabe.

👁 **Atenção** — o Supabase local é **recurso exclusivo**. Enquanto uma
suíte de jornadas roda, não se roda `test:db`, `db:seed`,
`conteudo:inicial` nem `db:deploy`. Se precisar provar uma barreira de
banco no meio, pare a suíte: 24 minutos perdidos custam mais que a
espera.

**A lição:** paralelizar trabalho só vale quando as duas metades não
dividem estado. Este projeto já fixou `workers: 1` por essa razão
exata — e eu reintroduzi o mesmo problema por fora da ferramenta que o
resolvia.

### A constante envelheceu junto com um token, e ninguém ligou os dois

**Quando:** 7 de novembro de 2026, no ajuste da capa da comunidade.

**O que aconteceu:** `QUADRO_DA_CAPA` era `{ largura: 7, altura: 1 }`, e o
comentário ao lado dizia de onde o 7 vinha: *"uma capa de 180 px de altura
numa janela de 1280"*. Só que o protótipo v6 levou a capa para **230 px**,
e o próprio token diz por quê — *"com 180 o nome e os botões disputavam a
mesma faixa"*.

A constante ficou atrás. A capa real passou a dar 4,92 por 1, e o ajuste
desenhava a imagem **1,42 vez mais alta** do que a capa publica: quem
centrava um rosto no ajuste via a capa publicar outro recorte. O PO
mandou "o ajuste não está funcionando corretamente", sem saber o número.

**Por que passou:** mudar o token `cover` de 180 para 230 é uma linha num
JSON, e nada no projeto sabia que uma constante de TypeScript derivava
dele. Nenhum teste comparava os dois: os 21 testes do enquadramento
provavam que a conta é consistente **consigo mesma**, em qualquer quadro.

E havia um agravante que só a medida mostrou: nenhuma constante serviria.
A capa tem altura fixa e largura de janela, então a forma muda com a
janela — 6,3 por 1 em 1600, 3,8 em 1024.

✅ **Barreira:** o ajuste **mede a própria caixa** (`ResizeObserver`), e a
jornada "o ajuste desenha a imagem na forma da capa, não numa constante"
([e2e/comunidades.spec.ts](../e2e/comunidades.spec.ts)) compara a imagem
desenhada com a definição de "cobrir" aplicada à caixa medida. Vista
reprovar com **1,4222**, que é 7 ÷ 4,92.

E a âncora passou a atravessar a rede no lugar do deslocamento:
deslocamento é fração de um quadro, e **só a tela sabe a forma dele**.

**A lição:** constante derivada de um token é um token duplicado, e o
duplicado não é regenerado. Quando um número existe por causa de outro,
ou ele é calculado, ou os dois têm um teste que os compara.

### Comparei a prévia com `object-cover` e medi a caixa, não a imagem

**Quando:** no mesmo dia, escrevendo a barreira acima.

**O que aconteceu:** a primeira versão da jornada comparava a altura
desenhada da imagem no ajuste com a altura desenhada da imagem na capa
publicada. Deu razão **4,92** — um número que não queria dizer nada.

A capa publicada usa `object-fit: cover`: o `<img>` ocupa exatamente a
caixa, e a escala fica **dentro** do CSS. `getBoundingClientRect()`
devolve a caixa, não o conteúdo. Eu estava comparando a imagem escalada
do ajuste com a moldura da capa.

👁 **Atenção** — `object-fit` torna o tamanho desenhado invisível ao DOM.
Para medir o recorte de uma imagem com `object-cover`, meça **onde um
ponto conhecido dela cai**, ou compare contra a fórmula de "cobrir"
calculada a partir da caixa medida e de `naturalWidth`/`naturalHeight`,
que é o que a jornada faz hoje.

**A lição:** antes de comparar duas medidas, confira que as duas medem a
mesma coisa. Uma razão que não dá nem 1 nem o fator esperado é sinal de
que as unidades não batem — e não de que o defeito é grande.

### O `ref` que media virava novo a cada render, e a tela não abria

**Quando:** no mesmo dia, pondo o `ResizeObserver` no ajuste.

**O que aconteceu:** pus a medição num `ref callback` que dependia de
`aplicar`, que depende de `onMudar`. Quem usa o componente passa
`onMudar={(novo, forma) => …}` — função nova a cada render. Então o `ref`
era novo, o React o chamava de novo, ele media, mudava estado,
renderizava, e de novo: **laço infinito**. A tela do ajuste simplesmente
não aparecia, e a jornada falhou em "Aproximação" não estar visível — uma
mensagem que não aponta para o laço.

**Por que passou pelas conferências:** `typecheck` e `lint` ficaram
verdes. É o mesmo padrão do `"use client"` que derrubou a página da
comunidade: um erro de ligação entre peças, que só a tela mostra.

✅ **Barreira:** o `ref callback` tem dependência vazia e lê o que precisa
de um `ref` atualizado **num efeito** — no corpo do render o lint proíbe,
e com razão: no modo concorrente o render pode ser descartado e o `ref`
não volta atrás. A jornada que não abria é a que guarda isso.

**A lição:** `ref callback` com dependência é um laço esperando um
`onMudar` em linha. Ou ele tem dependência vazia, ou ele não deveria ser
um `ref callback`.

### O nome da função mentia, e eu acreditei nele

**Quando:** 12 de novembro de 2026, escrito; 15 de novembro, encontrado — com uma semana em produção no meio.

**O que aconteceu:** `ondeAindaPossoCriarHoje()` devolve as comunidades
em que a pessoa **já gastou** o tópico do dia. O nome diz o contrário.
Havia um comentário de três linhas logo abaixo explicando que é assim de
propósito ("devolve as gastas, a lista menor das duas") — e o comentário
mora **dentro** da função, onde quem a chama não passa.

Ao escrever o menu de criar da barra, li o nome, nomeei a variável
`livres` e neguei o resultado:

```ts
const [comunidades, livres] = await Promise.all([
  minhasComunidades(viewer),
  ondeAindaPossoCriarHoje(viewer),
]);
return comunidades.map((c) => ({ …, jaUsouODia: !livres.has(c.id) }));
```

O aviso do limite ficou **exatamente invertido**. A janela dizia "você já
criou um tópico hoje" nas comunidades em que a pessoa **não** tinha
criado, e lá ela desligava o formulário inteiro — título, abertura,
botão de publicar, botão de imagem e botão de GIF, todos por
`disabled={semVaga || …}`.

**Por que passou:** por tudo. O `typecheck` vê `Set<string>` dos dois
lados. O `lint` não tem opinião sobre nomes. As jornadas do limite
criavam um tópico e conferiam que o aviso **aparecia** — e com a negação
invertida ele aparecia mesmo, só que pelo motivo errado. A outra metade,
"com zero tópicos o formulário está liberado", não era testada por
ninguém: era óbvia demais para merecer um teste.

E a queixa que o PO mandou não foi "o aviso está errado". Foi **"os
ícones de imagem e GIF não funcionam"** — porque é isso que se vê. O
sintoma estava a três camadas da causa.

🔒 **Barrado** — a função passou a se chamar `comunidadesSemVagaHoje`, e
a jornada agora confere os **dois** lados: com a cota livre o formulário
está habilitado e sem alerta, com a cota cheia o alerta aparece.

**A lição:** o nome de uma função é a documentação que **viaja com ela**;
o comentário dentro do corpo fica para trás. Quando os dois discordam,
conserte o nome, não o comentário. E a metade "está liberado" de um aviso
precisa de teste tanto quanto a metade "está bloqueado" — foi a que
faltou, e foi por ela que o defeito saiu.

### A corrida que o teste não via, duas vezes

**Quando:** 15 de novembro de 2026, subindo a RN07 de 1 para 10 tópicos por dia.

**O que aconteceu:** o índice único saiu e entrou um gatilho com
contagem, que trava a linha do autor antes de contar. Escrevi o teste da
corrida, ele passou — e eu fui conferir se ele reprovava com a trava
arrancada. **Passou igual.** Duas vezes, por dois motivos diferentes:

1. **`Promise.all` sobre a camada de dados não corre.** Duas chamadas de
   `createTopic` em paralelo **serializam no cliente**: medi 109 ms com
   uma espera de 50 ms dentro do gatilho, ou seja, uma depois da outra. O
   teste nunca chegou a disputar nada.
2. **Duas transações cruas também não bastam.** Abri duas conexões, uma
   inserindo sem confirmar e a outra tentando — e continuou verde sem a
   trava. A segunda às vezes chega ao servidor **depois** do `COMMIT` da
   primeira, vê a linha e se recusa sozinha. Verde por temporização.

Entre as duas tentativas houve ainda um impasse: esperar as duas
transações antes de confirmar a primeira trava por construção, porque a
trava existe exatamente para pôr a segunda em fila.

**Por que passou:** porque "o resultado final está certo" e "a barreira
funcionou" são afirmações diferentes, e o teste só sabia medir a
primeira.

🔒 **Barrado** — `duasTransacoes` (`lib/data/testing/db.ts`) abre um
terceiro cliente só para observar, e pergunta ao `pg_stat_activity` se a
segunda está **parada esperando trava**:

```ts
const bloqueou = await esperarBloqueioDeB();
await commitA();
expect(bloqueou).toBe(true);
```

É a única pergunta que distingue "foi barrada" de "chegou tarde". Sem a
trava no gatilho, ela devolve `false` — visto reprovar.

**A lição:** para provar barreira de corrida, não basta olhar o
resultado; é preciso observar o **estado intermediário**. E teste de
corrida que nunca foi visto reprovar não é teste de corrida, é uma moeda
que caiu do lado certo.

### Uma renderização por tecla engoliu o texto

**Quando:** 15 de novembro de 2026, ligando o Tiptap no blog.

**O que aconteceu:** o contador de caracteres e os botões acesos da barra
precisavam acompanhar o editor, e eu fiz o óbvio — escutar `transaction`
e forçar uma renderização:

```ts
editor.on("transaction", () => redesenhar((n) => n + 1));
```

A jornada publicou um subtítulo escrito "O que funcionou" e o banco
guardou **"u"**. Não é truncamento: o React remontava mais rápido do que
as teclas chegavam, e o meio da palavra se perdia.

**Por que passou:** não passou — a jornada pegou. Mas quase não pegou
pelo motivo certo: o relatório dizia "heading não encontrado", e a
primeira leitura foi "o subtítulo não está sendo aplicado". Foi preciso
uma sonda que imprimisse o HTML do editor **e** o JSON guardado para ver
que o nó estava certo e o texto é que estava pela metade.

🔒 **Barrado** — `useEditorState`, que é o mecanismo do próprio Tiptap
para ler estado sem remontar. E a jornada das cinco formatações confere
pelas **tags** (`<strong>`, `<em>`, `<li>`, `<blockquote>`), não pelo
texto: texto aparece na tela de qualquer jeito.

**A lição, que é a mesma de sempre:** quando o sintoma é "sumiu", imprima
o dado nos dois lados antes de explicar. Eu ia escrever "o `toggleHeading`
não está pegando" — e a medida diz que estava.

### Dois enganos pequenos que vieram de olhar pouco

**Quando:** 15 de novembro de 2026, na mesma rodada.

**O primeiro:** afirmei ao PO que "o editor nunca teve jornada". Tinha
seis. Meu `grep` terminava em `| head -15`, e elas começam na linha 383.
Falar de ausência a partir de uma busca truncada é afirmar o que não se
mediu — e eu tinha acabado de escrever isso no Faustão.

**O segundo:** troquei a asserção de um teste de `getByText` para
`toHaveAttribute("title", …)` porque *lembrava* que o `disabledHint`
virava `title`. Vira no `RoundIconButton`; no `Button` ele é texto
visível ao lado. Dois minutos de leitura do componente teriam evitado uma
rodada de jornada de três minutos e meio.

**A lição:** `head` numa busca é uma resposta parcial disfarçada de
completa. E componente que você vai citar numa asserção se abre antes,
não depois.

### A mensagem chegava com o nome de ninguém

**Quando:** escrito na F13, achado em 23 de novembro de 2026 — pelo PO, usando o Hub.

**O que aconteceu:** o Realtime entrega a **linha crua** de `messages`: id,
texto, `author_id` e o tipo de mídia. Nome não existe nessa tabela. O
manipulador preenchia `autor: null`, e a tela caía no texto de reserva:

```
Pessoa que saiu do Hub
```

Toda mensagem que chegava ao vivo aparecia assim, com o avatar genérico, até
o servidor mandar a lista resolvida.

**Por que passou pela jornada:** existe jornada de tempo real desde a F13, e
ela confere que a mensagem **chega**. Chegava mesmo — com o nome de outra
pessoa. Testei o caminho que eu tinha em mente.

E ela é **pulada na CI**: o Supabase de lá sobe com `-x realtime`, porque o
serviço não cabe no tempo da esteira. Então nem o teste incompleto rodava.

**Por que quase não foi achado nem depois de reportado**, que é a parte que
custou: o defeito **se cura sozinho**. Ao assinar o canal a tela busca o que
o servidor tem, e essa resposta traz o autor resolvido. Numa rede local a
cura chega em poucas centenas de milissegundos; em produção, com o servidor
em São Paulo, demora o bastante para o nome ficar parado na tela — que é
como o PO o viu.

Escrevi a asserção olhando o **estado final** e ela passou com o defeito em
pé. Troquei por um observador que contava o piscar: passou de novo, porque
a corrida pendeu para o outro lado. Só então instrumentei o app e vi os dois
caminhos acontecerem em ordem — a assinatura entregando, e o servidor
corrigindo logo atrás.

🔒 **Barrado** — duas coisas, e as duas foram vistas reprovar:

1. A jornada **segura a volta do servidor** (`page.route` sobre os pedidos
   `_rsc`) antes de a mensagem ser enviada. Com a revalidação presa, a única
   fonte possível do nome é a assinatura: se ela não souber dizer quem
   enviou, o teste reprova **sempre**, e não quando dá sorte.
2. `quemEnviou` tem teste de unidade próprio, inclusive para o caso de borda
   — quem entrou no grupo depois de a tela abrir não está na lista, e aí a
   resposta é `null` e um pedido de revalidação, nunca um nome escolhido.

**A lição, e ela é dupla:**

**Defeito que se cura sozinho precisa de teste que impeça a cura.** Olhar o
estado final não vê nada, e contar o piscar é uma moeda — o mesmo erro do
teste de corrida da RN07, oito dias antes. Em ambos a saída foi a mesma:
tirar o acaso de dentro do teste, segurando o que corrigia.

**E dado que vem por outro caminho chega incompleto.** A assinatura não
passa pelo Prisma nem pela camada de dados: ela entrega colunas. Tudo que a
tela desenha e que **não é coluna** — nome, foto, endereço assinado, texto
de "há quanto tempo" — tem de ser resolvido no cliente ou esperado do
servidor, e a decisão precisa ser consciente. A imagem desta mesma tela já
era um caso conhecido e está comentado no arquivo; o nome passou batido
porque ninguém perguntou "o que mais falta nesta linha?".

### A data de nascimento de todo mundo estava legível com a chave pública

**Quando:** desde a F02 (4 de outubro de 2026). Achado em 24 de novembro, numa varredura que o PO pediu.

**O que estava acontecendo:** com a chave publicável do Supabase — que viaja
dentro de **todo navegador**, visível para quem abre as ferramentas de
desenvolvedor — um `GET /rest/v1/profiles` devolvia a tabela inteira:
`birth_date`, `age_verification_status`, `age_verification_method`,
`invite_policy`, os quatro `notify_*` e `hide_followers`. `memberships` saía
em massa pelo mesmo caminho.

**A causa é um mal-entendido sobre o Postgres**, e está escrita na própria
política:

```sql
/* RN17: nome, @ e foto são públicos; é o que todo conteúdo exibe. */
CREATE POLICY profiles_read ON profiles FOR SELECT
  USING (deleted_at IS NULL AND NOT hub_has_block_between(id, hub_viewer_id()));
```

O comentário diz três colunas. **RLS é por linha, nunca por coluna** —
liberar a linha libera as 27. A intenção estava certa e o mecanismo não
sabia cumpri-la.

Por baixo disso há o padrão do Supabase, que concede **todos** os
privilégios a `anon` e `authenticated` em todas as tabelas de `public`. O
RLS não era a segunda barreira ali: era a única.

**Por que passou:** por três camadas de conferência, todas olhando para o
lado certo e enxergando a coisa errada.

1. **O teste de RLS existe e passa.** `privacidade.db.test.ts` prova que
   visitante não lê resposta e que a Coleção alheia não aparece. Ele mede as
   **linhas** que a política devolve, que é o que a política decide — e nunca
   perguntou quais **colunas** vinham junto.
2. **O `CLAUDE.md` afirma a doutrina certa** ("RLS ligado mesmo assim",
   "segunda barreira") e ela estava implementada. A falha não foi esquecer a
   segunda barreira: foi a primeira não existir.
3. **Escrever estava barrado.** `DELETE` anônimo pelo REST devolve 204 sem
   apagar linha nenhuma. Quem conferisse escrita — que é o reflexo — sairia
   tranquilo.

🔒 **Barrado** — a migration `20261124120000` revoga os privilégios de `anon`
e `authenticated` em tudo e devolve só `SELECT` em `messages`, que é do que o
Realtime da Cabine precisa. O padrão para **tabelas futuras** também foi
revogado: sem isso a próxima migration entrega a tabela nova aberta, e é o
mesmo formato do menu suspenso que nasceu errado quatro vezes.
`lib/data/privilegios.db.test.ts` confere o estado real — inclusive
`has_column_privilege('anon','profiles','birth_date','SELECT')`, que é a
coluna que começou tudo — e foi visto reprovar nos quatro casos.

**E a segunda barreira continua medida.** Sem privilégio, a consulta para
antes da política, e os treze testes de RLS morreriam com "permission
denied" sem exercitar nada. `asViewer` passou a devolver os privilégios
**dentro de uma transação**, desfeita no `ROLLBACK`. Duas barreiras só valem
quando as duas são conferidas; a de cima protege hoje, a de baixo protege no
dia em que alguém reabrir a de cima.

**A lição:** *"o teste passa"* e *"a regra vale"* são afirmações sobre coisas
diferentes quando o mecanismo tem granularidade menor que a intenção. A
política decide **linhas**; o comentário prometia **colunas**. Quando um
comentário descreve a intenção num vocabulário que o mecanismo não tem, ele
não está documentando — está escondendo.

E o atalho que teria achado isto em dois minutos, a qualquer dia dos
cinquenta: **pedir os próprios dados com a chave que está no navegador.** Foi
o primeiro comando da varredura.

### Duas afirmações minhas que a medida derrubou, na mesma varredura

**Quando:** 24 de novembro de 2026.

**A primeira.** Relatei ao PO que a regra de segurança 5 do `CLAUDE.md`
estava mentindo — que a limitação de taxa não existia. Existe:
`lib/data/auth-attempts.ts`, com teto por email e por IP para entrar, criar
conta e recuperar senha, usada nas três ações e coberta por teste de banco.
Meu `grep` procurou `rateLimit` e o módulo se chama `isRateLimited`:
**errei por uma maiúscula**, e transformei a ausência de resultado em
afirmação de ausência.

**A segunda.** Testei a leitura anônima contra produção e relatei que estava
protegida. O `.env.local` aponta para o Supabase **local**, que estava
desligado: a resposta foi HTTP 000, conexão recusada. Li "sem dados" como
"negado". Era o contrário — a leitura funcionava, e eu só descobri ao repetir
contra um banco que estava de pé.

**A lição:** resposta vazia não é resposta negativa. `grep` sem acerto,
`curl` sem conexão e consulta sem linha dizem todos a mesma coisa — nada — e
nenhum deles diz "não existe". Antes de afirmar ausência, prove que a
pergunta chegou: rode o mesmo comando contra um caso que **deveria** achar
algo. Na varredura isso custou duas correções ao PO no mesmo relatório.

### Fechei a porta do banco e tranquei a Cabine junto

**Quando:** 24 de novembro de 2026, na própria varredura de segurança.

**O que aconteceu:** revoguei os privilégios de `anon` e `authenticated` em
todas as tabelas e devolvi `SELECT` só em `messages`, que é o que a
assinatura da Cabine lê. Rodei a jornada do tempo real: verde. Rodei a suíte
inteira: 340 verdes. Subi o PR.

**A CI reprovou na jornada do tempo real.** E a primeira coisa que eu pensei
foi que ela nem roda lá.

**Dois erros encadeados, e o segundo é pior que o primeiro.**

*O primeiro, técnico.* `messages_read_member` chama `hub_is_cabin_member()`,
que é `LANGUAGE sql STABLE` — roda como **quem perguntou**, não como dono — e
lê `cabin_members`. Sem aquele privilégio a política falha **por dentro**, e o
Postgres recusa a consulta inteira:

```
ERROR:  permission denied for table cabin_members
CONTEXT:  SQL function "hub_is_cabin_member" statement 1
```

`messages` continuava alcançável. O teste que eu tinha escrito media o
privilégio **mínimo** — "`authenticated` só lê `messages`" — e passava feliz.
Ninguém media o privilégio **suficiente**.

Para quem usa, o sintoma é a mensagem que não chega. Sem erro na tela, sem
erro no servidor: quem falhou foi a política.

*O segundo, de leitura.* O comentário dentro do próprio teste dizia "a CI sobe
o Supabase com `-x realtime`: o serviço simplesmente não existe lá". A linha
77 do workflow exclui sete serviços, e `realtime` **não é um deles**. O
comentário estava desatualizado, eu o repeti ao PO como fato, e quase usei a
frase para descartar uma CI vermelha que estava certa.

**Por que a rodada local ficou verde com o defeito em pé.** Minha primeira
explicação foi que o serviço de Realtime estava de pé desde antes da
migration, e que bastaria reiniciá-lo. **Medi, e está errada:** com o
privilégio arrancado e o serviço reiniciado, a jornada passou do mesmo jeito,
enquanto o SQL continuava respondendo `permission denied`.

O que a medida diz é mais incômodo: **o Realtime local não aplica a política
como o da CI aplica.** A mesma jornada, no mesmo código, é mais fraca aqui do
que lá. Não persegui o porquê — o que importa é a consequência, e ela é que
**para privilégio e RLS, a jornada local não é prova**. A prova é o SQL, e é
por isso que a barreira ficou num teste de banco e não numa jornada.

🔒 **Barrado** — a migration concede as **duas** tabelas, e
`privilegios.db.test.ts` ganhou um teste que roda a política de verdade.
Ele precisou de uma conexão nova: a primeira versão usava `asViewer`, **que
concede todos os privilégios dentro da transação** para medir o RLS — e
passou com o defeito instalado. `comoNavegador` conecta, assume o papel e
**não devolve nada**, que é o estado real do navegador. Visto reprovar com o
privilégio arrancado, com a mensagem que descreve a falha.

**A lição, e ela tem duas metades.**

**Privilégio mínimo e privilégio suficiente são medidas diferentes, e as duas
precisam de teste.** "Alcança só o que deve" não diz "alcança o que precisa".
Entre as duas mora toda política que consulta uma segunda tabela — e, num
banco com RLS, isso é quase toda política.

**E comentário é afirmação sem teste.** O que diz respeito ao mundo fora do
arquivo — o que a CI faz, onde um serviço roda, o que outro time configurou —
envelhece sem avisar e ninguém o vê envelhecer. Quando um comentário desses
contradiz uma medida, **a medida ganha, sempre**, e o comentário vira a
próxima coisa a conferir. Eu fiz o contrário por alguns minutos.

### A crase no comentário fechou o SQL, e eu fui o terceiro

**O que aconteceu.** Escrevendo os filtros da conversa de evento, pus o nome
de um gatilho entre crases num comentário SQL — `-- de dizer o mesmo que o
gatilho \`topics_daily_limit\``. O comentário estava **dentro de um template
literal do JavaScript**, e a crase o fechou no meio. Duas consultas de
`lib/data/topics.ts` viraram sintaxe quebrada.

**Por que passou.** Não passou: o `tsc` reprovou. O que passou foi eu rodar
só o Vitest antes dele, e o que a varredura me devolveu não foi "sintaxe
quebrada" — foi "esta consulta não tem filtro", porque ela lia o texto
truncado do literal. O sintoma apontava para o lugar errado.

**O agravante.** Esse erro já está escrito no código, duas vezes, nos dois
arquivos ao lado: `comunidades.ts` tem "(Sem crase nos nomes: isto está dentro
de um template literal, e uma crase o fecha no meio. Já aconteceu duas vezes,
e está no faustao.md.)" e `ciclo.ts` tem "Sem backtick no comentário: ele
fecharia este template". **Eu li os dois arquivos na mesma sessão** e fiz a
terceira ocorrência de qualquer jeito. Aviso escrito no lugar certo não
impede nada quando quem escreve está no automático.

**Barreira.** 👁 — e vale registrar por quê. Um teste que proíba crase dentro
de template literal de SQL é fácil de escrever, mas o `tsc` **já** pega o
caso, na hora, com a linha certa. O que falhou foi a **ordem**: rodei o teste
antes do tipo. É a mesma lição de "formatar depois de testar invalida o
teste", e a defesa é a mesma — `npm run verificar`, que roda `typecheck`
antes de `test`.

### O `id` do tópico não existe no banco, e a migration descobriu por mim

**O que aconteceu.** O gatilho que cria a conversa do evento fazia
`INSERT INTO topics (community_id, author_id, name, ...)` sem o `id`. A
migration reprovou com `null value in column "id"`.

**Por que.** `Topic.id` é `@default(uuid())` no Prisma, e esse default é
preenchido pelo **cliente** — a coluna não tem default nenhum no Postgres.
Todo `INSERT` em SQL cru precisa chamar `gen_random_uuid()`.

**O agravante, de novo.** O CLAUDE.md já diz isto para o `updated_at`:
"`updated_at` não tem valor padrão no banco. O `@updatedAt` do Prisma é
preenchido pelo cliente, então todo `INSERT` em SQL cru precisa escrever a
coluna." É a mesma frase, outra coluna. A regra verdadeira é mais larga do
que a que estava escrita: **nenhum default do Prisma existe no banco.**

**Barreira.** ✅ parcial, e barata: o erro aparece na primeira vez que a
migration roda, com a coluna no nome. O que mudou foi o CLAUDE.md, que agora
diz a regra larga em vez do caso particular.

### Tirei o filtro da vitrine e o destaque continuou invisível

**O que aconteceu.** O PR 3 havia deixado a exibição do Hot Topic filtrando a
conversa do evento, de propósito: o cartão levava a `?t=<slug>`, e o slug da
conversa é `evento:<id>`, um painel que não abre. O PR 4 soltou a vitrine —
`event_id` saiu nas duas consultas, `enderecoDeConversa()` passou a escolher o
endereço, e o teste de banco de `hotTopicDeHoje` ficou verde dizendo que o
destaque agora vem com o id do encontro.

Na tela da comunidade não aparecia nada.

**Por que.** O Hot Topic não é uma seção própria: ele é **fixado no topo da
lista**, e quem o fixa é um `find()` sobre o que `topicosDaComunidade` já
devolveu. Essa consulta filtra `event_id IS NULL` — e esse filtro é
permanente, porque a conversa não é um assunto aberto a todos. Então o
`find()` nunca a acha, e o destaque não é desenhado.

**Por que passou pelas verificações.** Porque a camada de dados estava certa.
O teste de banco mede `hotTopicDeHoje`, e ela devolvia a conversa com o
`eventoId` preenchido — exatamente o que eu pedi dela. O defeito vivia **entre
duas consultas que estão as duas certas**: uma devolve o destaque, a outra
devolve a lista, e a tela precisa das duas concordarem. Nenhum teste de
unidade olha para o par.

Quem pegou foi a jornada, e só porque ela mede o **atributo `href`** do
cartão antes de clicar. Uma jornada escrita com `toBeVisible` no cartão teria
passado — não havia cartão nenhum, e `toBeVisible` falha; mas uma escrita
sobre o texto do destaque dentro da lista teria passado de outro jeito, achando
o tópico comum.

**A lição, que é a de sempre com outra roupa.** "Tirei o filtro" descreve a
consulta, não a tela. A pergunta certa não era "a consulta devolve a
conversa?" e sim "a tela mostra o cartão?" — e essas duas se separam sempre
que o dado passa por uma segunda consulta antes de ser desenhado.

**Barreira.** ✅ A jornada "o Hot Topic do encontro leva ao encontro, não a um
painel vazio" ([e2e/eventos.spec.ts](../e2e/eventos.spec.ts)) exige o cartão
**e** mede o `href`, e foi vista reprovando com o cartão removido. O teste de
banco ganhou o par positivo que faltava: um destaque de tópico comum tem de
vir com `eventoId` nulo, senão todo cartão iria para a aba Eventos e os dois
testes do encontro continuariam verdes.

### O espaço reservado afirmava que não havia evento

**O que aconteceu.** A jornada "'Ver evento' abre o detalhe no centro" passou
a reprovar com **strict mode violation**: `[data-resumo]` filtrado por
"PRÓXIMO EVENTO" achava **dois** elementos. Duas vezes em três — alone
passava.

**Por que.** A coluna da direita pede o próximo evento num `<Suspense>`, e o
que o `<Suspense>` desenha enquanto espera é **o mesmo componente**, sem esse
dado. O parâmetro tinha `= null` como padrão, e `null` quer dizer "já
perguntei e não há" — então o espaço reservado mostrava "PRÓXIMO EVENTO ·
Nenhum evento marcado" para quem modera, e o encontro de verdade aparecia um
instante depois, no lugar.

Dois defeitos, um só causa: um texto errado piscando na tela, e dois blocos
com o mesmo rótulo no HTML durante o fluxo da resposta.

**Por que passou pelas verificações.** Porque nada media o espaço reservado.
Toda jornada da coluna espera o estado resolvido, que está certo; o teste da
coluna na galeria desenha com os dados prontos. O estado "ainda não sei" não
tinha teste nenhum — e ele é um estado de verdade, que toda pessoa vê em toda
navegação.

**O sintoma apontava para o lugar errado**, que é o pior desta classe de
defeito: "strict mode violation" fala do seletor, e a reação natural é
apertar o seletor — `.first()`, `.last()`, um `hasText` mais específico — o
que esconde o defeito em vez de resolvê-lo. A pergunta certa era "por que
existem dois?".

**Como se resolveu.** `undefined` e `null` passaram a querer dizer coisas
diferentes: `undefined` é "ainda não sei", e aí o bloco não existe; `null` é
"não há", e aí quem modera vê o vazio com o atalho de criar. É a distinção que
o próprio React já fazia — o `<Suspense>` passa `undefined`, a página passa
`?? null` — e que o `= null` apagava.

**Barreira.** ✅ [features/comunidades/resumo.test.tsx](../features/comunidades/resumo.test.tsx)
desenha a coluna nos três estados e exige que o primeiro não fale do que não
sabe. Vista reprovando com o `= null` de volta. **Jornada não serve aqui**: a
janela é a latência da consulta, e contar o piscar passa ou reprova por sorte
de temporização — é o caso do nome na Cabine, mais acima nesta página.

### A área de comentários ficou pronta sem porta nenhuma

**O que aconteceu.** Terminei a área de comentários do encontro: a conversa
abre, o compositor funciona, estrela, `@`, imagem, GIF, moderação, tudo. Nove
testes de banco verdes, cinco jornadas verdes, a suíte inteira verde.

**Da aba Eventos não havia como chegar nela.** O cartão da lista não tinha
link para o encontro. O único caminho era o bloco "PRÓXIMO EVENTO" da coluna
da direita — e ele mostra **só o próximo** encontro. Todos os outros tinham
conversa, comentários possíveis, e nenhuma porta.

**Por que passou pelas verificações.** Porque **toda jornada entrava por
`page.goto`**. Eu lia o id do evento no banco e montava
`?aba=eventos&evento=<id>` na mão — o que é razoável para testar a tela, e é
exatamente o que torna a falta de porta invisível. Cinco jornadas provavam que
a tela funciona; nenhuma provava que alguém chega nela.

Os testes de banco não tinham como pegar: não há camada de dados para
"existe um link".

**Como descobri.** Não foi por teste. Fui acrescentar a tela ao catálogo de
páginas de referência e escrevi a captura entrando pelo link do cartão —
porque retrato tem de provar o caminho. Não havia link para clicar.

**A lição.** `page.goto` numa jornada é uma afirmação sobre a tela, nunca
sobre o produto. Feature nova precisa de **uma** jornada que comece onde a
pessoa começa — e, se não houver de onde começar, é isso que a jornada tem de
reprovar.

**Barreira.** ✅ A jornada "da lista, o cartão abre os comentários — e o número
cresce" ([e2e/eventos.spec.ts](../e2e/eventos.spec.ts)) sai da aba Eventos,
clica no cartão, comenta e volta para conferir o número. Vista reprovando com
o link removido, com a mensagem "o cartão do encontro não tem porta para a
conversa". E a captura de referência entra pelo mesmo caminho, de propósito.

### O cartão compartilhado apontava para o vazio, e passou um PR inteiro

**O que aconteceu.** Compartilhar um encontro numa Cabine manda a conversa
dele, e o cartão que chega monta o endereço do tópico. O slug da conversa é
`evento:<id>`, e `topicoPorEndereco` recusa esse slug de propósito — então o
cartão levava a `/c/<com>?t=evento:<id>`, que abre a comunidade **sem painel
nenhum**. Quem recebia clicava e não acontecia nada.

**Por que.** `cartaoCompartilhado()` em `lib/data/cabins.ts` chamava
`enderecoDoTopico(slug)`. Eu havia criado `enderecoDeConversa()` justamente
para ser o lugar único que escolhe entre os dois endereços, e **escrevi na
documentação que era num lugar só** — mas não fui ver quem mais montava
endereço de tópico a partir de um slug.

**Por que passou pelas verificações.** Três coisas, e as três são do mesmo
tipo:

1. **a varredura de `lib/rotas.test.ts` não pega**, e não é falha dela: ela
   reprova quem monta `/c/<com>/<top>` à mão. `cabins.ts` chamava uma função
   de verdade — só a errada;
2. **não quebra nada.** Sem erro no servidor, sem 404, sem jornada vermelha. A
   tela abre, só não abre a conversa;
3. **eu disse que funcionava sem medir.** Escrevi no plano, com estas
   palavras: "Compartilhar já funciona de ponta a ponta sem eu escrever nada.
   O cartão que chega na Cabine resolve o endereço pela função que o PR 3
   ensinou a traduzir". Era uma dedução correta sobre a função errada.

A frase seguinte do plano era "Vou medir isso, não supor" — e foi a medida que
derrubou a suposição, três horas depois. É o mesmo par do `faustao` inteiro:
causa entra depois da medida.

**Barreira.** ✅ Duas. A jornada "o cartão chega na Cabine e abre o encontro no
painel" ([e2e/eventos.spec.ts](../e2e/eventos.spec.ts)) **mede o `href` antes
do clique**, e foi vista reprovando com o endereço antigo de volta. E
`enderecoDoTopico()` passou a **estourar** fora de produção quando recebe um
slug com `:`: nenhum nome digitado por gente gera `:`, então chegar lá com um é
sempre defeito de quem chamou. Em produção ele devolve o endereço de sempre —
derrubar a página de quem lê por um link errado seria trocar um defeito pequeno
por um grande.

### Dois testes com o mesmo nome, e o ciclo elegeu o encontro do outro

**O que aconteceu.** A jornada "o Hot Topic do encontro abre o painel"
reprovava com "o destaque do dia não apareceu na comunidade" — e passava
quando rodada sozinha.

**Por que.** Havia **três cópias** da função que busca o id do encontro pelo
título no arquivo de jornadas, e duas pegavam `linhas[0]` sem conferir quantas
vieram. Dois testes usaram o mesmo título ("Mutirão de capa") em comunidades
diferentes, então a função devolvia o encontro do teste anterior: o movimento
de ontem ia para a conversa errada, e a comunidade medida ficava sem destaque.

**Por que passou pelas verificações.** Porque `[0]` de uma lista com duas
linhas é um valor válido. Nenhuma camada reclama de uma consulta que devolve
mais do que se esperava — e o sintoma apontava para o lugar errado: "o destaque
não apareceu" convida a olhar o ciclo, a eleição, a consulta do Hot Topic.
Olhei os três antes de olhar o `[0]`.

**Barreira.** ✅ Uma função só, no alto do arquivo, que **exige exatamente uma
linha** e põe o número achado na mensagem. Nome repetido entre testes agora
reprova dizendo que é nome repetido.

**A lição mais larga:** cópia de função auxiliar em arquivo de teste é cópia
que divergiu. As três eram iguais quando nasceram, e duas perderam a asserção
que a primeira tinha.

### `timeout` não existe no macOS, e eu li a ausência dele como um diagnóstico

**3 de dezembro de 2026.** Precisava saber se o OrbStack estava de pé antes de
rodar os testes de banco. Rodei `timeout 35 docker info`, não veio nada, e
reportei ao PO: "docker não responde". Depois montei um laço de 24 tentativas
com `timeout 5` e concluí: "não subiu em 120 segundos".

**As 24 tentativas levaram zero segundo.** `timeout` é do GNU coreutils e
**não existe no macOS** — o shell devolvia `command not found` em cada
iteração, e eu estava lendo a falha do meu próprio comando como a falha do
serviço que eu queria medir.

*Por que passou:* `2>&1` e `|| echo` transformaram o erro numa frase que
parecia resultado. O comando "funcionou": ele terminou e imprimiu a mensagem
que eu havia escrito para o caso ruim. Nada reclamou.

**E aí eu errei de novo, mais caro.** Procurando a causa, achei que
`~/.docker/context/meta/` não existia, cruzei isso com o
`currentContext: "orbstack"` do `config.json` e **escrevi para o PO** que o
contexto do docker estava apontando para um socket inexistente. Trabalhei uma
hora com `DOCKER_HOST` explícito em cada comando por causa dessa teoria.

Quando ele mandou consertar, eu medi antes — e **não havia nada para
consertar**: `docker context ls` lista `orbstack *`, `docker info` responde
sem variável nenhuma, `docker ps` e o CLI do Supabase também. O OrbStack
registra o contexto por um mecanismo próprio, não pelo store de arquivos, e a
pasta ausente nunca foi sintoma de nada.

O que realmente aconteceu está no `CLAUDE.md` desde 25 de novembro, escrito
por mim: "com ele encerrado, `docker info` não responde nem depois de 30
segundos — ele não sobe sob demanda". A VM estava subindo. Era só esperar.

*Como ficou:* a conferência de ambiente é o comando de verdade, com o
`timeout` do próprio Bash em vez de um binário que pode não existir:

```bash
docker info --format '{{.ServerVersion}}'   # e deixar a ferramenta esperar
```

**A barreira é de hábito, e é a mesma do item 5 da seção 8**, que eu já havia
escrito: *causa entra depois da medida.* O agravante aqui é que a medida que
me faltava era **um comando de três palavras**, e eu preferi uma teoria
baseada numa pasta ausente. Teoria sobre ambiente de máquina alheia é a mais
tentadora de todas, porque não dá para conferir de cabeça — e é exatamente por
isso que ela precisa de medida antes de virar frase num relatório.

E há um custo que não é técnico: eu disse ao PO que a máquina dele estava
mal configurada. Isso é diferente de errar um diagnóstico de código, porque
manda alguém mexer no que estava certo.

**Reincidiu em 10 de dezembro de 2026**, uma semana depois, na rodada das
correções do perfil. Escrevi `timeout 30 docker info >/dev/null 2>&1 && echo
"docker ok" || echo "docker fora"`, li **"docker fora"** e pus um laço de 60
tentativas em segundo plano, que terminou com "OrbStack não subiu". O OrbStack
estava de pé o tempo todo — o próprio `docker context ls` que eu rodei em
seguida respondeu na hora.

O que salvou foi ter rodado `docker info` **sem** o `timeout` na frente, e o
erro aparecer: `command not found: timeout`. Essa é a diferença entre as duas
vezes, e é a regra a levar daqui: **`2>&1` numa conferência de ambiente
esconde exatamente o que ela precisava mostrar.** Conferência que pode falhar
por não existir tem de falhar **alto**.

Desta vez o PO não ouviu nenhuma teoria sobre a máquina dele — custou três
minutos, não uma hora. Mas custou, e a entrada acima já estava escrita.

### Três estilos de texto sem amostra, e um deles desde sempre

A escala do post — `postTitle`, `postSubtitle`, `postBody` — entrou no JSON,
virou token, apareceu no editor e no desenho do post. A CI reprovou numa
jornada: *"postTitle: nenhuma amostra na galeria"*.

A seção Tipografia de `/design` percorre os tokens e veste cada amostra com
`CLASSE_DO_ESTILO[nome]`. Token que não está nesse mapa recebe `undefined`:
a amostra **aparece**, no tamanho herdado, mentindo sobre o token — e a
classe `.text-<nome>` não existe em parte nenhuma da página. Nada quebra,
nada fica vermelho em `verificar`, e a galeria, que é a fonte que eu mando o
PO olhar, mostra o valor errado.

**Por que passou pelas conferências:** eu rodei `e2e/blog.spec.ts`, que é
onde a escala do post vive. A varredura que cobre a galeria mora em
`e2e/design-system.spec.ts`, outro arquivo, que o `--shard` pôs em outra
máquina. O `grep` pelos consumidores — a regra do `CLAUDE.md` para escolher
jornada — acha quem **chama** o token; não acha quem o **percorre**. Mapa
indexado por nome de token é consumidor invisível ao `grep`.

**E apareceu um segundo, mais velho:** `bodySm` estava fora do mapa desde
que nasceu, pelo mesmo motivo, e a jornada **passava** — ela procura
`.text-bodySm` em qualquer lugar da página, e essa classe existe num
componente da galeria. Ou seja: a barreira só pegava o token que não fosse
usado em componente nenhum. Ela acertou por acidente de uso, não por
desenho.

**Barreira:** a conferência saiu da jornada e virou unidade.
`design/tokens.test.ts` compara as chaves de `typography` com os dois mapas
de `design/gallery.tsx` e nomeia quem faltou. Custava uma rodada de jornada
inteira — 13 minutos e uma CI vermelha; custa 3 segundos e roda em todo
`npm run verificar`. Provada plantando o defeito: sem `postBody` no mapa,
ela reprova dizendo `[ 'postBody' ]`.

### `git checkout -- <arquivo>` apagou meu trabalho, duas vezes na mesma sessão

Plantar o defeito para provar a barreira é o certo. Desfazer com `git
checkout -- <arquivo>` não é: ele não volta ao que **eu** tinha, volta ao
que o **commit** tem — e leva junto tudo que ainda não estava comitado. Foi
assim que o `ci.yml` novo sumiu inteiro e precisou ser reescrito, e, uma
hora depois, as duas entradas que eu tinha acabado de pôr na galeria.

Não dá erro, não pede confirmação, e o `git status` depois parece em ordem.
Pior: na segunda vez eu levei vários comandos só para descobrir **o que**
havia se perdido, porque o `git status` do começo da sessão listava o
arquivo como modificado por um motivo antigo.

**Barreira:** nenhuma, e é hábito. Para plantar e desfazer, `cp` para o
scratchpad e `cp` de volta — como eu já havia feito na primeira plantada da
mesma sessão, e abandonei na segunda por pressa.

### A tela convidou, o servidor recusou, e ninguém segurou o erro

O PO abriu um tópico em `mundo-aberto`, escreveu uma contribuição, clicou
em enviar e recebeu **500**. Em produção, com todas as travas de pé.

A causa é uma soma de três coisas certas:

1. O compositor aparecia para **qualquer pessoa com conta** — a única
   condição em `features/topicos/corpo.tsx` era `podeVerRespostas`, que
   significa "tem sessão".
2. `createAnswer` exige membro ativo da comunidade (regras de segurança 1 e
   5) e recusava com `ForbiddenError`, **corretamente**, com a frase certa
   dentro.
3. A Server Action não tratava essa recusa. Erro que sobe de uma action é
   500, e é o que a pessoa vê.

Nenhuma das três está errada sozinha. Juntas, viram uma tela que pede para
escrever 240 caracteres e responde com erro de servidor.

**Por que passou pelas conferências.** O estado "tem conta e não participa"
não era exercitado por jornada nenhuma: as 23 jornadas de contribuição
criam a comunidade, entram nela e respondem — todas como membro. A camada
de dados **tinha** teste de recusa desde a F09 ("quem não é membro não
responde"), e ele passava: a recusa estava certa. O que não existia era o
teste da **tela** nesse estado, e é o único lugar onde o defeito morava.

**E a decisão já estava tomada.** `JanelaDeEntrada` documenta, no próprio
arquivo, que quem não participa e clica em votar, confirmar presença ou
seguir recebe a janela de entrar, "porque botão desabilitado não diz o que
fazer para habilitá-lo". A enquete e o encontro seguem isso desde que
existem. O compositor era o **único controle da comunidade que ficou fora
da decisão** — e ficou calado, porque a diferença só aparece para quem está
de fora.

**Barreira**, em três camadas, porque o defeito tinha três:

- a leitura do tópico devolve `souMembro`, e quatro testes de banco o
  medem — inclusive o de quem foi **banida**, que é membro com data;
- a tela abre a janela no `onSubmit` do formulário, e não no clique do
  avião, porque há dois caminhos até o envio (o botão e o Ctrl+Enter) — no
  clique, o segundo passaria direto. A estrela tem a trava dentro de
  `alternarEstrela()` pela mesma razão: botão e clique duplo no cartão;
- as duas actions traduzem `ForbiddenError` em frase. Tela é cortina, e um
  caminho novo até o mesmo botão chegaria ao servidor sem passar por ela.

`e2e/contribuir-sem-ser-membro.spec.ts` cobre os quatro casos, com controle
positivo (quem participa não vê janela nenhuma). Provada plantando o
defeito: sem a trava do `onSubmit`, a primeira jornada reprova.

**E a estrela estava no mesmo buraco**, descoberta só porque eu fui ler
quem mais chamava `requireActiveMembership` — não por print nenhum. Criar
enquete e marcar encontro têm a mesma exigência e **não** foram conferidos
nesta rodada; estão na pendência 4.5.3.

### A jornada escolhia o arquivo antes de a tela saber ouvir

**10 de dezembro de 2026.** Rodando as jornadas do perfil, a que mede os
controles da foto reprovou: o quadro "Posicionar a imagem" não aparecia
depois de `setInputFiles`. Ela é de hoje de manhã, e **a CI estava verde**.

A primeira coisa certa que fiz foi `git stash`: **ela reprova sem a minha
mudança também**. A segunda foi não escrever a causa. Medi quatro coisas,
nesta ordem, e cada uma derrubou uma teoria:

| Medida | Resultado | O que caiu |
| --- | --- | --- |
| `files.length` do `<input>` | **1** | "o arquivo não chegou" |
| clicar num rádio e ver `aria-checked` | **muda** | "a página não hidratou" |
| `new Image()` com `blob:` dentro da página | **carrega** | "a CSP barra o blob" |
| `dispatchEvent("change")` à mão | **o quadro aparece** | "o componente está quebrado" |

O que sobrou: o `change` que o Playwright dispara chega **antes** de o React
pendurar o `onChange`. Toda rota do Hub é renderizada no servidor
(`force-dynamic`), então o campo existe no HTML — com rótulo, alcançável por
`getByLabel`, aceitando arquivo — segundos antes de o pacote do cliente
assumir. Nesse intervalo **o elemento existe e não responde**. Confirmado
com um `waitForTimeout(1500)` antes do envio: passa.

*Por que passou na CI:* a máquina de lá é mais lenta de um jeito que ajuda —
o pacote chega antes de o teste agir. O defeito é de **temporização**, e
temporização não é regra: a CI verde aqui significava sorte, não ausência de
corrida.

*Por que é perigoso além do teste:* este é o modo de falhar mais caro do
Hub — nada quebra. Sem erro de página, sem aviso no console, sem rede
vermelha. O arquivo entra no campo e a prévia nunca aparece.

*Como ficou:* `hidratado()` em [e2e/apoio-tela.ts](../e2e/apoio-tela.ts),
uma espera **positiva e medida** — o React 19 pendura `__reactFiber$` no nó
que hidrata, e é exatamente a coisa de que a jornada precisa: o manipulador
existir. `waitForTimeout` responderia a mesma pergunta por sorte, que é o
que a CI já estava fazendo por nós.

**A regra irmã, e ela é nova:** *antes de agir sobre um controle, espere o
React assumi-lo* — vale para toda tela do Hub, porque todas são
servidor-primeiro. A pendência **4.20** é varrer os outros 22 envios de
arquivo do `e2e/` — ali a falha é silenciosa, enquanto `click` e `fill` ao
menos tornam a tentar enquanto o elemento não responde.

### A `Janela` roubava o foco de quem digitava, e nenhum teste olhava

**11 de dezembro de 2026.** Antes de trocar o painel do tópico pela
`Janela`, fui ler o componente. O efeito de abertura dependia de `[aberta,
onFechar]` — e `onFechar` é função nova a cada renderização do pai. O efeito
limpava e montava de novo em **toda** renderização, e montar de novo faz
duas coisas: regrava "quem abriu" com um nó de dentro da própria janela, e
**põe o foco no primeiro campo**.

Nas doze janelas de formulário quase não aparecia, porque elas renderizam
pouco. No modal do tópico o pai tem três menus e uma transição: abrir o menu
de três pontos tiraria o cursor do meio da frase que alguém está escrevendo.

*Por que passou por tudo:* não existe teste de unidade de componente neste
projeto — o ambiente do Vitest é `node`, sem jsdom —, e nenhuma jornada
olhava **onde o foco está** depois de uma renderização do pai. As jornadas
que usam janela clicam, preenchem e enviam, e o Playwright preenche pelo
localizador, não pelo foco.

*Como ficou:* dois efeitos. Um de abertura, com dependência só em
`[aberta]`; outro que lê `onFechar` por referência. O que não pode re-rodar
é o `focus()`.

### Um `Esc` fechava duas coisas, e a segunda levava o texto embora

**11 de dezembro de 2026, no mesmo arquivo.** A `Janela` não tinha pilha:
com a confirmação de apagar por cima de "Novo post", um `Esc` chegava aos
dois ouvintes e fechava as duas — e o post escrito se perdia calado. O
painel lateral tinha essa trava escrita à mão (`if (aberto !== "nenhum")
return`); a `Janela`, que o substituiu em doze telas, herdou o defeito sem
a trava.

Pus uma pilha dentro dela. **E ela não bastou**, o que é a parte que vale
guardar: horas depois, uma jornada de `correcoes-v6` reprovou porque um
`Esc` com o menu de três pontos de uma contribuição aberto fechava o menu
**e o tópico**. O `MenuSuspenso` não é `Janela`, e estava fora da pilha.

*Por que esse segundo passava escondido antes:* o painel lateral saía por
**navegação**, que leva alguns quadros — a asserção seguinte da jornada
chegava antes de a tela mudar, e o teste passava. O modal sai na hora, por
estado local, e o defeito apareceu. Ele existia no painel desde sempre.

*Como ficou:* a pilha subiu para
[design/pilha-de-esc.ts](../design/pilha-de-esc.ts), e `Janela` e
`MenuSuspenso` a usam. A `Dica` fica fora de propósito: ela aparece só por
o cursor estar parado sobre um botão, e na pilha um cursor esquecido
engoliria o `Esc` que fecharia o modal.

**A regra:** *pilha de `Esc` é do aplicativo, não do componente.* Quem
decide quem responde à tecla é a ordem de abertura, e nenhum componente
sozinho a conhece.

### O véu era o que rolava, e o cabeçalho ia embora com ele

**11 de dezembro de 2026.** A `Janela` tinha `overflow-y-auto` no **véu** e
`max-h-screen overflow-y-auto` na caixa. Como `max-h-screen` ignora o `p-3`
do véu, a caixa nunca batia no próprio limite: quem rolava era o véu, e o
cabeçalho com o X **saía da tela**. Isso impediria qualquer rodapé colado de
colar em coisa alguma, que é o que o compositor do tópico precisa.

*A parte que importa é o conserto errado.* Escrevi `grid place-items-center`
com `max-h-full` na caixa e medi: véu 420 px de altura, caixa **640**. A
porcentagem resolve contra o bloco que contém, e uma **linha de grade de
tamanho automático cresce com o conteúdo** — os 100% eram 100% de 640. O
`grid` não passou a estar errado nesta rodada: ele sempre esteve, e nada
mostrava porque nenhuma janela do Hub jamais foi mais alta que a tela.

*Como ficou:* véu `flex items-end justify-center overflow-hidden`, caixa
`flex max-h-full min-h-0 flex-col`, cabeçalho e rodapé `shrink-0`, miolo
`min-h-0 flex-1 overflow-y-auto`. Medido depois: véu 420, caixa 388, miolo
254 de 506 roláveis. E a jornada que mede isso
([e2e/janela.spec.ts](../e2e/janela.spec.ts)) **na primeira versão não media
nada** — o conteúdo cabia na janela padrão e o `scrollTop` era 0. Ela hoje
roda em 420 px de altura e exige `scrollTop > 0` antes de qualquer coisa.

### Dois testes passavam por corrida, e os dois afirmavam a coisa certa

**11 de dezembro de 2026.** Migrando as jornadas para o modal, duas
reprovaram — e nenhuma das duas por causa da mudança.

A primeira, "pular de um tópico para outro não enche o histórico", clicava
no segundo tópico depois de `expect.poll` no endereço **e nada mais**. O
`?t=` entra na barra de endereço antes de o servidor responder, então o
clique seguinte chegava na janela em que o véu ainda não existia. Ela media
um salto que, com o modal, nenhuma pessoa consegue dar — e passava.

A segunda, a ordem das respostas em `acabamento`, lia a lista com
`allInnerTexts()` logo depois do `goto`. **`allInnerTexts` não espera
nada**: ele fotografa o que existe no instante da chamada e devolve lista
vazia sem reclamar. A lista chega num `<Suspense>`, e o modal chega depois
da hidratação — a foto saía antes do conteúdo, e a asserção morria em
`undefined` **acusando a ordem** por um problema de espera.

**A regra, que é a mesma do `toHaveCount(0)`:** *toda leitura que não
espera precisa de uma espera positiva antes.* `allInnerTexts`,
`boundingBox` e `evaluate` entram na mesma família — satisfeitos pelo nada,
e o nada é o estado inicial de qualquer página.

### O `cn()` não desempata classe do Tailwind, e oito janelas ficaram com a largura errada

**11 de dezembro de 2026.** O PO abriu a janela de descartar e escreveu
"modal grande demais, botões muito grandes". Ela mede **720 px** onde pedia
420 — e não era estilo, era soma de strings.

`design/cn.ts` **não é** o `cn()` que a maioria dos projetos tem: ele é
`parts.filter(Boolean).join(" ")`, sem `tailwind-merge` nenhum. A `Janela`
traz `max-w-contentColumn`; a `ConfirmSheet` passa `max-w-authColumn` por
`className`. As duas vão para o atributo `class`, as duas valem, e quem
decide é **a ordem em que o CSS as lista** — que é a ordem de geração do
Tailwind, não a ordem em que eu escrevi. A largura que o componente pede
perde calada.

E o estrago era de oito telas, não de uma: toda confirmação do Hub —
sair da comunidade, apagar conta, apagar post, remover membro — passa pela
mesma `ConfirmSheet`.

**A correção não foi desempatar, foi deixar de empatar:** a `Janela` só
aplica a largura padrão quando ninguém pediu outra (`/\bmax-w-/` no
`className`). Trocar o `cn()` por `tailwind-merge` resolveria mais casos e
custaria uma biblioteca e um comportamento novo em cada componente do
sistema; a condição resolve o caso que existe.

**O que não viu:** nada. Não há teste de largura de janela, o snapshot
guarda as classes e as duas estavam lá, e `npm run verificar` passa inteiro.
Hoje há jornada que **mede** a largura do diálogo de descartar.

### Editar um post com foto era impossível, e a tela não dizia nada

**11 de dezembro de 2026.** O PO: "ao editar um post que já tem foto, elas
não abrem em thumb e não é possível remover as fotos". Medido, era pior que
isso: **salvar não chegava ao banco**. O nó de imagem guardado carrega
`src`; o schema do editor não declara esse campo, então o documento voltava
com um nó de imagem sem atributo nenhum — e o Zod do servidor o recusa. A
resposta era "Confira o post", e nada gravava.

Três coisas tiveram de existir para a edição voltar: o nó `{ guardada: n }`,
que é o índice da foto **na lista do próprio post** (nunca um caminho — o
navegador não manda caminho, essa é a regra que protege o post de virar
rastreador de IP), `fotosGuardadasDoPost()` para o servidor resolver esse
índice, e a faixa do editor semeada com as fotos que o post já tinha.

**E havia um segundo defeito por baixo**, que só apareceu quando o primeiro
saiu: o contador do corpo dizia **"0 de 5.000"** com o texto do post na
tela, e o Publicar ficava desligado dizendo "Escreva ao menos um parágrafo".
`useEditorState` guarda o resultado do seletor e só o refaz quando chega uma
**transação** — e o conteúdo inicial entra pela opção `content`, que não é
transação nenhuma. Forçar um redesenho quando o editor nasce **não resolve**
(foi tentado, com `onCreate`): o valor cacheado não é refeito por
renderização. Hoje, antes da primeira tecla, quem diz o texto é o documento
que semeou o editor; depois, o editor. A fronteira é `corpoMexido`, que já
existia para o aviso de rascunho.

**Por que nenhuma jornada pegou:** as que editam post **digitam** antes de
publicar, e digitar dispara a transação que acorda o contador. O caminho
que ninguém testava era o mais comum de todos — abrir, corrigir o título,
publicar.

### O post desapareceu ao publicar a correção do título

**11 de dezembro de 2026.** Com o modal do post aberto, trocar o título e
publicar deixava a tela **sem post nenhum**: o modal fechava, a lista
mostrava o título novo, e o endereço continuava o antigo.

A cadeia, medida com `framenavigated` e um `console.log` na ação: o gatilho
`posts_set_slug` regerava o slug a cada troca de título; a ação revalidava
o perfil **antes** de o navegador navegar; o `?post=<slug-antigo>` da barra
de endereço deixava de casar com post nenhum; o servidor devolvia a página
**sem** o modal; o editor dentro dele desmontava — e o `router.push` para o
endereço novo, que morava num `useEffect` desse editor, **nunca rodou**.

Eu persegui o `push` por três rodadas de jornada antes de instrumentar. O
que resolveu foi o `console.log` no efeito: ele apareceu uma vez (na
criação) e não apareceu na edição, e aí a pergunta deixou de ser "por que o
push não navega" e passou a ser "por que o efeito não existe".

**A correção é no banco, e é de produto:** o slug do post passa a ser
escrito **uma vez**, no INSERT. O que estava em jogo fora da tela era maior
que o sintoma — `/<handle>/<post>` é o endereço que se cola numa conversa, e
um acerto de vírgula no título derrubava todos os links já compartilhados
daquele post. É a mesma regra que o Hub já cumpre em @ e em tópico:
endereço que já existiu nunca vira 404. A decisão anterior está desfeita no
`vacilos.md`.

**A barreira:** `lib/data/blog.db.test.ts` afirma hoje o **contrário** do
que afirmava ontem — "mudar o título não muda o endereço" —, e a jornada
confere que o `?post=` continua o mesmo depois de publicar.

### Apaguei a correção certa porque a jornada passava — e ela passava por corrida

**13 de dezembro de 2026.** O PO olhou o Hub no ar e devolveu o mesmo
pedido do dia anterior, com uma frase a mais: "isso ainda não está ok, a
comunidade segue sumindo ao tornar-se membro".

**O que aconteceu.** Em 12 de dezembro eu planejei congelar a lista de
Recomendações do Início, escrevi o componente, e então **medi**: a jornada
passava com e sem ele. Concluí que a linha já não sumia, apaguei o
componente, reescrevi o comentário do teste dizendo que "a resposta da
Server Action não re-renderiza a rota atual" e entreguei. **Isso é falso**
— toda Server Action redesenha a rota atual no App Router, e a árvore nova
vem dentro da resposta do próprio `POST`.

*Por que passou:* a jornada afirmava a linha visível **logo depois** de
`waitForResponse`, e nesse instante o React ainda não tinha aplicado a
árvore que acabara de chegar. É corrida — passa verde em metade das
rodadas, e passou nas duas que eu rodei.

*O que torna isto pior que um defeito comum:* eu havia escrito, **no mesmo
dia e neste arquivo**, a regra "antes de confiar numa jornada nova, tire a
correção e veja ela ficar vermelha". Eu não a apliquei na jornada seguinte.
Regra escrita não é regra aplicada.

**A correção, e as duas barreiras.** O componente voltou
(`app/(app)/inicio/recomendacoes-estaveis.tsx`), e desta vez:

1. o **mecanismo** tem teste próprio, que não depende de tempo nenhum —
   `juntar()` recebe uma lista sem o item e tem de devolvê-lo mesmo assim.
   Quebrando a função, dois testes ficam vermelhos. Medido;
2. a **jornada** afirma a linha ao longo do tempo, e depois de um **segundo**
   redesenho do servidor. Com a correção removida, ela reprova com "a linha
   sumiu depois de X ms". Medido também.

A regra que fica: **asserção única logo depois de uma resposta não mede
permanência.** "Continua na tela" é afirmação sobre o tempo, e precisa ser
medida no tempo — ou no mecanismo, que não tem tempo nenhum.

### O 413 que o servidor local não tem como mostrar

**13 de dezembro de 2026.** O PO pôs quatro fotos num post e recebeu `413
Content Too Large`. Nenhuma frase na tela, nada no servidor, nada em teste
nenhum.

**O que aconteceu.** Todas as fotos viajavam dentro do envio do post — e,
desde o dia anterior, as três da contribuição também. A plataforma onde o
Hub roda corta a requisição em **4,5 MB**, e o nosso limite por foto é 4 MB:
**duas fotos já estouravam**. O defeito estava na contribuição desde que ela
ganhou três fotos, e ninguém tinha esbarrado nele.

*Por que passou:* **o corte é da plataforma, e o servidor local não o tem.**
Jornada local com fotos grandes publica normalmente. Era um defeito que
nenhuma rodada verde podia pegar, porque o ambiente que o produz não existe
na máquina de quem desenvolve nem na CI.

**A correção:** cada foto sobe sozinha, na hora em que é escolhida, numa
requisição só dela — e o navegador guarda o **id do recibo**, nunca o
caminho no depósito (`lib/data/envios-de-imagem.ts`). O limite de 4,5 MB
passa a valer por foto, e aí quem recusa é a regra do Hub, com a frase do
Hub.

**A barreira, e o que ela consegue:** as jornadas contam **requisições**,
não bytes — "quatro fotos, cinco `POST`s". É o invariante que vale nos dois
ambientes. (Medir bytes não dá: o Playwright devolve `null` em
`postDataBuffer()` quando o corpo tem arquivo, e uma medida que volta zero
passaria sem medir nada.)

A regra que fica: **limite de plataforma é uma classe de defeito que só
produção mostra.** Para esses, a barreira não pode ser o sintoma — tem de
ser a forma. Aqui: quantas requisições, e não quão grandes.

## 7. Placar

Dos erros registrados, os que **não podem voltar** são os que ganharam
barreira: migrations no deploy, jornadas em série, plural do português,
a ordem de formatar e medir (`npm run verificar`), o endereço de tópico
num lugar só, os quatro caminhos de fechar um menu suspenso,
segredo no repositório, corrida entre testes, um ícone aceso por tela, os
utilitários de zero, os dois limites de camada que o build recusa, o
aviso do limite diário conferido **nos dois sentidos**, o nome de quem
envia no tempo real (com a revalidação presa), o que o navegador alcança
no banco (o mínimo **e** o suficiente), a trava do gatilho observada em
`pg_stat_activity`, e as três listas do post — editor, schema e desenho —
comparadas entre si, todo estilo da escala com amostra na galeria, o
convite no lugar do 500 para quem não participa da comunidade — na leitura,
na tela e na action, a caixa própria de toda âncora de menu — medida na
tela e varrida no código —, o endereço do cartão de destaque, medido no
`href` antes do clique, o espaço reservado da coluna, que não afirma o que
ainda não sabe, a porta de toda tela nova — uma jornada que começa onde a
pessoa começa, não num `page.goto` —, o slug de conversa de encontro, que
estoura se chegar à função de endereço de tópico, e o `relative` do controle
sob o link esticado, conferido **na lista de classes** e não na string
inteira, a contagem de posts do perfil, afirmada **contra a lista que ela
resume** e não contra um número escrito à mão, e o limite do status, medido
em todos os tipos que o editor oferece — a lista veio de `TIPOS_DE_STATUS`
porque a cópia escrita à mão já deixou um tipo novo passar sem medida.

O resto é 👁 — protegido só por esta página. **Cada um desses é uma dívida**, e
a pergunta a fazer em cada revisão é: dá para virar teste?

## 8. O padrão por trás

Olhando a lista, quase tudo cai em três hábitos:

1. **Confiar num sinal verde em vez de olhar a coisa.** Build, teste, deploy —
   todos medem *alguma* coisa, nunca a coisa toda.
2. **Testar o caminho que eu tinha em mente.** O bug mora no caminho que eu
   não imaginei: o outro botão, o nome curto, a palavra no plural.
3. **Tratar minha máquina como o mundo.** IPv6, migration já aplicada,
   servidor já aquecido, serviço de arquivos ligado, chave do GIPHY no
   ambiente — tudo que é verdade aqui e não é lá.

E dois que não são de produto e sim de ofício:

4. **Confiar no silêncio.** Substituição que não casa, teste que passa
   olhando o lugar errado, comando que termina sem fazer nada. Quase todo
   desperdício desta sessão começou com uma ferramenta que não reclamou — e
   a defesa é escolher ferramentas que reclamam, não prestar mais atenção.
5. **Explicar em vez de medir.** Ler o código, achar algo errado por perto e
   chamar aquilo de causa. Uma boa explicação dá a mesma sensação de um
   teste verde e não custa nada — e foi assim que uma causa inventada chegou
   a entrar nesta página. Causa entra depois da medida.
