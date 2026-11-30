import { describe, it, expect } from "vitest";
import { computeStockBalances, validateStockExit } from "./stockBalance";

const m = (tipo: any, quantidade: number, valor_unitario: number, data: string) =>
  ({ stock_item_id: "a", tipo, quantidade, valor_unitario, data, created_at: data });

describe("computeStockBalances", () => {
  it("calcula saldo e custo médio ponderado", () => {
    const b = computeStockBalances([m("entrada", 10, 50, "2026-11-01"), m("entrada", 10, 70, "2026-11-02")]).get("a")!;
    expect(b.saldo).toBe(20);
    expect(b.custoMedio).toBe(60);
    expect(b.valorEstoque).toBe(1200);
  });
  it("saída baixa o saldo sem mudar o custo médio", () => {
    const b = computeStockBalances([m("entrada", 4, 100, "2026-11-01"), m("saida", 3, 0, "2026-11-05")]).get("a")!;
    expect(b.saldo).toBe(1);
    expect(b.custoMedio).toBe(100);
    expect(b.valorEstoque).toBe(100);
  });
  it("ajuste negativo reduz o saldo", () => {
    expect(computeStockBalances([m("entrada", 5, 10, "2026-11-01"), m("ajuste", -2, 0, "2026-11-02")]).get("a")!.saldo).toBe(3);
  });
});

describe("validateStockExit", () => {
  it("bloqueia saída maior que o saldo", () => {
    expect(validateStockExit(5, 3)).toMatch(/maior que o saldo/);
    expect(validateStockExit(3, 3)).toBeNull();
    expect(validateStockExit(0, 3)).toMatch(/quantidade/);
  });
});
