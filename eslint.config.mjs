import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import security from "eslint-plugin-security";
import prettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  security.configs.recommended,

  {
    name: "hub/regras-de-seguranca",
    rules: {
      // Regra de segurança 1: o Prisma ignora o RLS, então só lib/data/ pode
      // falar com ele. A exceção para a própria pasta vem no bloco seguinte.
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/prisma/generated/client",
              message:
                "Regra de segurança 1: só lib/data/ fala com o Prisma. Importe uma função de lib/data/ que confira a permissão.",
            },
          ],
          patterns: [
            {
              group: [
                "**/lib/data/prisma",
                "@/lib/data/prisma",
                "**/prisma/generated/**",
                "@/prisma/generated/**",
              ],
              message:
                "Regra de segurança 1: só lib/data/ fala com o Prisma. Importe uma função de lib/data/ que confira a permissão.",
            },
          ],
        },
      ],
      // Regra de segurança 8: nada de HTML vindo do usuário.
      "react/no-danger": "error",
    },
  },

  {
    name: "hub/camada-de-dados",
    files: ["lib/data/**"],
    rules: { "no-restricted-imports": "off" },
  },

  {
    name: "hub/scripts",
    files: ["scripts/**"],
    rules: {
      /*
       * Scripts de build gravam em caminhos fixos do repositório, em tempo de
       * desenvolvimento. Nenhuma entrada de usuário chega aqui.
       */
      "security/detect-non-literal-fs-filename": "off",
    },
  },

  {
    name: "hub/referencia",
    files: ["design/referencia/**", "capturas/**"],
    rules: {
      /*
       * `design/referencia/` é **ferramenta**, não componente: ela lê o
       * próprio repositório para montar o mapa das telas. Os caminhos vêm de
       * `app/`, de `features/` e do barril do design system — do disco do
       * projeto, em tempo de desenvolvimento. Nenhuma entrada de usuário
       * chega aqui, e nada disto roda em produção. É a mesma isenção que
       * `scripts/**` já tem, pelo mesmo motivo. `capturas/**` entra junto:
       * é o gerador das páginas de referência, que grava retratos e HTML em
       * caminhos montados a partir do catálogo.
       */
      "security/detect-non-literal-fs-filename": "off",
    },
  },

  {
    name: "hub/design-system",
    files: ["design/**"],
    rules: {
      /*
       * Em design/ toda busca em objeto é num Record local, com a chave vindo
       * de uma união de literais que o TypeScript já prova exaustiva
       * (`tones[level]`, `variants[variant]`). Não há entrada de usuário aqui:
       * são componentes de apresentação. A regra só geraria ruído.
       */
      "security/detect-object-injection": "off",
    },
  },

  {
    name: "hub/testes",
    files: ["**/*.test.ts", "**/*.test.tsx", "e2e/**"],
    rules: {
      // Caminhos de teste são literais do próprio repositório, não entrada de usuário.
      "security/detect-non-literal-fs-filename": "off",
      "security/detect-object-injection": "off",
      // Elementos JSX guardados num array de casos de teste, nunca renderizados
      // como lista: a chave não teria função.
      "react/jsx-key": "off",
    },
  },

  {
    /*
     * **`await` em coisa que não é promessa, nas jornadas.**
     *
     * `respostaPublicada()` e as outras funções de `apoio-tela.ts` devolvem
     * um `Locator`, que não é promessa — então `await respostaPublicada(...)`
     * **não espera nada**. Dois testes faziam isso e navegavam antes de a
     * Server Action ter gravado: passavam sozinhos e reprovavam na suíte
     * inteira, quando a máquina está mais lenta. Três rodadas até eu olhar o
     * `await` em vez da consulta.
     *
     * A regra exige tipos, e por isso vale **só para `e2e/`**: ligar a
     * análise com tipos no projeto inteiro é outra conversa, e cara. Aqui ela
     * custa alguns segundos e fecha uma classe de teste que passa de graça.
     */
    name: "hub/jornadas-nao-esperam-o-nada",
    files: ["e2e/**/*.ts", "capturas/**/*.ts"],
    extends: [tseslint.configs.base],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/await-thenable": "error",
    },
  },

  prettier,

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "docs/**",
    "prisma/generated/**",
  ]),
]);

export default eslintConfig;
