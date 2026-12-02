import { describe, it, expect } from "vitest";
import { groupVehicles } from "./vehicleGroups";

describe("groupVehicles", () => {
  it("ordena Cavalos, Utilitários e Implementos", () => {
    const g = groupVehicles([
      { id: "a", unit_category: "semirreboque" },
      { id: "b", unit_category: "utilitario" },
      { id: "c", unit_category: "cavalo" },
      { id: "d", unit_category: "rigido" },
    ]);
    expect(g.map((x) => x.label)).toEqual(["Cavalos", "Utilitários", "Implementos"]);
    expect(g[0].items.map((v) => v.id)).toEqual(["c", "d"]);
  });
});
