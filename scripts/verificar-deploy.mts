/**
 * Confere que o site publicado **responde**, não só que compilou.
 *
 * Motivo de existir: a Vercel marcou o deploy como verde da F01 à F03 enquanto
 * publicava a pasta `public/` como site estático. O build rodava, o Next.js
 * compilava e era jogado fora. Toda rota dava 404, e o sinal verde escondia
 * isso porque ele mede o build, não o app.
 *
 * **E confere qual código está no ar**, quando se diz qual se espera. Essa
 * parte nasceu de um merge verde que a Vercel não publicou: o `main` tinha a
 * feature, a CI estava verde, produção servia o build do dia anterior — e
 * este script passava, porque "responde" e "responde com o seu código" são
 * perguntas diferentes. Quem responde a segunda é o cabeçalho `x-hub-commit`
 * (`next.config.ts`).
 *
 * Uso: npm run verificar:deploy -- <url> [--commit <sha>]
 *
 * O `--` é obrigatório quando há bandeira: sem ele o npm come o `--commit`
 * antes de o script existir.
 */

const ROTAS = ["/", "/entrar", "/criar-conta"] as const;

/** Algo que só aparece se o Next.js renderizou de verdade. */
const MARCA_DO_HUB = /Conecte-se pelo que realmente importa|<title>[^<]*Hub/i;

const argumentos = process.argv.slice(2);
const base = argumentos.find((a) => !a.startsWith("--"))?.replace(/\/$/, "");

/*
  O sha esperado aceita as duas formas — `--commit=<sha>` e `--commit <sha>` —
  porque as duas são escritas por gente, e a que falhar vai falhar calada:
  sem sha o script não confere commit nenhum e termina verde.
*/
const indice = argumentos.indexOf("--commit");
const commitEsperado =
  argumentos.find((a) => a.startsWith("--commit="))?.slice("--commit=".length) ??
  (indice === -1 ? undefined : argumentos[indice + 1]);

if (!base) {
  console.error("Uso: npm run verificar:deploy -- <url> [--commit <sha>]");
  process.exit(1);
}

if (argumentos.includes("--commit") && !commitEsperado) {
  console.error("--commit precisa vir com o sha: --commit <sha>");
  process.exit(1);
}

type Falha = { rota: string; motivo: string };
const falhas: Falha[] = [];

for (const rota of ROTAS) {
  const url = `${base}${rota}`;
  let resposta: Response;

  try {
    resposta = await fetch(url, { redirect: "manual" });
  } catch (error) {
    falhas.push({ rota, motivo: `não respondeu: ${String(error)}` });
    continue;
  }

  // A proteção de acesso da Vercel redireciona para o login dela. Isso não é
  // o app quebrado, é configuração — e o verificador precisa dizer qual dos
  // dois é, senão manda procurar no lugar errado.
  const destino = resposta.headers.get("location") ?? "";
  if (destino.includes("vercel.com/sso-api")) {
    console.error(
      `\n${rota}: a Proteção de Deploy da Vercel está na frente — não dá para` +
        " verificar daqui.\nDesligue em Settings → Deployment Protection, ou rode" +
        " contra um ambiente sem proteção.",
    );
    process.exit(2);
  }

  if (resposta.status !== 200) {
    const plataforma = resposta.headers.get("x-vercel-error");
    falhas.push({
      rota,
      motivo:
        resposta.status === 404 && plataforma === "NOT_FOUND"
          ? "404 da plataforma: a Vercel não está servindo o Next.js (confira o framework em vercel.json)"
          : `respondeu ${resposta.status}`,
    });
    continue;
  }

  const corpo = await resposta.text();
  if (!MARCA_DO_HUB.test(corpo)) {
    falhas.push({ rota, motivo: "respondeu 200, mas o conteúdo não é o Hub" });
  }

  if (commitEsperado) {
    /*
      **Começa por igual, e não é igual** — o sha curto do `git log` tem 7
      caracteres e o da Vercel tem 40. Exigir igualdade faria o verificador
      reprovar o build certo quando quem digitou copiou o sha curto, que é
      o que se tem à mão.
    */
    const noAr = resposta.headers.get("x-hub-commit");
    if (noAr === null) {
      falhas.push({
        rota,
        motivo:
          "não disse qual código serve: o cabeçalho x-hub-commit não veio." +
          " Ou o build é anterior a ele, ou não é um deploy da Vercel",
      });
    } else if (!noAr.startsWith(commitEsperado) && !commitEsperado.startsWith(noAr)) {
      falhas.push({
        rota,
        motivo: `está servindo o commit ${noAr}, e você esperava ${commitEsperado}`,
      });
    }
  }
}

if (falhas.length > 0) {
  console.error(`\nO site em ${base} não está no ar:\n`);
  for (const { rota, motivo } of falhas) console.error(`  ${rota} — ${motivo}`);
  console.error("");
  process.exit(1);
}

console.log(
  `${base}: ${ROTAS.length} rotas respondendo o Hub` +
    (commitEsperado ? `, no commit ${commitEsperado}.` : "."),
);
