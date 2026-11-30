import { describe, it, expect } from "vitest";
import { matchCatalogItem, stockKey } from "./catalogMatch";

const cat = [
  { id: "1", descricao: "Filtro de óleo", codigo: "PSL55", apelidos: [] },
  { id: "2", descricao: "Jogo de pastilhas", codigo: null, apelidos: ["JG PASTILHA FREIO"] },
];

describe("identificação de peças", () => {
  it("ignora acentos e pontuação", () => {
    expect(stockKey("Filtro de óleo")).toBe(stockKey("FILTRO-DE OLEO."));
    expect(matchCatalogItem("filtro de oleo", null, cat)?.id).toBe("1");
  });
  it("código de referência tem prioridade sobre o nome", () => {
    expect(matchCatalogItem("Filtro lubrificante motor", "psl55", cat)?.id).toBe("1");
  });
  it("reconhece nome alternativo", () => {
    expect(matchCatalogItem("Jg pastilha freio", null, cat)?.id).toBe("2");
  });
  it("sem correspondência retorna null", () => {
    expect(matchCatalogItem("Correia dentada", "X1", cat)).toBeNull();
  });
});
