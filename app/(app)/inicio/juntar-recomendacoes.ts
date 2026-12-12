import type { ComunidadeNaLista } from "@/lib/data/descoberta";

/*
 * **Num arquivo só dele, e sem `"use client"`.**
 *
 * `recomendacoes-estaveis.tsx` importa a linha de comunidade, que importa a
 * Server Action, que importa `lib/data/` — e o Prisma inteiro vem junto no
 * `import` de verdade. Um teste de regra que importasse de lá morria antes
 * de rodar, com "Cannot find module ... prisma". É o mesmo motivo do
 * `features/<nome>/shared.ts`.
 */

/**
 * A lista de antes, atualizada pela de agora — **sem perder ninguém**.
 *
 * A ordem é a da primeira lista, e as que chegarem depois entram no fim: o
 * servidor pode reordenar entre uma renderização e outra, e uma linha que
 * pula de lugar debaixo do cursor é o mesmo defeito com outra roupa.
 */
export function juntar(
  vistas: ComunidadeNaLista[],
  novas: ComunidadeNaLista[],
): ComunidadeNaLista[] {
  const porId = new Map(novas.map((comunidade) => [comunidade.id, comunidade]));
  const jaVistas = new Set(vistas.map((comunidade) => comunidade.id));

  return [
    ...vistas.map((comunidade) => porId.get(comunidade.id) ?? comunidade),
    ...novas.filter((comunidade) => !jaVistas.has(comunidade.id)),
  ];
}
