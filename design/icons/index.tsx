/**
 * Ícones do Hub. Traço de 2 px numa grade de 24 px, desenhados em currentColor.
 * A geometria vem do protótipo (docs/telas.html, tela 29).
 */
import { IconBase, type IconProps } from "./icon";

export { IconBase, type IconProps } from "./icon";
export * from "./nav";
export * from "./marks";

export function MoreAnswersIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 6h16M4 12h11M4 18h6" />
    </IconBase>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.5-4.5" />
    </IconBase>
  );
}

export function CreateIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 5v14M5 12h14" />
    </IconBase>
  );
}

export function BackIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M15 5l-7 7 7 7" />
    </IconBase>
  );
}

/*
 * As quatro setas do ajuste de imagem (PR H, 7 de novembro de 2026).
 *
 * Quatro componentes, e não um rodado por CSS: `transform` em SVG já
 * quebrou a marca do Hub nesta base — o sistema de coordenadas do SVG não
 * é o da caixa, e o `rotate` girava em torno do canto da tela. Está no
 * `faustao.md`. Quatro traços de dez caracteres são mais baratos que essa
 * conversa de novo.
 *
 * Elas existem porque **até aqui não havia como enquadrar sem rato**: o
 * ajuste era arrasto puro, e quem usa teclado não conseguia posicionar a
 * própria capa.
 */
export function SetaCimaIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 19V5M5 12l7-7 7 7" />
    </IconBase>
  );
}

export function SetaBaixoIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 5v14M5 12l7 7 7-7" />
    </IconBase>
  );
}

export function SetaEsquerdaIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </IconBase>
  );
}

export function SetaDireitaIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </IconBase>
  );
}

/** Fechar: o X do painel do tópico e das folhas. */
export function CloseIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </IconBase>
  );
}

export function ForwardIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9 5l7 7-7 7" />
    </IconBase>
  );
}

export function MoreOptionsIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="5" cy="12" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="19" cy="12" r="1.2" />
    </IconBase>
  );
}

/** O olho que segue tópicos e pessoas. O mesmo nos dois casos. */
export function FollowIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" fill="none" />
    </IconBase>
  );
}

/**
 * O olho com um tique dentro: "você já segue".
 *
 * É o `FollowIcon` com a pupila trocada pelo tique — mesma amêndoa, mesmo
 * traço. Importa que seja o mesmo desenho: ligado e desligado precisam ser
 * reconhecíveis como **o mesmo botão em dois estados**, e não dois botões.
 *
 * Existe porque o estado de seguir, no perfil, virou um botão só de ícone:
 * sem rótulo ao lado, a diferença não pode ser só a cor de fundo.
 */
export function FollowingIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <path d="m9.5 12 2 2 3.5-3.5" />
    </IconBase>
  );
}

/** Alfinete, para fixar uma comunidade no topo da lista. */
export function PinIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5Z" />
      <path d="M12 14v6" />
    </IconBase>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 15V4M7 9l5-5 5 5" />
      <path d="M5 13v6h14v-6" />
    </IconBase>
  );
}

export function CopyLinkIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9 15l6-6" />
      <path d="M10.5 6.5l1.2-1.2a4 4 0 0 1 5.7 5.7l-1.2 1.2" />
      <path d="M13.5 17.5l-1.2 1.2a4 4 0 0 1-5.7-5.7l1.2-1.2" />
    </IconBase>
  );
}

/**
 * O post do blog: uma folha com linhas de texto.
 *
 * O Hub tem um sinal para cada nível — `{` universo, `#` comunidade, `*`
 * tópico —, mas o post não é um nível da hierarquia: é texto de autor, que
 * mora dentro do perfil. Por isso uma folha, e não um sinal.
 */
export function PostIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6" />
      <path d="M9 16h6" />
    </IconBase>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M4 16l5-5 4 4 3-3 4 4" />
    </IconBase>
  );
}

/** Mesmo tamanho do ícone de imagem, como pede o design system. */
export function GifIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <text
        x="12"
        y="14.6"
        fontSize="6.6"
        fontWeight="800"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
      >
        GIF
      </text>
    </IconBase>
  );
}

/**
 * O avião de enviar.
 *
 * `preenchida` é o avião **sólido**, e é o que o compositor desenha quando
 * há o que enviar — PO, 13 de dezembro de 2026: "o botão de enviar deve ser
 * preenchido com a cor correspondente". A alternativa era devolver o disco
 * atrás do glifo, e ele perguntado escolheu o glifo: o disco saiu do Hub
 * inteiro dois dias antes.
 *
 * É o mesmo par da `StarIcon` — traço para "ainda não", sólido para "sim" —,
 * e é de propósito que seja o mesmo: dois jeitos de dizer "cheio" na mesma
 * tela são dois jeitos de errar.
 */
export function SendIcon({ preenchida = false, ...props }: IconProps & { preenchida?: boolean }) {
  return (
    <IconBase {...props}>
      <path d="M4 12l16-8-6 16-3-7z" fill={preenchida ? "currentColor" : "none"} />
    </IconBase>
  );
}

/** Relógio: ordem cronológica, inclusive na Coleção. */
export function ChronologicalIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </IconBase>
  );
}

/**
 * A estrela de cinco pontas da RN15: dar apreço a uma contribuição.
 *
 * **Não é o `TopicStar`.** Aquele é o asterisco do Hub, a marca que diz
 * "isto é um tópico", e usá-lo aqui faria o mesmo desenho significar duas
 * coisas na mesma tela — uma logo acima da outra.
 *
 * `preenchida` é a estrela dada: miolo em `sun` e contorno fino, para o
 * estado não depender só da cor (o rótulo também muda).
 */
export function StarIcon({ preenchida = false, ...props }: IconProps & { preenchida?: boolean }) {
  return (
    <IconBase {...props}>
      <path
        d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"
        fill={preenchida ? "currentColor" : "none"}
      />
    </IconBase>
  );
}

export function ConfirmedIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 12l5 5 9-10" />
    </IconBase>
  );
}

export function WarningIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v5M12 16v.5" />
    </IconBase>
  );
}

export function ReportIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 21V4h11l-2 4 2 4H5" />
    </IconBase>
  );
}

export function BlockIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="6" y="11" width="12" height="9" rx="2" />
      <path d="M9 11V8a3 3 0 0 1 6 0v3" />
    </IconBase>
  );
}

export function LeaveIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" />
    </IconBase>
  );
}

/**
 * Engrenagem: oito dentes no contorno, raiz plana entre eles, e o cubo no
 * meio.
 *
 * **Dois desenhos já saíram daqui, por motivos opostos.** O primeiro era um
 * círculo com oito risquinhos soltos em volta, e em 24 px lia como sol — por
 * isso os dentes vivem no contorno, e não como raios. O segundo veio de outra
 * biblioteca, em curvas Bézier orgânicas, e ocupava **3 a 21** da grade de 24
 * contra os 3,5 a 20,5 dos ícones de navegação: com o traço de 2 px ele era o
 * único da barra a encostar na borda, e o PO o apontou como "maior e diferente
 * dos demais" em 5 de dezembro de 2026.
 *
 * Este é gerado por geometria — raio externo 8,5, raiz 6,5, oito dentes — e
 * sai em **3,63 a 20,37**, dentro do quadro da família. Segmentos retos, que é
 * a linguagem dos irmãos (casa, quadrado, sino), e não curvas.
 *
 * A raiz é plana, e não um V: entre dois dentes, um vértice único traria de
 * volta a silhueta de estrela que fez o primeiro desenho ser descartado.
 */
export function SettingsIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M10.28 5.73L10.54 3.63L13.46 3.63L13.72 5.73L15.22 6.35L16.89 5.05L18.95 7.11L17.65 8.78L18.27 10.28L20.37 10.54L20.37 13.46L18.27 13.72L17.65 15.22L18.95 16.89L16.89 18.95L15.22 17.65L13.72 18.27L13.46 20.37L10.54 20.37L10.28 18.27L8.78 17.65L7.11 18.95L5.05 16.89L6.35 15.22L5.73 13.72L3.63 13.46L3.63 10.54L5.73 10.28L6.35 8.78L5.05 7.11L7.11 5.05L8.78 6.35Z" />
      <circle cx="12" cy="12" r="2.8" />
    </IconBase>
  );
}

/**
 * Controle de videogame: o status "Jogando" (RN40, 10 de dezembro de 2026).
 *
 * O corpo vai de 3,5 a 20,5 da grade de 24, que é o quadro da família — o
 * mesmo de casa, sino e perfil. Ele é largo e baixo por natureza, então a
 * altura é menor; o que tem de bater com os irmãos é a **largura**, que é o
 * que o olho compara numa coluna de ícones.
 *
 * A cruz à esquerda e os dois botões à direita são o que faz um retângulo
 * arredondado ler como controle. Os botões são círculos preenchidos, e não
 * contornados: em 24 px, um aro de 2 px com raio 1 vira um borrão.
 */
export function GamepadIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3.5" y="7" width="17" height="10" rx="5" />
      <path d="M7.5 10.5v3M6 12h3" />
      <circle cx="16" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

/*
 * Relógio, globo e alfinete: a linha de dados do evento (RN38).
 *
 * Eram três pedaços de texto separados por ponto, e o PO corrigiu em 31 de
 * outubro com o print do protótipo. O ícone diz **que tipo de dado é** antes
 * de a pessoa ler o dado — hora, online, lugar —, e numa lista de eventos é
 * isso que se procura.
 *
 * Todos decorativos onde são usados: o texto ao lado já diz o que eles
 * dizem, e um `aria-label` aqui faria o leitor de tela ler duas vezes.
 */
export function ClockIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </IconBase>
  );
}

/**
 * Calendário: o tipo "evento" no feed do Início.
 *
 * Ele não existia até 3 de dezembro de 2026, e a falta tinha explicação: a
 * linha de dados do encontro (RN38) diz **quando** com o relógio e **onde**
 * com o globo ou o alfinete, e nenhuma tela precisava de um símbolo para "é
 * um encontro". O feed precisa, porque ali os três tipos convivem e a
 * pastilha é o que distingue.
 *
 * A argola em cima, e não um quadrado liso: é o que o faz ler como
 * calendário num quadrado de 15 px, que é o tamanho dentro da pastilha.
 */
export function CalendarIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3.5" y="5.5" width="17" height="15" rx="3" />
      <path d="M8 3v4M16 3v4M3.5 10.5h17" />
    </IconBase>
  );
}

export function GlobeIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M4 12h16M12 4c2.5 2.2 2.5 13.6 0 16M12 4c-2.5 2.2-2.5 13.6 0 16" />
    </IconBase>
  );
}

export function PlaceIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 21c4-4.5 6-7.6 6-10a6 6 0 1 0-12 0c0 2.4 2 5.5 6 10z" />
      <circle cx="12" cy="11" r="2" />
    </IconBase>
  );
}

/**
 * Os cinco tipos de status (RN40).
 *
 * Cada tipo tem o seu, e não um só genérico: a pílula é pequena e o ícone é
 * a primeira coisa que se lê nela. Um ícone igual para "Ouvindo" e
 * "Trabalhando em" obrigaria a ler o texto para saber o que é.
 */
export function HeadphonesIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <rect x="3" y="14" width="4" height="7" rx="1.5" />
      <rect x="17" y="14" width="4" height="7" rx="1.5" />
    </IconBase>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
      <path d="M4 21V5" />
    </IconBase>
  );
}

export function ScreenIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M9 3l3 3 3-3" />
    </IconBase>
  );
}

export function WorkIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V4h6v3M3 12h18" />
    </IconBase>
  );
}

export function SparkIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" />
    </IconBase>
  );
}

/*
 * Lua e sol: o interruptor de tema.
 *
 * Os dois na grade de 24 com traço de 2, como todos. A lua é um crescente
 * feito de um arco só — não é um círculo com outro círculo por cima,
 * porque em `currentColor` sobre fundo translúcido o segundo círculo
 * recortaria o que está atrás e apareceria como mancha.
 *
 * **Quem aparece é o tema para onde o clique leva**, não o de agora: lua no
 * claro, sol no escuro. É a convenção que o iOS e o Android usam, e ela faz
 * o botão responder "o que vai acontecer" em vez de "onde estou" — que é o
 * que o `aria-pressed` ao lado já diz para quem usa leitor de tela.
 */
export function MoonIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    </IconBase>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
      <path d="M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </IconBase>
  );
}

/**
 * O ⓘ da Dica.
 *
 * Círculo de contorno com a haste e o ponto do "i" — e o ponto é um traço
 * curtíssimo com ponta redonda, não um `<circle>` preenchido: todos os ícones
 * do Hub são traçado em `currentColor` com `fill="none"`, e um círculo cheio
 * aqui seria o único a precisar de `fill`.
 */
export function InfoIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5" />
      <path d="M12 7.5v0.01" />
    </IconBase>
  );
}
