import { describe, expect, it } from "vitest";
import { fuelingKmBounds } from "./fuelingKmBounds";

const rows = [
  { id: "a", km_atual: 143259, data_abastecimento: "2026-06-01" },
  { id: "b", km_atual: 144897, data_abastecimento: "2026-06-05" },
  { id: "c", km_atual: 144882, data_abastecimento: "2026-06-09" },
];

describe("fuelingKmBounds", () => {
  it("não usa outro abastecimento do mesmo dia como limite", () => {
    const { prev, next } = fuelingKmBounds(rows, "2026-06-05");
    expect(prev?.id).toBe("a");
    expect(next?.id).toBe("c");
  });

  it("usa a maior leitura do dia anterior e a menor do dia seguinte", () => {
    const { prev, next } = fuelingKmBounds(
      [
        { id: "p1", km_atual: 100, data_abastecimento: "2026-06-04" },
        { id: "p2", km_atual: 150, data_abastecimento: "2026-06-04" },
        { id: "n1", km_atual: 400, data_abastecimento: "2026-06-06" },
        { id: "n2", km_atual: 300, data_abastecimento: "2026-06-06" },
      ],
      "2026-06-05",
    );
    expect(prev?.id).toBe("p2");
    expect(next?.id).toBe("n2");
  });

  it("ignora leituras sem KM e devolve nulo sem vizinhos", () => {
    const { prev, next } = fuelingKmBounds([{ km_atual: null, data_abastecimento: "2026-06-01" }], "2026-06-05");
    expect(prev).toBeNull();
    expect(next).toBeNull();
  });
});
