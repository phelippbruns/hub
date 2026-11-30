import type { ReactNode } from "react";
import { cn } from "../cn";
import { ANCORA_PADRAO, type Ancora, type Medidas } from "@/lib/midia/enquadramento";

/**
 * A capa da comunidade: imagem larga com o nome por cima e os controles nos
 * cantos (tela 14).
 *
 * O nome fica sobre a imagem, e imagem é imprevisível — pode ser clara, pode
 * ser escura. Por isso há um degradê escuro entre a foto e o texto, mais
 * forte embaixo, onde o texto fica: sem ele o contraste dependeria da capa
 * que cada pessoa enviou, e nenhum token garantiria legibilidade.
 *
 * Com a capa mais clara possível, a branca, o degradê ainda deixa o fundo do
 * texto acima de 8:1 contra o branco — folgado até para a contagem de
 * membros, que é texto pequeno.
 *
 * **Como a imagem é posicionada.** A capa tem altura fixa e largura de
 * tela, então a forma dela muda com a janela. Por isso o que se guarda é
 * uma âncora — "o ponto a 30% da foto fica a 30% da capa" —, que é
 * exatamente o que `object-position` faz, e o zoom entra como `scale` com
 * a **mesma** origem: escalar em torno do ponto ancorado mantém esse ponto
 * parado. Como `object-cover` já preenche a capa no zoom 1, qualquer zoom a
 * partir daí também preenche: **não existe largura de janela em que apareça
 * faixa vazia**. Era essa a garantia que uma conta em pixels não daria.
 *
 * Sem medidas — capa anterior a esta rodada, ou a padrão do Universo, que é
 * endereço externo —, o recorte é o centro, como sempre foi.
 */
export function CommunityCover({
  name,
  coverUrl,
  medidas = null,
  zoom = 1,
  ancora = ANCORA_PADRAO,
  esquerda,
  direita,
  inferiorDireita,
  children,
}: {
  name: string;
  coverUrl: string | null;
  /** Nulo quando a capa não foi medida: aí ela é recortada no centro. */
  medidas?: Medidas | null;
  zoom?: number;
  ancora?: Ancora;
  /** Normalmente o botão de voltar. */
  esquerda?: ReactNode;
  /** Os três pontos. */
  direita?: ReactNode;
  /**
   * O canto de baixo, na linha do nome: é onde mora "Moderar N", como o
   * protótipo v6 mostra. Antes ele ficava no canto de cima, apertado
   * entre compartilhar e os três pontos, e o PO corrigiu.
   */
  inferiorDireita?: ReactNode;
  /** Fica na mesma linha do nome: a marca # de entrar e sair. */
  children?: ReactNode;
}) {
  return (
    /*
     * **A capa não recorta.** Ela recortava: `overflow-hidden` no elemento
     * de fora era o que arredondava a foto nos cantos. Só que os drops de
     * compartilhar e do menu nascem dentro dela, e o mesmo recorte decepava
     * o menu na borda de baixo da capa — não dava para ler o último item.
     *
     * Agora quem recorta é quem precisa: a foto e o véu moram num `<span>`
     * próprio, com `overflow-hidden` e o mesmo raio. Os drops passam a
     * flutuar por cima do conteúdo que vem abaixo, que é o que se espera
     * de um menu.
     */
    <div className="bg-lavender min-h-cover relative flex flex-col justify-end rounded-lg p-3">
      <span aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-lg">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- endereço assinado, de validade curta
          <img
            src={coverUrl}
            alt=""
            /*
              `hub-capa` só existe para o escuro **não** escurecer esta
              imagem: ela já vive sob o véu, e escurecer duas vezes foi o que
              o PO viu como "uma sombra roxa por cima". A regra está em
              `app/globals.css`.
            */
            className="hub-capa absolute inset-0 size-full object-cover"
            style={
              medidas
                ? {
                    objectPosition: `${ancora.x * 100}% ${ancora.y * 100}%`,
                    transform: `scale(${zoom})`,
                    transformOrigin: `${ancora.x * 100}% ${ancora.y * 100}%`,
                  }
                : undefined
            }
          />
        ) : null}

        {/*
          **O véu está aqui pelo contraste, e só onde há contraste a resolver.**

          Ele era `veu/80` embaixo e `veu/20` em cima, numa rampa pela altura
          inteira. O PO viu e descreveu como "uma sombra roxa por cima", e a
          medida deu razão a ele: com uma foto cinza uniforme de 120, a capa
          entregava 105 a 20% da altura, 91 a 40%, 77 a 60% e **49 na base** —
          60% da luz, e visivelmente roxo.

          Tirar só o topo não bastou (e eu tentei isso primeiro): a rampa
          começava a morder já no primeiro quinto. O nome ocupa os últimos
          60 px de 230, e tudo acima disso estava escurecendo à toa.

          Agora o véu é uma **faixa**: nada acima de 55% da altura, e a força
          toda embaixo, onde o nome está. Medido depois: a mesma foto de 120
          sai intacta até a metade.

          `veu` é fixo nos dois temas de propósito: o que ele escurece é uma
          foto, e foto não tem tema.
        */}
        <span className="from-veu/85 via-veu/30 absolute inset-0 bg-linear-to-t via-30% to-transparent to-55%" />
      </span>

      {/*
        `z-20` nos controles, e não só a ordem no HTML: quando a capa
        inteira virou o botão de trocar a imagem, ele passou a pintar por
        cima destes e engolia o clique em voltar, compartilhar e no menu.
        Cinco jornadas reprovaram com "intercepts pointer events", que é o
        único lugar onde isso aparece — na tela o cursor continua certo.

        E `z-30` aqui, acima dos `z-20` da linha do nome, porque é deste
        canto que descem os drops de compartilhar e do menu: empatados em
        `z-20`, quem vem depois no HTML ganha, e o nome tapava o menu
        inteiro.
      */}
      <div className="absolute inset-x-3 top-3 z-30 flex items-start justify-between gap-2">
        <span className="flex gap-1">{esquerda}</span>
        <span className="flex gap-1">{direita}</span>
      </div>

      {/*
        A marca # fica **na linha do nome e à esquerda dele**, como o
        protótipo v6 mostra. Ela é o botão de entrar e sair, e à esquerda
        ela é a primeira coisa que se lê: a porta antes do cômodo.
      */}
      <div className="relative z-20 flex items-end justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {children}
          {/* `wrap-anywhere`: nome de comunidade é texto de gente, e uma
              sequência longa sem espaço furava a capa pela direita. */}
          <h1 className="text-coverTitle text-onVeu wrap-anywhere">{name}</h1>
        </div>
        {inferiorDireita ? <span className="shrink-0">{inferiorDireita}</span> : null}
      </div>
    </div>
  );
}

/**
 * Botão redondo de ícone, em cabeçalho — sobre a capa da comunidade e no
 * topo do tópico.
 *
 * `ativo` deixa o botão amarelo enquanto a folha que ele abriu está aberta —
 * é o que o protótipo mostra. Vai junto em `aria-expanded`, para quem usa
 * leitor de tela saber que algo abriu, e não só quem vê a cor.
 */
export function RoundIconButton({
  label,
  ativo = false,
  controla,
  onClick,
  disabled = false,
  disabledHint,
  type = "button",
  descrito,
  tamanho = "md",
  nu = false,
  children,
}: {
  label: string;
  ativo?: boolean;
  /** Id do que o botão abre, quando ele abre algo. */
  controla?: string;
  onClick?: () => void;
  /**
   * Desativado de verdade, com `disabled` e com a cor de desativado.
   *
   * Existe porque a alternativa tentada era pior: um `onClick` que não faz
   * nada deixa o botão com cara de ativo e sem resposta, e a pessoa clica
   * de novo achando que errou a mira.
   */
  disabled?: boolean;
  /** O porquê, para o leitor de tela. Obrigatório por convenção quando desativado. */
  disabledHint?: string;
  /**
   * `submit` existe para o avião da caixa de contribuição: ali o botão é o
   * envio do formulário, não um gatilho de JavaScript. Sem isto a caixa
   * precisaria de um `<button>` solto, fora do design system.
   */
  type?: "button" | "submit";
  /** Id de um texto que explica o estado, para o `aria-describedby`. */
  descrito?: string;
  /**
   * `md` são 44 px, o padrão, e é o tamanho sobre a capa da comunidade,
   * onde o botão compete com uma foto atrás dele.
   *
   * `sm` são 36 px, pedidos pelo PO em 5 de novembro para a caixa de
   * contribuição e a pílula de ordenar: ali são três ou quatro botões
   * numa linha só, e a 44 px eles pesavam mais que o campo de texto.
   *
   * 36 px fica abaixo dos 44 px que o WCAG pede para alvo de **toque**.
   * Vale enquanto o Hub é só desktop; a F21 tem de revisitar, e está
   * anotado no `pendencias.md`.
   */
  tamanho?: "md" | "sm";
  /**
   * `nu` tira o círculo de fundo, deixando só o glifo.
   *
   * É o padrão do sistema para o "..." dentro de um cartão (pedido do
   * PO, 7 de novembro): ali o botão não compete com foto nenhuma, e o
   * círculo branco repetido em cada contribuição pesava mais que o
   * conteúdo. Sobre a capa, onde há foto atrás, o fundo continua.
   */
  nu?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type={type}
      aria-label={label}
      aria-expanded={controla ? ativo : undefined}
      aria-controls={controla}
      aria-describedby={descrito}
      onClick={onClick}
      disabled={disabled}
      title={disabled ? disabledHint : undefined}
      className={cn(
        "rounded-pill grid place-items-center",
        tamanho === "sm" ? "size-controlSm" : "size-btnRound",
        disabled
          ? cn("text-inkMuted cursor-not-allowed", !nu && "bg-line")
          : cn(
              "text-ink cursor-pointer",
              nu
                ? // Sem círculo: o sinal de "dá para clicar" vem do hover.
                  cn("hover:bg-lavenderSoft", ativo && "bg-lavenderSoft")
                : ativo
                  ? "bg-sun"
                  : /*
                      **Vidro sobre a capa**, e não `paper`.

                      Estes botões — voltar, mais opções, compartilhar —
                      ficam sobre uma foto que pode ser clara ou escura. Em
                      `paper` eles eram um disco branco opaco colado em cima
                      da imagem; o vidro deixa a foto passar embaçada, então
                      o botão pertence à capa em vez de tapá-la.

                      E `vidro` acompanha o tema: no escuro ele é um disco
                      escuro translúcido, o que mantém o ícone `ink` legível
                      nos dois casos — em `paper` fixo, o ícone claro do
                      escuro sumiria no disco branco.

                      Com `prefers-reduced-transparency` o token vira sólido
                      sozinho, e o botão volta a ser o disco de antes.
                    */
                    "bg-vidro backdrop-blur-xl backdrop-saturate-150",
            ),
      )}
    >
      {children}
    </button>
  );
}
