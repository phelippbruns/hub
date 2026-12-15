import type { ReactNode } from "react";
import { ConfirmedIcon, WarningIcon } from "../icons";
import { cn } from "../cn";

/**
 * Estados que valem para todas as telas (docs/telas.html, tela 29).
 */

/**
 * Carregando: blocos estáticos em lavanda clara, **sem brilho animado**.
 * O design system pede calma, e animação de brilho não é calma.
 */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("bg-lavenderSoft block rounded-sm", className)} />;
}

/**
 * O esqueleto de uma tela inteira, para o `loading.tsx` de cada rota.
 *
 * Existe porque **toda rota do Hub renderiza por requisição** (a CSP exige
 * nonce, e nonce não sobrevive ao prerender). Cada navegação espera o
 * servidor — e, sem um `loading.tsx`, o Next não tem o que desenhar durante
 * a espera: a tela anterior fica parada, sem sinal nenhum, até a nova chegar
 * inteira. Dois segundos sem resposta parecem dez.
 *
 * `linhas` é quantos blocos de conteúdo desenhar, para o esqueleto ter mais
 * ou menos a altura da tela que vem. Não precisa ser exato: precisa ocupar
 * espaço e dizer "estou indo".
 */
export function PaginaCarregando({
  titulo = true,
  linhas = 3,
  label = "Carregando a página",
}: {
  titulo?: boolean;
  linhas?: number;
  label?: string;
}) {
  return (
    <LoadingBlock label={label}>
      {titulo ? <Skeleton className="h-avatarMd w-authColumn max-w-full" /> : null}
      {Array.from({ length: linhas }, (_, i) => (
        <Skeleton key={i} className="h-cover w-full" />
      ))}
    </LoadingBlock>
  );
}

/** Região carregando, anunciada ao leitor de tela. */
export function LoadingBlock({
  label = "Carregando",
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="flex w-full flex-col gap-2">
      {children}
    </div>
  );
}

/** Erro com ícone e ação de tentar de novo. Nunca só a cor. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <p
        role="alert"
        className="bg-paper text-caption text-error flex items-start gap-1 rounded-sm p-2"
      >
        <WarningIcon decorative className="size-iconSm shrink-0" />
        <span>{message}</span>
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-pill border-ink text-caption text-ink box-border cursor-pointer border-2 px-2 py-1 font-semibold"
        >
          Tentar de novo
        </button>
      ) : null}
    </div>
  );
}

/** Confirmação de ação concluída. */
export function SuccessMessage({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="bg-paper text-caption text-success flex items-start gap-1 rounded-sm p-2"
    >
      <ConfirmedIcon decorative className="size-iconSm shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/** Vazio convida a agir: título, uma linha de explicação e, quando cabe, uma ação. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-bodyStrong text-ink font-extrabold">{title}</p>
      <p className="text-caption text-inkMuted">{description}</p>
      {action}
    </div>
  );
}

/**
 * A lista termina. Toda lista do Início acaba aqui.
 *
 * **A `nota` é prop e não `children`** porque ela é um segundo parágrafo, e
 * a raiz daqui é um `<p>`: `<p>` dentro de `<p>` é HTML inválido, e o
 * navegador não reclama — ele fecha o primeiro sozinho e entrega uma árvore
 * diferente da que o React renderizou, o que é hidratação quebrada sem erro
 * no console. Com a prop, a raiz vira um `<div>` só quando há nota.
 */
export function EndOfList({
  children = "Você está em dia. Sua próxima descoberta pode estar logo abaixo.",
  selo = false,
}: {
  /**
   * O texto do fim.
   *
   * O padrão mudou em 15 de dezembro de 2026, por pedido do PO: eram duas
   * linhas — "Você está em dia." e, só no Início, a nota "A próxima
   * descoberta pode estar aqui embaixo. Ou em algum lugar bem longe da
   * tela." —, e viraram **uma frase**. A `nota` saiu junto: com as duas
   * coisas ditas numa frase, uma segunda linha repetiria.
   *
   * As outras três telas que desenham o fim (tópico, perfil e Cabines)
   * passam texto próprio e não são tocadas por esta troca.
   */
  children?: ReactNode;
  /**
   * O disco com o tique, acima da frase. Só o Início o usa.
   *
   * Ele era amarrado à presença da `nota`, e com ela fora precisava de porta
   * própria — senão o selo sumiria do Início junto com a segunda linha, que
   * é uma perda que ninguém pediu e que nada mediria.
   */
  selo?: boolean;
}) {
  /*
   * Sem selo, o componente é **exatamente** o que era: um `<p>` só.
   *
   * Não é economia de código — é que quatro telas já o desenham (Início,
   * tópico, perfil e Cabines), e trocar a raiz por um `<div>` em todas elas
   * mudaria quatro snapshots e qualquer seletor de estrutura, por uma prop
   * que elas não usam.
   */
  if (!selo) {
    return (
      <p className="border-line text-caption text-inkMuted border-t border-dashed py-1 text-center">
        {children}
      </p>
    );
  }

  /*
   * A frase é `inkMuted`, e não `ink`: o Hub tem **duas** cores de texto
   * sobre fundo claro, e usar a forte no fim da lista o deixaria mais
   * presente que o conteúdo acima dele. A hierarquia aqui vem do selo e da
   * posição, não do peso do texto.
   */
  return (
    <div className="border-line flex flex-col items-center gap-1 border-t border-dashed pt-3 pb-2 text-center">
      {/*
        O disco em `sun` com o tique, e ele é **decorativo**: a frase ao lado
        já diz "Você está em dia", e um ícone rotulado faria o leitor de tela
        anunciar a mesma coisa duas vezes.

        O traço é de 3 e não dos 2 px da grade dos ícones. Dentro de um disco
        de 32 px o tique de 16 em traço fino lê como risco, não como marca —
        é o único lugar do Hub que foge da grade, e foge por estar sozinho num
        preenchimento.

        Só no Início: ali o fim da lista é o fim do dia e merece uma
        recompensa. No tópico, no perfil e nas Cabines o fim é só o fim da
        lista, e um selo de prêmio ali seria enfeite.
      */}
      <span
        aria-hidden="true"
        className="bg-sun text-onAccent size-mark rounded-pill mb-1 grid place-items-center"
      >
        <ConfirmedIcon decorative className="size-iconSm" strokeWidth={3} />
      </span>
      <p className="text-caption text-inkMuted wrap-anywhere">{children}</p>
    </div>
  );
}
