"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  aplicarTema,
  corDaBarra,
  guardarTema,
  temaEfetivo,
  temaGuardado,
  TEMAS,
  type Tema,
  type TemaGuardado,
} from "@/lib/tema";
import { RadioGroup } from "./radio-group";

/**
 * `useLayoutEffect` no navegador, `useEffect` no servidor.
 *
 * Escolhido **fora do componente**, porque escolher dentro é chamar um hook
 * por uma variável e o lint de hooks reprova — com razão: parece chamada
 * condicional. E a escolha é obrigatória: `useLayoutEffect` avisa no console
 * quando roda na renderização do servidor, e um aviso que aparece em toda
 * página é um aviso que ninguém mais lê.
 */
const useEfeitoDeLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * O tema claro e escuro, do lado do navegador.
 *
 * Quem pinta é `design/tokens.css`, pela classe `escuro` no `<html>`, e quem
 * põe a classe antes da primeira pintura é o script de `lib/tema.ts`, embutido
 * no `<head>` pelo `app/layout.tsx`. Este arquivo é só o estado que as telas
 * precisam: **duas** telas mostram o tema (o interruptor da barra e as
 * Configurações), e as duas têm de concordar na hora.
 *
 * Por isso é contexto e não `localStorage` lido duas vezes: com duas leituras
 * independentes, trocar o tema na barra deixaria as Configurações mostrando o
 * anterior até alguém recarregar — e o pior caso é a pessoa ver "Claro"
 * marcado numa tela escura, que parece defeito do Hub e não da tela.
 */

type Estado = {
  /** A escolha: `sistema`, `claro` ou `escuro`. */
  tema: Tema;
  /** O que a tela realmente mostra, já resolvido. */
  efetivo: TemaGuardado;
  escolher: (tema: Tema) => void;
  alternar: () => void;
};

const Contexto = createContext<Estado | null>(null);

export function TemaProvider({ children }: { children: ReactNode }) {
  /*
   * Inicializador tardio, e ele **lê a mesma fonte que o script**.
   *
   * O guia do Next é explícito: o estado inicial do React tem de bater com o
   * DOM que o script embutido deixou. Lendo de outro lugar — um padrão fixo,
   * por exemplo —, o primeiro render discordaria do que está na tela, e o
   * `aria-pressed` do botão sairia errado até o primeiro clique.
   *
   * No servidor não há `localStorage`, e o valor é `sistema`: é a resposta
   * honesta, porque o servidor realmente não sabe. Quem corrige antes da
   * pintura é o script.
   */
  const [tema, setTema] = useState<Tema>(() =>
    typeof window === "undefined" ? "sistema" : temaGuardado(),
  );
  const [efetivo, setEfetivo] = useState<TemaGuardado>(() =>
    typeof window === "undefined" ? "claro" : temaEfetivo(temaGuardado()),
  );

  /*
   * **Reaplicar na montagem, e é por causa do desenvolvimento.**
   *
   * Em produção o script já deixou a classe no lugar e isto não muda nada. Em
   * desenvolvimento, o modo estrito do React remonta uma vez e, nessa
   * remontagem, zera os atributos de `<html>`, `<head>` e `<body>` para só os
   * que vêm do JSX — apagando a classe do script.
   *
   * Sem esta linha, o tema escuro funcionaria em produção e falharia na
   * máquina de quem desenvolve. É a pior combinação possível: o defeito não
   * aparece onde se conserta, e aparece onde não se olha.
   *
   * `useLayoutEffect` e não `useEffect`: ele roda **antes** da pintura, então
   * a correção não vira um piscar. Em servidor ele não roda, e o React avisa
   * disso — daí o `typeof window`.
   */
  useEfeitoDeLayout(() => {
    aplicarTema(efetivo);
  }, [efetivo]);

  /*
   * Quem escolheu "Sistema" acompanha o sistema **enquanto a aba está
   * aberta**, não só ao carregar. Trocar o tema do computador com o Hub
   * aberto é o caso comum de quem usa o agendamento automático do macOS ao
   * anoitecer.
   *
   * O ouvinte existe sempre, e o filtro é dentro: desligá-lo quando o tema é
   * explícito e religá-lo depois faria o efeito depender de `tema`, e o
   * ouvinte seria trocado a cada escolha.
   */
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;

    const consulta = window.matchMedia("(prefers-color-scheme: dark)");
    const responder = () => {
      setEfetivo((anterior) =>
        tema === "sistema" ? (consulta.matches ? "escuro" : "claro") : anterior,
      );
    };

    consulta.addEventListener("change", responder);
    return () => consulta.removeEventListener("change", responder);
  }, [tema]);

  const escolher = useCallback((novo: Tema) => {
    guardarTema(novo);
    setTema(novo);
    setEfetivo(temaEfetivo(novo));
  }, []);

  /*
   * O interruptor da barra é **atalho**, e ele escolhe explicitamente.
   *
   * Quem está em "Sistema" e aperta o botão sai de "Sistema": é o que a
   * pessoa pediu ao apertar. Voltar para "Sistema" é uma terceira coisa, e
   * ela mora nas Configurações, onde cabe uma lista de três.
   */
  const alternar = useCallback(() => {
    escolher(temaEfetivo(tema) === "escuro" ? "claro" : "escuro");
  }, [escolher, tema]);

  const valor = useMemo<Estado>(
    () => ({ tema, efetivo, escolher, alternar }),
    [tema, efetivo, escolher, alternar],
  );

  return (
    <Contexto.Provider value={valor}>
      {/*
        **A cor da barra do navegador, renderizada — não escrita no DOM.**
        
        O React hoista `<meta>` para o `<head>` de qualquer lugar da árvore, e
        é ele quem passa a ser o dono deste. A versão anterior removia os
        `<meta>` que o Next emitia e criava um na mão, e isso **quebrou o
        app**: nó do `<head>` mexido por fora deixa a árvore do React
        discordando do DOM, e a navegação seguinte do cliente falha. Sete
        jornadas reprovaram dizendo que um botão do onboarding não aparecia —
        a quilômetros da causa, e sem erro no console.

        É o único `<meta name="theme-color">` do Hub: o `viewport` do
        `app/layout.tsx` deixou de emitir os dois com `media`. Dois donos para
        a mesma etiqueta é divergência com data marcada, e o navegador usa o
        **primeiro** cujo `media` casa — então os do Next sempre ganhariam, e
        este nunca teria efeito.
      */}
      <meta name="theme-color" content={corDaBarra(efetivo)} />
      {children}
    </Contexto.Provider>
  );
}

export function useTema(): Estado {
  const estado = useContext(Contexto);
  if (!estado)
    throw new Error(
      "useTema precisa do <TemaProvider>, que mora no app/layout.tsx. " +
        "Sem ele a tela mostraria um tema e o <html> teria outro.",
    );
  return estado;
}

const ROTULOS: Record<Tema, string> = {
  sistema: "Sistema",
  claro: "Claro",
  escuro: "Escuro",
};

/**
 * As três opções, nas Configurações.
 *
 * Três e não duas, e a do meio não é a terceira por acaso: **Sistema é o
 * padrão**, e é a única que continua respondendo depois de escolhida. Sem ela
 * não há como voltar — o botão da barra só alterna entre os dois explícitos,
 * e quem apertasse uma vez ficaria preso fora do sistema para sempre.
 */
export function EscolhaDeTema() {
  const { tema, escolher } = useTema();

  return (
    <RadioGroup
      label="Tema"
      opcoes={TEMAS.map((id) => ({ id, label: ROTULOS[id] }))}
      valor={tema}
      onEscolher={(id) => escolher(id as Tema)}
    />
  );
}
