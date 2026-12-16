import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc, from: mocks.from } }));

import { removerDoAcerto, type MovMotorista } from "./acertoMotoristaService";

const periodo = { inicio: "2026-12-01", fim: "2026-12-15", month: "2026-12" };
const movimento = (origem: "cte" | "colheita"): MovMotorista => ({
  id: "c-comissao-1",
  origemId: "comissao-1",
  origemTipo: "comissao",
  origemComissao: origem,
  natureza: "comissao",
  data: "2026-12-01",
  descricao: "Comissão",
  entrada: 675,
  saida: 0,
  removivel: true,
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rpc.mockResolvedValue({ error: null });
  mocks.from.mockImplementation(() => {
    const query: any = {
      delete: () => query,
      eq: () => query,
      then: (resolve: any) => Promise.resolve({ error: null }).then(resolve),
    };
    return query;
  });
});

describe("remoção de comissão do acerto", () => {
  it("devolve a viagem às elegíveis apagando o vínculo e o cálculo antigo na mesma operação", async () => {
    await removerDoAcerto("motorista-1", periodo, [movimento("cte")]);

    expect(mocks.rpc).toHaveBeenCalledWith("remover_comissao_viagem_acerto", {
      _colaborador_id: "motorista-1",
      _periodo_inicio: "2026-12-01",
      _comissao_id: "comissao-1",
    });
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("mantém a colheita sem percentual com a remoção apenas do vínculo", async () => {
    await removerDoAcerto("motorista-1", periodo, [movimento("colheita")]);

    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.from).toHaveBeenCalledWith("acerto_movimentos");
  });
});
