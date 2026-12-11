"use client";

/**
 * Galeria do design system, servida em /design.
 *
 * Primeiro a tela 29 do protótipo (Estados do sistema), na mesma ordem dos
 * cartões, e depois o resto do sistema: tokens, tipografia, componentes.
 *
 * É de cliente porque os controles aqui são interativos de verdade — dá para
 * apertar o chip, virar o interruptor e ver o estado mudar.
 */
import { useState, type ReactNode } from "react";
import { FUNDOS_DO_PERFIL } from "@/features/perfil/fundos";
import {
  AjusteDeImagem,
  Avatar,
  CampoDeBusca,
  AnswerCard,
  BotaoDeEntrar,
  BotaoDeTema,
  BottomSheet,
  MenuSuspenso,
  ControleDeslizante,
  Button,
  Checkbox,
  Chip,
  CodeInput,
  ConfirmSheet,
  CommunityCover,
  CommunityDoor,
  RoundIconButton,
  CommunityRow,
  EmptyState,
  CartaoDoFeed,
  EndOfList,
  ErrorState,
  CommunityChip,
  MidiaDaContribuicao,
  Select,
  StarButton,
  FollowButton,
  HotTopicCard,
  Input,
  LevelMark,
  LoadingBlock,
  PaginaCarregando,
  PasswordInput,
  PinButton,
  ProfileHeader,
  Skeleton,
  SectionTitle,
  Segmented,
  RadioGroup,
  Paginador,
  Steps,
  SuccessMessage,
  Switch,
  SwitchRow,
  Tabs,
  TextField,
  TopicName,
  TopicOpening,
  Janela,
  AlcaDoPainel,
  HandleLink,
  PostRow,
  TopicCard,
  TopicRow,
} from "./components";
import { BotaoDeDica, useDica } from "./components/dica";
import { EscolhaDeTema } from "./components/tema";
import {
  BackIcon,
  BlockIcon,
  CabinNavIcon,
  ChronologicalIcon,
  CloseIcon,
  CommunitiesNavIcon,
  CommunityHash,
  ClockIcon,
  PostIcon,
  ConfirmedIcon,
  CopyLinkIcon,
  CreateIcon,
  ExploreNavIcon,
  FollowIcon,
  ForwardIcon,
  GifIcon,
  HomeNavIcon,
  ImageIcon,
  LeaveIcon,
  MoreAnswersIcon,
  MoreOptionsIcon,
  NotificationsNavIcon,
  ProfileNavIcon,
  ReportIcon,
  SearchIcon,
  SendIcon,
  SettingsIcon,
  PinIcon,
  ShareIcon,
  GlobeIcon,
  PlaceIcon,
  WarningIcon,
  TopicStar,
  StarIcon,
  CalendarIcon,
} from "./icons";
import { color, colorDark, colorUsage, radius, spacing, typography } from "./tokens";
import { ENQUADRAMENTO_PADRAO, QUADRO_DA_CAPA } from "@/lib/midia/enquadramento";

/**
 * Um degradê em SVG, para a galeria não depender de arquivo nem de rede.
 *
 * Quadrado de propósito: numa capa deitada a imagem quadrada sobra na
 * vertical, que é o eixo onde arrastar muda alguma coisa.
 */
const EXEMPLO_DE_IMAGEM =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="%23FFD95E"/><stop offset="1" stop-color="%23A69CFB"/></linearGradient></defs><rect width="600" height="600" fill="url(%23g)"/></svg>`,
  );

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-title text-ink">{title}</h2>
      {children}
    </section>
  );
}

/** Um cartão da folha de estados, igual ao `.stc` do protótipo. */
function Card({
  title,
  wide = false,
  children,
}: {
  title: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`bg-surfacePage flex flex-col items-start gap-2 rounded-md p-3 ${
        wide ? "col-span-full" : ""
      }`}
    >
      <h3 className="text-caption text-inkMuted">{title}</h3>
      {children}
    </div>
  );
}

const navItems = [
  { Icon: HomeNavIcon, label: "Início" },
  { Icon: ExploreNavIcon, label: "Explorar" },
  { Icon: CommunitiesNavIcon, label: "Comunidades" },
  { Icon: CabinNavIcon, label: "Cabine" },
  { Icon: ProfileNavIcon, label: "Perfil" },
  { Icon: NotificationsNavIcon, label: "Notificações" },
] as const;

const icons = [
  { Icon: MoreAnswersIcon, label: "Mais respostas" },
  { Icon: CloseIcon, label: "Fechar" },
  { Icon: SearchIcon, label: "Buscar" },
  { Icon: CreateIcon, label: "Criar" },
  { Icon: BackIcon, label: "Voltar" },
  { Icon: ForwardIcon, label: "Avançar" },
  { Icon: MoreOptionsIcon, label: "Mais opções" },
  { Icon: FollowIcon, label: "Seguir" },
  { Icon: ShareIcon, label: "Compartilhar" },
  { Icon: PinIcon, label: "Fixar" },
  { Icon: CopyLinkIcon, label: "Copiar link" },
  { Icon: PostIcon, label: "Post" },
  { Icon: ImageIcon, label: "Imagem" },
  { Icon: GifIcon, label: "GIF" },
  { Icon: SendIcon, label: "Enviar" },
  { Icon: ChronologicalIcon, label: "Cronológico" },
  { Icon: ConfirmedIcon, label: "Confirmado" },
  { Icon: WarningIcon, label: "Aviso" },
  // A linha de dados do evento (RN38): hora, online, lugar.
  { Icon: ClockIcon, label: "Hora" },
  { Icon: GlobeIcon, label: "Online" },
  { Icon: PlaceIcon, label: "Lugar" },
  { Icon: ReportIcon, label: "Denunciar" },
  { Icon: BlockIcon, label: "Bloquear" },
  { Icon: LeaveIcon, label: "Sair" },
  { Icon: SettingsIcon, label: "Configurações" },
] as const;

/** Mostra os ícones de navegação inativo e ativo, num fundo claro e num escuro. */
function NavProof({ tone }: { tone: "light" | "dark" }) {
  return (
    <div
      className={`flex flex-wrap gap-3 rounded-sm p-3 ${
        tone === "light" ? "bg-paper text-ink" : "bg-destaque text-onDestaque"
      }`}
    >
      {navItems.map(({ Icon, label }) => (
        <div key={label} className="min-w-avatarLg grid justify-items-center gap-1">
          <div className="flex gap-2">
            <Icon label={`${label}, inativo`} className="size-iconNav" />
            <Icon active label={`${label}, ativo`} className="size-iconNav" />
          </div>
          <span className="text-caption">{label}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * O deslizante precisa de estado para a demonstração ser honesta: um
 * controle que não se move não mostra nem o botão em posição nem os
 * limites em que o `−` e o `+` desativam.
 */
function DemoDeslizante() {
  const [valor, setValor] = useState(1.6);
  return (
    <div className="flex w-full flex-col gap-2">
      <ControleDeslizante
        rotulo="Aproximação"
        valor={valor}
        minimo={1}
        maximo={3}
        onMudar={setValor}
      />
      <p className="text-caption text-inkMuted">Valor: {valor.toFixed(2)}</p>
    </div>
  );
}

/**
 * A classe de cada estilo, **escrita à mão**.
 *
 * `className={`text-${name}`}` seria descartado em silêncio: o Tailwind
 * encontra as classes varrendo o código como texto, e uma montada por
 * interpolação não existe no arquivo. É a mesma armadilha que
 * `features/perfil/fundos.ts` documenta para `bg-fundo${Nome}`.
 *
 * E a amostra tem de usar a **classe**, não `style={style}` em linha: a fonte
 * de marca é aplicada por uma regra sobre as classes dos estilos, então a
 * amostra em linha mostrava toda a escala na fonte do sistema — inclusive os
 * quatro títulos. A varredura de famílias em `e2e/design-system.spec.ts`
 * achou isso, e achou porque procurava `.text-brand` e não encontrava nada.
 */
const CLASSE_DO_ESTILO = {
  brand: "text-brand",
  title: "text-title",
  coverTitle: "text-coverTitle",
  question: "text-question",
  subtitle: "text-subtitle",
  topicTitle: "text-topicTitle",
  lead: "text-lead",
  body: "text-body",
  bodyStrong: "text-bodyStrong",
  bodySm: "text-bodySm",
  postTitle: "text-postTitle",
  postSubtitle: "text-postSubtitle",
  postBody: "text-postBody",
  label: "text-label",
  caption: "text-caption",
} as const;

/** Qual família cada estilo usa, para a legenda da amostra dizer. */
const FAMILIA_DO_ESTILO = {
  brand: "marca",
  title: "marca",
  coverTitle: "marca",
  question: "sans",
  subtitle: "marca",
  topicTitle: "sans",
  lead: "sans",
  body: "sans",
  bodyStrong: "sans",
  bodySm: "sans",
  postTitle: "sans",
  postSubtitle: "sans",
  postBody: "sans",
  label: "sans",
  caption: "sans",
} as const;

/**
 * As regras de uso da Dica.
 *
 * Moram aqui **e** em `docs/design-system/dicas.md`, e as duas listas não
 * divergem porque o documento as cita daqui. Elas estão na galeria porque é
 * onde alguém está quando decide se vai pôr uma dica — o documento é para
 * quem revisa os textos.
 */
export const REGRAS_DA_DICA = [
  "A dica explica; não substitui o rótulo. Se a função precisa de nome visível, ela ganha texto.",
  "Até duas frases curtas, cerca de 140 caracteres. Título só quando a dica explica uma regra.",
  "Abre com 400 ms de mouse — ou na hora, se outra já estiver aberta —, imediatamente com Tab, e com um toque no ⓘ. Em botão de ação, só com toque longo.",
  "Fecha com Esc, ao sair com o mouse, ao rolar e ao tocar fora. O mouse pode entrar na dica.",
  "Nunca guarda informação essencial: quase ninguém descobre o toque longo no celular. Quando a explicação é necessária, ela vem num ⓘ.",
  "Nunca fica dentro de um link — o cartão do Hot Topic é um link inteiro, então a explicação dele vai no título da seção.",
  "Cor: ink sobre paper no claro (16,8:1); dica com onDica no escuro (10,4:1). Com título, o corpo recua para onDicaMuted.",
] as const;

export function DesignGallery() {
  const dicaDeExemplo = useDica({
    titulo: "Uma por pessoa",
    texto: "Uma estrela por contribuição, inclusive na sua. Toque de novo para retirar.",
  });
  const [janela, setJanela] = useState(false);
  const [janelaDeConteudo, setJanelaDeConteudo] = useState(false);
  const [selectedChip, setSelectedChip] = useState(true);
  const [member, setMember] = useState(false);
  const [larguraDemo, setLarguraDemo] = useState(640);
  const [tab, setTab] = useState("contribuicoes");
  const [notify, setNotify] = useState(true);
  const [agree, setAgree] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [menuAberto, setMenuAberto] = useState(false);
  const [filtro, setFiltro] = useState("tudo");
  const [motivo, setMotivo] = useState<string | null>(null);
  const [seguindo, setSeguindo] = useState(false);
  const [fixada, setFixada] = useState(false);
  const [seguindoTopico, setSeguindoTopico] = useState(false);
  const [estrelada, setEstrelada] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [cardDaGaleria, setCardDaGaleria] = useState(0);
  const [buscaDaGaleria, setBuscaDaGaleria] = useState("");
  const [ajusteDaGaleria, setAjusteDaGaleria] = useState(true);
  const [codigo, setCodigo] = useState("12");

  return (
    <main className="max-w-contentColumn mx-auto flex flex-col gap-4 px-4 py-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-title text-ink">Design system do Hub</h1>
        <p className="text-body text-inkMuted">
          Conferência visual. Os valores vêm de docs/design-system/tokens.json; os desenhos, da tela
          29 do protótipo.
        </p>
      </header>

      {/* ---------------------------------------------- tela 29 do protótipo */}
      <Section title="Estados do sistema">
        <div className="grid grid-cols-2 gap-3">
          <Card title="Destaque">
            <div className="flex flex-wrap gap-1">
              <span className="rounded-pill bg-sun text-caption text-onAccent px-2 font-bold">
                Hot
              </span>
              <span className="rounded-pill bg-lavender text-caption text-onAccent px-2 font-bold">
                2º
              </span>
              <span className="rounded-pill border-inkMuted text-caption text-inkMuted box-border border-2 px-2 font-bold">
                Seguindo
              </span>
            </div>
          </Card>

          <Card title="Ícones de navegação: inativo e ativo, no claro e no escuro" wide>
            <NavProof tone="light" />
            <NavProof tone="dark" />
            <p className="text-caption text-inkMuted">
              Mesma regra para todos: inativo em contorno de 2 px; ativo preenchido, com os detalhes
              internos vazados. O vazado mostra o fundo, então funciona no claro e no escuro.
            </p>
          </Card>

          <Card title="Ícones" wide>
            <div className="grid w-full grid-cols-6 gap-2">
              {icons.map(({ Icon, label }) => (
                <div
                  key={label}
                  className="bg-paper text-ink flex flex-col items-center gap-1 rounded-sm p-2"
                >
                  <Icon label={label} className="size-icon" />
                  <span className="text-caption text-inkMuted text-center">{label}</span>
                </div>
              ))}
            </div>

            <h3 className="text-caption text-inkMuted">Marcas de nível</h3>
            <div className="grid w-full grid-cols-6 gap-2">
              {(
                [
                  ["universe", "Universo"],
                  ["community", "Comunidade"],
                  ["topic", "Tópico"],
                ] as const
              ).map(([level, label]) => (
                <div
                  key={level}
                  className="bg-paper flex flex-col items-center gap-1 rounded-sm p-2"
                >
                  <LevelMark level={level} />
                  <span className="text-caption text-inkMuted text-center">{label}</span>
                </div>
              ))}
              {/* A marca do Hub na barra lateral: um quarto maior que a
                  marca de nível, porque ali ela é a logo. */}
              <div className="bg-paper flex flex-col items-center gap-1 rounded-sm p-2">
                <LevelMark level="universe" tamanho="nav" />
                <span className="text-caption text-inkMuted text-center">Hub, na barra</span>
              </div>
              {/* O mesmo traçado da cerquilha, mas com a janela colada na
                  tinta: é assim que ele entra num botão que já tem a cor do
                  nível no fundo — o de criar comunidade, na barra lateral. */}
              <div className="bg-paper flex flex-col items-center gap-1 rounded-sm p-2">
                <span className="bg-lavender text-onAccent rounded-pill size-control grid place-items-center">
                  <CommunityHash className="size-iconNav" />
                </span>
                <span className="text-caption text-inkMuted text-center">Comunidade, solta</span>
              </div>
              <div className="bg-paper flex flex-col items-center gap-1 rounded-sm p-2">
                <CommunityDoor member={false} />
                <span className="text-caption text-inkMuted text-center">Entrar</span>
              </div>
              <div className="bg-paper flex flex-col items-center gap-1 rounded-sm p-2">
                <CommunityDoor member />
                <span className="text-caption text-inkMuted text-center">Membro</span>
              </div>
            </div>
          </Card>

          <Card title="Carregando">
            <LoadingBlock label="Carregando tópicos">
              <Skeleton className="h-avatarLg w-full" />
              <Skeleton className="h-3 w-1/2" />
            </LoadingBlock>
          </Card>

          {/*
            O esqueleto de tela inteira, que é o que cada `loading.tsx` usa.
            Toda rota do Hub renderiza por requisição, então toda navegação
            espera — e sem isto a tela anterior ficava parada, sem sinal.
          */}
          <Card title="Carregando uma tela inteira" wide>
            <div className="w-full">
              <PaginaCarregando label="Carregando o Início" linhas={2} />
            </div>
          </Card>

          <Card title="Erro de conexão">
            <ErrorState
              message="Não foi possível carregar os tópicos. Verifique sua conexão."
              onRetry={() => undefined}
            />
          </Card>

          <Card title="Sucesso">
            <SuccessMessage>Tópico criado em Música Eletrônica</SuccessMessage>
          </Card>

          <Card title="Vazio">
            <EmptyState
              title="Nenhum tópico ainda"
              description="Crie o primeiro. O que mais gente responder fica em destaque amanhã."
              action={<Button size="sm">Criar tópico</Button>}
            />
          </Card>

          <Card title="Perfil sem contribuições">
            <EmptyState
              title="Nenhuma contribuição ainda"
              description="As contribuições de @liasouza aparecem aqui."
            />
          </Card>

          <Card title="Coleção vazia">
            <EmptyState
              title="Sua coleção está vazia"
              description="Toque no olho de um tópico para guardá-lo aqui."
            />
          </Card>

          <Card title="Nenhuma Cabine">
            <EmptyState
              title="Nenhuma conversa ainda"
              description="Abra uma Cabine pelo perfil de alguém das suas comunidades."
              action={<Button size="sm">Nova Cabine</Button>}
            />
          </Card>

          <Card title="Fim da lista" wide>
            <div className="flex w-full flex-col gap-3">
              <EndOfList />
              <EndOfList nota="A próxima descoberta pode estar aqui embaixo. Ou em algum lugar bem longe da tela." />
            </div>
          </Card>

          <Card title="Convite pendente">
            <div className="bg-paper flex w-full items-center gap-2 rounded-sm p-2">
              <span className="min-w-0 flex-1">
                <span className="text-bodyStrong text-ink block">Aguardando Lia</span>
                <span className="text-caption text-inkMuted block">
                  A Cabine começa quando ela aceitar
                </span>
              </span>
              <Button variant="secondary" size="sm">
                Cancelar
              </Button>
            </div>
            <p className="text-caption text-inkMuted">
              Convites pendentes contam no limite de 10 por dia.
            </p>
          </Card>

          <Card title="Desativado">
            <Button disabled disabledHint="Preencha nome, intro, capa e Universo.">
              Criar comunidade
            </Button>
          </Card>
        </div>
      </Section>

      {/* ------------------------------------------------------------ tokens */}
      <Section title="Cores">
        <p className="text-caption text-inkMuted">
          Cada cor tem <b>dois valores</b>, claro e escuro, e a amostra mostra os dois lado a lado —
          o claro à esquerda. Os valores vêm do <code>tokens.json</code> e são desenhados aqui com
          estilo em linha de propósito: estas amostras <b>não acompanham</b> o tema do navegador,
          senão metade delas desapareceria quando você trocasse o tema para comparar.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(color).map(([name, value]) => (
            <div key={name} className="bg-paper flex flex-col gap-1 rounded-sm p-2">
              <span
                aria-hidden="true"
                className="h-avatarMd border-line grid w-full grid-cols-2 overflow-hidden rounded-sm border-2"
              >
                <span style={{ backgroundColor: value }} />
                <span style={{ backgroundColor: colorDark[name] ?? value }} />
              </span>
              <span className="text-bodyStrong text-ink">{name}</span>
              <span className="text-caption text-inkMuted">
                {value}
                {colorDark[name] && colorDark[name] !== value ? ` · ${colorDark[name]}` : ""}
              </span>
              {/*
                A frase que explica o papel vem do próprio `tokens.json`, pelo
                `usage`. Escrita aqui à mão, ela seria a terceira cópia — JSON,
                documento gerado e galeria — e a que ninguém lembraria de
                atualizar.
              */}
              <span className="text-caption text-inkMuted">{colorUsage[name] ?? ""}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tipografia">
        <p className="text-caption text-inkMuted">
          Duas famílias: <b>marca</b> é a Bricolage Grotesque e vale só para título de tela;{" "}
          <b>sistema</b> é onde vive o que as pessoas escrevem. A amostra usa a{" "}
          <b>classe do estilo</b>, não o estilo em linha — é a única forma de ela mostrar a fonte de
          verdade.
        </p>
        <div className="bg-paper flex flex-col gap-2 rounded-sm p-3">
          {Object.entries(typography).map(([name, style]) => (
            <div key={name} className="border-line flex flex-col gap-1 border-b pb-2">
              <span className="text-caption text-inkMuted">
                {name} · {style.fontSize}/{style.lineHeight} · peso {style.fontWeight} ·{" "}
                {FAMILIA_DO_ESTILO[name as keyof typeof FAMILIA_DO_ESTILO] === "marca"
                  ? "marca"
                  : "fonte do sistema"}
              </span>
              <span
                className={`text-ink ${CLASSE_DO_ESTILO[name as keyof typeof CLASSE_DO_ESTILO]}`}
              >
                Conecte-se pelo que realmente importa
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Espaçamento e raio">
        <div className="bg-paper flex flex-wrap gap-3 rounded-sm p-3">
          {Object.entries(spacing).map(([name, value]) => (
            <div key={name} className="flex flex-col items-start gap-1">
              <span
                aria-hidden="true"
                className="bg-lavender block"
                style={{ width: value, height: value }}
              />
              <span className="text-caption text-inkMuted">
                {name} · {value}
              </span>
            </div>
          ))}
          {Object.entries(radius).map(([name, value]) => (
            <div key={name} className="flex flex-col items-start gap-1">
              <span
                aria-hidden="true"
                className="size-avatarMd bg-lavender block"
                style={{ borderRadius: value }}
              />
              <span className="text-caption text-inkMuted">
                {name} · {value}
              </span>
            </div>
          ))}
        </div>
      </Section>

      {/* ------------------------------------------------------- componentes */}
      <Section title="Componentes">
        <Card title="Filtro segmentado" wide>
          {/* O filtro de Explorar e da busca (F06): Tudo / Comunidades / … */}
          <Segmented
            label="Filtrar resultados"
            atual={filtro}
            onSelect={setFiltro}
            opcoes={[
              { id: "tudo", label: "Tudo" },
              { id: "comunidades", label: "Comunidades" },
              { id: "topicos", label: "Tópicos" },
              { id: "pessoas", label: "Pessoas" },
            ]}
          />
        </Card>

        <Card title="Escolha única" wide>
          {/* Os motivos da denúncia (tela 26). Chip é filtro e aceita vários;
              aqui a escolha é uma só, e o leitor de tela precisa ouvir isso. */}
          <RadioGroup
            label="Motivo da denúncia"
            valor={motivo}
            onEscolher={setMotivo}
            opcoes={[
              { id: "assedio", label: "Assédio ou ódio" },
              { id: "spam", label: "Spam ou golpe" },
              { id: "outro", label: "Outro motivo" },
            ]}
          />
        </Card>

        <Card title="Seguir" wide>
          {/* O olho: ligado quer dizer que você já segue. */}
          <div className="flex items-center gap-2">
            <FollowButton seguindo={false} oQue="Lia Souza" onToggle={() => setSeguindo(true)} />
            <FollowButton seguindo oQue="Lia Souza" onToggle={() => setSeguindo(false)} />
            {/* O par do cartão de destaque do tópico, sobre `destaque`. */}
            <span className="bg-destaque flex items-center gap-2 rounded-sm p-2">
              <FollowButton seguindo={false} tom="escuro" oQue="o tópico" />
              <FollowButton seguindo tom="escuro" oQue="o tópico" />
            </span>
            <FollowButton
              seguindo={seguindo}
              oQue="Lia Souza"
              onToggle={() => setSeguindo((v) => !v)}
            />
          </div>
        </Card>

        <Card title="Capa da comunidade" wide>
          <div className="w-full">
            <CommunityCover
              name="Música Eletrônica"
              coverUrl={null}
              esquerda={
                <RoundIconButton label="Voltar">
                  <BackIcon decorative className="size-icon" />
                </RoundIconButton>
              }
              direita={
                <>
                  <RoundIconButton label="Compartilhar">
                    <ShareIcon decorative className="size-icon" />
                  </RoundIconButton>
                  {/* Amarelo é o estado "a folha que eu abri está aberta". */}
                  <RoundIconButton label="Mais opções" ativo controla="exemplo">
                    <MoreOptionsIcon decorative className="size-icon" />
                  </RoundIconButton>
                </>
              }
            >
              {/* A marca # fica na linha do nome: ela é a porta da comunidade. */}
              <CommunityDoor member oQue="Música Eletrônica" />
            </CommunityCover>
          </div>
        </Card>

        {/*
          O ajuste de imagem, nas duas formas em que o Hub o usa: hexágono
          no perfil, retângulo na capa. A conta é a mesma; muda a proporção
          do quadro e o recorte desenhado.
        */}
        <Card title="Ajuste de imagem, em quadro deitado" wide>
          <div className="w-full">
            <AjusteDeImagem
              url={EXEMPLO_DE_IMAGEM}
              medidas={{ largura: 600, altura: 600 }}
              inicial={ENQUADRAMENTO_PADRAO}
              onMudar={() => {}}
              quadro={QUADRO_DA_CAPA}
              forma="retangulo"
              controles="dentro"
              camposEscondidos={false}
              className="min-h-cover w-full"
            >
              {/*
                Os botões de verdade, na ordem de verdade.

                A galeria mostrava o ajuste **sem botão nenhum**, então a
                faixa de controles aparecia aqui pela metade — e foi por isso
                que a desordem deles sobreviveu até o PO ver na tela.

                A ordem é a dele, de 30 de novembro de 2026, lida da direita
                para a esquerda: OK, Cancelar, Trocar imagem, Centralizar. O
                OK encosta na borda direita, que é onde a mão procura o que
                confirma.
              */}
              <Button variant="secondary" size="sm">
                Trocar imagem
              </Button>
              <Button variant="secondary" size="sm">
                Cancelar
              </Button>
              <Button size="sm">OK</Button>
            </AjusteDeImagem>
          </div>
        </Card>

        {/*
          O primeiro controle deslizante do design system (PR H, 7 de
          novembro de 2026). Até então a aproximação do ajuste era um
          `<input type="range">` sem desenho nenhum — o controle do
          sistema operacional, azul no Windows, cinza no macOS, fora de
          todos os tokens do Hub.
        */}
        <Card title="Controle deslizante" wide>
          <DemoDeslizante />
        </Card>

        <Card title="Nome de tópico" wide>
          {/* O asterisco é o mesmo em qualquer texto — é para isso que o
              componente existe. */}
          <p className="text-body text-ink">
            Respondi em <TopicName>primeira festa</TopicName> hoje de manhã.
          </p>
        </Card>

        <Card title="Mídia da contribuição" wide>
          <div className="flex w-full flex-col gap-2">
            <MidiaDaContribuicao
              url="/icons/icon-512.png"
              tipo="image"
              autor="Lia Souza"
              medidas={{ largura: 512, altura: 512 }}
            />
            <p className="text-caption text-inkMuted">
              213 × 213 com corte centralizado, e o espaço já reservado antes de a imagem chegar — é
              o que impede a lista de pular. Clicar amplia; Esc, X e clique fora fecham, e o foco
              volta para a miniatura. GIF fica parado e só toca no hover, nunca com movimento
              reduzido no sistema.
            </p>
          </div>
        </Card>

        <Card title="Estrela da contribuição" wide>
          <div className="flex w-full flex-col gap-2">
            <div className="flex items-center gap-3">
              <StarButton estrelada={false} total={0} onToggle={() => {}} />
              <StarButton estrelada={false} total={7} onToggle={() => {}} />
              <StarButton estrelada total={8} onToggle={() => {}} />
              <StarButton
                estrelada={estrelada}
                total={estrelada ? 13 : 12}
                onToggle={() => setEstrelada((v) => !v)}
              />
            </div>
            <p className="text-caption text-inkMuted">
              RN15: uma por pessoa, e dar de novo retira. Zero não aparece como número — só o
              contorno. A área de clique tem 48 px e cobre a estrela e o número.
            </p>
          </div>
        </Card>

        <Card title="Select">
          <div className="flex w-full flex-col gap-2">
            <Select
              label="Comunidade"
              opcoes={[
                { valor: "vinil", rotulo: "Vinil" },
                { valor: "fotografia", rotulo: "Fotografia de Paisagem" },
                { valor: "eletronica", rotulo: "Música Eletrônica" },
              ]}
            />
            <p className="text-caption text-inkMuted">
              `&lt;select&gt;` nativo, com a seta desenhada nos tokens. Para lista fechada que pode
              ser longa — o RadioGroup mostra tudo sempre, e serve a três ou quatro opções.
            </p>
          </div>
        </Card>

        <Card title="Chip da comunidade">
          <div className="flex w-full flex-col gap-2">
            <CommunityChip nome="Vinil" href="/c/vinil" />
            <p className="text-caption text-inkMuted">
              A saída do tópico de volta para a comunidade. O nome trunca: aqui ele é referência,
              não conteúdo.
            </p>
            {/*
              A compacta tem a altura da pastilha de tipo do cartão do feed, e
              as duas estão aqui lado a lado porque é lado a lado que elas
              aparecem — a diferença de altura entre as duas formas é a coisa
              que se vê, e uma amostra sozinha não a mostra.
            */}
            <span className="flex items-center gap-2">
              <CommunityChip nome="Vinil" compacto />
              <CommunityChip nome="Fotografia de Paisagem no fim de tarde" compacto />
            </span>
            <p className="text-caption text-inkMuted">
              Com <code>compacto</code>: a variante do cartão do feed, 26 px de altura, o # no
              tamanho das maiúsculas do nome. Sem <code>hover</code>, porque ali o realce é o anel
              do cartão inteiro.
            </p>
          </div>
        </Card>

        <Card title="Botão de entrar">
          <div className="flex w-full flex-col gap-3">
            <span className="flex flex-wrap items-center gap-2">
              <BotaoDeEntrar membro={false} oQue="Vinil" />
              <BotaoDeEntrar membro oQue="Vinil" />
            </span>
            <p className="text-caption text-inkMuted">
              Cápsula de 36 px com alvo de toque de 44: o <code>after</code> estende a área sem
              crescer o desenho. Membro é contornado — &quot;isto está feito&quot;.
            </p>

            {/*
              O tom destaque **só se vê sobre o cartão escuro**, que é onde ele
              mora: fora dele um véu de onDestaque a 15% sobre uma página clara
              é um retângulo branco quase invisível, e a amostra mostraria um
              botão quebrado em vez do botão que existe.
            */}
            <span className="bg-destaque flex flex-wrap items-center gap-2 rounded-sm p-3">
              <BotaoDeEntrar membro={false} oQue="Retrô" tom="destaque" />
              <BotaoDeEntrar membro oQue="Retrô" tom="destaque" />
            </span>
            <p className="text-caption text-inkMuted">
              Com <code>tom=&quot;destaque&quot;</code>: dentro do cartão escuro o fundo vira um véu
              de <code>onDestaque</code>, porque <code>fillGray</code> ali seria uma mancha clara do
              tamanho do botão.
            </p>
          </div>
        </Card>

        <Card title="Abertura do tópico" wide>
          <div className="w-full">
            <TopicOpening
              nome="Primeira festa"
              autor={{ nome: "Caio Mendes" }}
              abertura="Como foi a primeira festa que te fez gostar de música eletrônica?"
              pessoas={86}
              respostas={112}
              seguir={
                <FollowButton
                  seguindo={seguindoTopico}
                  tom="escuro"
                  oQue="o tópico Primeira festa"
                  onToggle={() => setSeguindoTopico((v) => !v)}
                />
              }
            />
          </div>
        </Card>

        <Card title="Fixar" wide>
          <div className="flex items-center gap-2">
            <PinButton fixada={false} oQue="Vinil" onToggle={() => setFixada(true)} />
            <PinButton fixada oQue="Vinil" onToggle={() => setFixada(false)} />
            <PinButton fixada={fixada} oQue="Vinil" onToggle={() => setFixada((v) => !v)} />
          </div>
        </Card>

        <Card title="Confirmação" wide>
          <Button size="sm" variant="secondary" onClick={() => setConfirmando((v) => !v)}>
            {confirmando ? "Fechar" : "Abrir"}
          </Button>
          <div className="w-full">
            <ConfirmSheet
              open={confirmando}
              titulo="Apagar Música Eletrônica?"
              descricao="Você é a última pessoa aqui. Sair apaga a comunidade, com os 12 tópicos dela."
              confirmar="Sair e apagar"
              cancelar="Continuar membro"
              onConfirm={() => setConfirmando(false)}
              onCancel={() => setConfirmando(false)}
            />
          </div>
        </Card>

        <Card title="Topo do perfil" wide>
          {/* RN28: participação, não popularidade — uma linha de texto, não um placar. */}
          <div className="w-full">
            <ProfileHeader
              nome="Lia Souza"
              handle="liasouza"
              bio="Vinil, serras e pista desde 2010."
              avatarUrl={null}
              seguidores={214}
              posts={7}
              contribuicoes={141}
              comunidades={9}
              links={[
                { title: "Instagram", url: "https://instagram.com/lia" },
                { title: "Portfólio", url: "https://lia.com" },
              ]}
            />
          </div>
        </Card>

        <Card title="Foto de perfil" wide>
          {/* RN30: o hexágono orgânico, nos tamanhos que o Hub usa. */}
          <div className="flex w-full flex-wrap items-end gap-3">
            {(["sm", "md", "lg", "xl", "perfil"] as const).map((tamanho) => (
              <div key={tamanho} className="flex flex-col items-center gap-1">
                <Avatar nome="Lia Souza" tamanho={tamanho} />
                <span className="text-caption text-inkMuted">{tamanho}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Cores de fundo do perfil" wide>
          {/* RN27: o dono escolhe. Todas passam 4,5:1 com ink e inkMuted. */}
          <div className="flex w-full flex-wrap gap-2">
            {FUNDOS_DO_PERFIL.map((fundo) => (
              <div
                key={fundo.chave}
                className={`${fundo.pagina} border-line flex flex-col gap-1 rounded-sm border p-2`}
              >
                <span className="text-caption text-ink">{fundo.nome}</span>
                <span className={`${fundo.cartao} text-caption text-inkMuted rounded-sm px-2 py-1`}>
                  cartão
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Título de seção" wide>
          <div className="flex w-full flex-col gap-3">
            <SectionTitle>Universos</SectionTitle>
            <SectionTitle
              acao={
                <a className="text-caption text-inkMuted" href="#">
                  Ver todas
                </a>
              }
            >
              Para você
            </SectionTitle>
          </div>
        </Card>

        <Card title="Botão" wide>
          <div className="flex flex-wrap items-center gap-2">
            <Button>Contribuir</Button>
            <Button variant="secondary">Cancelar</Button>
            <Button variant="highlight">Contribuir</Button>
            {/* O `claro` existe para a capa, então o fundo da amostra é `veu`. */}
            <span className="bg-veu rounded-sm p-2">
              <Button variant="claro">Moderar</Button>
            </span>
            <Button variant="icon" aria-label="Criar tópico">
              <CreateIcon decorative className="size-icon" />
            </Button>
            <Button size="sm">Criar tópico</Button>
            <Button disabled disabledHint="Escolha ao menos 3 comunidades.">
              Continuar
            </Button>
          </div>
        </Card>

        <Card title="Chip" wide>
          <div className="flex w-full flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Chip
                label="Música"
                selected={selectedChip}
                onClick={() => setSelectedChip((v) => !v)}
              />
              <Chip label="Cinema" />
              <Chip label="Música" tone="sun" selected />
            </div>

            {/*
              Os filtros do Início, e eles ficam **sobre `surfacePage`** —
              dentro de um bloco com a cor da página, porque é só contra ela
              que se vê o que `fundo="papel"` resolve. Num cartão `paper`,
              como o resto da galeria, a pílula de papel desapareceria e a
              amostra provaria o contrário do que diz.
            */}
            <div className="bg-surfacePage flex flex-wrap gap-2 rounded-sm p-3">
              <Chip formato="pilula" fundo="papel" label="Tudo" selected />
              <Chip
                formato="pilula"
                fundo="papel"
                label="Tópicos"
                icone={<TopicStar className="text-lavenderStrong size-iconSm" />}
              />
              <Chip
                formato="pilula"
                fundo="papel"
                label="Eventos"
                icone={<CalendarIcon decorative className="text-lavenderStrong size-iconSm" />}
              />
              <Chip
                formato="pilula"
                fundo="papel"
                label="Blog"
                icone={<PostIcon decorative className="text-lavenderStrong size-iconSm" />}
              />
            </div>
            <p className="text-caption text-inkMuted">
              Pílula com <code>fundo=&quot;papel&quot;</code> e <code>icone</code>: os quatro
              filtros do Início. &quot;Tudo&quot; não leva ícone — ele não filtra um tipo.
            </p>
          </div>
        </Card>

        <Card title="Campo de texto com contador" wide>
          <TextField
            label="Sua contribuição"
            maxLength={240}
            tall
            defaultValue="Achei uma prensagem japonesa num sebo do centro."
            className="w-full"
          />
          <TextField
            label="Descrição do perfil"
            maxLength={120}
            error="Links não são aceitos."
            defaultValue="meusite.com"
            className="w-full"
          />
        </Card>

        <Card title="Cartão de Hot Topic" wide>
          <div className="flex w-full flex-col gap-2">
            {/*
              Os dois estados: com a última contribuição, que é o normal, e
              sem — o tópico eleito que ainda só tem a abertura.
            */}
            <HotTopicCard
              topic="primeira festa"
              opening="Como foi a primeira festa que te fez gostar de música eletrônica?"
              people={42}
              answers={87}
              autor="caiomendes"
              ultima={{
                texto: "Um set de 6 horas num galpão. Saí de lá sabendo que era isso.",
                autorNome: "Lia Souza",
                autorHandle: "liasouza",
                quando: "há 2 h",
              }}
              rostos={[
                { nome: "Lia Souza", avatarUrl: null },
                { nome: "Caio Mendes", avatarUrl: null },
                { nome: "Ana Lima", avatarUrl: null },
              ]}
            />

            <HotTopicCard
              topic="o que você está ouvindo agora"
              opening="Vale disco inteiro ou só a faixa?"
              people={1}
              answers={0}
            />

            {/*
              Com `icone` e `comunidade`, que é a forma do Início: lá o cartão
              divide a lista com os cartões comuns do feed, e o fundo escuro
              sozinho não diz que aquele é o do ciclo.
            */}
            <HotTopicCard
              topic="qual disco você põe para alguém que nunca ouviu o gênero"
              opening="Um só, e sem explicar."
              people={12}
              answers={31}
              comunidade="Vinil"
              icone={<StarIcon preenchida decorative className="size-[1em]" />}
              href="#"
              aoDispensar={
                <button
                  type="button"
                  aria-label="Dispensar"
                  className="text-onDestaqueMuted hover:text-onDestaque size-iconSm grid cursor-pointer place-items-center"
                >
                  <CloseIcon decorative className="size-iconSm" />
                </button>
              }
            />
            <p className="text-caption text-inkMuted">
              O rótulo é sempre &quot;EM DESTAQUE&quot;: o ciclo troca seis vezes por dia, e nenhuma
              delas é &quot;o dia&quot;. O nome da comunidade entra só no Início, onde o cartão vem
              de uma comunidade qualquer entre as suas — e é lá também que ele leva o × de
              dispensar. Com <code>href</code>, o cartão desenha a âncora esticada por dentro e o ×
              é irmão dela; sem <code>href</code>, quem o envolve é o link de fora, que é como a
              página da comunidade o usa.
            </p>
          </div>
        </Card>

        {/*
          O tema, nos dois controles que o Hub oferece.

          O botão é atalho e alterna entre Claro e Escuro; a lista é onde
          **Sistema** existe — sem ela, quem apertasse o botão uma vez ficaria
          fora do sistema para sempre, e o Hub pararia de escurecer sozinho ao
          anoitecer.

          O botão vai dentro de um `group/nav` porque é assim que ele vive: na
          barra lateral, o rótulo aparece por opacidade quando a barra abre, e
          quem comanda isso é o grupo da barra. Sem o grupo aqui, a amostra
          mostraria um ícone sem nome e esconderia metade do componente.
        */}
        {/*
          A Dica, e as regras de uso dela.

          Ela precisa ser mostrada **funcionando** e **parada**: funcionando
          para alguém sentir os 400 ms e o Esc, parada para alguém olhar o
          desenho. A versão parada é `.hub-dica--estatica`, que troca o
          `fixed` por `relative` e a deixa visível.
        */}
        <Card title="Dica" wide>
          <div className="flex w-full flex-col gap-3">
            <p className="text-body text-ink">
              Passe o mouse e espere, ou chegue com Tab. O ⓘ abre com um toque — é o caminho do
              celular.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" {...dicaDeExemplo}>
                Com dica
              </Button>
              <span className="text-body text-ink inline-flex items-center gap-1">
                Limite de caracteres
                <BotaoDeDica
                  oQue="o limite"
                  titulo="240 caracteres"
                  texto="Vale para o nome do tópico, a abertura e cada contribuição (RN08, RN13)."
                />
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              <span className="hub-dica hub-dica--estatica">
                <p className="hub-dica-titulo" />
                <p className="hub-dica-texto">Sem título: a dica nomeia a ação.</p>
              </span>
              <span className="hub-dica hub-dica--estatica">
                <p className="hub-dica-titulo">Com título</p>
                <p className="hub-dica-texto">
                  O título é a regra; o corpo recua para onDicaMuted.
                </p>
              </span>
            </div>

            <ol className="text-body text-ink flex list-decimal flex-col gap-1 pl-4">
              {REGRAS_DA_DICA.map((regra) => (
                <li key={regra}>{regra}</li>
              ))}
            </ol>
          </div>
        </Card>

        <Card title="Tema: o atalho e as três opções" wide>
          <div className="flex w-full flex-wrap items-start gap-4">
            <span className="group/nav bg-paper w-navRailOpen flex flex-col rounded-sm p-2">
              <BotaoDeTema />
            </span>
            <span className="min-w-avatarPerfil flex-1">
              <EscolhaDeTema />
            </span>
          </div>
        </Card>

        <Card title="Cartão de contribuição" wide>
          {/*
            Os três estados juntos, e **sobre `paper`**, que é a cor da tela do
            tópico: é o único fundo em que `surfaceOwn` e `surfaceNeutral` se
            distinguem. Sobre o `surfacePage` do resto do app eles sumiriam, e
            é por isso que a tela do tópico é branca.

            No escuro, a sua ganha o anel lavanda de `--s-anelProprio` além da
            cor — as duas superfícies ficam a 1,4:1 ali, separação sutil de
            propósito, e sutil sozinho não é sinal.
          */}
          <div className="bg-paper flex w-full flex-col gap-2 rounded-sm p-2">
            <AnswerCard author="Você" handle="vocemesmo" when="há 5 min" minha>
              A minha contribuição: `surfaceOwn`, mais o anel no escuro.
            </AnswerCard>

            <AnswerCard author="Lia Souza" handle="liasouza" when="há 2 h">
              Um set de 6 horas num galpão. Saí de lá sabendo que era isso.
            </AnswerCard>

            {/*
              A mídia entra **dentro** do cartão: imagem e GIF são parte da
              mensagem. E a resposta pode ser só mídia — então o parágrafo
              desaparece, em vez de virar um espaço branco vazio.
            */}
            <AnswerCard
              author="Jo Ramos"
              handle="joramos"
              when="há 1 h"
              media={<div className="bg-lavender h-cover w-full rounded-sm" />}
            />
          </div>
        </Card>

        <Card title="Linha de comunidade e linha de tópico" wide>
          <div className="flex w-full flex-col gap-2">
            <CommunityRow
              name="Música Eletrônica"
              members={1240}
              activeTopics={8}
              action={<CommunityDoor member={member} onToggle={() => setMember((v) => !v)} />}
            />
            <TopicRow name="primeira festa" people={42} answers={87} when="há 10 min" />
          </div>
        </Card>

        <Card title="Janela" wide>
          <div className="flex w-full flex-col gap-2">
            <p className="text-caption text-inkMuted">
              Diálogo centrado, com véu, foco preso, Esc e clique fora. É o que o protótipo usa para
              criar enquete, criar evento, moderar, entrar, sair e apagar.
            </p>
            <Button onClick={() => setJanela(true)}>Abrir a janela</Button>
            <Janela titulo="Nova enquete" aberta={janela} onFechar={() => setJanela(false)}>
              <p className="text-body text-ink">
                O conteúdo entra aqui. A rolagem da página fica travada enquanto ela está aberta.
              </p>
              <Button variant="secondary" onClick={() => setJanela(false)}>
                Fechar
              </Button>
            </Janela>
          </div>
        </Card>

        <Card title="Janela de conteúdo" wide>
          <div className="flex w-full flex-col gap-2">
            <p className="text-caption text-inkMuted">
              A mesma Janela na variante <code>conteudo</code>: é assim que tópico, encontro e post
              abrem desde 11 de dezembro de 2026. O título é só para o leitor de tela — o nome já
              aparece dentro —, o cabeçalho é faixa de controles e o rodapé fica colado embaixo,
              fora do que rola.
            </p>
            <Button onClick={() => setJanelaDeConteudo(true)}>Abrir a janela de conteúdo</Button>
            <Janela
              titulo="Tópico primeira festa"
              aparencia="conteudo"
              aberta={janelaDeConteudo}
              onFechar={() => setJanelaDeConteudo(false)}
              acoes={<CommunityChip nome="Cinema de Quintal" href="/design" />}
              rodape={
                <Button variant="secondary" onClick={() => setJanelaDeConteudo(false)}>
                  O rodapé não rola com o miolo
                </Button>
              }
            >
              {Array.from({ length: 12 }, (_, i) => (
                <p key={i} className="text-body text-ink">
                  Contribuição {i + 1}. Role: o cabeçalho e o rodapé ficam onde estão, e a barra de
                  rolagem é uma só.
                </p>
              ))}
            </Janela>
          </div>
        </Card>

        <Card title="Cartão de tópico" wide>
          <div className="flex w-full flex-col gap-2">
            <TopicCard
              name="primeira festa"
              people={42}
              answers={87}
              when="há 10 min"
              following
              novas={3}
              ultima={{
                texto: "Levo o cabo extra, o da casa nunca alcança a mesa de som.",
                autorNome: "Lia Souza",
                autorHandle: "lia",
                avatarUrl: null,
              }}
            />
            <TopicCard name="ninguém respondeu ainda" people={0} answers={0} ultima={null} />
          </div>
        </Card>

        <Card title="Cartão do feed" wide>
          {/*
            Os três tipos juntos, de propósito: o que distingue um do outro é
            a pastilha e o corpo, e o tingimento do fundo é tão sutil no claro
            que só se vê com os três lado a lado. No escuro ele é o dobro —
            use o interruptor de tema aqui em cima para comparar.
          */}
          <div className="flex w-full flex-col gap-2">
            <CartaoDoFeed
              tipo="topico"
              comunidade="RPG"
              titulo="Qual a pior decisão que seu grupo já tomou numa campanha"
              quando="há 8 min"
              fragmento={{
                texto:
                  "A gente deixou o bardo negociar com o dragão. Ele ofereceu o próprio alaúde como pagamento, e o dragão aceitou.",
                autorNome: "Davi Prates",
                autorHandle: "davi",
                avatarUrl: null,
              }}
              rostos={[
                { nome: "Lia Souza", avatarUrl: null },
                { nome: "Davi Prates", avatarUrl: null },
              ]}
              gatilho={
                <>
                  <b className="text-ink font-semibold">Lia</b> e{" "}
                  <b className="text-ink font-semibold">Davi</b> contribuíram
                </>
              }
              novas={4}
              rodape="7 pessoas · 23 contribuições"
            />

            <CartaoDoFeed
              tipo="evento"
              comunidade="Jogos de Tabuleiro"
              titulo="Noite de Catan no Café Cardume"
              data={{ semana: "SÁB", dia: "6", mes: "DEZ" }}
              linha="Sábado, 19h · Joinville"
              quando="há 25 min"
              rostos={[{ nome: "Marina Alves", avatarUrl: null }]}
              gatilho={
                <>
                  <b className="text-ink font-semibold">Marina</b> confirmou presença
                </>
              }
              citacao="Vou levar o setup com a TV de tubo, alguém traz cabo RCA?"
              rodape="11 confirmados · 3 que você segue"
            />

            <CartaoDoFeed
              tipo="blog"
              autor={{ nome: "Davi Prates", avatarUrl: null }}
              titulo="Terminei Hollow Knight sem abrir o mapa"
              resumo="Foram 41 horas e duas crises existenciais em Deepnest. Escrevi o que aprendi sobre me perder de propósito."
              quando="há 1 h"
            />

            {/*
              Contribuição só com mídia: a etiqueta é o item inteiro. Subir
              para uma contribuição mais antiga mostraria algo que quem
              escreveu já não vê na tela.
            */}
            <CartaoDoFeed
              tipo="topico"
              comunidade="Retrô"
              titulo="O console que você ganhou e nunca esqueceu"
              quando="há 3 h"
              fragmento={{
                texto: "",
                autorNome: "Theo Lima",
                autorHandle: "theo",
                avatarUrl: null,
                midia: "GIF",
              }}
              rodape="14 pessoas · 31 contribuições"
            />
          </div>
        </Card>

        <Card title="O @ de uma pessoa">
          <div className="flex flex-col gap-2">
            <span className="text-caption text-inkMuted">
              Escrito por <HandleLink handle="liasouza" className="font-normal" /> · há 2 h
            </span>
            <p className="text-caption text-inkMuted">
              Sempre leva ao perfil. **Menos** dentro de algo que já é clicável: ali o @ continua
              texto, porque âncora dentro de âncora é HTML inválido.
            </p>
          </div>
        </Card>

        <Card title="Alça de painel">
          {/*
            Precisa de um pai `relative`: ela se posiciona sobre a borda
            esquerda dele. É o mesmo arranjo do painel do tópico e do post.
          */}
          <div className="bg-paper h-cover relative w-full rounded-sm">
            <AlcaDoPainel
              largura={larguraDemo}
              onLargura={setLarguraDemo}
              minimo={520}
              cookie="hub_demo_da_galeria"
              rotulo="Largura do exemplo"
            />
            <p className="text-caption text-inkMuted p-3">
              Arraste a borda esquerda, ou use as setas com ela em foco. Agora: {larguraDemo} px.
            </p>
          </div>
        </Card>

        <Card title="Linha de post no blog" wide>
          <div className="flex w-full flex-col gap-2">
            <PostRow
              titulo="Uma noite no galpão"
              resumo="Toquei das 2h às 5h num galpão sem janela nenhuma. Quando acendeu a luz do fim, ela entrou pelas telhas."
              quando="há 2 dias"
              fixado
              imagens={3}
            />
            <PostRow
              titulo="Teoria do set"
              resumo="Todo set bom tem uma faixa que ninguém reconhece e todo mundo lembra."
              quando="há 4 dias"
              comGif
            />
            {/* Sem imagem nenhuma: a prévia é a inicial do título. */}
            <PostRow
              titulo="Discos por ano"
              resumo="Passei a tarde reorganizando discos por ano em vez de por gênero."
              quando="há 1 semana"
              aberto
            />
          </div>
        </Card>

        <Card title="Abas" wide>
          <div className="w-full">
            <Tabs
              label="Seções do perfil"
              activeId={tab}
              onSelect={setTab}
              tabs={[
                { id: "contribuicoes", label: "Contribuições" },
                { id: "comunidades", label: "Comunidades" },
                { id: "colecao", label: "Coleção" },
              ]}
            />
          </div>
        </Card>

        <Card title="Caixa de seleção e interruptor" wide>
          <Checkbox
            checked={agree}
            onToggle={() => setAgree((v) => !v)}
            label="Li e aceito os Termos de uso"
          />
          <div className="bg-paper flex w-full items-center gap-2 rounded-sm p-2">
            <span className="text-body text-ink flex-1">Seu tópico ficou em destaque</span>
            <Switch
              checked={notify}
              onToggle={() => setNotify((v) => !v)}
              label="Avisar quando seu tópico ficar em destaque"
            />
          </div>
        </Card>

        <Card title="Campos de uma linha" wide>
          <div className="flex w-full flex-col gap-2">
            <Input label="Email" type="email" placeholder="seu@email.com" />
            <Input label="Nome completo" defaultValue="Ana Lima" />
            <Input
              label="Email"
              type="email"
              defaultValue="invalido"
              error="Informe um email válido"
            />
            <PasswordInput label="Senha" defaultValue="segredo" hint="Mínimo de 8 caracteres" />
          </div>
        </Card>

        <Card title="Código de 6 dígitos" wide>
          <div className="w-full">
            <CodeInput label="Código" value={codigo} onChange={setCodigo} />
          </div>
        </Card>

        <Card title="Paginador" wide>
          <div className="flex w-full flex-col items-center gap-2">
            <Paginador
              total={7}
              atual={cardDaGaleria}
              onIr={setCardDaGaleria}
              rotulo="Exemplo de paginador"
            />
            <span className="text-caption text-inkMuted">
              Card {cardDaGaleria + 1} de 7. A atual muda de forma, não só de cor.
            </span>
          </div>
        </Card>

        <Card title="Busca" wide>
          {/* Uma pílula só, usada em cinco telas. Borda de 1 px: campo é
              moldura de conteúdo, não corpo. */}
          <div className="w-full">
            <CampoDeBusca
              rotulo="Buscar comunidades ou pessoas"
              value={buscaDaGaleria}
              onChange={(evento) => setBuscaDaGaleria(evento.target.value)}
            />
          </div>
        </Card>

        <Card title="Linha de ajuste" wide>
          {/* O nome aparece na tela, não só no `aria-label`. */}
          <div className="flex w-full flex-col gap-3">
            <SwitchRow
              nome="Cabine"
              descricao="Convites para conversar e mensagens novas."
              checked={ajusteDaGaleria}
              onToggle={() => setAjusteDaGaleria((v) => !v)}
            />
            <SwitchRow
              nome="Novos tópicos nas comunidades"
              descricao="Desligado por padrão: uma comunidade ativa abre vários por dia."
              checked={!ajusteDaGaleria}
              onToggle={() => setAjusteDaGaleria((v) => !v)}
            />
          </div>
        </Card>

        <Card title="Etapas" wide>
          <div className="flex w-full flex-col gap-2">
            <Steps total={3} current={1} />
            <Steps total={3} current={2} />
            <Steps total={3} current={3} />
          </div>
        </Card>

        <Card title="Folha inferior" wide>
          <Button size="sm" variant="secondary" onClick={() => setSheetOpen((v) => !v)}>
            {sheetOpen ? "Fechar" : "Abrir"}
          </Button>
          <div className="w-full">
            <BottomSheet title="Ordenar tópicos" open={sheetOpen}>
              <div className="flex flex-col gap-1">
                <Button variant="secondary" size="sm">
                  Por número de respostas
                </Button>
                <Button variant="secondary" size="sm">
                  Mais recentes
                </Button>
              </div>
            </BottomSheet>
          </div>
        </Card>

        <Card title="Menu suspenso" wide>
          {/* O irmão da folha para quando ela não serve: a folha é desenhada
              no fluxo da página, então abrir empurra tudo que está embaixo.
              Este abre por cima, ancorado em quem o abriu — é o menu de três
              pontos da Cabine. */}
          <div className="relative flex w-full justify-end">
            <Button size="sm" variant="secondary" onClick={() => setMenuAberto((v) => !v)}>
              {menuAberto ? "Fechar" : "Abrir"}
            </Button>
            <MenuSuspenso
              titulo="Opções de exemplo"
              aberto={menuAberto}
              onFechar={() => setMenuAberto(false)}
            >
              <Button variant="secondary" size="sm">
                Convidar pessoas
              </Button>
              <Button variant="danger" size="sm">
                Sair da Cabine
              </Button>
            </MenuSuspenso>
          </div>
        </Card>
      </Section>
    </main>
  );
}
