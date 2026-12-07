import { describe, it, expect } from "vitest";
import { buildOfx } from "./ofxExport";
import { parseOfx } from "./ofxParser";

describe("buildOfx", () => {
  it("saídas negativas, entradas positivas, período da competência", () => {
    const ofx = buildOfx({ bankName: "Sicoob", account: "123", from: "2026-11-01", to: "2026-11-30", transactions: [
      { externalId: "b", data: "2026-11-10", descricao: "PIX A & B", valor: 50, tipo: "saida" },
      { externalId: "a", data: "2026-11-02", descricao: "Recebido", valor: 100, tipo: "entrada" },
    ] });
    expect(ofx).toContain("<TRNAMT>-50.00");
    expect(ofx).toContain("<TRNAMT>100.00");
    expect(ofx).toContain("<DTSTART>20261101<DTEND>20261130");
    expect(ofx.indexOf("<FITID>a")).toBeLessThan(ofx.indexOf("<FITID>b"));
    expect(ofx).toContain("PIX A &amp; B");
  });
});
