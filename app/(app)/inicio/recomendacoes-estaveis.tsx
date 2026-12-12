"use client";

import { useState } from "react";
import { ListaAgrupada, LinhaDoGrupo } from "@/design/components";
import { LinhaComunidade } from "@/features/descoberta/linhas";
// `import type` é apagado no build: o Prisma não viaja junto. É o mesmo
// caminho de `features/descoberta/linhas.tsx`, que também é cliente.
import type { ComunidadeNaLista } from "@/lib/data/descoberta";
import { juntar } from "./juntar-recomendacoes";

/**
 * As Recomendações do Hub, **que não encolhem enquanto você está no Início**.
 *
 * Decisão do PO em 12 de dezembro de 2026, repetida no dia seguinte porque a
 * primeira entrega não a cumpriu: "ela não deve sumir, somente após o usuário
 * alterar de página. isso possibilita ao usuário clicar na comunidade".
 *
 * **O que come a linha é a própria ação de entrar.** Toda Server Action
 * redesenha a rota atual no App Router — a resposta do `POST` traz a árvore
 * nova —, e a consulta das recomendações exclui quem já é membro. O botão
 * virava "Membro" por um instante e a linha desaparecia debaixo do cursor,
 * antes de dar tempo de clicar nela. Não era o `revalidatePath`: ele nem
 * cita `/inicio`.
 *
 * **Eu já havia escrito esta correção e a apaguei**, em 12 de dezembro,
 * porque a jornada passava sem ela — e ela passava por **corrida**: media a
 * linha logo depois da resposta do `POST`, antes de o React aplicar a árvore
 * que vinha dentro dessa mesma resposta. A regra que eu havia acabado de
 * escrever no `faustao.md` era "tire a correção e veja a jornada ficar
 * vermelha"; eu não a apliquei. Está registrado lá.
 *
 * **Guardar é por id, e a lista só cresce.** Item que o servidor parou de
 * mandar continua na tela com o que já se sabia dele; item que o servidor
 * ainda manda tem os dados atualizados, porque a contagem de membros muda e
 * mostrar a de antes seria mentir sobre o que está do outro lado. Trocar de
 * página desmonta o componente, e aí a lista nasce de novo — que é
 * exatamente o "somente após o usuário alterar de página".
 */
export function RecomendacoesEstaveis({ lista }: { lista: ComunidadeNaLista[] }) {
  const [vistas, setVistas] = useState(lista);
  const [ultimaRecebida, setUltimaRecebida] = useState(lista);

  /*
   * Ajuste durante a renderização, e não num efeito: é o caminho que o React
   * indica para "recalcular quando a prop mudou", e o único que não desenha
   * um quadro com a lista encolhida antes de corrigir — que é o defeito
   * inteiro, visto por um instante.
   */
  if (lista !== ultimaRecebida) {
    setUltimaRecebida(lista);
    setVistas(juntar(vistas, lista));
  }

  if (vistas.length === 0) return null;

  return (
    <ListaAgrupada rotulo="Comunidades recomendadas">
      {vistas.map((comunidade) => (
        <LinhaDoGrupo key={comunidade.id}>
          <LinhaComunidade comunidade={comunidade} emGrupo destacarEntrada />
        </LinhaDoGrupo>
      ))}
    </ListaAgrupada>
  );
}
