"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { rotuloDoInterruptor } from "@/lib/tema";
import {
  CabinNavIcon,
  CommunitiesNavIcon,
  ExploreNavIcon,
  HomeNavIcon,
  MoonIcon,
  NotificationsNavIcon,
  PalavraHub,
  ProfileNavIcon,
  SettingsIcon,
  SunIcon,
} from "../icons";
import { LevelMark } from "./level-mark";
import { useTema } from "./tema";
import { cn } from "../cn";

/**
 * Barra de navegação lateral, acima de 768 px.
 *
 * Recolhida tem `navRail` e mostra só ícones; com o mouse em cima — ou com o
 * foco do teclado dentro dela — abre para `navRailOpen` e mostra os rótulos.
 * Só ícone obrigava a adivinhar o desenho ou esperar o balãozinho do
 * navegador; rótulo sempre visível comeria a largura do conteúdo o tempo
 * todo. Ela cresce **por cima** da tela, e nada se move embaixo.
 *
 * Tudo em CSS, sem estado: hover e foco são do navegador, e um menu que
 * depende de JavaScript para abrir fica mudo enquanto a página hidrata.
 *
 * O foco que abre é o **de teclado** (`:focus-visible`), não qualquer foco.
 * Com `focus-within`, clicar num item deixava o foco nele: o mouse saía, a
 * barra continuava aberta e ficava por cima da tela que a pessoa acabara
 * de abrir. Quem navega com Tab continua abrindo a barra, que era o motivo
 * da regra existir.
 *
 * **O eixo dos ícones é o mesmo nos dois estados.** Cada linha começa por
 * uma caixa de `navItemBox` com o conteúdo centrado: com os 8 px de respiro
 * de cada lado, os 44 px da caixa preenchem exatamente os 60 de `navRail` e
 * o centro dela cai em 30 px, que é metade da barra. O rótulo
 * entra depois da caixa, então abrir a barra não empurra ícone nenhum.
 *
 * A conta tem de continuar fechando a cada aperto: a barra foi de 84 para 68
 * em 4 de dezembro de 2026 e de 68 para 60 no dia 5, nas duas vezes com o PO
 * olhando a tela no ar.
 *
 * A área atual leva `aria-current="page"` **e** o ícone preenchido: cor
 * sozinha não pode ser o único sinal de estado.
 */
/**
 * Qual ícone acende em cada tela, conferido no protótipo.
 *
 * Prefixo de URL não serve aqui: `/comunidades` é Explorar e
 * `/comunidades/minhas` é Comunidades. Uma regra por prefixo acenderia os
 * dois — foi o que eu tinha feito, e estava errado nos dois sentidos.
 */
const AREAS = [
  {
    href: "/inicio",
    nome: "Início",
    Icone: HomeNavIcon,
    telas: ["/inicio"],
  },
  {
    // A lupa abre Explorar, que lista as comunidades em alta e as sugestões.
    href: "/comunidades",
    nome: "Explorar",
    Icone: ExploreNavIcon,
    telas: ["/comunidades", "/busca", "/u"],
  },
  {
    // O item Comunidades mostra só as minhas.
    href: "/comunidades/minhas",
    nome: "Comunidades",
    Icone: CommunitiesNavIcon,
    telas: ["/comunidades/minhas", "/comunidades/nova", "/c"],
  },
  { href: "/cabines", nome: "Cabine", Icone: CabinNavIcon, telas: ["/cabines"] },
  { href: "/perfil", nome: "Perfil", Icone: ProfileNavIcon, telas: ["/perfil"] },
  {
    href: "/notificacoes",
    nome: "Notificações",
    Icone: NotificationsNavIcon,
    telas: ["/notificacoes"],
  },
] as const;

function cobre(pathname: string, tela: string) {
  return pathname === tela || pathname.startsWith(`${tela}/`);
}

/**
 * A tela mais específica ganha: `/comunidades/minhas` casa com Explorar
 * (`/comunidades`) e com Comunidades, e só o segundo deve acender.
 */
function areaAtual(pathname: string): string | null {
  let escolhida: { href: string; tamanho: number } | null = null;

  for (const area of AREAS) {
    for (const tela of area.telas) {
      if (cobre(pathname, tela) && (!escolhida || tela.length > escolhida.tamanho)) {
        escolhida = { href: area.href, tamanho: tela.length };
      }
    }
  }

  return escolhida?.href ?? null;
}

/**
 * A caixa que fixa o eixo. Tudo que aparece recolhido mora dentro de uma.
 *
 * `shrink-0` porque ela não pode encolher quando o rótulo ao lado for longo:
 * é justamente a largura dela que mantém o ícone no lugar.
 */
/**
 * O eixo de 30 px em que todo ícone da barra fica centrado.
 *
 * **Exportado** desde 12 de novembro de 2026: o item de criar virou um
 * slot montado em `app/(app)/`, e sem estas duas peças ele sairia
 * desalinhado dos outros quando a barra está recolhida.
 */
export function Eixo({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("w-navItemBox grid shrink-0 place-items-center", className)}>
      {children}
    </span>
  );
}

/**
 * O rótulo, que só aparece com a barra aberta.
 *
 * Por opacidade, e não por `hidden`: o leitor de tela continua lendo o texto
 * nos dois estados, e é ele que dá nome ao link — sem isso cada item
 * precisaria de um `aria-label` repetindo o que já está escrito.
 *
 * `whitespace-nowrap` para o texto não quebrar em duas linhas durante os
 * 150 ms em que a barra ainda está estreita.
 */
export function Rotulo({ children }: { children: ReactNode }) {
  return (
    <span className="whitespace-nowrap opacity-0 transition-opacity duration-100 ease-in-out group-hover/nav:opacity-100 group-has-[:focus-visible]/nav:opacity-100 motion-reduce:transition-none">
      {children}
    </span>
  );
}

export function NavRail({
  temNovidade = false,
  temCabineNova = false,
  criar,
}: {
  temNovidade?: boolean;
  /** Conversa com mensagem não lida, ou convite esperando. */
  temCabineNova?: boolean;
  /**
   * O item de criar, que é um `+` e abre uma janela.
   *
   * **Slot, e não um `<Link>` aqui dentro.** Criar tópico e criar
   * comunidade moram em duas features diferentes, e a barra é do design
   * system — ela não importa de `features/`. Quem monta o menu é
   * `app/(app)/`, que é a camada que compõe.
   *
   * Eram dois links até 12 de novembro de 2026, e levavam a páginas
   * próprias: o PO pediu um `+` só, com janela sobre a página em que se
   * está.
   */
  criar?: ReactNode;
}) {
  const pathname = usePathname();
  const atualHref = areaAtual(pathname);

  return (
    <nav
      aria-label="Navegação principal"
      /*
       * `absolute` dentro do encaixe de `navRail` que o AppShell desenha: é
       * o que faz a barra aberta passar **por cima** do conteúdo em vez de
       * empurrá-lo. O encaixe é quem segura a coluna e o `sticky`.
       *
       * A borda da direita só ganha cor quando a barra abre — recolhida ela
       * é uma faixa branca sem linha, como na referência. A borda existe
       * sempre, transparente, para aparecer sem mudar a largura de nada.
       */
      className={cn(
        /*
          **Vidro, e sem borda em nenhum estado.**

          A barra tinha cinco classes de borda — `border-r`,
          `border-r-transparent`, `border-r-line`, e as duas versões de
          `hover:` e `has-[:focus-visible]:`. O fio aparecia ao abrir e
          desaparecia ao fechar, e o que ele resolvia era separar a barra do
          conteúdo. O material resolve isso melhor: `vidro` é translúcido com
          desfoque, então a separação vem da própria superfície, que deixa o
          conteúdo passar embaçado por baixo em vez de cortá-lo com uma linha.

          `backdrop-blur-xl backdrop-saturate-150` são as duas metades do
          material: sem a saturação o desfoque fica cinza e a lavanda da
          página morre atrás dele.

          E com `prefers-reduced-transparency` o token `vidro` vira sólido
          sozinho (`design/tokens.css`) — desfoque atrás de texto atrapalha
          quem tem baixa visão, e o sistema já sabe disso.
        */
        "group/nav hub-nav bg-vidro w-navRail hover:w-navRailOpen has-[:focus-visible]:w-navRailOpen",
        "absolute inset-y-0 left-0 flex flex-col gap-1 overflow-hidden px-2 pb-4",
        "backdrop-blur-xl backdrop-saturate-150 transition-[width] duration-150 ease-in-out",
        "motion-reduce:transition-none",
      )}
      style={{ paddingTop: "max(var(--spacing-5), env(safe-area-inset-top))" }}
    >
      {/* A marca leva à apresentação do Hub, não ao Início: é o caminho para
          rever como o produto funciona, e o Início já é o item logo abaixo.
          O rótulo é só "Hub" — dois links com o mesmo nome na mesma barra
          confundem quem usa leitor de tela.

          O `{` era a marca do Universo e ficou sem dono quando ele saiu do
          produto na F12.1 (docs/vacilos.md). Agora é a marca do Hub. */}
      <Link
        href="/boas-vindas"
        aria-label="Hub"
        className="hub-marca text-ink mb-4 flex items-center gap-2 no-underline"
      >
        <Eixo>
          {/*
            A marca é um quarto maior que uma marca de nível (40 contra 32):
            ela não está ao lado de um nome, ela **é** a logo. Decisão do PO
            em 24 de outubro, junto com os arquivos de logo.

            A chave cresce ao passar o mouse, e a palavra "hub" sai de
            dentro dela quando a barra abre — as duas em `app/globals.css`,
            do protótipo que o PO mandou. Param com movimento reduzido.
          */}
          <LevelMark level="universe" tamanho="nav" classeDoTracado="hub-marca-chave" />
        </Eixo>
        {/*
          A palavra é o traçado do logo horizontal, não o texto "Hub": é ela
          que o protótipo faz sair de dentro da chave, e uma letra de fonte
          não cresce de 4% ao tamanho cheio sem borrar. Quem usa leitor de
          tela não perde nada — o link já se chama "Hub" pelo `aria-label`,
          e o texto de antes também era `aria-hidden`.
        */}
        <PalavraHub className="hub-marca-palavra h-palavraNav w-auto shrink-0" />
      </Link>

      {AREAS.map(({ href, nome, Icone }) => {
        const atual = href === atualHref;
        return (
          <Link
            key={href}
            href={href}
            /*
             * O `aria-label` fica, mesmo com o rótulo visível ao lado.
             *
             * Sem ele, o nome do link passa a ser a soma do que há dentro —
             * e em Notificações isso vira "Notificações Há novidade", que
             * muda conforme o dia. O rótulo explícito mantém o nome fixo.
             */
            aria-label={nome}
            aria-current={atual ? "page" : undefined}
            className={cn(
              "rounded-pill text-label h-navItem flex items-center gap-2 font-semibold no-underline",
              atual ? "bg-surfacePage text-ink" : "text-inkMuted hover:bg-surfacePage",
            )}
          >
            <Eixo>
              {/*
                A bolinha se pendura **no ícone**, e não na caixa do eixo.

                Ela era `absolute` dentro do `Eixo`, que então tinha 52 px:
                com a barra a 84 px sobrava folga de cada lado e o `right-1`
                a deixava perto do sino por acidente. Quando a barra apertou,
                a caixa passou a preencher a barra inteira e a bolinha foi
                para longe do desenho — ela apontava para o vazio ao lado.

                Com este `span` de 24 px em volta do ícone, `top-0 right-0` é
                o canto do sino em qualquer largura de barra.
              */}
              <span className="relative grid">
                <Icone decorative active={atual} className="size-iconNav" />
                {(href === "/notificacoes" && temNovidade) ||
                (href === "/cabines" && temCabineNova) ? (
                  <span
                    /*
                     * "Há novidade", e não um número: o Hub sabe que existe
                     * algo não lido, não quantos. Dizer "1 não lidas" seria
                     * errado em português e impreciso ao mesmo tempo.
                     *
                     * A mesma bolinha serve ao sino e à Cabine — duas formas
                     * de dizer a mesma coisa fariam a pessoa aprender duas
                     * vezes. A contagem exata da Cabine fica na lista dela,
                     * onde há espaço para dizê-la direito.
                     *
                     * Fica **sempre no canto do sino**, aberta ou fechada a
                     * barra. Antes ele trocava de lugar — canto do ícone
                     * recolhido, fim da linha aberto —, copiado do selo da
                     * referência; o que ele diz não muda com a largura da
                     * barra, e procurar o aviso em dois lugares é trabalho
                     * de quem lê. Hoje isso é estrutura e não medida: o
                     * `span` acima é do tamanho do ícone, então o canto dele
                     * é o canto do sino.
                     */
                    aria-label={href === "/cabines" ? "Há conversa nova" : "Há novidade"}
                    role="status"
                    className="bg-sun rounded-pill absolute top-0 right-0 size-2"
                  />
                ) : null}
              </span>
            </Eixo>
            <Rotulo>{nome}</Rotulo>
          </Link>
        );
      })}

      {/*
        **Criar, logo depois das áreas.** Ele não é uma área — não há tela de
        "Criar", há uma janela sobre a que está aberta —, e por isso ficou no
        rodapé por três semanas. O PO o trouxe para cá em 5 de dezembro de
        2026: é a ação que se procura, e procurá-la no fim custava varrer a
        coluna inteira.

        Desenhado como os irmãos, e **o glifo em `acentoCriar`** — roxo no
        claro, amarelo no escuro. O pedido era amarelo nos dois, como a logo,
        e a medida mudou a resposta: `sun` sobre a página dá 1,20:1 no claro e
        o `+` sumiria. A logo escapa disso por ser um quadrado amarelo com o
        glifo escuro dentro, que é outra coisa.

        **Só o glifo tem cor.** O rótulo "Criar" segue `text-inkMuted` como os
        outros: colorido, ele seria a única linha de texto em cor da barra
        aberta, e o que distingue Criar é a ação, não a palavra.
      */}
      {criar}

      {/*
        **O bloco de baixo tem só tema e Configurações**, desde 5 de dezembro
        de 2026. Criar morava aqui, entre os dois, e subiu para logo abaixo de
        Notificações por decisão do PO.

        O que a mudança reconhece: Criar **é** ação e não lugar, e por isso ele
        tinha ido para o fim — mas é a ação que se procura, e procurá-la no
        rodapé custava a varredura da coluna inteira. Tema e Configurações são
        o que se mexe uma vez e esquece; esses sim pertencem ao fim.

        **E o rodapé passou a `gap-1`**, que é o ritmo da lista de cima. Ele
        tinha `gap-2`: 8 px contra os 4 px dos itens de navegação. Enquanto
        Criar morava aqui a diferença ficava entre dois blocos separados e
        ninguém a via; com ele subindo, os dois ritmos passaram a aparecer na
        mesma coluna, e o PO pediu um só em 5 de dezembro de 2026. (Antes
        disso Configurações vinha com `mt-3`, 16 px, que era um terceiro.)
      */}
      <div className="mt-auto flex flex-col gap-1">
        <BotaoDeTema />

        <Link
          href="/configuracoes"
          aria-current={pathname.startsWith("/configuracoes") ? "page" : undefined}
          className={cn(
            "rounded-pill text-label h-navItem flex items-center gap-2 font-semibold no-underline",
            pathname.startsWith("/configuracoes")
              ? "bg-surfacePage text-ink"
              : "text-inkMuted hover:bg-surfacePage",
          )}
        >
          <Eixo>
            <SettingsIcon decorative className="size-iconNav" />
          </Eixo>
          <Rotulo>Configurações</Rotulo>
        </Link>
      </div>
    </nav>
  );
}

/**
 * O interruptor de tema, no fim da barra e acima de Criar.
 *
 * Mora **aqui** e não em `tema.tsx` por um motivo de importação: ele precisa
 * de `Eixo` e `Rotulo`, que são deste arquivo, e `tema.tsx` precisa ser
 * importável por quem desenha as Configurações. Escrito lá, os dois arquivos
 * se importariam em círculo.
 *
 * Mesmo desenho dos irmãos, e **sem fundo próprio**: o Criar perdeu o círculo
 * cheio em 15 de novembro de 2026 justamente por ser a única forma com fundo
 * da coluna inteira — na barra recolhida ele lia como um botão de outra
 * natureza. Um botão de tema com fundo cairia no mesmo erro.
 *
 * O ícone mostra o tema **para onde o clique leva** (lua no claro, sol no
 * escuro), que é a convenção do iOS e do Android. Onde se está é o que o
 * `aria-pressed` diz, para quem usa leitor de tela. São duas informações
 * diferentes, e cada canal recebe a sua — o ícone não precisa dizer as duas.
 */
export function BotaoDeTema({ className }: { className?: string }) {
  const { efetivo, alternar } = useTema();
  const rotulo = rotuloDoInterruptor(efetivo);
  const Icone = efetivo === "escuro" ? SunIcon : MoonIcon;

  return (
    <button
      type="button"
      onClick={alternar}
      aria-pressed={efetivo === "escuro"}
      aria-label={rotulo}
      className={cn(
        "rounded-pill text-label h-navItem text-inkMuted hover:bg-surfacePage flex shrink-0 cursor-pointer items-center gap-2 font-semibold",
        className,
      )}
    >
      <Eixo>
        <Icone decorative className="size-iconNav" />
      </Eixo>
      <Rotulo>{rotulo}</Rotulo>
    </button>
  );
}
