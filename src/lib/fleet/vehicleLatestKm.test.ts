import { describe, it, expect } from "vitest";
import { pickLatestKm } from "./vehicleLatestKm";

describe("pickLatestKm", () => {
  it("usa o KM do último abastecimento", () => {
    expect(pickLatestKm({ km_atual: 348520, data_abastecimento: "2026-11-28" }, { km_atual: 300000, data_emissao: "2026-10-01" }))
      .toEqual({ km: 348520, data: "2026-11-28", origem: "abastecimento" });
  });
  it("cai para a manutenção quando não há abastecimento", () => {
    expect(pickLatestKm(null, { km_atual: 1000, data_emissao: "2026-01-01" })?.origem).toBe("manutencao");
  });
  it("retorna null sem leituras", () => {
    expect(pickLatestKm(null, null)).toBeNull();
  });
});
