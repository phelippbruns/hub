"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, Input, Janela } from "@/design/components";
import {
  TIPOS_DE_STATUS,
  limiteDoStatus,
  nomeDoStatus,
  prefixoDoStatus,
  type TipoDeStatus,
} from "@/lib/status";
import { IconeDoStatus, type StatusDaTela } from "./status";
import { limparMeuStatus, salvarMeuStatus, type EstadoDoStatus } from "./actions";

/**
 * RN40: escolher o tipo, escrever, salvar — ou limpar.
 *
 * Numa `Janela` e não numa folha: ela é o modal completo do Hub, com véu,
 * `Esc`, foco preso e foco devolvido a quem abriu. Um editor de uma frase
 * ainda assim é um diálogo, e quem chega por teclado precisa sair de onde
 * entrou.
 *
 * **O contador diz o limite do tipo escolhido** — 20 caracteres nos cinco,
 * desde 10 de dezembro de 2026. O limite nasceu dependendo do tipo porque
 * o Personalizado ia a 60; ele saiu da escolha, e hoje os cinco são
 * iguais. A função continua sendo por tipo porque o banco guarda status
 * antigo de Personalizado, e ele continua sendo desenhado.
 *
 * Texto escrito **não é apagado** por causa de um clique num chip: quando
 * passa do limite, o contador fica vermelho, o Salvar desliga e o servidor
 * recusa. Deixar corrigir é melhor do que cortar.
 */
export function EditorDeStatus({
  aberto,
  atual,
  onFechar,
}: {
  aberto: boolean;
  atual: StatusDaTela;
  onFechar: () => void;
}) {
  return (
    <Janela titulo="Seu status" aberta={aberto} onFechar={onFechar}>
      {/* Montado só quando abre: cada abertura começa do que está salvo, e
          não do que foi escrito e desistido na vez anterior. */}
      {aberto ? <Formulario atual={atual} onFechar={onFechar} /> : null}
    </Janela>
  );
}

function Formulario({ atual, onFechar }: { atual: StatusDaTela; onFechar: () => void }) {
  /*
    **Tipo que não se oferece mais não pode vir selecionado.** Quem tinha um
    status Personalizado quando ele saiu (PO, 10 de dezembro de 2026) abriria
    o editor com chip nenhum aceso e o salvar recusado pelo Zod, sem nada na
    tela explicando. Cai em "Ouvindo", que é o primeiro — o texto escrito
    continua ali, e a pessoa escolhe outro antes de salvar.
  */
  const oferecido = TIPOS_DE_STATUS.some((opcao) => opcao === atual?.tipo);
  const [tipo, setTipo] = useState<TipoDeStatus>(oferecido ? atual!.tipo : "listening");
  const [texto, setTexto] = useState(atual?.texto ?? "");
  const [estado, salvar, salvando] = useActionState<EstadoDoStatus, FormData>(salvarMeuStatus, {});
  const [limpando, limparAction, limpandoAgora] = useActionState<EstadoDoStatus, FormData>(
    limparMeuStatus,
    {},
  );

  /*
   * Fechar quando o servidor aceitou, e não no clique: fechar antes da
   * resposta esconderia o erro de validação e deixaria a pessoa achando
   * que salvou.
   */
  useEffect(() => {
    if (estado.salvo || limpando.salvo) onFechar();
  }, [estado.salvo, limpando.salvo, onFechar]);

  const limite = limiteDoStatus(tipo);
  const prefixo = prefixoDoStatus(tipo);
  const vazio = texto.trim().length === 0;
  const passou = texto.length > limite;

  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-caption text-ink mb-2 font-bold">Tipo</legend>
        {/*
          **Os cinco numa linha** (PO, 10 de dezembro de 2026). Eram seis com
          `flex-wrap`, e o sexto caía sozinho numa segunda linha — uma lista
          de escolha quebrada ao meio parece duas listas. Sem o `flex-wrap`,
          o número de tipos passa a ser uma decisão com consequência visível:
          um sétimo apertaria os outros em vez de sumir para baixo.
        */}
        <div className="flex gap-2">
          {TIPOS_DE_STATUS.map((opcao) => {
            const escolhido = opcao === tipo;
            return (
              <button
                key={opcao}
                type="button"
                aria-pressed={escolhido}
                onClick={() => setTipo(opcao)}
                className={`text-caption rounded-pill flex cursor-pointer items-center gap-1 px-3 py-2 font-semibold ${
                  escolhido ? "bg-fillPrimary text-onPrimary" : "bg-surfacePage text-ink"
                }`}
              >
                <IconeDoStatus tipo={opcao} decorative className="size-iconSm" />
                {nomeDoStatus(opcao)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <form action={salvar} className="flex flex-col gap-3">
        <input type="hidden" name="tipo" value={tipo} />

        <Input
          name="texto"
          label={prefixo ? `${prefixo}…` : "Escreva seu status"}
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          /*
            `maxLength` é o limite do tipo escolhido, e o contador o mostra
            — "0 de 20". Ele era 60, o do maior tipo, para que trocar de
            chip não cortasse o texto escrito; com o Personalizado fora da
            escolha os cinco tipos têm o mesmo limite, e não há mais troca
            que encurte nada.

            Status antigo mais longo não é truncado ao abrir: `maxLength`
            limita o que se digita, nunca o valor que já chega. Quem avisa
            é o contador, e quem recusa é o servidor.
          */
          maxLength={limite}
          contador
          hint={passou ? `Este tipo aceita ${limite} caracteres. Encurte.` : undefined}
          error={estado.erro}
          placeholder={prefixo ? "Uma coisa só" : "Ex.: De férias até segunda"}
          autoFocus
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          {atual ? (
            <Button
              variant="secondary"
              size="sm"
              type="submit"
              formAction={limparAction}
              disabled={limpandoAgora}
            >
              Limpar status
            </Button>
          ) : (
            <span />
          )}

          {/*
            `size="sm"` nos dois, como o "Limpar status" ao lado — pedido do
            PO em 10 de dezembro de 2026: os três estavam no tamanho `md` e
            pesavam mais que o campo de texto que eles confirmam.
          */}
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" type="button" onClick={onFechar}>
              Cancelar
            </Button>
            <Button
              size="sm"
              type="submit"
              disabled={vazio || passou || salvando}
              disabledHint={
                vazio
                  ? "Escreva o status, ou use Limpar status"
                  : passou
                    ? "Encurte o status para salvar"
                    : undefined
              }
            >
              {salvando ? "Salvando…" : "Salvar"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
