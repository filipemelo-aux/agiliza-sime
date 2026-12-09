import { describe, expect, it } from "vitest";
import { buildFreightPaymentParts, validateFreightPayment } from "./freightContractPayment";

describe("pagamento do contrato de frete", () => {
  it("frete total gera uma única parcela com o valor líquido", () => {
    expect(buildFreightPaymentParts("total", 1000)).toEqual([
      { kind: "total", amount: 1000 },
    ]);
  });

  it("adiantamento de 700 em um frete de 1000 gera adiantamento e saldo de 300", () => {
    expect(buildFreightPaymentParts("adiantamento_saldo", 1000, 700)).toEqual([
      { kind: "adiantamento", amount: 700 },
      { kind: "saldo", amount: 300 },
    ]);
  });

  it("as parcelas preservam a soma exata com centavos", () => {
    const parts = buildFreightPaymentParts("adiantamento_saldo", 372.98, 100.01);
    expect(parts).toEqual([
      { kind: "adiantamento", amount: 100.01 },
      { kind: "saldo", amount: 272.97 },
    ]);
    expect(parts.reduce((sum, part) => sum + part.amount, 0)).toBeCloseTo(372.98, 2);
  });

  it("não aceita adiantamento sem valor", () => {
    expect(validateFreightPayment("adiantamento_saldo", 1000, 0, "pix"))
      .toBe("Informe o valor do adiantamento.");
  });

  it("não aceita adiantamento que zere ou ultrapasse o saldo", () => {
    expect(validateFreightPayment("adiantamento_saldo", 1000, 1000, "pix"))
      .toBe("O adiantamento deve ser menor que o valor líquido do frete, para que exista um saldo.");
    expect(validateFreightPayment("adiantamento_saldo", 1000, 1100, "pix"))
      .toBe("O adiantamento deve ser menor que o valor líquido do frete, para que exista um saldo.");
  });

  it("exige a forma de pagamento escolhida para o adiantamento", () => {
    expect(validateFreightPayment("adiantamento_saldo", 1000, 700, ""))
      .toBe("Selecione a forma de pagamento do adiantamento.");
  });

  it("frete total não exige adiantamento", () => {
    expect(validateFreightPayment("total", 1000, 0, "")).toBeNull();
  });
});
