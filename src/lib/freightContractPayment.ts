export type FreightPaymentMode = "total" | "adiantamento_saldo";

export interface FreightPaymentPart {
  kind: "total" | "adiantamento" | "saldo";
  amount: number;
}

export const roundFreightMoney = (value: number): number =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

export function buildFreightPaymentParts(
  mode: FreightPaymentMode,
  total: number,
  advance = 0,
): FreightPaymentPart[] {
  const normalizedTotal = roundFreightMoney(total);
  if (mode === "total") return [{ kind: "total", amount: normalizedTotal }];

  const normalizedAdvance = roundFreightMoney(advance);
  return [
    { kind: "adiantamento", amount: normalizedAdvance },
    { kind: "saldo", amount: roundFreightMoney(normalizedTotal - normalizedAdvance) },
  ];
}

export function validateFreightPayment(
  mode: FreightPaymentMode,
  total: number,
  advance: number,
  advancePaymentMethod: string,
): string | null {
  const normalizedTotal = roundFreightMoney(total);
  if (mode === "total") return null;
  if (normalizedTotal <= 0) return "Informe um frete líquido maior que zero para usar adiantamento e saldo.";

  const normalizedAdvance = roundFreightMoney(advance);
  if (normalizedAdvance <= 0) return "Informe o valor do adiantamento.";
  if (normalizedAdvance >= normalizedTotal) {
    return "O adiantamento deve ser menor que o valor líquido do frete, para que exista um saldo.";
  }
  if (!advancePaymentMethod) return "Selecione a forma de pagamento do adiantamento.";
  return null;
}

export const FREIGHT_PAYMENT_METHOD_LABELS: Record<string, string> = {
  pix: "PIX",
  boleto: "Boleto",
  transferencia: "Transferência",
  dinheiro: "Dinheiro",
  cheque: "Cheque",
};
