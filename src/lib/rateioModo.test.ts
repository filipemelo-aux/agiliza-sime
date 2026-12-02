import { describe, expect, it } from "vitest";
import {
  modoDoRateioSalvo,
  motivoRateioPorItemIndisponivel,
  podeRatearPorItem,
  somaEstoque,
  validarRateioPorModo,
  valorRateavelPorItem,
} from "./rateioModo";

const veiculo = (id: string, valor: number) => ({ veiculo_id: id, valor_rateado: valor, percentual: null });

describe("modo do rateio", () => {
  it("só oferece rateio por item quando a despesa tem itens de peça", () => {
    expect(podeRatearPorItem("pecas", 2)).toBe(true);
    expect(podeRatearPorItem("geral", 1)).toBe(true);
    expect(podeRatearPorItem("geral", 0)).toBe(false);
    expect(podeRatearPorItem("servico", 3)).toBe(false);
  });

  it("explica por que a opção por item está bloqueada", () => {
    expect(motivoRateioPorItemIndisponivel("servico", 3)).toBe("Indisponível para despesa só de mão de obra.");
    expect(motivoRateioPorItemIndisponivel("pecas", 0)).toBe("Adicione os itens da nota primeiro.");
    expect(motivoRateioPorItemIndisponivel("pecas", 1)).toBe("");
  });

  it("reabre no modo por item quando algum item tem veículo", () => {
    expect(modoDoRateioSalvo(false, 2)).toBeNull();
    expect(modoDoRateioSalvo(true, 0)).toBe("valor");
    expect(modoDoRateioSalvo(true, 2)).toBe("item");
  });
});

describe("parte do estoque", () => {
  it("soma só os itens marcados para o estoque", () => {
    expect(somaEstoque([
      { valor_total: 700 },
      { valor_total: 300, estoque: true },
      { valor_total: 50, estoque: true },
    ])).toBe(350);
    expect(somaEstoque([{ valor_total: 700 }])).toBe(0);
  });

  it("tira o estoque do valor que o rateio precisa distribuir", () => {
    expect(valorRateavelPorItem([{ valor_total: 700 }, { valor_total: 300, estoque: true }], 1000)).toBe(700);
    expect(valorRateavelPorItem([{ valor_total: 1000, estoque: true }], 1000)).toBe(0);
    // valor total menor que a soma dos itens não deixa saldo negativo
    expect(valorRateavelPorItem([{ valor_total: 300, estoque: true }], 200)).toBe(0);
  });
});

describe("validação do rateio por modo", () => {
  it("não valida nada sem rateio", () => {
    expect(validarRateioPorModo({ modo: null, itens: [], rows: [], valorTotal: 100 })).toBeNull();
  });

  it("exige veículo em todos os itens que não vão para o estoque", () => {
    const rows = [veiculo("a", 100)];
    expect(validarRateioPorModo({
      modo: "item",
      itens: [{ veiculo_id: "a" }, { veiculo_id: null }],
      rows,
      valorTotal: 100,
    })).toBe("No rateio por item, escolha o veículo dos itens que não vão para o estoque.");
    expect(validarRateioPorModo({ modo: "item", itens: [], rows, valorTotal: 100 }))
      .toBe("No rateio por item, adicione os itens da nota.");
  });

  it("item marcado para o estoque não precisa de veículo", () => {
    expect(validarRateioPorModo({
      modo: "item",
      itens: [{ veiculo_id: "a", valor_total: 700 }, { estoque: true, valor_total: 300 }],
      rows: [veiculo("a", 700)],
      valorTotal: 1000,
    })).toBeNull();
  });

  it("desconta o estoque do valor que o rateio precisa cobrir", () => {
    expect(validarRateioPorModo({
      modo: "item",
      itens: [{ veiculo_id: "a", valor_total: 700 }, { estoque: true, valor_total: 300 }],
      rows: [veiculo("a", 1000)],
      valorTotal: 1000,
    })).toContain("precisa ser igual ao valor total");
  });

  it("despesa inteira no estoque dispensa rateio", () => {
    expect(validarRateioPorModo({
      modo: "item",
      itens: [{ estoque: true, valor_total: 1000 }],
      rows: [],
      valorTotal: 1000,
    })).toBeNull();
  });

  it("no modo por valor não cobra veículo por item", () => {
    expect(validarRateioPorModo({
      modo: "valor",
      itens: [{ veiculo_id: null }, { veiculo_id: null }],
      rows: [veiculo("a", 60), veiculo("b", 40)],
      valorTotal: 100,
    })).toBeNull();
  });

  it("confere a soma do rateio nos dois modos", () => {
    expect(validarRateioPorModo({
      modo: "valor",
      itens: [],
      rows: [veiculo("a", 60)],
      valorTotal: 100,
    })).toContain("precisa ser igual ao valor total");
    expect(validarRateioPorModo({
      modo: "item",
      itens: [{ veiculo_id: "a" }],
      rows: [veiculo("a", 60)],
      valorTotal: 100,
    })).toContain("precisa ser igual ao valor total");
  });
});
