# As Dicas do Hub

Cada dica do Hub, de onde o texto saiu, e onde ela está — ou onde ela vai.

**Marcado com A CONFERIR é dedução minha**, não regra escrita. São os textos
que descrevem o que o código faz sem que nenhuma RN diga que é assim: se você
discordar de algum, ele muda sem custo.

---

## As regras de uso

Elas moram em `design/gallery.tsx` (`REGRAS_DA_DICA`) e aparecem na tela
`/design`, que é onde alguém está quando decide se vai pôr uma dica. Em
resumo:

1. **A dica explica; não substitui o rótulo.** Função que precisa de nome
   visível ganha texto, não dica.
2. **Até duas frases curtas**, cerca de 140 caracteres. **Título só quando a
   dica explica uma regra** — quando ela só nomeia a ação, o título vira
   enfeite.
3. **Nunca guarda informação essencial.** No celular a dica em botão de ação
   só abre com toque longo, e quase ninguém descobre o toque longo. Quando a
   explicação é necessária, ela vem num ⓘ.
4. **Nunca fica dentro de um link.** O cartão do Hot Topic é um link inteiro,
   então a explicação dele vai no título da seção.

---

## Aplicadas

| Onde | Título | Texto | De onde saiu |
| --- | --- | --- | --- |
| `design/components/star-button.tsx` | Uma por pessoa | Uma estrela por contribuição, inclusive na sua. Toque de novo para retirar — dois toques no cartão também dão. | **RN15**, mais `features/respostas/linha.tsx:242` para o toque duplo |
| `features/respostas/ordem.tsx` (estrela) | — | Contribuições com mais estrelas primeiro. | **A CONFERIR** — é o que a ordenação faz, e nenhuma RN a descreve em palavras |
| `features/respostas/ordem.tsx` (relógio) | — | Mais novas primeiro. Toque para ver as mais antigas. | O `aria-label` que já existia no componente, que alterna conforme o estado |
| `features/topicos/olho.tsx` | Seguir é manual | As novidades vão para o seu Início e o tópico fica salvo na sua Coleção. Contribuir não segue o tópico. | **RN18**, as três partes |
| `design/components/pin-button.tsx` | — | As fixadas ficam no topo de Minhas Comunidades, na ordem em que você fixou. | `alternarFixada` e a ordenação de `comunidadesDaPessoa` (`lib/data/comunidades.ts`). **Não há limite** — fui conferir esperando achar um, como os 3 posts do blog (RN39), e não existe |
| `design/gallery.tsx` (exemplo do ⓘ) | 240 caracteres | Vale para o nome do tópico, a abertura e cada contribuição. | **RN08** e **RN13** |

---

## Escritas e ainda não aplicadas

Os textos abaixo saíram das regras reais e estão prontos; o que falta é pôr o
`useDica` em cada controle. Ficam aqui para você revisar o **texto** antes de
ele existir na tela — revisar texto é mais rápido do que revisar tela.

### Hot Topic

| Título | Texto | De onde saiu |
| --- | --- | --- |
| O destaque de agora | O tópico com mais pessoas diferentes contribuindo nas últimas 4 horas. Ele troca a cada 4 horas e não vence dois ciclos seguidos. | **RN09** e **RN10**, reescritas em 3 de dezembro de 2026 — o texto anterior dizia "ontem" e "vira à meia-noite" |

**Vai no título da seção, não no cartão** — o cartão é um link inteiro, e dica
dentro de link é botão dentro de âncora.

### Entrar e sair da comunidade

| Título | Texto | De onde saiu |
| --- | --- | --- |
| — | Entrando, você contribui nos tópicos e pode criar os seus. | **A CONFERIR** — é consequência de RN04 e RN07, mas nenhuma RN diz isso como frase de tela |
| Regras da comunidade | Esta comunidade tem regras. A marca # abre a folha com elas antes de você entrar. | **RN36** — e só aparece onde há regras escritas |

### Filtros da lista de tópicos

| Título | Texto | De onde saiu |
| --- | --- | --- |
| — | Tópicos com mais contribuições primeiro. | **A CONFERIR** — "Em alta" é ordenação, e a RN não a define |
| — | Tópicos criados por último primeiro. | **A CONFERIR**, pelo mesmo motivo |
| — | Só os tópicos que você segue nesta comunidade. | **RN18** |
| — | Tópicos com contribuições novas desde a sua última visita. | A descrição da tela 3 no escopo |

### Criar tópico

| Título | Texto | De onde saiu |
| --- | --- | --- |
| 240 caracteres | O nome e a abertura vão até 240 caracteres cada, com uma imagem ou um GIF. | **RN08** |
| — | Você pode apagar o tópico enquanto ele tiver menos de 5 contribuições de outras pessoas. | **RN08** |

### Mídia

| Título | Texto | De onde saiu |
| --- | --- | --- |
| — | JPEG, PNG ou WebP, até 4 MB. Uma imagem por contribuição. | `lib/midia/limites.ts` (`TIPOS_ACEITOS`, `TAMANHO_MAXIMO`) e **RN13** |
| — | Um GIF por contribuição. Ele fica parado e só toca quando alguém passa o mouse. | **RN13**, mais `design/components/midia-da-contribuicao.tsx` para o quadro parado |

### Contribuição não se edita

| Título | Texto | De onde saiu |
| --- | --- | --- |
| Não dá para editar | Para corrigir, apague e escreva de novo. Contribuição é fala numa conversa, e mudá-la mudaria o que os outros responderam. | **RN14**. A segunda frase é a justificativa que o próprio `CLAUDE.md` registra |

### Links

| Título | Texto | De onde saiu |
| --- | --- | --- |
| Links não passam | Endereços são bloqueados em todo texto do Hub, até escritos por extenso. A exceção são os 3 links do seu perfil. | **RN16** e **RN27** |

**E uma exceção que vale dica própria:** o corpo do post do blog **aceita**
endereços (**RN41**). Sem a dica, quem levou um "não" numa contribuição não
tenta de novo no post.

### Cabine e convites

| Título | Texto | De onde saiu |
| --- | --- | --- |
| A conversa começa com o aceite | Quem você convidou decide. Se vocês já se seguem, ela começa na hora. | **RN20** |
| — | Você não é avisado de uma recusa. Dá para cancelar o convite enquanto ele está pendente. | **RN22** |
| — | Até 10 convites por dia, e um convite pendente por pessoa. | **RN21** |
| — | Só quem divide uma comunidade com você, ou quem se segue com você. | **RN21** |

### Status do perfil

| Título | Texto | De onde saiu |
| --- | --- | --- |
| Um de cada vez | Ouvindo, Lendo, Assistindo, Trabalhando em, ou um seu. Trocar manda o anterior para o histórico dos 8 últimos. | **RN40** |

### Coleção e fundo do perfil

| Título | Texto | De onde saiu |
| --- | --- | --- |
| Só você vê | A Coleção é privada: ela guarda os tópicos que você segue. | **RN18** e **RN27** |
| — | A cor da sua página de perfil. Oito opções, e ela acompanha o tema claro e escuro. | **RN27**, mais os pares escuros que entraram em 30 de novembro de 2026 |

### Fixar post no blog

| Título | Texto | De onde saiu |
| --- | --- | --- |
| Até 3 | Os fixados aparecem no topo do seu blog, na ordem em que você fixou. | **RN39** |

### Moderação e denúncias

| Título | Texto | De onde saiu |
| --- | --- | --- |
| — | Quem é removido pode voltar; quem é banido, não. | **RN33** |
| — | Quem escreveu é avisado com o motivo quando uma contribuição é removida. | **RN33** |
| Denúncia na Cabine | A denúncia é sobre a pessoa. Nenhuma mensagem da conversa vai para a moderação. | **RN27** da Cabine, e o `CLAUDE.md` registra a decisão |

### Enquetes

| Título | Texto | De onde saiu |
| --- | --- | --- |
| O resultado espera o seu voto | Enquanto a enquete está aberta, quem não votou não vê a contagem. Você pode trocar o voto até ela fechar. | **RN37** |

### Eventos e presença

| Título | Texto | De onde saiu |
| --- | --- | --- |
| — | De 2 a 500 vagas, e lotado é conferido no servidor. | **RN38** |
| O link da sala | Ele só é entregue a quem confirmou presença. | **RN38** |

### Compartilhar, fechar e outros botões só de ícone

Rótulo curto, **sem título** — aqui a dica nomeia a ação, não explica regra:

| Texto | De onde saiu |
| --- | --- |
| Enviar para uma Cabine, ou copiar o link. | **RN16**, a parte de compartilhar |
| Fechar o painel. Esc faz o mesmo. | `features/topicos/painel.tsx` |

---

## O que eu deixei de fora, e por quê

**Que a estrela não entra no ciclo das 00h, e não notifica.** As duas coisas
estão na RN15 e as duas são **ausências**. Ausência não se explica num balão de
duas frases: quem precisa saber é quem procura o placar que não existe, e isso
é documentação, não dica.

**Qualquer dica no cartão do Hot Topic e no cartão de tópico.** Os dois são
link inteiro. A explicação do Hot Topic vai no título da seção; a do cartão de
tópico não existe, porque o cartão já mostra tudo o que ele é.
