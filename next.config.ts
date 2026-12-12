import { assertEnv } from "./lib/env";
import type { NextConfig } from "next";

// Roda durante o build: faltando variável obrigatória, o build falha aqui.
assertEnv();

/**
 * Cabeçalhos de segurança estáticos (regra de segurança 6).
 * A Content-Security-Policy fica no proxy.ts, porque depende de um nonce
 * novo a cada requisição.
 */
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

/**
 * **Qual código está no ar**, num cabeçalho — `x-hub-commit`.
 *
 * Nasceu de um merge verde que a Vercel não publicou: o `main` tinha a
 * feature, a CI estava verde nos seis jobs, e produção continuava servindo o
 * build do dia anterior. O `verificar:deploy` passava, porque ele conferia
 * que o site **responde**, nunca que responde **com o seu código** — contra
 * um build de ontem ele é verde do mesmo jeito.
 *
 * É cabeçalho e não rota: rota nova de primeiro nível exigiria `@` reservado
 * e entraria na varredura de `lib/data/rotas.test.ts`, por um dado que não é
 * conteúdo.
 *
 * Não vaza nada (regra de segurança 10): é o sha de um commit do
 * repositório, que já é público para quem tem acesso a ele, e nenhum dado de
 * pessoa. Fora da Vercel a variável não existe e o cabeçalho não é enviado —
 * em desenvolvimento ele não teria o que afirmar.
 */
function cabecalhoDoCommit() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  return sha ? [{ key: "x-hub-commit", value: sha }] : [];
}

const nextConfig: NextConfig = {
  /*
   * Enviar imagem é uma Server Action, e o Next recusa corpo acima de **1 MB**
   * por padrão — antes de o nosso código rodar. Era por isso que qualquer
   * foto de celular dava erro 500: a requisição nem chegava à conferência de
   * tipo nem à remoção da localização.
   *
   * 4,5 MB é o teto da plataforma onde o Hub roda; pedir mais aqui não
   * adiantaria, porque a requisição seria cortada antes. Por isso o limite do
   * produto (`TAMANHO_MAXIMO`) é 4 MB, com folga para o que o envio carrega
   * além da imagem.
   */
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  images: {
    // Fotos de perfil vindas do Google (F03). Lista fechada: qualquer outro
    // domínio é recusado, para o otimizador não virar proxy aberto de imagem.
    remotePatterns: [{ protocol: "https", hostname: "lh3.googleusercontent.com" }],
  },

  async headers() {
    return [{ source: "/:path*", headers: [...securityHeaders, ...cabecalhoDoCommit()] }];
  },
};

export default nextConfig;
