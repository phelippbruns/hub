import Link from "next/link";
import { LevelMark } from "./level-mark";
import { CommunityHash } from "../icons/marks";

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

/*
 * A forma compacta, que é a do cartão do feed: 26 px de altura, o mesmo
 * `chipFeed` da pastilha de tipo ao lado, para as duas marcas do cabeçalho
 * assentarem na mesma linha de base.
 *
 * Ela **não tem `hover`**: no cartão do feed o realce é o anel do cartão
 * inteiro, e uma pílula que acendesse por conta própria prometeria um
 * destino próprio que ela não tem.
 */
const FORMA_COMPACTA =
  "bg-surfacePage text-ink h-chipFeed rounded-pill inline-flex min-w-0 items-center gap-1 px-2 no-underline";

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
 *
 * ## `compacto`, e por que é uma variante e não um componente
 *
 * No cartão do feed a pílula divide o cabeçalho com a pastilha do tipo e com
 * a hora, e a forma cheia — 44 px de altura, a marca traçada, o nome em
 * `bodyStrong` — era a coisa mais pesada de um cartão que é resumo. A
 * compacta tem a altura da pastilha, o `#` do tamanho das maiúsculas do nome
 * e o texto em `label`.
 *
 * É prop e não componente novo porque as duas dizem a mesma coisa e levam ao
 * mesmo lugar: duas pílulas de comunidade divergiriam na primeira correção
 * de espaçamento, e aí o Hub teria dois jeitos de nomear uma comunidade.
 * **Sem a prop nada muda** — o painel do tópico continua byte a byte igual.
 */
export function CommunityChip({
  nome,
  href,
  compacto = false,
}: {
  nome: string;
  href?: string;
  compacto?: boolean;
}) {
  if (compacto) {
    const dentro = (
      <>
        <CommunityHash className="text-inkMuted size-[0.85em] shrink-0" />
        <span className="text-label truncate">{nome}</span>
      </>
    );

    /*
      **A compacta também é link, desde 11 de dezembro de 2026.**

      Ela nasceu para o cartão do feed, onde o cartão inteiro já é a âncora
      e uma segunda seria HTML inválido — por isso era sempre `<span>`. O PO
      pediu a forma dela no cabeçalho do tópico ("devemos usar como padrão o
      que é usado no feed abaixo"), e ali ela é **a saída**: quem abre um
      tópico por link chega sem contexto, e o caminho de volta precisa
      clicar. Sem `href` ela continua sendo o `<span>` do feed, byte a byte.

      O realce ao passar o mouse só existe no ramo do link, pelo mesmo
      motivo de sempre: no cartão do feed quem acende é o cartão.
    */
    if (!href) return <span className={FORMA_COMPACTA}>{dentro}</span>;

    return (
      <Link href={href} className={`${FORMA_COMPACTA} hover:bg-lavenderSoft`}>
        {dentro}
      </Link>
    );
  }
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
