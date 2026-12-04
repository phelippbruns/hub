/**
 * Vira o ciclo do destaque à mão.
 *
 * Existe por três motivos:
 *
 * 1. O critério de aceite da F10 pede que a tarefa possa ser rodada
 *    manualmente para testes.
 * 2. É a saída se o `pg_cron` não puder ser ligado num projeto hospedado.
 * 3. É como recuperar uma janela perdida sem esperar a próxima hora.
 *
 * Rodar duas vezes na mesma janela não muda nada: a função é idempotente.
 *
 * **O ciclo vira a cada 4 horas** desde 3 de dezembro de 2026 (RN09), então
 * o argumento deixou de ser um dia e passou a ser um instante. Ele é lido
 * no fuso do ciclo e **encaixado na borda da janela**, para `09:30` virar a
 * janela das `08:00` em vez de um erro.
 *
 * Uso:
 *   npm run ciclo:rodar                       # a janela que acabou de fechar
 *   npm run ciclo:rodar -- 2026-12-03T08:00   # aquela janela
 *   npm run ciclo:rodar -- 2026-12-03         # a primeira janela do dia
 *   npm run ciclo:rodar -- --remoto           # pergunta a conexão
 */
import pg from "pg";

const argumentos = process.argv.slice(2);
const remoto = argumentos.includes("--remoto");
const quando = argumentos.find((a) => !a.startsWith("--"));

/*
 * Dois padrões em vez de um grupo opcional: `(...)?` é grupo quantificado, e
 * a regra `security/detect-unsafe-regex` do projeto reprova qualquer um — ela
 * não distingue o que é limitado do que não é, e o lint roda com zero
 * tolerância a aviso.
 */
const SO_O_DIA = /^\d{4}-\d{2}-\d{2}$/;
const DIA_E_HORA = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}$/;

if (quando && !SO_O_DIA.test(quando) && !DIA_E_HORA.test(quando)) {
  console.error(
    `Instante inválido: "${quando}". Use 2026-12-03T08:00, ou 2026-12-03 para a primeira janela do dia.`,
  );
  process.exit(1);
}

/*
 * O ajudante de conexão é carregado **só** no caminho remoto: importá-lo
 * abre a leitura do teclado assim que o arquivo é lido, e o processo nunca
 * termina — o comando local ficava pendurado para sempre, sem erro nenhum.
 */
const url = remoto
  ? (await (await import("./conexao.mts")).pedirConexao()).url
  : (process.env.DIRECT_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres");

if (!remoto && !/localhost|127\.0\.0\.1/.test(url)) {
  // Virar o ciclo num banco de verdade sem pedir é o tipo de engano que não
  // dá para desfazer sem pensar. Para produção, `--remoto`, que pergunta.
  console.error("Esta conexão não é local. Para um banco de verdade, use --remoto.");
  process.exit(1);
}

const cliente = new pg.Client({ connectionString: url });
await cliente.connect();

try {
  /*
   * A hora é lida **no fuso do ciclo**, e não no do servidor: `$1::timestamptz`
   * cru usaria o `TimeZone` da sessão, e a mesma linha de comando elegeria
   * janelas diferentes em máquinas diferentes.
   */
  const { rows } = quando
    ? await cliente.query<{ eleitos: number }>(
        `SELECT hub_virar_ciclo(
           hub_ciclo_atual(($1::timestamp) AT TIME ZONE hub_cycle_timezone())
         ) AS eleitos`,
        [quando],
      )
    : await cliente.query<{ eleitos: number }>(
        "SELECT hub_virar_ciclo(hub_ciclo_anterior(now())) AS eleitos",
      );

  const eleitos = Number(rows[0]?.eleitos ?? 0);
  const janela = quando ? `de ${quando}` : "que acabou de fechar";

  console.log(
    eleitos === 0
      ? `Nenhum destaque novo para a janela ${janela}. Ou já tinha sido eleita, ou ninguém contribuiu.`
      : `${eleitos} ${eleitos === 1 ? "comunidade ganhou" : "comunidades ganharam"} destaque a partir da janela ${janela}.`,
  );
} finally {
  await cliente.end();
  // O caminho remoto deixou a leitura do teclado aberta; fechar devolve o
  // terminal a quem rodou.
  if (remoto) (await import("./conexao.mts")).encerrar(0);
}
