import { describe, expect, it } from "vitest";

import { DEFAULT_PREVISAO_SORT, ordenarPrevisoesRecentePrimeiro } from "./forecastOrder";

describe("ordem inicial das previsões a receber", () => {
  it("abre pela data mais recente", () => {
    expect(DEFAULT_PREVISAO_SORT).toEqual({ key: "data", direction: "desc" });
  });

  it("coloca a previsão mais recente primeiro", () => {
    const rows = [
      { id: "a", data_prevista: "2026-11-30" },
      { id: "b", data_prevista: "2027-01-10" },
      { id: "c", data_prevista: "2026-12-05" },
    ];

    expect(ordenarPrevisoesRecentePrimeiro(rows).map((r) => r.id)).toEqual(["b", "c", "a"]);
  });

  it("mantém linhas sem data no fim da lista", () => {
    const rows = [
      { id: "sem-data", data_prevista: null },
      { id: "nova", data_prevista: "2027-02-01" },
    ];

    expect(ordenarPrevisoesRecentePrimeiro(rows).map((r) => r.id)).toEqual(["nova", "sem-data"]);
  });
});
