import { describe, expect, it, vi } from "vitest";
import { checkPayableDueDate, fetchCheckRows } from "./checkPayableRows";

describe("busca de contas do novo cheque", () => {
  it("carrega contas além de 1000, mesmo com limite menor no servidor", async () => {
    const rows = Array.from({ length: 1688 }, (_, id) => ({ id }));
    const page = vi.fn(async (from: number, to: number) => ({
      data: rows.slice(from, Math.min(to + 1, from + 200)), error: null,
    }));
    expect(await fetchCheckRows(page)).toEqual(rows);
    expect(page).toHaveBeenNthCalledWith(2, 200, 699);
  });
  it("não retorna uma lista incompleta quando uma página falha", async () => {
    let calls = 0;
    await expect(fetchCheckRows(async () => ++calls === 1
      ? { data: [{ id: 1 }], error: null }
      : { data: null, error: { message: "Falha na consulta" } },
    )).rejects.toThrow("Falha na consulta");
  });
  it("usa a emissão como vencimento somente quando o vencimento não foi preenchido", () => {
    expect(checkPayableDueDate({ data_vencimento: null, data_emissao: "2026-11-18" })).toBe("2026-11-18");
    expect(checkPayableDueDate({ data_vencimento: "2026-12-05", data_emissao: "2026-11-18" })).toBe("2026-12-05");
  });
});