import { unitCategory } from "@/lib/vehicleUnits";

export interface ExpenseAccountRuleAccount {
  id: string;
  codigo: string;
  nome: string;
  conta_pai_id?: string | null;
}

export interface ExpenseAccountRuleVehicle {
  plate?: string | null;
  unit_category?: string | null;
  vehicle_type?: string | null;
}

const FROTA_UTILITARIOS = "2.1.6";
const MANUTENCAO_PESADA = "2.1.3";
const CUSTOS_FIXOS = "2.1.5";

function isTruck(vehicle: ExpenseAccountRuleVehicle) {
  return ["cavalo", "rigido"].includes(unitCategory(vehicle));
}

function isUtility(vehicle: ExpenseAccountRuleVehicle) {
  return ["utilitario", "passeio"].includes(unitCategory(vehicle));
}

function belongsToGroup(
  account: ExpenseAccountRuleAccount,
  accounts: ExpenseAccountRuleAccount[],
  groupCode: string,
) {
  const byId = new Map(accounts.map((item) => [item.id, item]));
  let current: ExpenseAccountRuleAccount | undefined = account;
  let guard = 0;

  while (current && guard++ < 20) {
    if (current.codigo === groupCode) return true;
    current = current.conta_pai_id ? byId.get(current.conta_pai_id) : undefined;
  }

  // Mantém a regra mesmo se uma listagem externa trouxer somente as contas folha.
  return account.codigo.startsWith(`${groupCode}.`);
}

/** Retorna o motivo do bloqueio ou null quando a conta é compatível com todas as placas. */
export function expenseAccountVehicleError(
  account: ExpenseAccountRuleAccount | null | undefined,
  vehicles: ExpenseAccountRuleVehicle[],
  accounts: ExpenseAccountRuleAccount[],
): string | null {
  if (!account || vehicles.length === 0) return null;
  if (vehicles.some(isTruck) && belongsToGroup(account, accounts, FROTA_UTILITARIOS)) {
    return "Contas de Frota Utilitários não podem ser usadas em despesas de caminhões.";
  }
  if (vehicles.some(isUtility) && belongsToGroup(account, accounts, MANUTENCAO_PESADA)) {
    return "Contas de Manutenção Pesada (Rodocaçamba) não podem ser usadas em despesas de utilitários.";
  }
  if (vehicles.some(isUtility) && belongsToGroup(account, accounts, CUSTOS_FIXOS)) {
    return "Contas de Custos Fixos e Regulatórios não podem ser usadas em despesas de utilitários.";
  }
  return null;
}

export function expenseAccountVehicleHint(vehicles: ExpenseAccountRuleVehicle[]): string | null {
  const hasTruck = vehicles.some(isTruck);
  const hasUtility = vehicles.some(isUtility);
  if (hasTruck && hasUtility) {
    return "No rateio entre caminhões e utilitários, a conta contábil precisa ser permitida para todas as placas.";
  }
  if (hasUtility) {
    return "Para utilitários, não são permitidas contas de Manutenção Pesada (Rodocaçamba) nem de Custos Fixos e Regulatórios.";
  }
  if (hasTruck) return "Para caminhões, não são permitidas contas de Frota Utilitários.";
  return null;
}
