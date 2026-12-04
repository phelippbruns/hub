import Link from "next/link";
import { LevelMark } from "./level-mark";

/*
 * A forma é uma string só, usada pelos dois elementos — e o `hover` fica
 * nela, não só no link.
 *
 * No feed a pílula vive dentro de um cartão que é inteiro clicável: ela
 * acender junto com o cartão é o comportamento certo, e é o que o protótipo
 * faz. Separar o `hover` no ramo do link também reordenaria as classes e
 * mexeria no snapshot de quem já usa, por nada.
 */
const FORMA =
  "bg-surfacePage text-ink hover:bg-lavenderSoft h-btnRound rounded-pill inline-flex min-w-0 items-center gap-2 py-0 pr-3 pl-1 no-underline";

/**
 * A comunidade de onde o tópico veio, em pílula, no alto da tela dele
 * (protótipo v6).
 *
 * Era uma linha de texto cinza e pequena. Virou pílula porque **é a saída**:
 * quem abre um tópico por link chega sem contexto nenhum, e o caminho de
 * volta para a comunidade precisa parecer clicável antes de alguém tentar.
 *
 * O nome trunca em vez de quebrar: aqui ele é referência, não conteúdo, e
 * uma pílula de três linhas empurraria os botões do lado para fora.
 *
 * **Sem `href` ela é um `<span>`, e isso não é detalhe.** Dentro do cartão do
 * feed o cartão inteiro já é o link; uma âncora aqui seria âncora dentro de
 * âncora, que é HTML inválido — o navegador não avisa, ele desfaz do jeito
 * dele, e o teste de profundidade de `<a>` da galeria reprova. A forma é a
 * mesma nos dois casos, de propósito: quem vê não tem como saber que uma é
 * clicável e a outra não, porque nos dois o clique leva ao mesmo lugar.
 */
export function CommunityChip({ nome, href }: { nome: string; href?: string }) {
  const conteudo = (
    <>
      <LevelMark level="community" />
      <span className="text-bodyStrong truncate">{nome}</span>
    </>
  );

  if (!href) {
    return <span className={FORMA}>{conteudo}</span>;
  }

  return (
    <Link href={href} className={FORMA}>
      {conteudo}
    </Link>
  );
}
