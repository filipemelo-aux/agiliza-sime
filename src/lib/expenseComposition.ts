export type ExpenseComposition = "geral" | "pecas" | "servico" | "misto";

interface ItemAmount { quantidade: number; valor_unitario: number; }

export function sumExpenseItems(items: ItemAmount[]) {
  return Math.round(items.reduce((sum, item) => sum + Number(item.quantidade || 0) * Number(item.valor_unitario || 0), 0) * 100) / 100;
}

export function expenseCompositionTotal(mode: ExpenseComposition, parts: number, service: number, general: number) {
  if (mode === "pecas") return parts;
  if (mode === "servico") return service;
  if (mode === "misto") return Math.round((parts + service) * 100) / 100;
  return general;
}

/** Contas de peças: só mudam o layout (lista de peças em vez de serviços), nunca se é manutenção. */
const PARTS_ACCOUNTS = ["2.1.1.03.01", "2.1.2.03.01"];

interface CompositionAccount { codigo?: string | null; tipo_operacional?: string | null; }

/** Só o Comportamento Operacional do plano de contas define se a conta é de manutenção. */
export function isMaintenanceAccount(account: CompositionAccount | null | undefined) {
  return account?.tipo_operacional === "manutencao";
}

/**
 * Conta sem a marcação de manutenção segue como despesa normal. Com a marcação, usa a lista
 * de peças quando já há itens de nota (ou a conta é de peças) e a de serviços nos demais casos.
 */
export function compositionFromAccount(account: CompositionAccount | null | undefined, hasParts = false): ExpenseComposition {
  if (!isMaintenanceAccount(account)) return "geral";
  return hasParts || PARTS_ACCOUNTS.includes((account?.codigo || "").trim()) ? "pecas" : "servico";
}
