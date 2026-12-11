import { describe, expect, it } from "vitest";
import { freightChequeBeneficiaries } from "./freightChequeBeneficiary";

describe("nominal do cheque do contrato", () => {
  it("permite escolher proprietário ou motorista diferentes, preservando seus IDs", () => {
    expect(freightChequeBeneficiaries({ id: "owner", name: "Empresa" }, { id: "driver", name: "Motorista" }))
      .toEqual([{ role: "motorista", id: "driver", name: "Motorista" }, { role: "proprietario", id: "owner", name: "Empresa" }]);
  });
  it("não pede escolha para o mesmo cadastro", () => {
    expect(freightChequeBeneficiaries({ id: "one", name: "Nome" }, { id: "one", name: "Nome" })).toHaveLength(1);
  });
  it("reconhece a mesma pessoa pelo CPF mesmo com máscaras distintas", () => {
    expect(freightChequeBeneficiaries({ id: "a", name: "Nome", document: "123.456.789-00" },
      { id: "b", name: "Nome antigo", document: "12345678900" })).toHaveLength(1);
  });
  it("homônimos com cadastros e documentos diferentes continuam selecionáveis", () => {
    expect(freightChequeBeneficiaries({ id: "a", name: "Nome", document: "111" },
      { id: "b", name: "Nome", document: "222" })).toHaveLength(2);
  });
  it("não pede escolha para snapshots iguais sem identificação", () => {
    expect(freightChequeBeneficiaries({ id: null, name: " Nome " }, { id: null, name: "nome" })).toHaveLength(1);
  });
  it("sem motorista utiliza somente o proprietário", () => {
    expect(freightChequeBeneficiaries({ id: "owner", name: "Empresa" }, { id: null, name: "" }))
      .toEqual([{ role: "proprietario", id: "owner", name: "Empresa" }]);
  });
  it("recupera o cadastro único quando o snapshot do motorista não tem ID", () => {
    expect(freightChequeBeneficiaries({ id: "owner", name: "Nome", document: "123" },
      { id: null, name: "Nome", document: "123" })[0].id).toBe("owner");
  });
});