import { describe, it, expect } from "vitest";
import { movimentoOrigem } from "./movOrigem";

describe("movimentoOrigem", () => {
  it("não repete a observação que só diz o que a origem já diz", () => {
    expect(
      movimentoOrigem({
        expense_id: "e1",
        fornecedor: "Top Brasil Comercio de Produtos Automotivos",
        observacoes: "Entrada pela conta a pagar",
      })
    ).toBe("Conta a pagar — Top Brasil Comercio de Produtos Automotivos");
  });

  it("mantém observação que traz informação nova", () => {
    expect(
      movimentoOrigem({ expense_id: null, fornecedor: null, observacoes: "Ajuste de inventário" })
    ).toBe("Ajuste de inventário");
  });

  it("junta origem e fornecedor quando não há observação", () => {
    expect(
      movimentoOrigem({ expense_id: "e1", fornecedor: "Posto Vereda", observacoes: null })
    ).toBe("Conta a pagar — Posto Vereda");
  });

  it("mostra travessão quando nada é informado", () => {
    expect(movimentoOrigem({ expense_id: null, fornecedor: null, observacoes: "   " })).toBe("—");
  });
});
