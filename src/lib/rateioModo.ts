import { validateRateio, type RateioRow } from "./rateio";

/**
 * Modos de rateio entre veículos.
 * - "valor": o usuário informa quanto cada veículo paga do valor total.
 * - "item": cada item da nota recebe um veículo e o valor de cada veículo
 *   vem da soma dos itens escolhidos para ele.
 * Os dois nunca podem valer ao mesmo tempo.
 *
 * Itens marcados para o estoque não pertencem a nenhum veículo: eles viram
 * saldo de estoque, então ficam de fora da escolha de veículo e do rateio.
 */
export type RateioModo = "valor" | "item";

export interface ItemComVeiculo {
  veiculo_id?: string | null;
  /** Item marcado para entrar no estoque: não recebe veículo */
  estoque?: boolean;
  valor_total?: number;
}

/** O rateio por item só existe quando a despesa tem itens na lista de peças. */
export function podeRatearPorItem(composition: string, totalItens: number): boolean {
  return composition !== "servico" && totalItens > 0;
}

/** Motivo exibido quando a opção "por item" está bloqueada. */
export function motivoRateioPorItemIndisponivel(composition: string, totalItens: number): string {
  if (composition === "servico") return "Indisponível para despesa só de mão de obra.";
  if (totalItens === 0) return "Adicione os itens da nota primeiro.";
  return "";
}

/** Modo usado ao reabrir uma despesa: itens com veículo significam rateio por item. */
export function modoDoRateioSalvo(temRateio: boolean, itensComVeiculo: number): RateioModo | null {
  if (!temRateio) return null;
  return itensComVeiculo > 0 ? "item" : "valor";
}

/** Soma dos itens marcados para o estoque. */
export function somaEstoque(itens: ItemComVeiculo[]): number {
  return Number(
    itens
      .filter((i) => i.estoque)
      .reduce((s, i) => s + (Number(i.valor_total) || 0), 0)
      .toFixed(2),
  );
}

/**
 * Valor que o rateio por item deve distribuir: o total da despesa menos a
 * parte que vai para o estoque.
 */
export function valorRateavelPorItem(itens: ItemComVeiculo[], valorTotal: number): number {
  const restante = (Number(valorTotal) || 0) - somaEstoque(itens);
  return Math.max(0, Number(restante.toFixed(2)));
}

/**
 * Valida o rateio apenas no modo escolhido.
 * "item" exige veículo em cada peça que não vai para o estoque, e confere a
 * soma do rateio com o valor que sobra depois de tirar o estoque.
 * "valor" exige que a soma feche com o total.
 */
export function validarRateioPorModo(opts: {
  modo: RateioModo | null;
  itens: ItemComVeiculo[];
  rows: RateioRow[];
  valorTotal: number;
}): string | null {
  const { modo, itens, rows, valorTotal } = opts;
  if (!modo) return null;
  if (modo === "item") {
    if (itens.length === 0) return "No rateio por item, adicione os itens da nota.";
    if (itens.some((i) => !i.estoque && !i.veiculo_id)) {
      return "No rateio por item, escolha o veículo dos itens que não vão para o estoque.";
    }
    const rateavel = valorRateavelPorItem(itens, valorTotal);
    // Tudo foi para o estoque: não há valor a distribuir entre veículos.
    if (rateavel <= 0) return null;
    return validateRateio(rows, rateavel);
  }
  return validateRateio(rows, valorTotal);
}
