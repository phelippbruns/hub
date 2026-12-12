import { MidiaDaContribuicao } from "./midia-da-contribuicao";

/** Uma imagem da grade, já com o endereço assinado. */
export type ImagemDaGrade = {
  url: string;
  /** Só GIF: o primeiro quadro, para ele não tocar sozinho na lista. */
  parado?: string | null;
  tipo: "image" | "gif";
  /** Medidas gravadas no envio, para a grade não pular. */
  medidas?: { largura: number | null; altura: number | null };
};

/**
 * **Três por linha, ocupando a largura do bloco** — e a quarta desce.
 *
 * Decisão do PO em 12 de dezembro de 2026, no PDF "Correções global": no
 * item 8, para a contribuição ("é permitido enviar até 3 imagens, similar ao
 * post no perfil"); no item 9, para o post ("imagens devem ser organizadas
 * lado a lado ocupando todo o quadro do post, chegando ao limite pode ir
 * para baixo, deve ser possível encaixar 3 thumbs por linha").
 *
 * É **um componente para os dois** porque é um pedido só, escrito duas
 * vezes. A contribuição aceita 3 e o post 10; o que muda é o limite de quem
 * chama, nunca o desenho.
 *
 * Mora no design system, e não numa feature, pela regra de sempre: uma
 * feature não importa de outra, e a faixa de miniaturas do editor de post
 * ficaria inalcançável para a caixa de contribuição.
 *
 * **A miniatura é a mesma de sempre** (`MidiaDaContribuicao`): 213 px,
 * quadrada, clique que amplia, GIF parado até o hover. A grade só decide
 * quantas cabem por linha — `grid-cols-3` e não `flex-wrap`, porque com
 * duas imagens o `flex` as esticaria para a largura toda e a terceira teria
 * outro tamanho.
 */
export function GradeDeImagens({ imagens, autor }: { imagens: ImagemDaGrade[]; autor: string }) {
  if (imagens.length === 0) return null;

  /*
    Uma só continua sendo uma só: sem grade, ela fica no tamanho da
    miniatura em vez de esticar para um terço da largura. É o desenho que o
    Hub já tinha, e mudá-lo para todas as contribuições de antes seria uma
    consequência que ninguém pediu.
  */
  const primeira = imagens[0];
  if (imagens.length === 1 && primeira) {
    return (
      <MidiaDaContribuicao
        url={primeira.url}
        parado={primeira.parado}
        tipo={primeira.tipo}
        medidas={primeira.medidas}
        autor={autor}
      />
    );
  }

  return (
    <div className="grid grid-cols-3 gap-1">
      {imagens.map((imagem) => (
        <MidiaDaContribuicao
          key={imagem.url}
          url={imagem.url}
          parado={imagem.parado}
          tipo={imagem.tipo}
          medidas={imagem.medidas}
          autor={autor}
          /*
            Na grade a miniatura não é mais um quadrado de 213: ela ocupa o
            terço que a coluna deu. `preencher` é o que faz as três terem a
            mesma altura com fotos de proporções diferentes.
          */
          preencher
        />
      ))}
    </div>
  );
}
