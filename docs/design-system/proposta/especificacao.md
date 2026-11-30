# Hub: aplicar o design novo (tema escuro, revisão do design system e Dica)

## Contexto

Revisamos o design system do Hub fora do repositório, sobre retratos HTML gerados por `npm run referencia` no commit 97d58f3. O resultado está nos arquivos anexos:

1. **Seis telas em HTML** (`inicio-cheio.html`, `comunidade-cheia.html`, `topico-no-painel.html`, `cabine-conversa.html`, `perfil-dono-blog.html`, `design-galeria.html`). Cada uma tem o CSS embutido e um botão de tema funcionando. São a **referência visual**: não copie o HTML delas, porque é saída estática, sem React.
2. **`input.css`**: a fonte dos tokens e das regras novas, escrita para Tailwind v4. É a referência exata de valores.
3. **`transformar.py`**: as regras usadas para trocar classes de cor por classes de papel em cada tipo de elemento. Leia como especificação do mapeamento, não como código a rodar.
4. **`dica.js`**: o comportamento de referência do componente Dica.
5. **`telas-claro-e-escuro.png`**: comparação visual das cinco telas do app.

Sua tarefa é aplicar tudo isso **no sistema inteiro**, não só nas seis telas, seguindo as regras do repositório:

1. `docs/design-system/tokens.json` continua sendo a fonte única. Mude os tokens lá e rode `npm run tokens`.
2. `design/contrast.test.ts` precisa cobrir os dois temas.
3. A tela `/design` precisa mostrar o que mudou.

Atenção: o retrato da comunidade estava desatualizado. Ele não tinha o card **Sobre** nem as **Regras da comunidade**, que já existem no app. **Não recrie esses blocos.** Use o app atual como base para a estrutura e aplique só o visual novo.

## Antes de começar

1. Leia `docs/design-system/tokens.json`, o tema gerado, `design/contrast.test.ts`, `design/icons/marks.tsx` e os componentes da lista abaixo.
2. Faça um inventário de **todo uso de cor por nome** (`bg-ink`, `text-paper`, `bg-surfacePage`, `text-inkMutedOnDark`, `border-inkLine`, `from-ink/80` e semelhantes). Classifique cada uso pelo papel que ele cumpre. Esse inventário é a base da migração.
3. Mostre o plano: os arquivos que vai alterar, os papéis novos e as dúvidas. Só então altere o código.

## 1. Tokens por papel, com tema claro e escuro

O problema central: `ink` cumpre pelo menos cinco papéis (texto, botão primário, aba selecionada, avatar sem foto, cartão escuro do tópico). No escuro, cada papel precisa de um valor diferente. Crie uma camada semântica e troque cada uso pelo papel certo.

O formato do `tokens.json` já aceita um segundo tema: `{"themes":[{"id":"light"},{"id":"dark"}]}` e valores `{"light":"…","dark":"…"}`.

| Token | Claro | Escuro | Papel |
|---|---|---|---|
| `ink` | #1E1A33 | #F3F1FF | Texto principal |
| `inkMuted` | #565170 | #A9A3C9 | Texto secundário |
| `paper` | #FFFFFF | #1A1729 | Superfície: painel do tópico, cartões, campos |
| `surfacePage` | #F1EEFF | #0E0C18 | Fundo de página (no escuro, a base que recua) |
| `surfaceNeutral` | #F3F3F5 | #221F33 | Contribuição de outra pessoa |
| `surfaceOwn` (novo) | #F1EEFF | #332D55 | A sua contribuição |
| `fillPrimary` (novo) | #1E1A33 | #F3F1FF | Botão primário, aba e filtro selecionados |
| `onPrimary` (novo) | #FFFFFF | #1E1A33 | Texto sobre `fillPrimary` |
| `fillGray` (novo) | #E9E5FA | #2A2545 | Botão secundário tingido e campo de busca |
| `destaque` (novo) | #1E1A33 | #2B2550 | Cartão do Hot Topic e abertura do tópico |
| `onDestaque` (novo) | #FFFFFF | #F3F1FF | Texto sobre `destaque` |
| `onDestaqueMuted` | #CFC9EE | #CFC9EE | Substitui `inkMutedOnDark` |
| `destaqueLine` | #3A3456 | #463F70 | Substitui `inkLine` |
| `avatar` (novo) | #1E1A33 | #3A3456 | Fundo do avatar sem foto |
| `onAvatar` (novo) | #FFFFFF | #F3F1FF | Iniciais do avatar |
| `lavender` | #A69CFB | #A69CFB | Igual nos dois temas |
| `lavenderSoft` | #E4DFFF | #2A2545 | Hover e espaço reservado de mídia |
| `sun` | #FFD95E | #FFD95E | Igual nos dois temas |
| `onAccent` (novo) | #1E1A33 | #1E1A33 | Texto sobre `lavender` e `sun`, **fixo** |
| `line` | #D4CEF2 | #2F2A47 | Divisores |
| `error` | #B42318 | #F97066 | Erro |
| `success` | #146C43 | #47CD89 | Sucesso |
| `veu` (novo) | #1E1A33 | #1E1A33 | Degradê da capa, fixo |
| `vidro` (novo) | rgb(255 255 255 / .72) | rgb(26 23 41 / .72) | Barra lateral, botões sobre a capa |
| `vidroPage` (novo) | rgb(241 238 255 / .78) | rgb(14 12 24 / .78) | Barra de abas fixa, barra do campo da Cabine |
| `dica` (novo) | #1E1A33 | #3A3456 | Fundo da Dica |
| `onDica` (novo) | #FFFFFF | #F3F1FF | Título da Dica |
| `onDicaMuted` (novo) | #CFC9EE | #CFC9EE | Texto da Dica quando ela tem título |

Fundos de perfil (RN27): o perfil continua guardando a **chave**, e cada chave ganha um par escuro do mesmo matiz.

| Chave | Claro | Escuro |
|---|---|---|
| lavanda | #F1EEFF | #0E0C18 |
| branco | #FFFFFF | #101012 |
| verde | #E6F4EA | #0A1510 |
| azul | #E6EFFC | #0A1120 |
| vermelho | #FCE8E8 | #1A0B0E |
| roxo | #F3E6FA | #140B1C |
| amarelo | #FFF6D6 | #161208 |
| preto | #CDCDD3 | #000000 |

Os valores escuros dos fundos de perfil são proposta e precisam passar no `contrast.test.ts` com `ink` e `inkMuted` do escuro.

### Regras de migração

1. O princípio 5 do README muda para: **"texto sobre `lavender` e `sun` é sempre `onAccent`, nos dois temas"**. Isso vale para chips selecionados, balão da Cabine, a marca `#`, o selo Fixado e as miniaturas lavanda.
2. **Avatares dentro do cartão `destaque` usam fundo `sun` e texto `onAccent`.** Isso corrige um problema que já existe no claro: no `HotTopicCard`, o avatar `bg-ink` dentro do cartão `bg-ink` mostrava só as iniciais.
3. **Título da capa: sempre branco.** O degradê da capa (`veu` a 80% embaixo e a 20% em cima) vai no próprio fundo da capa, não numa camada por cima. A camada separada deixava um filete lavanda na borda.
4. **Contribuições:**
   1. A sua usa `surfaceOwn`.
   2. A dos outros usa `surfaceNeutral`.
   3. No escuro, a sua ganha um segundo sinal: `box-shadow: inset 0 0 0 1px rgb(166 156 251 / .4)`.
5. **Cartão `destaque` no escuro:** filete `sun` de 2 px no topo (`box-shadow: inset 0 2px 0 sun`).
6. **Imagens no escuro:** `filter: brightness(.9)`.
7. **`<meta name="theme-color">`:** #F1EEFF no claro e #0E0C18 no escuro.
8. **Renomeie os tokens antigos:** `inkMutedOnDark` vira `onDestaqueMuted` e `inkLine` vira `destaqueLine`.
9. Rode o teste de contraste nos dois temas. Os pares críticos já foram medidos: texto secundário 7,3:1 sobre `paper` escuro, `ink` sobre `lavender` 7,0:1, `ink` sobre `sun` 12,3:1.

## 2. Tema escuro e seletor

1. **Ativação:** classe `escuro` no `<html>`. Sem escolha salva, o tema segue `prefers-color-scheme`.
2. **Sem clarão branco:** o `tema.js` que já existe (ou um script inline no `<head>`) resolve a classe antes da primeira pintura.
3. **Persistência:** a escolha fica em `localStorage` (chave `hub-tema`, valores `claro` e `escuro`), sempre dentro de `try/catch`. Se o usuário tem conta, avalie também salvar no perfil.
4. **Botão de alternar** na barra lateral, logo acima de Criar, no mesmo padrão dos outros itens:
   1. Ícone de lua no claro e de sol no escuro, desenhados na grade de 24 com traço 2.
   2. Rótulo "Modo escuro" ou "Modo claro".
   3. `aria-pressed` refletindo o estado.
5. **Em Configurações:** ofereça as três opções que a Apple recomenda, Sistema (padrão), Claro e Escuro. O botão da barra é atalho.
6. **`prefers-reduced-transparency`:** troque `vidro` e `vidroPage` por cores sólidas.

## 3. Tipografia

1. **Títulos de tela em Bricolage Grotesque, na escala anterior:**
   1. `title` 28/32, peso 800, tracking −0,02em.
   2. `subtitle` 20/26, peso 700, tracking −0,01em.
   3. `coverTitle` 40/46, peso 800.
   4. `brand` 88/80, peso 800.
   5. Use `font-optical-sizing: auto`.
2. **Tópicos, contribuições, cartões, rótulos e legendas na fonte do sistema:** `-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, sans-serif`.
   1. `topicTitle` (novo), nome do tópico aberto: 28/34, peso 700.
   2. `question`, nome do tópico no cartão do Hot Topic: 22/28, peso 700.
   3. `lead` 17/24, peso 400.
   4. `body` 16/22, peso 400.
   5. `bodyStrong` 16/22, peso 600.
   6. `label` 13/18, peso 600.
   7. `caption` 12/16, peso 500.
3. A abertura do tópico (`TopicOpening`) deixa de usar `title` e passa a usar `topicTitle`.
4. O nome da comunidade dentro do cartão Hot Topic do Início usa `question` e fica na fonte nova. Confirme com o Bruns se isso é desejado.

## 4. Componentes e superfícies

1. **Barra lateral (`NavRail`):** fundo `vidro` com `backdrop-filter: blur(24px) saturate(1.5)`. **Sem borda** em nenhum estado, nem aberta nem com foco.
2. **Barra de abas fixa da comunidade e barra do campo da Cabine:** `vidroPage` com o mesmo desfoque.
3. **Botões sobre a capa** (voltar, mais opções, Moderar): `vidro` com desfoque, sem borda.
4. **`CampoDeBusca`** e a busca da lista de Cabines:
   1. Fundo `fillGray`, **sem contorno**.
   2. Foco: `box-shadow: 0 0 0 3px rgb(166 156 251 / .45)`, sem outline.
   3. Campos de formulário (`Input`, `TextField`, senha, código) **mantêm o contorno**, pela WCAG 1.4.11.
5. **Campo de escrever da Cabine:** contorno `line`, que passa para `inkMuted` no foco.
6. **Filtros não selecionados** (Recentes, Seguindo) e botões secundários: `fillGray`, sem contorno. O selecionado usa `fillPrimary` e `onPrimary`.
7. **Lista agrupada no padrão dos Ajustes do iOS:**
   1. "Novas no Hub" vira um bloco `paper` com `radiusMd`.
   2. As linhas ficam sem fundo próprio.
   3. Separador de 1 px em `line`, recuado até o início do texto (68 px nessa lista).
   4. Hover em `lavenderSoft`.
   5. Avalie aplicar o mesmo padrão em outras listas de linhas soltas.
8. **Entrar na comunidade em listas (`CommunityRow`, `SuggestionRow` e onde mais houver):**
   1. Visitante: cápsula de 36 px de altura com fundo `fillGray`. Dentro dela, a marca `#` (traçado real de `marks.tsx`, nunca a letra) num círculo `lavender` de 28 px com `onAccent`, seguida do rótulo "Entrar".
   2. Membro: cápsula `sun` com a marca `#` em círculo `veu` com glifo `sun`, rótulo "Membro".
   3. Hover em `lavenderSoft`. Ao pressionar, `scale(.95)`.
   4. Área de toque de pelo menos 44 px.
   5. **O `#` grande da capa da comunidade não muda.** Ali ele é a marca ao lado do nome.
   6. Ponto aberto: o estado membro em `sun` dentro de listas pode colocar vários amarelos na mesma tela e quebrar a regra de um `sun` por tela. Pergunte ao Bruns antes de usar `sun` em lista.
9. **Tamanhos:** `controlSm` passa de 36 para 40 px. `controlXs` passa de 32 para 36 px.
10. **Cantos contínuos como melhoria progressiva:**
    ```css
    @supports (corner-shape: squircle) { .rounded-sm, .rounded-md, .rounded-lg { corner-shape: squircle; } }
    ```
11. **Bloco de carregando no escuro:** use `lavenderSoft`, não `lavender` a 40%.
12. **Mantenha:** princípio 4 (plano, sem sombra no conteúdo); um `sun` por tela; as marcas `{`, `#` e `*`; a regra de ícone em contorno quando inativo e preenchido quando ativo.

## 5. Componente Dica (tooltip)

Crie um componente reutilizável `Dica`, mais um hook ou provider que garanta uma única dica visível por vez. Ele explica funcionalidades no lugar em que elas aparecem. O `dica.js` anexo é o comportamento de referência.

### Visual

1. Fundo `dica`. Texto 13/18 em `onDica`. `max-width` de 260 px, padding 8 px por 12 px, raio de 12 px e seta de 10 px.
2. Título opcional em peso 600 (`onDica`). Quando há título, o texto usa `onDicaMuted`.
3. No escuro, filete interno `rgb(255 255 255 / .08)`. Sem sombra.
4. Animação: opacidade em 120 ms e deslocamento de 4 px. Com movimento reduzido, nada se move.

### Comportamento (WCAG 1.4.13)

1. **Mouse:** abre após 400 ms parado. O mouse pode entrar na dica sem que ela feche. Fecha 150 ms depois que o mouse sai.
2. **Teclado:** abre na hora no foco visível e fecha com Esc. Enquanto aberta, o elemento recebe `aria-describedby` apontando para a dica, que tem `role="tooltip"`.
3. **Toque em botão de ação:** a dica só abre com toque longo de 500 ms. O toque normal continua executando a ação.
4. **Botão de informação:** um ícone ⓘ de 22 px com área de toque de 44 px. Um toque abre ou fecha a dica. É o caminho principal no celular.
5. **Fecha também** ao rolar a tela, ao redimensionar e ao tocar fora.
6. **Posição:** abre em cima ou embaixo do elemento conforme o espaço, sem sair da tela por menos de 8 px, e a seta acompanha o elemento. Use portal com `position: fixed`.

### Regras de uso (documente na tela `/design`)

1. A dica explica; não substitui o rótulo. Se a função precisa de nome visível, ela ganha texto, não dica.
2. Até duas frases curtas, cerca de 140 caracteres. Título só quando a dica explica uma regra.
3. A dica nunca guarda informação essencial.
4. A dica nunca fica dentro de um link. O cartão do Hot Topic é um link, então a explicação dele fica no título da seção.

### Mapeie e aplique dicas nas principais funções do Hub

Procure no código e nas regras de negócio (RNs) e escreva cada texto a partir da regra real, não da suposição. Ponto de partida:

1. Estrela: uma por pessoa em cada contribuição; tocar de novo retira; dois toques no cartão também dão estrela.
2. Ordenação das contribuições, por estrelas e por data (o relógio alterna entre mais novas e mais antigas).
3. Seguir tópico: as novidades vão para o Início, o tópico fica salvo na Coleção, e contribuir não segue.
4. Hot Topic: ciclo à meia-noite, regra das pessoas diferentes contribuindo, não vence dois ciclos seguidos.
5. Entrar e sair da comunidade (a marca `#`).
6. Filtros Em alta, Recentes e Seguindo.
7. Criar tópico: nome e abertura de até 240 caracteres.
8. Limites de mídia: JPEG, PNG ou WebP até 4 MB; um GIF ou uma imagem por contribuição.
9. Contribuição não se edita (RN14).
10. Links bloqueados, exceto os 3 do perfil.
11. Cabine e convites: a conversa só começa com o aceite, e a recusa é silenciosa.
12. Status do perfil, fixar post, Coleção, cor de fundo do perfil (RN27).
13. Moderar e denúncias, enquetes, eventos e confirmação de presença.
14. Compartilhar, fechar painel e outros botões só de ícone: dica de rótulo curto, sem título.

Ao terminar, entregue uma lista em `docs/design-system/dicas.md` com cada dica: onde está, título, texto e a regra ou o arquivo de onde o texto saiu. Marque com **A CONFERIR** os textos deduzidos. Três já sabemos que são deduções:

1. Recentes: "Tópicos criados por último primeiro."
2. Em alta: "Tópicos com mais contribuições primeiro."
3. Entrar: "Entrando, você contribui nos tópicos e pode criar os seus."

## 6. Documentação e verificação

1. **`tokens.json`:** tokens novos com uma `usage` em cada um, e o tema escuro.
2. **README do design system:**
   1. Princípio 5 reescrito.
   2. Seção de tipografia com a divisão Bricolage e fonte do sistema.
   3. Seção "O que o modo escuro exige" atualizada com as decisões tomadas.
   4. Seção nova Dica.
3. **`/design`:** mostra os dois temas, a escala tipográfica nova, a cápsula de entrar nos dois estados e a Dica ao vivo.
4. **Retratos:** gere de novo com `npm run referencia` nos dois temas.
5. **Testes:** contraste nos dois temas, teclado (Tab, Esc, foco visível) e toque.
6. **Busca final:** procure no código inteiro usos restantes de `bg-ink`, `text-paper` fora de `onPrimary` ou `onDestaque`, `text-inkMutedOnDark`, `border-inkLine` e hex soltos. Nada pode ficar preso ao tema claro.
7. **Dúvidas:** quando a intenção de uma tela não ficar clara, pergunte ao Bruns em vez de inventar.
