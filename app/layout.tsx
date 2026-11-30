import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { TemaProvider } from "@/design/components/tema";
import { bricolageGrotesque } from "@/design/fonts";
import { COR_DA_BARRA, scriptDoTema } from "@/lib/tema";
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
   * A barra do navegador na PWA instalada, por preferência do sistema.
   *
   * Duas entradas com `media` e não uma cor só: com uma, quem tem o sistema
   * no escuro abria o Hub com a barra lavanda em cima de uma tela preta.
   *
   * Isto cobre **o sistema**, que é o padrão. A escolha explícita que
   * discorde dele é acertada no cliente por `aplicarTema`, que reescreve o
   * `<meta>` e remove estes dois — deixados, continuariam valendo e o
   * navegador escolheria entre três.
   */
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: COR_DA_BARRA.claro },
    { media: "(prefers-color-scheme: dark)", color: COR_DA_BARRA.escuro },
  ],
  /*
   * A PWA instalada ocupa a tela inteira, inclusive sob o recorte do iPhone e
   * a barra de gestos. `cover` deixa o conteúdo ir até a borda, e as telas
   * usam env(safe-area-inset-*) para nada importante ficar escondido.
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
        <TemaProvider>{children}</TemaProvider>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
