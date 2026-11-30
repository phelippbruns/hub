import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { DicaProvider } from "@/design/components/dica";
import { TemaProvider } from "@/design/components/tema";
import { bricolageGrotesque } from "@/design/fonts";
import { scriptDoTema } from "@/lib/tema";
import { RegisterServiceWorker } from "./register-sw";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hub",
  description: "Conecte-se pelo que realmente importa.",
  applicationName: "Hub",
  appleWebApp: { capable: true, title: "Hub", statusBarStyle: "default" },
  icons: {
    // O iOS não lê o manifest para o ícone da tela inicial.
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192" }],
  },
};

/**
 * Toda rota renderiza por requisição.
 *
 * A Content-Security-Policy exige nonce nos scripts, e o Next só consegue
 * injetá-lo fora do prerender estático: numa rota estática os scripts saem sem
 * nonce e o navegador bloqueia todos, sem erro no build. Como quase tudo no Hub
 * é por usuário (Início, comunidades, tópicos, perfis), o prerender valeria
 * para pouca coisa — e o risco de uma tela pública quebrar calada é alto.
 *
 * Isso vale só para o HTML. JavaScript, CSS, fontes e imagens continuam
 * servidos do cache da borda.
 */
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  /*
   * **`themeColor` não sai daqui**, e a razão é que ele teria dois donos.
   *
   * A cor da barra do navegador depende do tema **escolhido**, que só o
   * cliente conhece — e o `themeColor` do Next só sabe resolver a preferência
   * do sistema, por `media`. Emitindo os dois com `media` aqui **e** o do
   * tema no cliente, o navegador usaria o primeiro cujo `media` casa: os
   * daqui sempre ganhariam, e o do tema nunca teria efeito.
   *
   * Então o Hub tem **um** `<meta name="theme-color">`, renderizado pelo
   * `TemaProvider`. O preço: antes de o React hidratar não existe nenhum, e a
   * barra usa a cor do `manifest.ts`. É um piscar da barra, não da tela — e a
   * alternativa, escrever o `<meta>` no DOM por fora, quebrou o roteador.
   */
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  /*
   * O nonce da CSP, para o script de tema poder existir.
   *
   * `script-src` não tem `'unsafe-inline'` (regra de segurança 6), e este é o
   * **primeiro script embutido próprio do Hub** — até aqui só o Next punha os
   * dele, e o nonce ia direto do cabeçalho para o framework. O `proxy.ts`
   * gera um por requisição e o publica em `x-nonce`; sem repassá-lo aqui, o
   * navegador bloqueia o script, o tema não resolve e a única pista é uma
   * linha no console que ninguém vê em produção.
   *
   * Ler `headers()` torna esta rota dinâmica, e ela já é: o `force-dynamic`
   * acima está aqui desde a F03, pela mesma CSP.
   */
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    /*
     * `suppressHydrationWarning` é obrigatório, não enfeite.
     *
     * O script abaixo põe a classe `escuro` no `<html>` antes da primeira
     * pintura. Sem esta prop, o React trata essa classe como erro de
     * hidratação, reconstrói o DOM a partir do que ele renderizou e **apaga a
     * classe**: a tela pisca branca e escurece depois, em toda navegação
     * dura. Foi medido em 30 de novembro de 2026, num build de produção — a
     * classe simplesmente não estava mais lá.
     *
     * Com a prop, nas palavras do guia do Next, "o DOM ganha".
     */
    <html lang="pt-BR" className={bricolageGrotesque.variable} suppressHydrationWarning>
      <head>
        {/*
          Antes de tudo que pinta, e é por isso que está no `<head>`: ele roda
          enquanto o navegador lê o HTML, antes de o React existir. Um
          `useEffect` rodaria depois da pintura, e um `useLayoutEffect` depois
          da hidratação — nos dois casos a tela aparece clara primeiro.
        */}
        {/* eslint-disable-next-line react/no-danger -- Não há HTML de usuário
            aqui: o conteúdo é uma string montada em `lib/tema.ts` a partir de
            duas constantes do próprio código, e `scriptDoTema()` não recebe
            argumento nenhum. É a técnica que o guia do Next prescreve para
            evitar o clarão, e a única forma de rodar código antes da pintura. */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: scriptDoTema() }} />
      </head>
      <body>
        {/*
          A Dica vive **no layout raiz**, e não por tela.

          Existe um balão no documento inteiro, e é isso que faz "uma visível
          por vez" ser impossível de quebrar em vez de uma regra a cumprir. Por
          tela, duas telas abertas ao mesmo tempo — a comunidade com o painel
          do tópico — teriam dois.
        */}
        <TemaProvider>
          <DicaProvider>{children}</DicaProvider>
        </TemaProvider>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
