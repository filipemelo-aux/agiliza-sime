import { describe, expect, it } from "vitest";
import { rateioFromItens } from "./ManualItemsEditor";

describe("rateio a partir dos itens", () => {
  it("distribui só o valor que sobra depois do estoque", () => {
    const rows = rateioFromItens([
      { valor_total: 700, veiculo_id: "a" },
      { valor_total: 300, veiculo_id: null, estoque: true },
    ], 700);
    expect(rows).toEqual([{ veiculo_id: "a", valor_rateado: 700, percentual: 100 }]);
  });

  it("não soma o item de estoque no valor do veículo", () => {
    const rows = rateioFromItens([
      { valor_total: 500, veiculo_id: "a" },
      { valor_total: 500, veiculo_id: "a", estoque: true },
    ], 500);
    expect(rows).toEqual([{ veiculo_id: "a", valor_rateado: 500, percentual: 100 }]);
  });

  it("item só de estoque não gera linha de veículo", () => {
    expect(rateioFromItens([{ valor_total: 300, veiculo_id: "a", estoque: true }], 0)).toEqual([]);
  });
});
