import { describe, expect, it } from "vitest";
import {
  expenseAccountVehicleError,
  expenseAccountVehicleHint,
  type ExpenseAccountRuleAccount,
} from "./expenseVehicleAccountRules";

const accounts: ExpenseAccountRuleAccount[] = [
  { id: "utilitarios", codigo: "2.1.6", nome: "Frota Utilitários", conta_pai_id: null },
  { id: "manutencao-utilitarios", codigo: "2.1.6.02", nome: "Manutenção Utilitários", conta_pai_id: "utilitarios" },
  { id: "pesada", codigo: "2.1.3", nome: "Manutenção Pesada (Rodocaçamba)", conta_pai_id: null },
  { id: "mecanica", codigo: "2.1.3.02", nome: "Serviços de Mecânica/Elétrica", conta_pai_id: "pesada" },
  { id: "fixos", codigo: "2.1.5", nome: "Custos Fixos e Regulatórios", conta_pai_id: null },
  { id: "ipva", codigo: "2.1.5.01", nome: "IPVA/Licenciamento", conta_pai_id: "fixos" },
  { id: "diesel", codigo: "2.1.1.01", nome: "Diesel", conta_pai_id: null },
];

const truck = { plate: "QWE2G70", unit_category: "cavalo" };
const utility = { plate: "SCU4J76", unit_category: "utilitario" };
const account = (id: string) => accounts.find((item) => item.id === id);

describe("plano de contas por categoria do veículo", () => {
  it("não permite Frota Utilitários em despesa de caminhão", () => {
    expect(expenseAccountVehicleError(account("manutencao-utilitarios"), [truck], accounts))
      .toBe("Contas de Frota Utilitários não podem ser usadas em despesas de caminhões.");
  });

  it("não permite Manutenção Pesada em despesa de utilitário", () => {
    expect(expenseAccountVehicleError(account("mecanica"), [utility], accounts))
      .toBe("Contas de Manutenção Pesada (Rodocaçamba) não podem ser usadas em despesas de utilitários.");
  });

  it("não permite Custos Fixos e Regulatórios em despesa de utilitário", () => {
    expect(expenseAccountVehicleError(account("ipva"), [utility], accounts))
      .toBe("Contas de Custos Fixos e Regulatórios não podem ser usadas em despesas de utilitários.");
  });

  it("reconhece o grupo pelo vínculo hierárquico mesmo com código fora do prefixo", () => {
    const custom = { id: "custom", codigo: "9.99", nome: "Conta filha", conta_pai_id: "utilitarios" };
    expect(expenseAccountVehicleError(custom, [truck], [...accounts, custom])).not.toBeNull();
  });

  it("permite as contas compatíveis e não restringe despesa sem veículo", () => {
    expect(expenseAccountVehicleError(account("mecanica"), [truck], accounts)).toBeNull();
    expect(expenseAccountVehicleError(account("manutencao-utilitarios"), [utility], accounts)).toBeNull();
    expect(expenseAccountVehicleError(account("diesel"), [truck, utility], accounts)).toBeNull();
    expect(expenseAccountVehicleError(account("ipva"), [], accounts)).toBeNull();
  });

  it("considera todas as placas do rateio", () => {
    expect(expenseAccountVehicleError(account("manutencao-utilitarios"), [truck, utility], accounts)).not.toBeNull();
    expect(expenseAccountVehicleHint([truck, utility])).toContain("todas as placas");
  });
});
