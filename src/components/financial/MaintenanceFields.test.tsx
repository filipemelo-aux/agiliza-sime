import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MaintenanceFields } from "./MaintenanceFields";
import { describeLatestKm, pickNearestFueling } from "@/lib/fleet/vehicleLatestKm";

const mocks = vi.hoisted(() => ({ atDate: vi.fn(), floor: vi.fn(), latest: vi.fn() }));
vi.mock("@/lib/fleet/vehicleLatestKm", async (original) => ({
  ...await original<typeof import("@/lib/fleet/vehicleLatestKm")>(),
  getVehicleKmAtDate: mocks.atDate, getVehicleKmFloorAtDate: mocks.floor, getVehicleLatestKm: mocks.latest,
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => {
  const query: any = { select: () => query, eq: () => query, then: (callback: any) => Promise.resolve({ data: [] }).then(callback) };
  return query;
} } }));
vi.mock("@/components/fleet/VehicleSelectGroups", () => ({ VehicleSelectGroups: () => null }));

const noop = () => {};
const props = {
  veiculoId: "vehicle", onVeiculoIdChange: noop, kmAtual: "", onKmAtualChange: vi.fn(),
  tipoManutencao: "corretiva", onTipoManutencaoChange: noop,
  descricaoServico: "", onDescricaoServicoChange: noop, tipoServico: "", onTipoServicoChange: noop,
  tempoParado: "", onTempoParadoChange: noop, proximaManutencaoKm: "", onProximaManutencaoKmChange: noop,
  dataProximaManutencao: "", onDataProximaManutencaoChange: noop, itensManutencao: [],
  onItensManutencaoChange: noop, onTotalChange: noop, referenceDate: "2026-12-10",
};
const average = pickNearestFueling({ km_atual: 1000, data_abastecimento: "2026-12-08" }, { km_atual: 1500, data_abastecimento: "2026-12-20" }, "2026-12-10")!;
beforeEach(() => {
  vi.clearAllMocks(); mocks.atDate.mockResolvedValue(average); mocks.floor.mockResolvedValue(null);
});
afterEach(cleanup);

describe("sugestão de KM na despesa/manutenção", () => {
  it("consulta a data informada, preenche a média e mostra as duas leituras", async () => {
    render(<MaintenanceFields {...props} />);
    await screen.findByText(`Sugerido: ${describeLatestKm(average)}`);
    expect(mocks.atDate).toHaveBeenCalledWith("vehicle", "2026-12-10", undefined);
    expect(props.onKmAtualChange).toHaveBeenCalledWith("1250");
    expect(mocks.latest).not.toHaveBeenCalled();
  });
  it("atualiza a sugestão ao trocar a data e mantém a leitura exata no mesmo dia", async () => {
    const { rerender } = render(<MaintenanceFields {...props} />);
    await waitFor(() => expect(props.onKmAtualChange).toHaveBeenCalledWith("1250"));
    mocks.atDate.mockResolvedValue({ km: 1000, data: "2026-12-08", origem: "abastecimento" });
    rerender(<MaintenanceFields {...props} kmAtual="1250" referenceDate="2026-12-08" />);
    await screen.findByText("Sugerido: 1.000 km — abastecimento (08/12/2026)");
    expect(props.onKmAtualChange).toHaveBeenLastCalledWith("1000");
  });
  it("não substitui KM digitado manualmente ou salvo", async () => {
    render(<MaintenanceFields {...props} kmAtual="1300" />);
    await screen.findByText(`Sugerido: ${describeLatestKm(average)}`);
    expect(props.onKmAtualChange).not.toHaveBeenCalled();
  });
});