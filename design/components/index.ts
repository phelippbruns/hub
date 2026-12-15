export { Button } from "./button";
export { AjusteDeImagem } from "./ajuste-de-imagem";
export { Avatar, type TamanhoDeAvatar } from "./avatar";
export { CampoDeBusca } from "./campo-de-busca";
export { Chip } from "./chip";
export { ChipComDica } from "./chip-com-dica";
export { TextField } from "./text-field";
export { Input } from "./input";
export { PasswordInput } from "./password-input";
export { CodeInput } from "./code-input";
export { Steps } from "./steps";
export { CommunityChip } from "./community-chip";
export { CartaoDoFeed, type ItemDoFeed, type Fragmento } from "./cartao-do-feed";
export { LevelMark, type Level, type LevelMarkSize } from "./level-mark";
export { MidiaDaContribuicao } from "./midia-da-contribuicao";
export { GradeDeImagens, type ImagemDaGrade } from "./grade-de-imagens";
export { Paginador } from "./paginador";
export { CommunityDoor } from "./community-door";
export { HotTopicCard } from "./hot-topic-card";
export { AnswerCard } from "./answer-card";
export { CommunityRow } from "./community-row";
export { HandleLink } from "./handle-link";
export { PostRow } from "./post-row";
export { TopicCard } from "./topic-card";
export { TopicRow } from "./topic-row";
export { Tabs, type Tab } from "./tabs";
export { BottomSheet } from "./bottom-sheet";
export { Janela } from "./janela";
export { MenuSuspenso } from "./menu-suspenso";
export { ControleDeslizante } from "./controle-deslizante";
export { Checkbox } from "./checkbox";
export { Switch } from "./switch";
export { SwitchRow } from "./switch-row";
export {
  PaginaCarregando,
  Skeleton,
  LoadingBlock,
  ErrorState,
  SuccessMessage,
  EmptyState,
  EndOfList,
} from "./states";
export { EscolherGif, type GifEscolhido } from "./escolher-gif";
export { BotaoDeEntrar } from "./botao-de-entrar";
/*
 * Só os dois **componentes** da Dica.
 *
 * `useDica` e `ID_DA_DICA` ficam fora de propósito: um é hook e o outro é
 * constante, e o barril alimenta o relatório de cobertura das páginas de
 * referência — número inflado ali é pior do que nenhum, porque parece
 * completo. Quem precisa deles importa de `@/design/components/dica`.
 */
export { BotaoDeDica, DicaProvider } from "./dica";
export { ListaAgrupada, LinhaDoGrupo } from "./lista-agrupada";
export { BotaoDeTema, Eixo, NavRail, Rotulo } from "./nav-rail";
/*
 * `TemaProvider` e `EscolhaDeTema` ficam **fora do barril**, de propósito.
 *
 * O barril é importado por quase toda tela do Hub, e estes dois são o único
 * par cliente que o `app/layout.tsx` precisa antes de qualquer coisa. Passando
 * pelo barril, uma importação do provedor no layout raiz arrastaria os 50
 * componentes para o pacote da primeira página — e a página de entrada, que
 * não usa nenhum deles, pagaria por todos.
 *
 * Quem precisa importa de `@/design/components/tema` direto. São dois lugares:
 * o `app/layout.tsx` e as Configurações.
 */
export { AppShell, ContentColumn, PageTitle } from "./app-shell";
export { Segmented, type OpcaoSegmentada } from "./segmented";
export { RadioGroup, type OpcaoDeEscolha } from "./radio-group";
export { FollowButton } from "./follow-button";
export { SectionTitle } from "./section-title";
export { CommunityCover, RoundIconButton } from "./community-cover";
export { PinButton } from "./pin-button";
export { ConfirmSheet } from "./confirm-sheet";
export { Select, type OpcaoDoSelect } from "./select";
export { StarButton } from "./star-button";
export { TopicName } from "./topic-name";
export { TopicOpening } from "./topic-opening";
export { PerfilLinks, ProfileHeader, type LinkDoPerfil } from "./profile-header";
