import { describe, it, expect } from "vitest";
import { supplierKey } from "./supplierKey";

describe("supplierKey", () => {
  it("conta com cadastro e conta só com nome do mesmo posto são o mesmo fornecedor", () => {
    expect(supplierKey({ favorecido_id: "abc", favorecido_nome: "Posto Vereda" }))
      .toBe(supplierKey({ favorecido_id: null, favorecido_nome: "POSTO VEREDA " }));
  });
  it("fornecedores diferentes continuam diferentes", () => {
    expect(supplierKey({ favorecido_nome: "Posto Vereda" })).not.toBe(supplierKey({ favorecido_nome: "Posto Sol" }));
  });
});
