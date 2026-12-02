import { validateRateio, type RateioRow } from "./rateio";

/**
 * Modos de rateio entre veículos.
 * - "valor": o usuário informa quanto cada veículo paga do valor total.
 * - "item": cada item da nota recebe um veículo e o valor de cada veículo
 *   vem da soma dos itens escolhidos para ele.
 * Os dois nunca podem valer ao mesmo tempo.
 */
export type RateioModo = "valor" | "item";

export interface ItemComVeiculo {
  veiculo_id?: string | null;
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

/**
 * Valida o rateio apenas no modo escolhido.
 * "item" exige veículo em cada peça; "valor" exige que a soma feche com o total.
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
    if (itens.some((i) => !i.veiculo_id)) return "No rateio por item, escolha o veículo de todos os itens.";
  }
  return validateRateio(rows, valorTotal);
}
