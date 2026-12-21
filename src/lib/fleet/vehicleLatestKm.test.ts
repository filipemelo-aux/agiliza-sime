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

import { pickNearestFueling, describeLatestKm } from "./vehicleLatestKm";
describe("pickNearestFueling", () => {
  it("faz a média entre anterior e posterior mesmo quando o anterior é mais próximo", () => {
    expect(pickNearestFueling({ km_atual: 1000, data_abastecimento: "2026-12-08" }, { km_atual: 1500, data_abastecimento: "2026-12-20" }, "2026-12-10")?.km).toBe(1250);
  });
  it("faz a média mesmo quando o posterior é mais próximo", () => {
    expect(pickNearestFueling({ km_atual: 1000, data_abastecimento: "2026-11-01" }, { km_atual: 1500, data_abastecimento: "2026-12-11" }, "2026-12-10")?.km).toBe(1250);
  });
  it("sem anterior, usa o posterior", () => {
    expect(pickNearestFueling(null, { km_atual: 900, data_abastecimento: "2026-12-12" }, "2026-12-10")?.km).toBe(900);
  });
  it("no mesmo dia mantém a leitura exata, sem média", () => {
    expect(pickNearestFueling({ km_atual: 1000, data_abastecimento: "2026-12-10T12:00:00" }, { km_atual: 1500, data_abastecimento: "2026-12-20" }, "2026-12-10"))
      .toEqual({ km: 1000, data: "2026-12-10T12:00:00", origem: "abastecimento" });
  });
  it("arredonda a média para KM inteiro e informa ambas as fontes", () => {
    const k = pickNearestFueling({ km_atual: "1000", data_abastecimento: "2026-12-08" }, { km_atual: "1501", data_abastecimento: "2026-12-20" }, "2026-12-10")!;
    expect(k.km).toBe(1251);
    expect(describeLatestKm(k)).toBe("1.251 km — estimado pela média entre abastecimentos: 1.000 km (08/12/2026) e 1.501 km (20/12/2026); arredondado para KM inteiro");
  });
  it("sem posterior, informa por que não calculou a média", () => {
    const k = pickNearestFueling({ km_atual: 1000, data_abastecimento: "2026-12-08" }, null, "2026-12-10")!;
    expect(k.km).toBe(1000);
    expect(describeLatestKm(k)).toContain("sem abastecimento posterior para calcular a média");
  });
  it("ignora leituras zeradas e não inventa KM sem abastecimentos", () => {
    expect(pickNearestFueling({ km_atual: 0, data_abastecimento: "2026-12-08" }, null, "2026-12-10")).toBeNull();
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
