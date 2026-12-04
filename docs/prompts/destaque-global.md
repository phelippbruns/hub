# Proposta: o Destaque global

> **Esperando aprovação do PO.** Nenhuma linha de código foi escrita. O que
> está aqui são as quatro perguntas que ele pediu, respondidas, com uma
> recomendação em cada uma e o que cada escolha custa.

## Por que ele existe, em uma frase

O Hub não tem nenhuma tela que mostre a mesma coisa para todo mundo. O
destaque de uma comunidade alcança quem é membro dela; o Destaque global é a
única peça do produto em que o Hub inteiro olha para a mesma conversa. É isso
que o torna valioso para quem acabou de entrar — e é isso que o torna o lugar
mais caro de errar.

Ele aparece no modelo aprovado em 4 de dezembro
(`docs/design-system/proposta/telas/inicio-feed-aprovado.html`), dentro de
Recomendações do Hub, com o rótulo "DESTAQUE GLOBAL", a estrela, o botão de
entrar no tom destaque e a legenda "O tópico com mais pessoas contribuindo em
todo o Hub nas últimas 4 horas". O cartão e o botão **já existem** — o
`HotTopicCard` e o `BotaoDeEntrar tom="destaque"` entraram nesta rodada. O que
falta é a eleição.

---

## 1. A regra de eleição

**A conta é a mesma da eleição por comunidade, e isso é de propósito.**
`count(DISTINCT answers.author_id)` nas contribuições da janela de 4 horas que
acabou de fechar. Duas contas diferentes para a mesma palavra ("destaque")
fariam o cartão global e o da comunidade discordarem sobre qual tópico tem mais
gente, na mesma tela, sem ninguém poder explicar por quê.

O que entra na disputa:

- todo tópico não apagado, de toda comunidade não apagada — a eleição de hoje
  faz `DISTINCT ON (community_id)`, que é o que a transforma em "um por
  comunidade"; sem essa linha ela já compara o Hub inteiro;
- **a conversa de encontro entra**, como já entra na eleição por comunidade:
  encontro que gera conversa é movimento, e movimento é o que o ciclo mede;
- desempate igual ao de hoje: `pessoas DESC, created_at ASC`. Determinístico, e
  o mais antigo ganha — quem abriu o assunto primeiro.

O que **sai**, e é aqui que a regra difere da que existe:

- **tópico com denúncia aberta.** Existe uma linha em `reports` com
  `target = 'topic'`, aquele `target_id` e `status = 'open'`. A eleição por
  comunidade não faz esse filtro, e o risco lá é outro: o destaque alcança os
  membros, e o moderador da comunidade é um deles. No global, o conteúdo chega
  ao Hub inteiro **antes de qualquer moderador olhar** — e a fila de moderação
  é por comunidade (RN06), então não há ninguém de plantão para o Hub;
- **tópico de quem está banido da plataforma.** Uma linha em
  `platform_bans` para o autor. Barato, e obviamente certo: a conta não escreve
  mais em lugar nenhum, e o que ela escreveu antes não deve virar a vitrine do
  Hub;
- **piso de 2 pessoas diferentes.** Monólogo não é conversa, e "o tópico com
  mais pessoas contribuindo em todo o Hub" com uma pessoa só é uma frase que se
  desmente ao ser lida.

**Piso de 2, e não mais.** Um piso alto é tentador e sai pela culatra: num Hub
novo ele deixa o cartão vazio na maior parte das janelas, e cartão vazio na
única tela compartilhada do produto ensina que o Hub está morto. Dois é o
mínimo que faz a frase ser verdade.

**Onde fica:** tabela nova, `destaques_globais`, com chave primária na janela
(`cycle_start`) sozinha. "No máximo um vencedor global por janela" é o que uma
chave primária diz — é o mesmo raciocínio do índice único parcial do status, e
não precisa de gatilho para ser verdade. Ela guarda `topic_id`, `community_id`
e as duas colunas que nenhum `INSERT` em SQL cru pode esquecer neste projeto,
`id` e `updated_at`.

E ela **é** o histórico, que é o que a pergunta 2 precisa.

**Quem a preenche:** a mesma `hub_virar_ciclo(inicio)` que já roda, na mesma
chamada, depois de eleger os por comunidade. Ela é idempotente e é chamada pelo
`pg_cron` de hora em hora; uma segunda função com agendamento próprio daria
duas verdades sobre a mesma janela.

**E ela não avisa ninguém.** O autor do tópico já recebeu o aviso de destaque
da comunidade dele, e o teto desse aviso é **um por dia por pessoa** — escrito
em SQL justamente porque seis janelas por dia mandariam seis mensagens pelo
mesmo tópico. Um aviso a mais por vencer globalmente seria o mesmo erro com
outro nome.

---

## 2. "Uma comunidade não vence dois ciclos seguidos", com seis janelas por dia

A regra nasceu no pedido original como "dois **dias** seguidos", quando o ciclo
era diário. Traduzida ao pé da letra para a janela de 4 horas ela quase
desaparece: a comunidade fica de fora por 4 horas e pode ocupar o cartão em
metade das janelas do dia, alternando com uma segunda. No Hub de hoje, com a
atividade concentrada em duas ou três comunidades, isso é o cartão do Hub
inteiro pertencendo a uma delas.

Três formas, e o que cada uma custa:

| Forma | O que acontece | O risco |
| --- | --- | --- |
| **(a) uma janela de espera** — o literal | A comunidade pula a janela seguinte | Fraca: duas comunidades revezam o dia inteiro |
| **(b) uma vitória por dia** — por `hub_cycle_date()` | Até 6 comunidades por dia, nunca a mesma duas vezes | Num Hub com 10 comunidades e 3 ativas, o cartão esvazia depois do almoço |
| **(c) três janelas de espera** — 12 horas | No máximo 2 vitórias por dia por comunidade | Nenhum, além de ser um número escolhido |

**Recomendo a (c), com espera de 3 janelas.** Ela é o único ponto em que o
revezamento é real (nenhuma comunidade passa de duas vitórias por dia) sem
depender de o Hub ter comunidades ativas sobrando. A (b) é a mais bonita de
escrever e a que falha primeiro, e falha de um jeito que não avisa: ninguém
percebe um cartão que deixou de aparecer.

**E a regra de reserva importa mais que o número.** Quando a espera elimina
todos os candidatos, **o cartão não aparece naquela janela** — ele não cai para
a comunidade barrada. Mostrar a barrada seria ter a regra e não ter: ela
existiria nos casos em que não muda nada e sairia de cena exatamente quando
seria exercida.

Isso vale como RN nova — proponho **RN43** —, porque a RN10 fala de **tópico**
e de **janela**, e esta fala de **comunidade** e de **várias janelas**. Lê-las
como a mesma regra é o tipo de confusão que passa em todos os testes: cada uma
continua verdadeira, e a que falta nunca foi escrita.

---

## 3. Quando o vencedor global é de uma comunidade de que você já é membro

**Ele aparece, com o botão no estado "Membro".** O `BotaoDeEntrar` já tem os
dois estados, e esconder o cartão seria punir quem participa: o valor dele é a
**conversa**, não o convite. Quem é membro de uma comunidade com 40 tópicos
não leu os 40.

Mas existe um caso em que ele **não** aparece, e é o que precisa de decisão:

> **O mesmo tópico já está no feed acima.** O destaque da janela entra no feed
> do Início para quem é **membro** da comunidade (RN19), na posição cronológica
> dele. Se a sua comunidade ganhou a janela **e** ganhou o Hub, o mesmo cartão
> escuro aparece duas vezes na mesma tela — uma no feed, outra em Recomendações
> —, com rótulos diferentes e a mesma pergunta.

Recomendo **pular o cartão global nesse caso**, e Recomendações começar direto
na lista de comunidades. Recomendações é a seção do que você ainda não conhece;
gastar o único lugar dela repetindo um cartão que está 30 cm acima é o oposto
do que ela faz.

Duas coisas que valem para o cartão em qualquer caso:

- **bloqueio e silenciado continuam valendo no fragmento.** O cartão mostra a
  última contribuição com a cara e o `@` de quem escreveu. Se for de alguém que
  você bloqueou (RN26), o fragmento não pode ser esse — ou ele vira a brecha
  que faz o bloqueio não valer na única tela que todo mundo vê;
- **ele fica fora da fila do Início (RN42).** A fila é o seu acúmulo: o cartão
  sai quando você lê o item. O destaque global não é seu, é da janela — e um
  item que sai da fila quando lido voltaria a aparecer na janela seguinte com o
  mesmo tópico, se ele continuar ganhando, o que é exatamente o que a fila
  existe para não fazer.

**Pergunta que sobra para você:** o cartão global leva **×** para dispensar?
Dispensar algo que troca de dono a cada 4 horas é um gesto sem alvo claro — se
você dispensa, dispensa aquele tópico ou o cartão até a próxima virada? Minha
recomendação é **não levar ×**: ele é uma vitrine de janela, e quem não quer
olhar rola a tela, que já está no fim dela.

---

## 4. Onde mais ele aparece

**Três telas, uma consulta, um componente.** A função mora em `lib/data/`, e as
três telas a chamam — duas consultas quase iguais divergiriam na primeira
correção, e aí o Hub mostraria dois destaques globais diferentes ao mesmo
tempo.

| Tela | Entra? | Onde, e por quê |
| --- | --- | --- |
| **Início**, em Recomendações do Hub | sim | Depois do "Você está em dia", como o modelo mostra. Nunca antes do fim do feed — é uma das quatro travas do Princípio 3 |
| **Início de usuário novo** (feed vazio) | sim, e é o caso mais forte | Logo abaixo da frase do estado vazio, **antes** da lista de comunidades. É o único conteúdo que uma conta nova pode ver, e é a cadeia do produto inteira num cartão: interesse → comunidade → tópico |
| **Explorar** (`/comunidades`) | sim | No topo. É a tela cuja função é descobrir, e a lista de lá mostra nomes e contagem de membros — nomes não dizem se há conversa, e o cartão diz |
| **Página da comunidade** | **não** | Ali o destaque certo é o daquela comunidade. Dois cartões escuros com rótulos diferentes na mesma tela fazem "destaque" parar de significar algo |
| **Painel do tópico** | **não** | Quem está lendo um tópico não está escolhendo o que ler |

No Explorar e no estado de usuário novo o cartão vale **sem sessão**? A rota
`/comunidades` exige conta hoje, então a pergunta só nasce se um dia ela virar
pública. Fica registrada, não proposta.

---

## O que isto custa, para você decidir a ordem

| Peça | Tamanho |
| --- | --- |
| Migration: tabela, índice de `answers(created_at)` já existe | pequena |
| A eleição em SQL dentro de `hub_virar_ciclo`, com os três filtros e a espera | média — é o coração do Hub, e é onde o risco está |
| Testes de banco: a conta, os três filtros, o piso, a espera de 3 janelas e a regra de reserva | média |
| `lib/data/`: a leitura, com bloqueio e silenciado | pequena |
| As três telas, com o cartão que já existe | pequena |
| RN43 no escopo, RN10 conferida contra ela, e `pendencias.md` 4.15 fechada | pequena |

**Nada disso toca no feed nem no ciclo por comunidade**, que é o que o torna
seguro de fazer depois: ele acrescenta uma eleição ao lado da que existe, sem
mexer na que está no ar.

---

## As três decisões que eu preciso de você

1. **A espera**: 3 janelas (minha recomendação), 1 janela, ou uma vitória por
   dia por comunidade.
2. **O cartão repetido**: pular o global quando o mesmo tópico já está no feed
   (minha recomendação), ou deixar aparecer duas vezes.
3. **O ×**: o cartão global não leva (minha recomendação), ou leva.
