import { color, colorDark } from "@/design/tokens";

/**
 * O tema claro e escuro do Hub, num lugar só.
 *
 * **Sem `"use client"`**, como `lib/status.ts` e `lib/idade.ts`: este arquivo
 * atravessa as camadas. O script que roda antes da primeira pintura é texto
 * montado no servidor, o interruptor da barra é componente de cliente, e as
 * Configurações são uma página de servidor que desenha um dos dois. Escritos
 * em três lugares, o nome da chave e o da classe divergiriam na primeira
 * edição — e divergir aqui não dá erro: dá um interruptor que não pinta nada.
 *
 * Ele importa de `design/tokens`, que é só constantes geradas. Nada de
 * `lib/data/` — um reexport dali arrasta o Prisma para o pacote do navegador.
 *
 * ## A decisão que molda tudo: uma classe só
 *
 * São três escolhas na tela (Sistema, Claro, Escuro) e **dois estados no
 * `<html>`**: com a classe `escuro`, ou sem ela. "Sistema" não é um valor
 * guardado — é a **ausência** da chave, e quem a traduz em classe é o script,
 * consultando `prefers-color-scheme`.
 *
 * A alternativa era o CSS responder a dois gatilhos: a classe e a media
 * query. Ela custa escrever **toda** regra escura duas vezes — e o tema
 * escuro do Hub não é só a troca de cor: tem o filete do cartão de destaque,
 * o anel da sua contribuição e o brilho reduzido das imagens. A primeira
 * regra que alguém esquecesse de duplicar sumiria em silêncio, e sumiria
 * exatamente para quem configurou o computador no escuro e nunca pediu nada
 * ao Hub — o grupo que ninguém testa.
 *
 * O preço é honesto e está escrito: **sem JavaScript, o Hub é claro.** A
 * preferência do sistema deixa de ser atendida. Para um app que é todo
 * Server Components com ilhas de cliente, e em que a Cabine não existe sem
 * JavaScript, é o lado certo da troca.
 */

/** Onde a escolha explícita fica guardada, no navegador de quem escolheu. */
export const CHAVE_DO_TEMA = "hub-tema";

/** A classe no `<html>` que acende o tema escuro em `design/tokens.css`. */
export const CLASSE_DO_ESCURO = "escuro";

/** As três opções que as Configurações oferecem. */
export const TEMAS = ["sistema", "claro", "escuro"] as const;
export type Tema = (typeof TEMAS)[number];

/**
 * O que o navegador guarda: nunca `"sistema"`.
 *
 * Guardar a palavra "sistema" seria guardar "não guardei nada", e criaria um
 * quarto estado — chave ausente e chave igual a "sistema" teriam de ser
 * tratadas igual em todo lugar que lê. Voltar para Sistema **apaga** a chave.
 */
export type TemaGuardado = Exclude<Tema, "sistema">;

export function ehTemaGuardado(valor: unknown): valor is TemaGuardado {
  return valor === "claro" || valor === "escuro";
}

/**
 * A cor da barra do navegador na PWA instalada, por tema.
 *
 * O `??` existe porque `colorDark` é `Record<string, string>`, e não um objeto
 * literal: ele é assim para o teste de contraste poder olhar o **tamanho**
 * dele e saber se o tema escuro foi decidido. O gerador só aceita 0 ou todos
 * os valores, então na prática a chave existe sempre que o escuro existe.
 */
export const COR_DA_BARRA: Record<TemaGuardado, string> = {
  claro: color.surfacePage,
  escuro: colorDark.surfacePage ?? color.surfacePage,
};

/**
 * A cor da barra, por tema — e **sem indexar por variável**.
 *
 * O lint do Hub barra `COR_DA_BARRA[efetivo]`, e tem razão: indexar um objeto
 * por um valor que vem de fora é como se chega a `__proto__`. Aqui o valor é
 * de um tipo de dois casos, então o `switch` não custa nada e diz o mesmo.
 */
export function corDaBarra(efetivo: TemaGuardado): string {
  switch (efetivo) {
    case "escuro":
      return COR_DA_BARRA.escuro;
    case "claro":
      return COR_DA_BARRA.claro;
  }
}

/**
 * A escolha guardada, ou `"sistema"` quando não há nenhuma.
 *
 * Em `try/catch` porque `localStorage` **estoura**, não devolve nulo: numa
 * janela anônima ou com dados do site bloqueados, o acesso levanta exceção. E
 * uma exceção aqui derrubaria a árvore inteira de componentes de cliente, o
 * que é um app branco por causa de uma preferência de cor.
 */
export function temaGuardado(): Tema {
  try {
    const valor = localStorage.getItem(CHAVE_DO_TEMA);
    return ehTemaGuardado(valor) ? valor : "sistema";
  } catch {
    return "sistema";
  }
}

export function guardarTema(tema: Tema): void {
  try {
    if (tema === "sistema") localStorage.removeItem(CHAVE_DO_TEMA);
    else localStorage.setItem(CHAVE_DO_TEMA, tema);
  } catch {
    /* Não conseguir guardar não impede de aplicar: a sessão vale. */
  }
}

/** A consulta ao sistema, isolada para o resto não precisar saber a sintaxe. */
export function sistemaPedeEscuro(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

/** A escolha resolvida: o que a tela realmente mostra. */
export function temaEfetivo(tema: Tema): TemaGuardado {
  if (tema !== "sistema") return tema;
  return sistemaPedeEscuro() ? "escuro" : "claro";
}

/**
 * Põe ou tira a classe no `<html>`. **E só isso.**
 *
 * A primeira versão também acertava o `<meta name="theme-color">` daqui:
 * removia os que o Next emite com `media` e criava um sem. Isso **quebrou o
 * app**, e o modo como quebrou vale estar escrito.
 *
 * Os `<meta>` do `<head>` são nós **do React** — ele os renderiza e os
 * reconcilia a cada navegação. Removê-los por fora deixa a árvore do React
 * discordando do DOM, e a próxima navegação do cliente falha: o roteador para
 * de funcionar. O sintoma não aponta para cá de jeito nenhum — sete jornadas
 * reprovaram com "o botão Próximo card nunca apareceu" e com "@ já está em
 * uso", porque depois de criar a conta a pessoa voltava para a tela de
 * entrada. Nenhum erro no console.
 *
 * Quem desenha o `<meta>` agora é o React, dentro do `TemaProvider`. A regra
 * geral: **o `<head>` é do React, e quem quer mexer nele renderiza.**
 */
export function aplicarTema(efetivo: TemaGuardado): void {
  document.documentElement.classList.toggle(CLASSE_DO_ESCURO, efetivo === "escuro");
}

/**
 * O script que roda **antes da primeira pintura**, montado daqui.
 *
 * Ele é texto, e não uma função compilada, porque precisa executar enquanto o
 * navegador ainda está lendo o HTML — antes de o React existir. O guia do
 * Next (`preventing-flash-before-hydration`) descreve exatamente esta técnica,
 * e três coisas dele valem estar escritas aqui:
 *
 * 1. **`suppressHydrationWarning` no `<html>` é obrigatório.** Sem ele o React
 *    trata a classe que este script pôs como erro de hidratação, reconstrói o
 *    DOM a partir do que ele renderizou e **apaga a classe** — a tela pisca
 *    branca e escurece depois. Foi medido em 30 de novembro de 2026, com um
 *    build de produção: a classe simplesmente não estava mais lá;
 * 2. **em desenvolvimento, o modo estrito do React remonta uma vez** e, nessa
 *    remontagem, zera os atributos de `<html>`, `<head>` e `<body>` para só os
 *    que vêm do JSX — apagando esta classe. Em produção não acontece. Quem
 *    conserta é o `useLayoutEffect` do `TemaProvider`, que reaplica: sem ele, o
 *    tema escuro funcionaria em produção e falharia na máquina de quem
 *    desenvolve, que é a pior combinação possível para encontrar o defeito;
 * 3. **ele precisa do nonce da CSP.** `script-src` não tem `'unsafe-inline'`,
 *    e este é o primeiro script embutido próprio do Hub. O `proxy.ts` já põe o
 *    nonce em `x-nonce`; quem o lê e repassa é o `app/layout.tsx`.
 *
 * É curto de propósito: ele bloqueia a pintura, e tudo que não for
 * imprescindível aqui é tempo de tela branca para todo mundo.
 */
export function scriptDoTema(): string {
  return (
    `(function(){try{` +
    `var t=localStorage.getItem(${JSON.stringify(CHAVE_DO_TEMA)});` +
    `var e=t==="escuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches);` +
    `document.documentElement.classList.toggle(${JSON.stringify(CLASSE_DO_ESCURO)},e)` +
    `}catch(x){}})()`
  );
}

/** O rótulo do interruptor: ele diz **para onde vai**, não onde está. */
export function rotuloDoInterruptor(efetivo: TemaGuardado): string {
  return efetivo === "escuro" ? "Modo claro" : "Modo escuro";
}
