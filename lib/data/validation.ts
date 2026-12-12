/**
 * Validação de entrada da camada de dados (regra de segurança 4).
 *
 * Toda entrada é validada aqui, no servidor, mesmo que a tela já valide. A tela
 * é conveniência; isto é a regra.
 */
import { z } from "zod";
import { MAXIMO_DE_IMAGENS } from "@/lib/midia/limites";
import { TIPOS_DE_STATUS, limiteDoStatus } from "@/lib/status";
import { LIMITE_DO_TITULO } from "@/features/perfil/blog/shared";
import { ZOOM_MAXIMO, ZOOM_MINIMO } from "@/lib/midia/enquadramento";
import { acharLink, contemLink } from "@/lib/texto/links";

/**
 * RN16: compatibilidade com quem já importava este nome.
 *
 * A detecção mora em [links.ts](./links.ts), com os casos testados nas duas
 * direções.
 */
export const containsLink = contemLink;

export { acharLink, contemLink };

/** Texto de usuário: sem links, sem espaço sobrando, com limite de tamanho. */
export function userText(max: number, field: string) {
  return z
    .string()
    .trim()
    .min(1, `${field} não pode ficar em branco`)
    .max(max, `${field} passa de ${max} caracteres`)
    .refine((value) => !contemLink(value), {
      message: "RN16: links não são aceitos",
    });
}

/**
 * @ que o Hub não pode entregar a ninguém.
 *
 * O perfil de uma pessoa mora na raiz: `hub.app/lia`. O Next casa rota
 * estática antes de dinâmica, então `/inicio` continua sendo o Início — mas
 * quem registrasse `@inicio` ficaria **inalcançável para sempre**, sem
 * nenhum aviso.
 *
 * `design/rotas.test.ts` varre as rotas de primeiro nível e falha se alguma
 * não estiver aqui: criar rota nova sem reservar o nome quebra a suíte, em
 * vez de quebrar um perfil meses depois.
 *
 * Também ficam de fora alguns nomes que o Hub pode querer usar e os que
 * confundiriam quem lê a URL.
 */
export const HANDLES_RESERVADOS = new Set([
  // rotas que existem hoje
  "auth",
  "boas-vindas",
  "busca",
  "c",
  "cabines",
  "completar-cadastro",
  "comunidades",
  "configuracoes",
  "criar-conta",
  "criar-topico",
  "denuncia",
  "design",
  "entrar",
  "inicio",
  "notificacoes",
  "onboarding",
  "perfil",
  "senha",
  "termos",
  "topico",
  "u",
  // guardados para o Hub
  "admin",
  "ajuda",
  "api",
  "hub",
  "moderacao",
  "oficial",
  "privacidade",
  "sobre",
  "suporte",
]);

/**
 * Endereços que **não podem** ser slug de tópico.
 *
 * Um nível abaixo dos @ reservados, e pelo mesmo motivo: `/c/<slug>/novo` e
 * `/c/<slug>/moderar` são rotas estáticas irmãs de `/c/<slug>/[topico]`, e
 * o Next casa estático antes de dinâmico. Um tópico com um desses
 * endereços ficaria inalcançável para sempre, calado.
 *
 * Quem recusa é o gatilho `topics_set_slug`, que trata o nome reservado
 * como colisão e numera — "Novo" vira `novo-2`. O nome continua valendo; só
 * o endereço muda. A lista aqui existe para o teste
 * [rotas-de-topico.test.ts](./rotas-de-topico.test.ts) conferir que ela e a
 * função `hub_slugs_de_topico_reservados()` do banco dizem a mesma coisa.
 */
export const SLUGS_DE_TOPICO_RESERVADOS = new Set(["novo", "moderar"]);

/**
 * Endereços que não podem ser slug de post.
 *
 * A mesma armadilha, um nível ao lado: o post mora em `/<handle>/<post>`,
 * e uma pasta estática irmã — `app/(app)/[handle]/sobre`, digamos — faria
 * o post chamado "Sobre" ficar inalcançável para sempre, calado.
 *
 * **Está vazia de propósito**, porque hoje `[post]` é a única rota ali. O
 * que guarda o vazio é [rotas-de-post.test.ts](./rotas-de-post.test.ts),
 * que varre a pasta e reprova no dia em que nascer uma irmã sem a reserva
 * correspondente.
 */
export const SLUGS_DE_POST_RESERVADOS = new Set<string>([]);

/** RN17: o @ é único na plataforma. Formato conservador, conforme CLAUDE.md. */
export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{2,20}$/, "O @ aceita de 2 a 20 letras minúsculas, números e _")
  .refine((handle) => !HANDLES_RESERVADOS.has(handle), {
    message: "Esse @ é reservado pelo Hub. Escolha outro.",
  });

export const uuidSchema = z.uuid();

/**
 * RN08/RN13/RN25: uma mídia — GIF ou imagem.
 *
 * Para imagem, `caminho` é a posição no depósito (`respostas/<id>.jpg`), não
 * um endereço: o depósito é privado e o endereço é assinado na hora de
 * exibir. Para GIF, é a URL do GIPHY, que é pública por natureza.
 */
export const itemDeMidiaSchema = z.object({
  caminho: z.string().min(1).max(500),
  kind: z.enum(["image", "gif"]),
  /*
   * As medidas, para a tela reservar o espaço e a lista não pular.
   *
   * Opcionais: o GIPHY pode não mandá-las, e imagem que o leitor de
   * bytes não reconhece também não tem medida. Sem elas a mídia
   * aparece do mesmo jeito — só sem o espaço reservado, que é como
   * era antes de 7 de novembro de 2026.
   *
   * O teto de 20000 não é zelo: o número vem do GIPHY por um campo de
   * texto, e um valor absurdo viraria um bloco de milhões de pixels
   * reservado na tela.
   */
  largura: z.number().int().positive().max(20_000).nullish(),
  altura: z.number().int().positive().max(20_000).nullish(),
  /** Só GIF: o primeiro quadro, para ele ficar parado na lista. */
  parado: z.string().max(500).nullish(),
});

/** O mesmo item, anulável: é a forma que tópico e Cabine usam, com uma só. */
export const mediaSchema = itemDeMidiaSchema.nullable().default(null);

/** RN08: nome e descrição de até 240 caracteres. */
export const createTopicSchema = z.object({
  communityId: uuidSchema,
  name: userText(80, "O nome do tópico"),
  description: userText(240, "A abertura do tópico"),
  media: mediaSchema,
});

/**
 * RN13: resposta de até 240 caracteres.
 *
 * O texto pode vir vazio **desde que haja mídia**: decisão do PO — responder
 * só com um GIF ou só com uma imagem é uma resposta. Vazia dos dois lados
 * continua recusada, aqui e por CHECK no banco.
 */
export const createAnswerSchema = z
  .object({
    topicId: uuidSchema,
    text: z
      .string()
      .trim()
      .max(240, "A resposta passa de 240 caracteres")
      .refine((value) => !contemLink(value), {
        message: "RN16: links não são aceitos",
      }),
    /*
      **Uma lista, de 1 a 3** — RN13, desde 12 de dezembro de 2026. Nula
      quando a contribuição é só texto.
      
      O `kind` vem em cada item e o `.refine` abaixo exige que seja o mesmo
      em todos: GIF e imagem continuam excludentes, e a contribuição tem um
      tipo só. É essa invariante que deixa `answers.media_kind` continuar
      sendo coluna — e, com ela, o CHECK contra cartão em branco continuar
      sendo CHECK.
    */
    /*
      `default(null)` como o `mediaSchema` do tópico: "não mandei mídia" e
      "mandei nenhuma" são a mesma contribuição, e exigir a chave faria toda
      chamada de só texto escrever `midias: null` sem ganhar nada.
    */
    midias: z.array(itemDeMidiaSchema).min(1).max(MAXIMO_DE_IMAGENS).nullable().default(null),
  })
  .refine((entrada) => entrada.text.length > 0 || entrada.midias !== null, {
    message: "A resposta precisa de texto, de uma imagem ou de um GIF",
    path: ["text"],
  })
  .refine((entrada) => new Set(entrada.midias?.map((m) => m.kind)).size <= 1, {
    message: "RN13: GIF e imagem não vão juntos",
    path: ["midias"],
  })
  .refine((entrada) => !(entrada.midias?.[0]?.kind === "gif" && entrada.midias.length > 1), {
    message: "RN13: o GIF é um só",
    path: ["midias"],
  });

/**
 * RN03: toda comunidade exige nome, intro e capa.
 *
 * O Universo saiu da exigência na F12.1: toda comunidade cai no Hubverso, que
 * é um pai único e invisível. `universeId` continua aceito — quem já manda
 * um continua funcionando — mas não é mais pedido a ninguém.
 */
/**
 * As regras da comunidade: uma por linha, no máximo 5.
 *
 * Texto com quebras de linha, e não lista, porque é assim que quem modera
 * escreve e é assim que a coluna guarda. A conversão para lista acontece na
 * leitura, num lugar só (`linhasDasRegras`), para a tela e o banco nunca
 * discordarem sobre quantas regras existem.
 */
export const MAXIMO_DE_REGRAS = 5;

/**
 * Quebra o texto guardado nas regras que a tela mostra.
 *
 * Linha vazia some: quem escreve deixa uma sobrando no fim, e uma regra em
 * branco na lista parece defeito. É por isso que a contagem para o limite
 * também passa por aqui — senão um texto com cinco regras e dois enters
 * seria recusado por "seis".
 */
export function linhasDasRegras(texto: string): string[] {
  return texto
    .split("\n")
    .map((linha) => linha.trim())
    .filter((linha) => linha.length > 0);
}

/**
 * RN16 vale aqui também: regra da comunidade é texto de pessoa, e não leva
 * link. Quem modera não é exceção.
 */
export const regrasSchema = z
  .string()
  .max(400, "As regras passam de 400 caracteres")
  .default("")
  .transform((texto) => linhasDasRegras(texto).join("\n"))
  .refine((texto) => linhasDasRegras(texto).length <= MAXIMO_DE_REGRAS, {
    message: `São no máximo ${MAXIMO_DE_REGRAS} regras, uma por linha`,
  })
  .refine((texto) => !containsLink(texto), {
    message: "RN16: links não são aceitos nas regras",
  });

/**
 * RN37: a enquete da comunidade.
 *
 * De 2 a 4 opções, sem repetidas. O banco garante o teto pela chave
 * primária (posição 0 a 3); aqui mora a mensagem que a pessoa lê, e a
 * recusa de duas opções com o mesmo texto — que o banco aceitaria e a
 * tela mostraria como duas barras idênticas.
 */
export const DURACOES_EM_DIAS = [1, 3, 7] as const;

/**
 * O que quem modera pode mudar numa comunidade depois de criada (RN06).
 *
 * Os limites são os **que já existem no banco** — nome 60, intro 240 —, e
 * não os do protótipo v6 (40 e 120). Baixar o teto sobre comunidades que
 * já foram escritas recusaria salvar o que está lá hoje, e o primeiro a
 * descobrir seria quem tentasse corrigir uma vírgula.
 *
 * O endereço (`slug`) **não** entra: ele é gerado do nome pelo gatilho e
 * já foi compartilhado. Renomear a comunidade mantém o endereço antigo, de
 * propósito — endereço que existiu não vira link quebrado.
 */
export const editarComunidadeSchema = z.object({
  name: userText(60, "O nome da comunidade"),
  intro: userText(240, "A descrição curta"),
  about: z
    .string()
    .trim()
    .max(500, "O texto Sobre passa de 500 caracteres")
    .default("")
    .refine((texto) => !containsLink(texto), {
      message: "RN16: links não são aceitos no Sobre",
    }),
  rules: regrasSchema,
});

export const criarEnqueteSchema = z.object({
  communityId: uuidSchema,
  pergunta: userText(120, "A pergunta"),
  opcoes: z
    .array(userText(40, "A opção"))
    .min(2, "A enquete precisa de pelo menos 2 opções")
    .max(4, "São no máximo 4 opções")
    .refine((opcoes) => new Set(opcoes.map((o) => o.trim().toLowerCase())).size === opcoes.length, {
      message: "Há opções repetidas",
    }),
  dias: z.number().refine((valor) => (DURACOES_EM_DIAS as readonly number[]).includes(valor), {
    message: "A duração é de 1, 3 ou 7 dias",
  }),
});

/**
 * RN38: o encontro da comunidade.
 *
 * Presencial exige local; online não tem local e pode ter a sala. O banco
 * tem o mesmo CHECK — aqui mora a mensagem que a pessoa lê.
 *
 * O link da sala é a **única exceção à RN16 nos eventos**, pelo mesmo
 * motivo do campo Links do perfil: é um endereço cujo trabalho é ser um
 * endereço. O resto do texto do evento continua sem links.
 */
export const criarEventoSchema = z
  .object({
    communityId: uuidSchema,
    titulo: userText(80, "O nome do evento"),
    descricao: z
      .string()
      .trim()
      .max(300, "A descrição passa de 300 caracteres")
      .default("")
      .refine((texto) => !containsLink(texto), {
        message: "RN16: links não são aceitos na descrição",
      }),
    formato: z.enum(["online", "presencial"]),
    comeca: z.coerce.date().refine((data) => data.getTime() > Date.now(), {
      message: "A data precisa ser no futuro",
    }),
    local: z.string().trim().max(80, "O local passa de 80 caracteres").default(""),
    linkDoEncontro: z
      .string()
      .trim()
      .max(300)
      .regex(/^https?:\/\//, "O link do evento precisa começar com http ou https")
      .optional(),
    vagas: z
      .number()
      .int()
      .min(2, "O mínimo é 2 vagas")
      .max(500, "O máximo é 500 vagas")
      .nullable()
      .default(null),
  })
  .refine((dados) => dados.formato !== "presencial" || dados.local.length > 0, {
    message: "Evento presencial precisa de um local",
    path: ["local"],
  });

export const createCommunitySchema = z.object({
  universeId: uuidSchema.optional(),
  name: userText(60, "O nome da comunidade"),
  intro: userText(240, "A intro"),
  /**
   * Caminho no depósito (`capas/<uuid>.jpg`) **ou** endereço.
   *
   * Era só `z.url()`, e isso impedia a capa de ser enviada na criação: o
   * depósito devolve caminho, não URL, e o que a tela manda é o caminho. A
   * capa padrão do Universo é uma URL, e continua passando.
   */
  coverUrl: z.string().min(1).max(500).nullable().default(null),

  /*
   * O enquadramento da capa. Estes cinco **não vêm do formulário**: a
   * action os preenche com as medidas que leu dos bytes e com a âncora já
   * reconferida. Estão no schema para o tipo de `createCommunity` ser um
   * só, não para aceitar o que o navegador mandar.
   */
  coverWidth: z.int().positive().nullable().default(null),
  coverHeight: z.int().positive().nullable().default(null),
  coverZoom: z.number().min(ZOOM_MINIMO).max(ZOOM_MAXIMO).default(ZOOM_MINIMO),
  coverAnchorX: z.number().min(0).max(1).default(0.5),
  coverAnchorY: z.number().min(0).max(1).default(0.5),
});

/** RN27: até 3 links no perfil. */
export const MAXIMO_DE_LINKS = 3;

/**
 * O endereço de um link do perfil.
 *
 * **É o único campo do Hub que aceita link** (RN16). Por isso ele não passa
 * por `userText`, e por isso é o único lugar onde a conferência precisa ser
 * no sentido contrário: em vez de recusar o que parece endereço, recusa o
 * que não é um endereço seguro.
 *
 * Só `http` e `https`. O que importa não é o que a lista permite e sim o
 * que ela barra: `javascript:` num `href` executa código na página de quem
 * clica, e `data:` serve uma página falsa no nosso domínio.
 */
const enderecoDeLink = z
  .string()
  .trim()
  .min(1, "O endereço não pode ficar em branco")
  .max(300, "O endereço passa de 300 caracteres")
  // "phelipp.com" é o que as pessoas digitam; vira https antes de qualquer
  // conferência, senão `new URL` nem consegue lê-lo.
  .transform((valor) => (/^[a-z][a-z0-9+.-]*:/i.test(valor) ? valor : `https://${valor}`))
  .refine(
    (valor) => {
      try {
        const url = new URL(valor);
        return (
          (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".")
        );
      } catch {
        return false;
      }
    },
    { message: "Use um endereço que comece com https://" },
  );

/**
 * Um link do perfil: título curto e endereço.
 *
 * O título tem 12 caracteres porque ele fica numa fileira com os outros
 * dois; e **não pode conter link**, senão o campo de texto viraria a porta
 * dos fundos da RN16 — alguém escreveria o endereço no título, onde ele
 * aparece como texto solto.
 */
export const profileLinkSchema = z.object({
  title: userText(12, "O título do link"),
  url: enderecoDeLink,
});

/**
 * RN27: a cor de fundo do perfil é guardada como chave, nunca como hex.
 *
 * A lista vive no design system; aqui só se confere que a chave existe.
 * Chave desconhecida **não é erro**: cai no padrão. Um perfil não pode
 * deixar de abrir porque a paleta mudou embaixo dele.
 */
export const backgroundKeySchema = z.string().trim().max(20).catch("lavanda").default("lavanda");

/** RN30: zoom de 1 a 3 e deslocamento em fração do quadro. */
export const enquadramentoSchema = z.object({
  zoom: z.coerce.number().catch(1).default(1),
  ox: z.coerce.number().catch(0).default(0),
  oy: z.coerce.number().catch(0).default(0),
});

/** RN27: descrição de perfil de até 120 caracteres, sem links. */
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  /** RN17: o @ é único, e dá para trocar na tela de editar perfil. */
  handle: handleSchema.optional(),
  bio: userText(120, "A descrição").nullable().optional(),
  /**
   * Caminho no depósito, não um endereço: o depósito é privado e o endereço
   * é assinado na hora de exibir, como na imagem da resposta.
   *
   * **Ausente quer dizer "não mexer"**, e não "apagar": a foto é enviada por
   * um caminho diferente do nome e da descrição, e salvar o formulário sem
   * trocar a foto não pode apagá-la.
   */
  avatarCaminho: z.string().min(1).max(500).nullable().optional(),
  /**
   * RN27: a lista inteira, sempre — não um link de cada vez.
   *
   * Mandar a lista completa é o que deixa apagar e reordenar funcionarem
   * sem nenhuma operação a mais: o servidor substitui o que havia. Ausente
   * quer dizer "não mexer", como no caminho da foto.
   */
  links: z
    .array(profileLinkSchema)
    .max(MAXIMO_DE_LINKS, `São no máximo ${MAXIMO_DE_LINKS} links`)
    .optional(),
  backgroundKey: backgroundKeySchema.optional(),
  hideFollowers: z.boolean().optional(),
  enquadramento: enquadramentoSchema.optional(),
});

/** RN22: o convite pode levar uma mensagem de até 240 caracteres, sem links. */
export const inviteToCabinSchema = z.object({
  inviteeId: uuidSchema,
  cabinId: uuidSchema.optional(),
  message: userText(240, "A mensagem do convite").nullable().default(null),
});

/**
 * O id de uma contribuição, para as ações que só precisam dele.
 *
 * Regra de segurança 4: toda entrada passa por Zod, inclusive a que
 * "obviamente" é um uuid. Sem isto, um corpo de requisição com um objeto
 * no lugar do id chegaria ao Prisma e a mensagem de erro seria dele.
 */
export const idDeContribuicaoSchema = z.string().uuid();

/**
 * RN40: o status do perfil, validado no servidor.
 *
 * Os tipos e os limites moram em `lib/status.ts`, que a tela também lê — um
 * componente de cliente não pode importar daqui, porque isto arrasta o
 * Prisma para o pacote do navegador. Duas listas diriam números diferentes
 * no dia em que uma mudasse.
 *
 * Validar o limite **depois** de saber o tipo é o que exige o
 * `superRefine`: um `max(60)` solto deixaria "Ouvindo " mais 60 caracteres
 * passar, e a pílula estouraria a linha no perfil de todo mundo.
 */
export const definirStatusSchema = z
  .object({
    tipo: z.enum(TIPOS_DE_STATUS),
    texto: z.string().trim().min(1, "Escreva o status"),
  })
  .superRefine((valor, ctx) => {
    const limite = limiteDoStatus(valor.tipo);
    if (valor.texto.length > limite) {
      ctx.addIssue({
        code: "custom",
        path: ["texto"],
        message: `O status passa de ${limite} caracteres`,
      });
    }
    // RN16 vale aqui como em todo texto de gente.
    if (contemLink(valor.texto)) {
      ctx.addIssue({ code: "custom", path: ["texto"], message: "RN16: links não são aceitos" });
    }
  });

/**
 * RN39: o título do post.
 *
 * **Sem `userText`, e por isso sem a RN16.** O post aceita endereços no
 * título e no corpo — eles ficam como texto, porque o editor de blocos não
 * tem link, e viram link quando o editor completo entrar. A RN16 existe
 * para barrar spam em contribuição de tópico, que é conversa; o blog é
 * texto de autor no próprio perfil.
 */
export const tituloDoPostSchema = z
  .string()
  .trim()
  .min(1, "Dê um título ao post")
  .max(LIMITE_DO_TITULO, `O título passa de ${LIMITE_DO_TITULO} caracteres`);
