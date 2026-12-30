import { describe, expect, it } from "vitest";
import {
  expenseAccountVehicleError, expenseAccountVehicleHint, fleetAccountGroup, maintenanceServiceAccountCode,
  type ExpenseAccountRuleAccount,
} from "./expenseVehicleAccountRules";
import { fuelAccountCode } from "./fuelAccount";

const acc = (id: string, conta_pai_id: string | null = null): ExpenseAccountRuleAccount => ({ id, codigo: id, nome: id, conta_pai_id });
const accounts = [
  acc("2"), acc("2.1", "2"),
  acc("2.1.1", "2.1"), acc("2.1.2", "2.1"), acc("2.1.3", "2.1"),
  ...["2.1.1.01", "2.1.1.02", "2.1.1.03", "2.1.1.04", "2.1.1.05"].flatMap((g) => [acc(g, "2.1.1"), acc(`${g}.01`, g)]),
  acc("2.1.2.03", "2.1.2"), acc("2.1.2.03.02", "2.1.2.03"), acc("2.1.3.01", "2.1.3"),
];
const get = (code: string) => accounts.find((a) => a.codigo === code);
const truck = { plate: "QWE2G70", unit_category: "cavalo" };
const trailer = { plate: "PTU2D50", unit_category: "semirreboque" };
const utility = { plate: "SCU4J76", unit_category: "utilitario" };
const car = { plate: "NGI9E49", unit_category: "passeio" };

describe("plano de contas por frota", () => {
  it.each(["2.1.1.01.01", "2.1.1.02.01", "2.1.1.03.01", "2.1.1.04.01", "2.1.1.05.01"])("bloqueia %s (Frota Pesada) em utilitário e passeio", (code) => {
    expect(expenseAccountVehicleError(get(code), [utility], accounts)).toContain("SCU4J76 é de utilitário");
    expect(expenseAccountVehicleError(get(code), [car], accounts)).not.toBeNull();
    expect(expenseAccountVehicleError(get(code), [truck], accounts)).toBeNull();
  });

  it("bloqueia Frota Utilitários em caminhões e carretas", () => {
    expect(expenseAccountVehicleError(get("2.1.2.03.02"), [truck], accounts)).toContain("QWE2G70 é da frota pesada");
    expect(expenseAccountVehicleError(get("2.1.2.03.02"), [trailer], accounts)).not.toBeNull();
    expect(expenseAccountVehicleError(get("2.1.2.03.02"), [utility], accounts)).toBeNull();
  });

  it("não restringe contas fora das frotas nem despesa sem placa", () => {
    expect(expenseAccountVehicleError(get("2.1.3.01"), [truck, utility], accounts)).toBeNull();
    expect(expenseAccountVehicleError(get("2.1.1.03.01"), [], accounts)).toBeNull();
  });

  it("considera todas as placas do rateio", () => {
    expect(expenseAccountVehicleError(get("2.1.1.03.01"), [truck, utility], accounts)).toContain("SCU4J76");
    expect(expenseAccountVehicleError(get("2.1.2.03.02"), [truck, utility], accounts)).toContain("QWE2G70");
    expect(expenseAccountVehicleHint([truck, utility])).toContain("mistura");
  });

  it("segue a posição no plano e usa o código só sem as contas pai", () => {
    const custom = { id: "x", codigo: "9.99", nome: "Filha", conta_pai_id: "2.1.2" };
    expect(fleetAccountGroup(custom, [...accounts, custom])).toBe("utilitarios");
    expect(fleetAccountGroup({ id: "y", codigo: "2.1.1.04.10", nome: "Movida", conta_pai_id: "2.1.3" }, accounts)).toBeNull();
    expect(fleetAccountGroup({ id: "z", codigo: "2.1.1.04.10", nome: "Folha", conta_pai_id: "ausente" }, accounts)).toBe("pesada");
  });

  it("contas automáticas de combustível e manutenção seguem a frota da placa", () => {
    expect(fuelAccountCode("diesel_s10", true)).toBe("2.1.2.01.02");
    expect(fuelAccountCode("gasolina", true)).toBe("2.1.2.01.01");
    expect(fuelAccountCode("diesel", false)).toBe("2.1.1.01.01");
    expect(maintenanceServiceAccountCode(utility)).toBe("2.1.2.03.02");
    expect(maintenanceServiceAccountCode(truck)).toBe("2.1.1.03.02");
  });
});
