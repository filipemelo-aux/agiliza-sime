import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), link: null as null | { colaborador_id: string; periodo_inicio: string } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc, from: mocks.from } }));

import { deleteComissao } from "./comissoesService";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.link = null;
  mocks.rpc.mockResolvedValue({ error: null });
  mocks.from.mockImplementation((table: string) => {
    if (table === "acerto_movimentos") {
      const query: any = {
        select: () => query,
        eq: () => query,
        limit: () => Promise.resolve({ data: mocks.link ? [mocks.link] : [], error: null }),
      };
      return query;
    }
    const query: any = {
      delete: () => query,
      eq: () => Promise.resolve({ error: null }),
    };
    return query;
  });
});

describe("exclusão de comissão pelo histórico", () => {
  it("usa a mesma remoção do acerto quando a viagem ainda está vinculada", async () => {
    mocks.link = { colaborador_id: "motorista-1", periodo_inicio: "2026-12-01" };

    await deleteComissao({ id: "comissao-1", origem: "cte" });

    expect(mocks.rpc).toHaveBeenCalledWith("remover_comissao_viagem_acerto", {
      _colaborador_id: "motorista-1",
      _periodo_inicio: "2026-12-01",
      _comissao_id: "comissao-1",
    });
    expect(mocks.from).not.toHaveBeenCalledWith("comissoes");
  });

  it("exclui diretamente uma viagem que não está em nenhum acerto", async () => {
    await deleteComissao({ id: "comissao-1", origem: "cte" });

    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.from).toHaveBeenCalledWith("comissoes");
  });
});
