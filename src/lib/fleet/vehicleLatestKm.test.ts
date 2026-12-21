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

import { pickNearestFueling } from "./vehicleLatestKm";
describe("pickNearestFueling", () => {
  it("usa o abastecimento do mesmo dia ou anterior mais próximo", () => {
    expect(pickNearestFueling({ km_atual: 1000, data_abastecimento: "2026-12-08" }, { km_atual: 1500, data_abastecimento: "2026-12-20" }, "2026-12-10")?.km).toBe(1000);
  });
  it("usa o posterior quando está mais perto da data", () => {
    expect(pickNearestFueling({ km_atual: 1000, data_abastecimento: "2026-11-01" }, { km_atual: 1500, data_abastecimento: "2026-12-11" }, "2026-12-10")?.km).toBe(1500);
  });
  it("sem anterior, usa o posterior", () => {
    expect(pickNearestFueling(null, { km_atual: 900, data_abastecimento: "2026-12-12" }, "2026-12-10")?.km).toBe(900);
  });
});

import { pickKmFloor } from "./vehicleLatestKm";
describe("pickKmFloor", () => {
  it("usa o abastecimento até a data e ignora manutenção com KM maior", () => {
    expect(pickKmFloor({ km_atual: 440088, data_abastecimento: "2026-12-04" }, { km_atual: 10101011, data_emissao: "2026-12-01" }))
      .toEqual({ km: 440088, data: "2026-12-04", origem: "abastecimento" });
  });
  it("sem abastecimento até a data, usa a manutenção", () => {
    expect(pickKmFloor(null, { km_atual: 5000, data_emissao: "2026-01-01" })?.km).toBe(5000);
  });
  it("sem leituras não há piso", () => {
    expect(pickKmFloor(null, null)).toBeNull();
  });
});
