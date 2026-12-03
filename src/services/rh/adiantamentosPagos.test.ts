import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ rows: [] as any[] }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const query: any = {
        select: () => query,
        in: () => query,
        eq: () => query,
        is: () => query,
        gte: () => query,
        lte: () => query,
        order: () => query,
        then: (resolve: any) => Promise.resolve({ data: state.rows, error: null }).then(resolve),
      };
      return query;
    },
  },
}));

import { fetchAdiantamentosPagosNoPeriodo } from "./rhFinancialService";

const valeGeziel = {
  id: "12b7086c-c529-455b-8e48-c5e87219b6ff",
  descricao: "Vales",
  valor_total: 60,
  valor_pago: 0,
  status: "pendente",
  data_emissao: "2026-10-27",
  data_competencia: "2026-10-27",
  data_vencimento: "2026-10-27",
  data_pagamento: null,
  favorecido_id: "b6381847-7953-486f-adce-1bec457a8725",
  favorecido_nome: "Geziel Leal de Morais",
  plano_contas_id: "30c42fd9-0e27-488e-b647-f8973ccd4123",
};

async function buscarNoPeriodoDoAcerto() {
  return fetchAdiantamentosPagosNoPeriodo(
    [valeGeziel.favorecido_id],
    valeGeziel.plano_contas_id,
    "2026-10-16",
    "2026-10-31",
  );
}

beforeEach(() => { state.rows = [{ ...valeGeziel }]; });

describe("geração da folha com vales", () => {
  it("não disponibiliza o vale de R$ 60,00 do Geziel enquanto estiver em aberto", async () => {
    expect(await buscarNoPeriodoDoAcerto()).toEqual([]);
  });

  it("não disponibiliza vale com pagamento apenas parcial", async () => {
    state.rows = [{ ...valeGeziel, status: "parcial", valor_pago: 20 }];
    expect(await buscarNoPeriodoDoAcerto()).toEqual([]);
  });

  it("disponibiliza o vale depois de totalmente quitado", async () => {
    state.rows = [{ ...valeGeziel, status: "pago", valor_pago: 60, data_pagamento: "2026-10-27" }];
    expect((await buscarNoPeriodoDoAcerto()).map((vale) => vale.id)).toEqual([valeGeziel.id]);
  });
});
