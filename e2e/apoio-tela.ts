import { expect, type Locator, type Page } from "@playwright/test";
import { color, colorDark } from "@/design/tokens";

/**
 * O aviso da tela, sem o anunciador de rota do Next.
 *
 * O Next mantém um `<div role="alert">` vazio na página para anunciar troca
 * de rota a quem usa leitor de tela. Ele casa com `getByRole("alert")` e
 * derruba o teste por ambiguidade — ou, pior, casa sozinho e o teste espera
 * cinco segundos por um texto que está no elemento ao lado.
 *
 * Caí nisso três vezes: F07, F08 e F09. Nas duas primeiras eu corrigi com um
 * comentário no arquivo, e o comentário não estava lá quando escrevi o
 * arquivo seguinte. Por isso virou função: agora o jeito certo é o mais
 * curto de escrever.
 */
export function alerta(escopo: Page | Locator): Locator {
  // Seletor de atributo, e não `getByRole(...).locator(...)`: aquele procura
  // **dentro** do que casou, em vez de tirar um dos casamentos.
  return escopo.locator('[role="alert"]:not(#__next-route-announcer__)');
}

/**
 * Uma resposta **publicada**, e não o que está na caixa de digitar.
 *
 * `getByText` casa com o conteúdo de um `<textarea>`. Então
 * `getByText("minha resposta")` fica verde com o texto ainda no campo, antes
 * de ser enviado — e um teste assim passa mesmo quando o envio falha. Foi
 * exatamente o que escondeu uma falha de envio até a CI reclamar.
 *
 * O cartão de resposta é um `<article>`; procurar lá dentro só acha o que
 * foi publicado de verdade.
 */
export function respostaPublicada(escopo: Page, texto: string): Locator {
  return escopo.locator("article").filter({ hasText: texto });
}

/**
 * Espera o cadastro terminar e cair em "/boas-vindas".
 *
 * Criar conta é lento de verdade: o Supabase local gasta segundos só no hash
 * da senha, e com a suíte inteira rodando em série isso passa dos 5 s padrão
 * do Playwright. Quando estourava, a falha dizia "esperava /boas-vindas,
 * recebi /criar-conta" — que parece defeito de redirecionamento e é só
 * lentidão, com o botão ainda em "Criando…".
 *
 * Por isso é função e não um timeout escrito em cada arquivo: o jeito certo
 * precisa ser o mais curto de escrever, senão o próximo arquivo volta ao
 * padrão de 5 s.
 */
export async function cadastroConcluido(page: Page): Promise<void> {
  await page.waitForURL(/\/boas-vindas/, { timeout: 30_000 });
}

/**
 * Escolhe comunidades no onboarding (RN31 exige 3).
 *
 * Existe como função porque o seletor dela já quebrou a suíte inteira uma
 * vez: o grupo se chamava "Comunidades de <Universo>", a F12.1 tirou o
 * Universo e o rótulo virou "Comunidades". Os dez arquivos de jornada
 * entravam no app por aqui, e cada um ficou esperando um grupo que não
 * existia mais — vinte minutos de CI até estourar o limite, sem dizer qual
 * teste travou.
 *
 * Um seletor repetido em dez arquivos é um seletor que vai quebrar dez
 * vezes. Este é o mesmo remédio do `alerta()` e do `cadastroConcluido()`.
 */
export async function escolherComunidades(page: Page, quantas = 3): Promise<void> {
  for (let i = 0; i < quantas; i += 1) {
    await page
      .getByRole("group", { name: "Comunidades", exact: true })
      .getByRole("button", { pressed: false })
      .first()
      .click();
  }
}

/** Quantos cards tem a apresentação. O último é o da escolha de comunidades. */
export const CARDS_DA_APRESENTACAO = 7;

/**
 * Anda a apresentação até o último card, o da escolha de comunidades.
 *
 * Os chips só existem lá, e os cards fora da tela são `inert` — tentar
 * clicar antes de chegar falha com "elemento não recebe eventos", que não
 * diz nada sobre o que estava errado.
 */
export async function avancarApresentacao(page: Page): Promise<void> {
  const proximo = page.getByRole("button", { name: "Próximo card" });
  for (let i = 1; i < CARDS_DA_APRESENTACAO; i += 1) {
    await proximo.click();
  }
}

/**
 * Atravessa o onboarding inteiro: os sete cards, as 3 comunidades, "Iniciar
 * Jornada" e o pedido de notificações.
 *
 * É a porta de entrada das jornadas. Existe como função única porque o
 * caminho já mudou duas vezes — a F12.1 trocou o rótulo do grupo de chips, e
 * a apresentação em carrossel trocou a tela inteira. Nas duas vezes o passo
 * estava copiado em quinze arquivos.
 *
 * Não espera o destino: quem chama decide se é o Início ou o tópico do
 * convite.
 */
export async function concluirOnboarding(page: Page, quantas = 3): Promise<void> {
  await avancarApresentacao(page);
  await escolherComunidades(page, quantas);
  await page.getByRole("button", { name: "Iniciar Jornada" }).click();
  await page.getByRole("button", { name: "Agora não" }).click();
}

/**
 * Preenche e envia a tela de criar comunidade (tela 13).
 *
 * Existe pelo mesmo motivo do `escolherComunidades()`: o passo estava
 * copiado em seis arquivos, e quando a F12.1 tirou o campo Universo do
 * formulário os seis ficaram esperando um `<select>` que não existe mais.
 *
 * Não espera a navegação: quem chama decide se quer o endereço novo ou se
 * está testando a recusa por nome repetido.
 */
export async function preencherNovaComunidade(
  page: Page,
  nome: string,
  intro = "Comunidade criada pelo teste de jornada.",
): Promise<void> {
  await page.goto("/comunidades/nova");
  await page.getByLabel("Nome").fill(nome);
  await page.getByLabel("Intro").fill(intro);
  await page.getByRole("button", { name: "Criar comunidade" }).click();
}

/**
 * Abre o perfil de alguém e segue.
 *
 * Existe porque o botão já mudou de forma: era um botão largo escrito
 * "Seguir" e, na F18, virou um botão redondo só de ícone, cujo nome
 * acessível é "Seguir <nome>". Três arquivos de jornada montavam cenário
 * com o seletor antigo, e os três quebraram juntos — o mesmo remédio do
 * `concluirOnboarding()` e do `escolherComunidades()`.
 *
 * Procura dentro do conteúdo: a barra de navegação tem os próprios botões.
 */
export async function seguirNoPerfil(page: Page, handle: string): Promise<void> {
  await page.goto(`/${handle}`);

  const conteudo = page.getByRole("main");
  await conteudo.getByRole("button", { name: /^Seguir / }).click();
  await expect(conteudo.getByRole("button", { name: /^Seguindo / })).toBeVisible();
}

/**
 * Abre a aba Convites da lista.
 *
 * Os convites deixaram de ficar empilhados com as conversas: eles moram
 * numa aba, com o número ao lado. Sem este passo, procurar por um convite
 * procura numa aba que não está aberta — e o erro que aparece é "não
 * encontrei o link", que parece defeito do convite.
 *
 * Subiu de `cabines.spec.ts` para cá quando um segundo arquivo precisou
 * dele, pelo mesmo motivo de sempre: seletor repetido é seletor que quebra
 * em vários lugares no dia em que a tela mudar.
 */
export async function abrirConvites(page: Page): Promise<void> {
  await page.getByRole("tab", { name: /^Convites/ }).click();
}

/**
 * O campo de escrever uma contribuição.
 *
 * Centralizado porque **o rótulo já mudou uma vez**: "Sua resposta" virou
 * "Sua contribuição" na rodada do protótipo v6, e trinta e três jornadas
 * reprovaram de uma vez, em oito arquivos. O Faustão já registrava o
 * padrão — mudou rótulo de tela, os testes entram por ele — e a correção é
 * esta: um lugar só por onde todos entram.
 */
export function campoDeContribuicao(escopo: Page | Locator) {
  /*
   * `exact` não é zelo: sem ele, `getByLabel` casa por trecho, e o botão
   * do menu de uma contribuição publicada — "Opções da sua contribuição" —
   * casa também. O teste passava aqui e reprovava na CI, porque aqui a
   * asserção corria antes de o cartão da contribuição aparecer.
   */
  return escopo.getByLabel("Sua contribuição", { exact: true });
}

/**
 * Abre a janela de criar tópico e preenche os dois campos (RN08).
 *
 * **Criar tópico era uma página e virou janela**, por correção do PO em 31
 * de outubro, e os rótulos mudaram junto: "Nome" virou "Título" e
 * "Descrição" virou "Abertura". Onze jornadas, em oito arquivos, entravam
 * pelos rótulos antigos.
 *
 * É exatamente o caso do `campoDeContribuicao()` logo acima, e o Faustão já
 * registra o padrão: rótulo de tela muda, e quem entra por ele quebra em
 * bloco. Então os onze passam por aqui.
 *
 * `/c/<slug>/novo` continua valendo e redireciona para a comunidade com a
 * janela aberta — é por lá que a função entra, porque é o caminho que vem
 * de fora.
 */
export async function criarTopico(
  page: Page,
  comunidade: string,
  titulo: string,
  abertura = "Uma pergunta de abertura.",
): Promise<void> {
  await page.goto(`${comunidade}/novo`);

  const janela = page.getByRole("dialog", { name: "Novo tópico" });
  await expect(janela).toBeVisible();

  await janela.getByLabel("Título").fill(titulo);
  await janela.getByLabel("Abertura").fill(abertura);
  await janela.getByRole("button", { name: "Criar tópico" }).click();
}

/**
 * O botão de enviar uma contribuição.
 *
 * Centralizado porque **é a terceira vez** que um rótulo de tela muda e os
 * testes entram por ele: "Sua resposta" virou "Sua contribuição", "Nome"
 * virou "Título", e agora "Responder" virou "Contribuir" — o substantivo
 * havia mudado na rodada de acabamento e o verbo ficou atrás, dizendo uma
 * coisa onde o campo dizia outra.
 *
 * Vinte e três jornadas, em oito arquivos, entravam pelo nome antigo. O
 * Faustão registra o padrão na prática 17 da seção 6, e esta função é o
 * remédio: um caminho só.
 *
 * `escopo` porque o botão existe no painel do tópico e na página inteira, e
 * o cartão de destaque tem um link com o mesmo nome.
 */
export function botaoDeContribuir(escopo: Page | Locator) {
  return escopo.getByRole("button", { name: "Contribuir", exact: true });
}

/**
 * Quem recebe o clique no meio deste elemento: o modal ou a página atrás?
 *
 * Desde 11 de dezembro de 2026 o tópico e o encontro abrem numa `Janela`,
 * e o véu dela cobre **toda** a página — a lista, a barra de abas, a busca,
 * os filtros e a barra lateral. A página atrás continua **visível**, que é
 * o que sustenta "ela não sai de onde estava", e é por isso que
 * `toBeVisible` não responde nada aqui: o que mudou é quem recebe o
 * clique.
 *
 * Mora no apoio porque três arquivos precisam da mesma medida, e porque as
 * duas armadilhas dela já cobraram:
 *
 * - **tentar clicar não serve como medida.** O Playwright espera o alvo
 *   ficar clicável e reprova com "timeout", que não diz o que está na
 *   frente — e custa um minuto por asserção;
 * - **o ponto medido é o centro do que está dentro da janela**, não o
 *   centro do elemento. Com o véu a rolagem está travada, então um cartão
 *   que desce abaixo da dobra tem o centro fora da janela, e ali
 *   `elementFromPoint` devolve `null`. Se nada da caixa estiver na janela,
 *   isto devolve `"fora da janela"` — veredito por ausência é o que não
 *   pode acontecer;
 * - **o véu é o pai do diálogo, não um descendente**, então
 *   `closest('[role="dialog"]')` devolve `null` em cima dele. A pergunta é
 *   se o ponto caiu no portal da janela, que é o diálogo mais quem o
 *   envolve.
 */
export async function quemRecebeOClique(page: Page, alvo: Locator) {
  await expect(alvo).toBeVisible();
  const caixa = (await alvo.boundingBox())!;
  return page.evaluate(
    ([esquerda, topo, direita, base]) => {
      const x1 = Math.max(esquerda, 0);
      const y1 = Math.max(topo, 0);
      const x2 = Math.min(direita, innerWidth);
      const y2 = Math.min(base, innerHeight);
      if (x2 <= x1 || y2 <= y1) return "fora da janela";

      const el = document.elementFromPoint((x1 + x2) / 2, (y1 + y2) / 2);
      if (!el) return "nada";

      const dialogo = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (!dialogo) return "sem diálogo";
      return el === dialogo.parentElement || dialogo.contains(el) ? "modal" : "pagina";
    },
    [caixa.x, caixa.y, caixa.x + caixa.width, caixa.y + caixa.height] as const,
  );
}

/**
 * Espera o tópico estar aberto — **no modal**, que é a única forma
 * desde 6 de novembro de 2026.
 *
 * Criar um tópico, clicar num da lista ou abrir um link compartilhado
 * acabam todos num `?t=`. O endereço com o tópico no caminho continua
 * existindo e **redireciona** para cá — por isso a espera é pelo
 * parâmetro, e não pelo caminho.
 *
 * **E o valor tem dois formatos**, desde 11 de dezembro de 2026: dentro de
 * `/c/<com>` ele é o slug nu; fora dela leva a comunidade junto
 * (`?t=<com>/<topico>`), porque a conversa abre sobre a tela em que a
 * pessoa está e ali não há comunidade no caminho. Comparar o valor inteiro
 * com o slug deixou **três jornadas** esperando 60 segundos por um endereço
 * que já estava na tela — e a falha dizia "timeout", não "formato".
 */
export async function esperarTopicoNoPainel(page: Page, slug?: string) {
  await page.waitForURL((url) => {
    const t = url.searchParams.get("t");
    if (t === null) return false;
    const corte = t.indexOf("/");
    return slug === undefined || (corte === -1 ? t : t.slice(corte + 1)) === slug;
  });
}

/**
 * O endereço atual com o parâmetro: `/c/<com>?t=<topico>`.
 *
 * Desde que o tópico só abre no painel, guardar só o `pathname` depois de
 * criar um devolve a **comunidade** — voltar para lá abriria a lista sem
 * o tópico, e o teste mediria outra tela sem reclamar.
 */
export function enderecoAtual(page: Page): string {
  const url = new URL(page.url());
  return `${url.pathname}${url.search}`;
}

/**
 * O campo de arquivo **da caixa de contribuição**.
 *
 * `input[name="imagem"]` não basta: a capa editável da comunidade usa o
 * mesmo nome, e desde que o tópico abre no painel **sobre** a comunidade
 * os dois estão na mesma tela. O que distingue é o formulário — só o da
 * contribuição tem o `textarea` do texto.
 */
export function campoDeImagemDaContribuicao(escopo: Page | Locator): Locator {
  return escopo.locator('form:has(textarea[name="text"]) input[name="imagem"]');
}

/*
 * ---------------------------------------------------------------------------
 * Cadastro e sessão
 * ---------------------------------------------------------------------------
 *
 * **Isto estava privado, e repetido.**
 *
 * As funções abaixo viviam dentro de `e2e/autenticacao.spec.ts`, e o bloco de
 * cadastro aparecia escrito à mão em **nove** outras jornadas — cada uma com
 * a sua cópia de `"senhaboa123"`, do preenchimento dos cinco campos e do
 * clique em Continuar. Seletor repetido em nove arquivos é seletor que, no dia
 * em que o formulário mudar, quebra nove jornadas de uma vez e manda alguém
 * consertar o mesmo erro nove vezes.
 *
 * Elas sobem para cá porque o gerador das páginas de referência
 * (`npm run referencia`) precisa criar três contas antes de capturar
 * qualquer tela, e copiar o bloco uma décima vez seria o pior momento
 * possível para fazer isso.
 *
 * **As nove jornadas não foram migradas junto, de propósito.** Seria um diff
 * de nove arquivos que não entrega nada ao que está sendo feito, e vários
 * desses testes usam variantes próprias para medir recusas — senha curta,
 * idade abaixo do mínimo, @ repetido. A migração está registrada em
 * `docs/pendencias.md`.
 */

/**
 * A senha das contas de teste.
 *
 * Literal de propósito: o que se mede aqui é a tela, não a senha. Gerar uma
 * aleatória tiraria a possibilidade de entrar à mão numa conta criada por uma
 * jornada para ver o que ela deixou na tela — que é como metade dos defeitos
 * desta suíte foi encontrada.
 */
export const SENHA_DE_TESTE = "senhaboa123";

/** Email único por execução, para uma conta não herdar a de outra. */
export function novoEmail(prefixo: string): string {
  return `${prefixo}-${Date.now()}-${Math.floor(Math.random() * 10_000)}@teste.hub`;
}

/**
 * Um @ livre. O cadastro exige um desde 10 de outubro de 2026.
 *
 * **O prefixo é limpo aqui, e não na confiança de quem chama.** O @ aceita só
 * minúsculas, números e `_` (`handleSchema`), e um prefixo como `ref-lia`
 * produzia um @ com hífen: o formulário recusava e a captura ficava trinta
 * segundos esperando uma navegação que nunca vinha — um tempo esgotado
 * apontando para `waitForURL`, a trinta linhas da causa.
 */
export function novoHandle(prefixo = "p"): string {
  const limpo = prefixo.toLowerCase().replace(/[^a-z0-9_]/g, "") || "p";
  return `${limpo}${Date.now() % 100000}${Math.floor(Math.random() * 100)}`.slice(0, 20);
}

/** Data de nascimento de quem tem a idade indicada. */
export function nascimentoComIdade(anos: number): string {
  const hoje = new Date();
  return new Date(Date.UTC(hoje.getUTCFullYear() - anos, 0, 15)).toISOString().slice(0, 10);
}

/**
 * Nascimento de quem passa com folga da idade mínima.
 *
 * **25 anos, e não a idade mínima.** Teste que nasce na fronteira reprova no
 * dia em que a fronteira muda — e ela mudou duas vezes em 2026, de 16 para 18
 * e de volta para 16. A fronteira tem testes próprios em
 * `autenticacao.spec.ts`, que leem `MINIMUM_AGE`; aqui o que se quer é só uma
 * conta que entre.
 */
export const nascimentoAdulto = (): string => nascimentoComIdade(25);

/** Marca a caixa dos Termos, conferindo os dois estados. */
export async function aceitarTermos(page: Page): Promise<void> {
  const caixa = page.getByRole("checkbox");
  await expect(caixa).toHaveAttribute("aria-checked", "false");
  await caixa.click();
  await expect(caixa).toHaveAttribute("aria-checked", "true");
}

/** Preenche os cinco campos do cadastro, sem enviar. */
export async function preencherCadastro(
  page: Page,
  dados: { nome: string; email: string; senha: string; nascimento: string; handle?: string },
): Promise<void> {
  await page.getByLabel("Nome completo").fill(dados.nome);
  await page.getByLabel("Email").fill(dados.email);
  await page.getByLabel("@").fill(dados.handle ?? novoHandle());
  await page.getByLabel("Senha", { exact: true }).fill(dados.senha);
  await page.getByLabel("Data de nascimento").fill(dados.nascimento);
}

/** Dados de uma conta criada, para quem precisa do @ depois. */
export type ContaCriada = { nome: string; email: string; handle: string; senha: string };

/**
 * Cria uma conta e conclui o onboarding, deixando a sessão aberta no Início.
 *
 * O onboarding entra porque a RN31 o torna obrigatório: sem concluir, a
 * pessoa não chega a tela nenhuma de dentro. Quem quiser capturar o
 * onboarding em si usa `preencherCadastro` e segue à mão.
 */
export async function criarConta(
  page: Page,
  dados: { nome: string; prefixo: string; handle?: string; quantasComunidades?: number },
): Promise<ContaCriada> {
  const conta: ContaCriada = {
    nome: dados.nome,
    email: novoEmail(dados.prefixo),
    handle: dados.handle ?? novoHandle(dados.prefixo.slice(0, 4)),
    senha: SENHA_DE_TESTE,
  };

  await page.goto("/criar-conta");
  await preencherCadastro(page, {
    nome: conta.nome,
    email: conta.email,
    senha: conta.senha,
    nascimento: nascimentoAdulto(),
    handle: conta.handle,
  });
  await aceitarTermos(page);
  await page.getByRole("button", { name: "Continuar" }).click();

  await cadastroConcluido(page);
  await concluirOnboarding(page, dados.quantasComunidades ?? 3);
  await expect(page).toHaveURL(/\/inicio/);

  return conta;
}

/** Entra numa conta que já existe, pelo email ou pelo @. */
export async function entrarComSenha(
  page: Page,
  identificador: string,
  senha = SENHA_DE_TESTE,
): Promise<void> {
  await page.goto("/entrar");
  await page.getByLabel("Email ou @").fill(identificador);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/inicio/);
}

/** Sai da conta. O botão mora em Configurações desde a F11. */
export async function sair(page: Page): Promise<void> {
  await page.goto("/configuracoes");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/$/);
}

/**
 * Os textos de uma tela que **reprovam** o contraste do WCAG, medidos no
 * navegador.
 *
 * Mora aqui porque duas specs o usam: a galeria, em `design-system.spec.ts`,
 * e o Início, em `inicio.spec.ts`. Duplicar sessenta linhas de medição
 * garantiria que uma das duas ficaria para trás na primeira correção.
 *
 * Duas escolhas que valem estar escritas:
 *
 * - **o tema é aplicado depois do carregamento.** O Next reescreve o `class`
 *   do `<html>` na hidratação, e uma classe posta num `addInitScript`
 *   desaparece sem aviso: a rodada fica verde medindo o claro duas vezes. Foi
 *   medido — o fundo do corpo continuava `#F1EEFF` com a classe "aplicada";
 * - **o fundo é o primeiro ancestral opaco**, não o do próprio elemento.
 *   Quase todo texto do Hub está num elemento sem fundo próprio.
 *
 * O limite é o do WCAG: 4,5:1, ou 3:1 quando o texto é grande (24 px, ou
 * 18,66 px em negrito). A tolerância de 0,05 cobre o arredondamento da cor
 * computada.
 */
export const TEMAS_DA_TELA = ["claro", "escuro"] as const;

/**
 * O fundo da página em cada tema, **tirado do token** e não escrito à mão.
 *
 * Ele era `"rgb(14, 12, 24)"` literal, nos dois lugares que conferem se o
 * tema aplicou. Em 4 de dezembro de 2026 o escuro subiu um degrau — o
 * `surfacePage` foi para #14111F — e os dois literais derrubaram **seis
 * jornadas** dizendo "o tema escuro não aplicou", o que era o contrário da
 * verdade: ele aplicou, e aplicou o valor novo.
 *
 * Uma cor de token escrita à mão numa jornada é uma segunda fonte da mesma
 * verdade. Daqui ela vem de `design/tokens.ts`, que é gerado do JSON, então
 * mudar a paleta deixa de ser capaz de reprovar uma jornada que não fala de
 * paleta nenhuma.
 */
export function fundoDaPagina(tema: "claro" | "escuro"): string {
  return `rgb(${canaisDaCor("surfacePage", tema)})`;
}

/**
 * Os três canais de uma cor de token, como o navegador os escreve: `"166,
 * 156, 251"`.
 *
 * É a forma de medir uma cor que pode vir **com transparência**: o anel da
 * própria contribuição é `rgba(..., 0.4)`, e comparar com `rgb(...)` não
 * casa. Os canais casam nos dois casos, e continuam vindo do token.
 */
export function canaisDaCor(nome: keyof typeof color, tema: "claro" | "escuro"): string {
  const hex = (tema === "escuro" ? colorDark[nome] : undefined) ?? color[nome];
  const canal = (de: number) => Number.parseInt(hex.slice(de, de + 2), 16);

  return `${canal(1)}, ${canal(3)}, ${canal(5)}`;
}

export async function aplicarTemaNaTela(page: Page, tema: "claro" | "escuro") {
  await page.evaluate(
    (t) => document.documentElement.classList.toggle("escuro", t === "escuro"),
    tema,
  );

  /*
    O tema aplicou de verdade? Sem esta conferência, a medida fica satisfeita
    pelo claro medido duas vezes — e passa verde com o escuro quebrado.
  */
  const fundo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const esperado = fundoDaPagina(tema);
  if (fundo !== esperado) {
    throw new Error(`o tema ${tema} não aplicou: o fundo do corpo é ${fundo}`);
  }
}

export async function textosQueReprovamContraste(page: Page) {
  return page.evaluate(() => {
    function luminancia(cor: string) {
      const canais = (cor.match(/[\d.]+/g) ?? []).map(Number).slice(0, 3);
      const [r, g, b] = canais.map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    }

    /** O primeiro ancestral com fundo opaco: é ele que o olho vê. */
    function fundoEfetivo(elemento: Element) {
      let no: Element | null = elemento;
      while (no && no !== document.documentElement) {
        const cor = getComputedStyle(no).backgroundColor;
        const canais = cor.match(/[\d.]+/g);
        if (canais && (canais.length < 4 || Number(canais[3]) > 0.5)) return cor;
        no = no.parentElement;
      }
      return getComputedStyle(document.body).backgroundColor;
    }

    const ruins: {
      classe: string;
      texto: string;
      razao: number;
      frente: string;
      fundo: string;
    }[] = [];

    for (const elemento of document.querySelectorAll("body *")) {
      const temTexto = [...elemento.childNodes].some(
        (no) => no.nodeType === Node.TEXT_NODE && (no.textContent ?? "").trim().length > 1,
      );
      if (!temTexto) continue;

      const estilo = getComputedStyle(elemento);
      if (estilo.visibility === "hidden" || estilo.display === "none") continue;
      if (Number(estilo.opacity) < 0.3) continue;
      if (!elemento.getClientRects().length) continue;
      // Texto só para leitor de tela não tem contraste a cumprir.
      if (elemento.closest(".sr-only")) continue;
      /*
          A capa é a exceção medida, e é exceção da **medida**, não da regra.
          O que fica atrás do título é o degradê do véu, que é
          `background-image` e não `background-color`: a subida de ancestrais
          não o vê e encontra o `bg-lavender` da capa. Medido com um pixel em
          30 de novembro de 2026, o fundo real atrás do título é #3F3A64 e o
          branco sobre ele dá cerca de 10:1.
        */
      if (elemento.closest(".min-h-cover")) continue;
      /*
          A faixa de controles do ajuste de imagem, pelo mesmo motivo: o que
          está atrás do rótulo é o degradê do véu, que é `background-image`, e
          a subida de ancestrais não o vê.

          Eu cheguei a registrar isto como defeito — o rótulo fica no alto da
          faixa, onde o degradê já é quase transparente — e o PO conferiu na
          tela em 30 de novembro de 2026: **está certo**. A exceção é da
          medida, não da regra, e a pendência saiu da lista.
        */
      if (elemento.closest("[data-controles]")) continue;

      const frente = estilo.color;
      const fundo = fundoEfetivo(elemento);
      const [claro, escuro] = [luminancia(frente), luminancia(fundo)].sort((a, b) => b - a);
      const razao = (claro! + 0.05) / (escuro! + 0.05);

      const tamanho = Number.parseFloat(estilo.fontSize);
      const grande = tamanho >= 24 || (tamanho >= 18.66 && Number(estilo.fontWeight) >= 700);
      const limite = grande ? 3 : 4.5;

      if (razao < limite - 0.05)
        ruins.push({
          classe: String(elemento.className).slice(0, 110),
          texto: (elemento.textContent ?? "").trim().slice(0, 40),
          razao: Number(razao.toFixed(2)),
          frente,
          fundo,
        });
    }

    return ruins;
  });
}

/**
 * Espera o React assumir um elemento antes de agir sobre ele.
 *
 * **O HTML chega antes dos manipuladores.** Toda rota do Hub é renderizada
 * no servidor (`force-dynamic`), então o campo já está na página — com
 * rótulo, com `name`, alcançável por `getByLabel` — segundos antes de o
 * pacote do cliente hidratar. Entre as duas coisas, o elemento **existe e
 * não responde**.
 *
 * Isso derrubou a jornada da foto de perfil: `setInputFiles` punha o
 * arquivo no `<input>` e disparava o `change`, e o `onChange` do React
 * ainda não estava lá para ouvir. O arquivo ficava no campo (medido:
 * `files.length` é 1), a prévia nunca aparecia, e **nada reclamava** — nem
 * erro de página, nem aviso no console. Na CI passava, porque a máquina é
 * mais lenta a ponto de o pacote chegar primeiro.
 *
 * A espera é **positiva e medida**: o React 19 pendura `__reactFiber$` e
 * `__reactProps$` no nó que hidrata, e é exatamente a coisa de que
 * precisamos — o manipulador existir. Um `waitForTimeout` responderia a
 * mesma pergunta por sorte.
 */
export async function hidratado(alvo: Locator): Promise<void> {
  await expect
    .poll(() => alvo.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__react"))), {
      message: "o React não assumiu o elemento: a tela ainda não responde a clique nem a digitação",
    })
    .toBe(true);
}
