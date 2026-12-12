/**
 * Os endereços do Hub que mais de um lugar precisa montar.
 *
 * **Sem `"use client"`, de propósito**, e sem importar nada: isto é
 * chamado por Server Components, pela camada de dados e por componentes
 * de cliente. Qualquer dependência aqui atravessaria as três fronteiras.
 *
 * Existe porque **catorze lugares** montavam o endereço de tópico à mão —
 * cinco no Início, a comunidade, o perfil, a Coleção, Explorar, a busca,
 * as notificações duas vezes, a Cabine e o redirecionamento depois de
 * criar. Trocar catorze strings e torcer é como este tipo de mudança
 * falha: a décima quinta nasce errada na feature seguinte, e um link para
 * o lugar errado não quebra nada — ele só leva a pessoa para outra tela,
 * em silêncio.
 *
 * `lib/data/rotas-de-topico.test.ts` varre o código e reprova quem montar
 * à mão.
 */

/** A comunidade. */
export function enderecoDaComunidade(comunidade: string): string {
  return `/c/${comunidade}`;
}

/**
 * **Navegar** até um tópico: a comunidade com o painel aberto ao lado.
 *
 * Desde 6 de novembro de 2026 a tela cheia do tópico não existe mais —
 * decisão do PO. Todo clique dentro do Hub vem parar aqui.
 */
export function enderecoDoTopico(comunidade: string, topico: string): string {
  /*
   * **Slug com `:` é a conversa de um encontro, e ela não abre por aqui.**
   *
   * `hub_slug()` troca tudo que não é `[a-z0-9]` por hífen, então nenhum
   * nome digitado por gente gera `:`. O único slug com `:` no Hub é
   * `evento:<id>`, e `topicoPorEndereco` o recusa de propósito: há um caminho
   * só para a conversa, e é o encontro.
   *
   * Então chegar aqui com um desses é **sempre** um defeito de quem chamou —
   * o endereço certo sai de `enderecoDeConversa()`. E é um defeito que não
   * quebra nada: o link abre a comunidade sem painel nenhum, sem erro no
   * servidor e sem jornada vermelha. Foi assim que o cartão de encontro
   * compartilhado numa Cabine ficou apontando para o vazio por um PR inteiro.
   *
   * **Fora de produção ele estoura**, para aparecer na primeira vez que
   * alguém abrir a tela em `npm run dev`. Em produção devolve o endereço de
   * sempre: derrubar a página de quem está lendo por um link errado seria
   * trocar um defeito pequeno por um grande.
   *
   * **Isso não vale nas jornadas**, e é bom dizer: elas rodam contra um build
   * de produção, então o estouro fica desligado lá. Quem guarda as jornadas é
   * medir o `href` do link antes de clicar — foi assim que o cartão da Cabine
   * apareceu.
   */
  if (topico.includes(":") && process.env.NODE_ENV !== "production") {
    throw new Error(
      `enderecoDoTopico recebeu "${topico}", que é a conversa de um encontro. ` +
        "Use enderecoDeConversa(comunidade, { slug, eventoId }).",
    );
  }

  return `/c/${comunidade}?t=${encodeURIComponent(topico)}`;
}

/**
 * **Compartilhar** um tópico: o endereço canônico, com o tópico no
 * caminho.
 *
 * **Este não mudou, e não pode mudar.** É ele que carrega a prévia do
 * link (capa, nome, pergunta) e a tela de convite para quem abre sem
 * conta — a porta de entrada do Hub. Quem tem sessão e abre este
 * endereço é levado ao painel; quem não tem vê o convite.
 *
 * Colapsar os dois numa função só foi a primeira ideia, e quebraria o
 * compartilhamento inteiro.
 */
export function enderecoParaCompartilharTopico(comunidade: string, topico: string): string {
  return `/c/${comunidade}/${topico}`;
}

/**
 * **Navegar** até um evento: a aba Eventos com o encontro aberto no centro.
 *
 * Mora aqui pelo mesmo motivo que o endereço de tópico: eram catorze lugares
 * montando o do tópico à mão, e o perigo nunca é trocar catorze strings — é
 * a décima quinta, que nasce na feature seguinte. Um link para o endereço
 * errado **não quebra nada**: ele mostra a lista e leva a pessoa pelo caminho
 * longo, sem erro e sem teste vermelho.
 *
 * A aba vai junto, e não é enfeite: sem ela a pílula acesa seria o Início
 * enquanto o centro mostra um encontro, e voltar à lista deixaria de ser um
 * clique.
 *
 * **Não existe endereço canônico de evento ainda** — nada de
 * `enderecoParaCompartilharEvento`. Ele exigiria rota de caminho, que custa
 * pasta nova ao lado de `[topico]`, entrada nas duas listas de slugs
 * reservados e a renumeração dos tópicos que já existem. Está fora de escopo
 * de propósito, e registrado no plano.
 */
export function enderecoDoEvento(comunidade: string, evento: string): string {
  return `/c/${comunidade}?aba=eventos&evento=${encodeURIComponent(evento)}`;
}

/**
 * **Navegar até uma conversa, seja ela tópico ou encontro.**
 *
 * Esta é a função que os cartões usam, e ela existe porque **a escolha entre
 * os dois endereços é a parte que erraria calada**. Um destaque que aponta
 * para `?t=evento:<id>` não quebra: ele abre a comunidade sem painel nenhum,
 * sem erro no servidor, sem teste vermelho — e o cartão do dia deixa de
 * levar a lugar algum.
 *
 * Por isso a decisão mora aqui, num lugar só, e não em cada lista que
 * desenha um cartão. Era o mesmo argumento de `enderecoDoTopico`: o perigo
 * nunca foi trocar catorze strings, foi a décima quinta.
 *
 * `eventoId` nulo é o caso comum — um tópico — e aí nada muda.
 */
export function enderecoDeConversa(
  comunidade: string,
  conversa: { slug: string; eventoId: string | null },
): string {
  return conversa.eventoId
    ? enderecoDoEvento(comunidade, conversa.eventoId)
    : enderecoDoTopico(comunidade, conversa.slug);
}

/**
 * O endereço de uma tela a partir do caminho dela e da busca que o Next
 * entregou — o `daqui` que o abridor e os links de conversa pedem.
 *
 * Existe para não ter seis versões disto, uma por página, e porque o
 * `searchParams` do App Router entrega `string | string[] | undefined`:
 * jogar isso direto num template produziria `?aba=undefined`.
 */
export function enderecoDaTela(
  caminho: string,
  busca: Record<string, string | string[] | undefined>,
): string {
  const parametros = new URLSearchParams();
  for (const [chave, valor] of Object.entries(busca)) {
    if (typeof valor === "string") parametros.set(chave, valor);
    else if (Array.isArray(valor)) for (const um of valor) parametros.append(chave, um);
  }

  const consulta = parametros.toString();
  return consulta ? `${caminho}?${consulta}` : caminho;
}

/**
 * **A conversa aberta sobre a tela em que a pessoa já está** (item 11 do
 * PDF de correções, 11 de dezembro de 2026: "eu quero ficar na mesma
 * página que estou e o tópico deve abrir acima dela").
 *
 * `daqui` é o endereço da tela que desenha o link, **com a busca**: o
 * `/inicio?filtro=comunidades` inteiro, não só o caminho. É por isso que
 * ele é um parâmetro e não algo descoberto aqui — esta função é chamada do
 * servidor, e no servidor só quem desenha sabe onde está. O link preserva
 * os outros parâmetros da tela, senão abrir um tópico apagaria o filtro
 * que a pessoa escolheu.
 *
 * **Dois formatos, e o segundo é só para fora da comunidade.** Em
 * `/c/<com>` o valor continua sendo o slug nu (`?t=<topico>`), byte a byte
 * o que sempre foi — endereço que já foi compartilhado não muda, e nenhuma
 * jornada precisa ser reescrita. Em qualquer outra tela o valor carrega a
 * comunidade (`?t=<com>/<topico>`), porque ali não há comunidade no
 * caminho de onde tirá-la.
 */
export function enderecoDeConversaDaqui(
  daqui: string,
  comunidade: string,
  conversa: { slug: string; eventoId: string | null },
): string {
  const naComunidade = caminhoDaTela(daqui) === enderecoDaComunidade(comunidade);

  if (conversa.eventoId) {
    const valor = naComunidade ? conversa.eventoId : `${comunidade}/${conversa.eventoId}`;
    /*
      A aba Eventos só existe na comunidade. Mandá-la de outra tela
      acenderia uma aba que aquela tela não tem, e `aba` é parâmetro dela.
    */
    return comOParametro(daqui, "evento", valor, naComunidade ? { aba: "eventos" } : undefined);
  }

  const valor = naComunidade ? conversa.slug : `${comunidade}/${conversa.slug}`;
  return comOParametro(daqui, "t", valor);
}

/**
 * **O que está aberto por cima desta tela**, lido da busca.
 *
 * A precedência entre tópico e encontro mora **aqui**, num lugar só, e é a
 * parte que erraria calada: uma ordem trocada não dá erro, não dá 404 e não
 * deixa teste vermelho — ela só mostra a conversa errada, e quem abriu acha
 * que clicou no lugar errado. Ela vivia em `telaDaComunidade`, que decidia
 * isso para uma tela; desde o item 11 as **seis** telas abrem conversa, e
 * duas cópias divergiriam na primeira.
 *
 * As regras, e o porquê de cada uma:
 *
 * - **há no máximo uma conversa aberta.** Duas dariam duas conversas na
 *   tela, que é o "conteúdo espremido em faixas estreitas" já tentado e
 *   revertido;
 * - **o encontro ganha do tópico**, por ser o mais específico dos dois
 *   endereços — quem clica num encontro acabou de escolher o encontro;
 * - **lixo não derruba a página.** Um `?evento=` que não é identificador é
 *   ignorado, como `?aba=` lixo já cai no Início.
 *
 * `comunidadeDaTela` é a comunidade de `/c/<com>`, e só ela: é o que faz o
 * formato curto do parâmetro continuar valendo.
 */
export type ConversaAberta =
  | { tipo: "topico"; comunidade: string; topico: string }
  | { tipo: "evento"; comunidade: string; evento: string };

/** Identificador de evento: é o uuid da linha, e nada além disso entra. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function conversaAberta(
  busca: { t?: string; evento?: string },
  comunidadeDaTela?: string,
): ConversaAberta | null {
  const doEvento = conversaDoParametro(busca.evento?.trim() || undefined, comunidadeDaTela);
  if (doEvento && UUID.test(doEvento.conversa)) {
    return { tipo: "evento", comunidade: doEvento.comunidade, evento: doEvento.conversa };
  }

  const doTopico = conversaDoParametro(busca.t?.trim() || undefined, comunidadeDaTela);
  if (!doTopico) return null;

  return { tipo: "topico", comunidade: doTopico.comunidade, topico: doTopico.conversa };
}

/**
 * A comunidade e a conversa, a partir do valor de um parâmetro.
 *
 * Valor sem comunidade numa tela que também não tem é endereço inválido:
 * devolve nulo, e o abridor não desenha nada. Nunca 404 — esse é da tela.
 *
 * O corte é no **primeiro** `/`, e isso é seguro porque `hub_slug()` troca
 * tudo que não é `[a-z0-9]` por hífen: nem slug de comunidade nem slug de
 * tópico contém barra.
 */
function conversaDoParametro(
  valor: string | undefined,
  comunidadeDoCaminho?: string,
): { comunidade: string; conversa: string } | null {
  if (!valor) return null;

  const corte = valor.indexOf("/");
  if (corte > 0) {
    return { comunidade: valor.slice(0, corte), conversa: valor.slice(corte + 1) };
  }

  return comunidadeDoCaminho ? { comunidade: comunidadeDoCaminho, conversa: valor } : null;
}

/**
 * O caminho de um endereço, sem a busca.
 *
 * Exportado porque o abridor precisa dele para revalidar: `revalidatePath`
 * trabalha no caminho, e a tela que precisa ser refeita é a que está na
 * frente da pessoa.
 */
export function caminhoDaTela(endereco: string): string {
  const corte = endereco.indexOf("?");
  return corte === -1 ? endereco : endereco.slice(0, corte);
}

/**
 * O mesmo endereço com um parâmetro de conversa trocado.
 *
 * É a receita de `controles-de-topicos.tsx`: copiar o que existe e mexer só
 * no seu, porque montar o endereço do zero apaga a aba e a busca da tela de
 * trás.
 *
 * **Quatro parâmetros saem antes de o novo entrar**, e por dois motivos
 * diferentes. `t` e `evento` porque há no máximo uma conversa aberta: os
 * dois no endereço deixariam quem desenha escolher, e aí são duas conversas
 * ou a errada. `ordem` e `ate` porque pertencem à conversa **anterior** —
 * a ordenação que alguém escolheu num tópico não decide pela pessoa no
 * seguinte, e "já carreguei 40" não significa nada numa conversa que ainda
 * não abriu. É a mesma regra do fechar, em `features/topicos/modal.tsx`.
 */
function comOParametro(
  daqui: string,
  nome: "t" | "evento",
  valor: string,
  extras?: Record<string, string>,
): string {
  const busca = new URLSearchParams(daqui.slice(caminhoDaTela(daqui).length).replace(/^\?/, ""));
  busca.delete("t");
  busca.delete("evento");
  busca.delete("ordem");
  busca.delete("ate");
  for (const [chave, v] of Object.entries(extras ?? {})) busca.set(chave, v);
  busca.set(nome, valor);

  return `${caminhoDaTela(daqui)}?${busca.toString()}`;
}

/**
 * O perfil de alguém — **e o seu tem endereço próprio**.
 *
 * `/perfil` e `/<handle>` mostram a mesma tela, e quem abre o próprio @ é
 * redirecionado para `/perfil`. Essa é a razão desta função existir: um
 * link do dono para `/<handle>?post=x` passa pelo redirecionamento, que
 * **não leva os parâmetros junto** — o painel sumia e ninguém entendia por
 * quê. Aconteceu, e está no `faustao.md`.
 */
export function enderecoDoPerfil(handle: string, souEu: boolean): string {
  return souEu ? "/perfil" : `/${handle}`;
}

/**
 * **Navegar** até um post: o perfil com o painel aberto ao lado.
 *
 * O mesmo par de funções do tópico, pelo mesmo motivo — e a diferença
 * entre elas importa tanto quanto lá. Todo clique dentro do Hub vem parar
 * aqui.
 *
 * `perfil` é o endereço da tela, de `enderecoDoPerfil()`: `/perfil` quando
 * é o seu, `/<handle>` quando é de outra pessoa. O slug já é limpo, mas o
 * parâmetro é público — um `&` nele viraria outro parâmetro na URL.
 */
export function enderecoDoPost(perfil: string, post: string): string {
  return `${perfil}?post=${encodeURIComponent(post)}`;
}

/**
 * **Compartilhar** um post: o endereço canônico, com o post no caminho.
 *
 * É ele que carrega a prévia do link e o que se cola numa conversa. Quem
 * tem sessão e abre este endereço é levado ao painel; quem não tem vê o
 * convite, como no tópico.
 *
 * O endereço é `/<handle>/<post>` e não `/blog/<id>`: o post é da pessoa,
 * e o perfil já mora na raiz. Um primeiro nível novo custaria um @
 * reservado a mais e deixaria quem tivesse `@blog` inalcançável.
 */
export function enderecoParaCompartilharPost(handle: string, post: string): string {
  return `/${handle}/${post}`;
}
