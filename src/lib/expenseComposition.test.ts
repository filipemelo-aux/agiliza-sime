import { describe, expect, it } from "vitest";
import { compositionFromAccount, expenseCompositionTotal, sumExpenseItems } from "./expenseComposition";

describe("Composição de despesas", () => {
  it("só peças soma quantidade vezes valor, sem serviço", () => {
    const parts = sumExpenseItems([{ quantidade: 2, valor_unitario: 125.5 }]);
    expect(expenseCompositionTotal("pecas", parts, 80, 999)).toBe(251);
  });
  it("só serviço não inclui peças nem cria total duplicado", () => {
    expect(expenseCompositionTotal("servico", 251, 80, 999)).toBe(80);
  });
  it("peças e serviço somam ambos os subtotais uma única vez", () => {
    expect(expenseCompositionTotal("misto", 251, 80, 999)).toBe(331);
  });
  it("despesa geral conserva o valor manual", () => {
    expect(expenseCompositionTotal("geral", 251, 80, 999)).toBe(999);
  });
  it("arredonda a soma em centavos", () => {
    expect(sumExpenseItems([{ quantidade: 3, valor_unitario: 0.1 }])).toBe(0.3);
  });
});

describe("compositionFromAccount", () => {
  const m = "manutencao";
  it("qualquer conta marcada como manutenção carrega manutenção, em qualquer código", () => {
    for (const codigo of ["2.1.1.03.02", "2.1.1.02.01", "2.1.2.03.03", "9.9"]) expect(compositionFromAccount({ codigo, tipo_operacional: m })).toBe("servico");
    expect(compositionFromAccount({ codigo: "2.1.2.03.01", tipo_operacional: m })).toBe("pecas");
  });
  it("sem a marcação a despesa segue normal, mesmo no grupo de manutenção ou com itens", () => {
    for (const codigo of ["2.1.1.03.01", "2.1.1.03.05", "2.1.2.03.01"]) {
      expect(compositionFromAccount({ codigo, tipo_operacional: null })).toBe("geral");
      expect(compositionFromAccount({ codigo, tipo_operacional: "combustivel" }, true)).toBe("geral");
    }
    expect(compositionFromAccount(null)).toBe("geral");
  });
  it("conta marcada com itens de nota importados mantém a lista de peças", () => {
    expect(compositionFromAccount({ codigo: "2.1.1.02.01", tipo_operacional: m }, true)).toBe("pecas");
  });
});
