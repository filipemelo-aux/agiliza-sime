import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), ctes: [] as any[], error: null as any }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
import { fetchCtesElegiveisComissao } from "./comissoesElegiveisService";
import { calcularComissao } from "./comissoesService";

const cte = (contratos: any) => ({
  id: "cte-1", numero: 10, serie: 1, tipo_talao: "producao",
  data_emissao: "2026-12-10", motorista_id: "motorista-1", valor_frete: 2000,
  freight_contracts: contratos,
});

beforeEach(() => {
  mocks.ctes = [];
  mocks.error = null;
  mocks.from.mockImplementation((table: string) => {
    const result = table === "profiles"
      ? [{ id: "motorista-1", full_name: "Motorista", is_colaborador_rh: true }]
      : [];
    const q: any = {
      select: vi.fn(() => q), or: () => q, not: () => q, order: () => q, eq: () => q,
      range: (from: number) => Promise.resolve({ data: mocks.ctes.slice(from, from + 1), error: mocks.error }),
      in: () => Promise.resolve({ data: result, error: null }),
    };
    return q;
  });
});

describe("base da comissão de frete do motorista", () => {
  it.each([{ contratos: [{ valor_total: 1200 }] }, { contratos: { valor_total: 1200 } }])("usa o contrato vinculado (%j)", async ({ contratos }) => {
    mocks.ctes = [cte(contratos)];
    const [row] = await fetchCtesElegiveisComissao("motorista-1");
    expect(row.valor_frete).toBe(1200);
    expect(row.origem_base).toBe("contrato");
    expect(calcularComissao(row.valor_frete, 5)).toBe(60);
  });

  it.each([{ contratos: [] }, { contratos: null }])("mantém o valor do CT-e quando não há contrato (%j)", async ({ contratos }) => {
    mocks.ctes = [cte(contratos)];
    const [row] = await fetchCtesElegiveisComissao();
    expect(row.valor_frete).toBe(2000);
    expect(row.origem_base).toBe("cte");
    expect(calcularComissao(row.valor_frete, 5)).toBe(100);
  });

  it("não substitui contrato de valor zero pelo frete do CT-e", async () => {
    mocks.ctes = [cte([{ valor_total: 0 }])];
    const [row] = await fetchCtesElegiveisComissao();
    expect(row.valor_frete).toBe(0);
    expect(row.origem_base).toBe("contrato");
  });

  it("carrega viagens de todas as páginas com suas bases individuais", async () => {
    mocks.ctes = [cte([{ valor_total: 1200 }]), { ...cte([]), id: "cte-2" }];
    expect((await fetchCtesElegiveisComissao()).map(row => row.valor_frete)).toEqual([1200, 2000]);
  });

  it("interrompe o cálculo se a leitura do contrato falhar", async () => {
    mocks.error = new Error("Falha na leitura");
    await expect(fetchCtesElegiveisComissao()).rejects.toThrow("Falha na leitura");
  });
});