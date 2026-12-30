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

const FROTA_PESADA = "2.1.0";
const FROTA_UTILITARIOS = "2.1.6";
/** Grupos de Frota Pesada, usados só quando a listagem não traz as contas pai. */
const GRUPOS_PESADA = ["2.1.1", "2.1.2", "2.1.3", "2.1.4", "2.1.5"];

export function isLightVehicle(vehicle: ExpenseAccountRuleVehicle) {
  return ["utilitario", "passeio"].includes(unitCategory(vehicle));
}

/** Grupo de frota da conta: pesada, utilitarios ou null (administrativa, terceiros, pessoal...). */
export function fleetAccountGroup(
  account: ExpenseAccountRuleAccount,
  accounts: ExpenseAccountRuleAccount[],
): "pesada" | "utilitarios" | null {
  const byId = new Map(accounts.map((item) => [item.id, item]));
  let current: ExpenseAccountRuleAccount | undefined = account;
  let top = account;
  let guard = 0;
  while (current && guard++ < 20) {
    if (current.codigo === FROTA_PESADA) return "pesada";
    if (current.codigo === FROTA_UTILITARIOS) return "utilitarios";
    top = current;
    current = current.conta_pai_id ? byId.get(current.conta_pai_id) : undefined;
  }
  // Hierarquia completa até a raiz: a posição no plano vale mais que o código.
  if (top !== account && !top.conta_pai_id) return null;
  const within = (group: string) => account.codigo === group || account.codigo.startsWith(`${group}.`);
  if (within(FROTA_UTILITARIOS)) return "utilitarios";
  return GRUPOS_PESADA.some(within) ? "pesada" : null;
}

/** Retorna o motivo do bloqueio ou null quando a conta é compatível com todas as placas. */
export function expenseAccountVehicleError(
  account: ExpenseAccountRuleAccount | null | undefined,
  vehicles: ExpenseAccountRuleVehicle[],
  accounts: ExpenseAccountRuleAccount[],
): string | null {
  if (!account || vehicles.length === 0) return null;
  const group = fleetAccountGroup(account, accounts);
  if (!group) return null;
  const conflict = vehicles.find((v) => isLightVehicle(v) === (group === "pesada"));
  if (!conflict) return null;
  const plate = conflict.plate ? ` ${conflict.plate}` : "";
  return group === "pesada"
    ? `A placa${plate} é de utilitário e não pode usar conta de Frota Pesada. Escolha uma conta de Frota Utilitários.`
    : `A placa${plate} é da frota pesada e não pode usar conta de Frota Utilitários. Escolha uma conta de Frota Pesada.`;
}

export function expenseAccountVehicleHint(vehicles: ExpenseAccountRuleVehicle[]): string | null {
  const hasLight = vehicles.some(isLightVehicle);
  const hasHeavy = vehicles.some((v) => !isLightVehicle(v));
  if (hasHeavy && hasLight) {
    return "O rateio mistura frota pesada e utilitários: contas de frota não servem para todas as placas. Lance uma despesa para cada frota.";
  }
  if (hasLight) return "Placa de utilitário: contas de Frota Pesada não são permitidas.";
  if (hasHeavy) return "Placa da frota pesada: contas de Frota Utilitários não são permitidas.";
  return null;
}

/** Conta padrão de serviço de manutenção conforme a frota da placa. */
export function maintenanceServiceAccountCode(vehicle: ExpenseAccountRuleVehicle | null | undefined) {
  return vehicle && isLightVehicle(vehicle) ? "2.1.6.02" : "2.1.3.02";
}
