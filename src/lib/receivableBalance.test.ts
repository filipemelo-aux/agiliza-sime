import { describe, expect, it } from "vitest";
import { receivableBalance, totalReceivableBalance, receivableSelection } from "./receivableBalance";

describe("receivables grid remaining balance", () => {
  it("preserves the full original amount without receipts", () => {
    expect(receivableBalance({ valor_total: 10500 })).toBe(10500);
  });
  it("subtracts partial receipts without changing the original amount", () => {
    const invoice = { valor_total: 10500, valor_recebido_total: 8000 };
    expect(receivableBalance(invoice)).toBe(2500);
    expect(invoice.valor_total).toBe(10500);
  });
  it("shows zero for fully received invoices", () => {
    expect(receivableBalance({ valor_total: 12382.5, valor_recebido_total: 12382.5 })).toBe(0);
  });
  it("totals only the remaining balances of the supplied visible rows", () => {
    expect(totalReceivableBalance([
      { valor_total: 10500, valor_recebido_total: 8000 },
      { valor_total: 12382.5, valor_recebido_total: 12382.5 },
      { valor_total: 200 },
    ])).toBe(2700);
  });
});

describe("invoice selection", () => {
  it("sums received invoices by their original value", () => {
    expect(receivableSelection([
      { valor_total: 100.1, status: "paga" },
      { valor_total: 200.2, status: "paga" },
    ])).toEqual({ total: 300.3, mixed: false });
  });
  it("sums received and unpaid invoices and blocks mixed selections", () => {
    expect(receivableSelection([
      { valor_total: 130, status: "paga" },
      { valor_total: 200, status: "faturada" },
    ])).toEqual({ total: 330, mixed: true });
  });
  it("preserves the original total for partially received invoices without blocking unpaid selections", () => {
    const partial = { valor_total: 300, valor_recebido_total: 100, status: "faturada" };
    expect(receivableSelection([partial, { valor_total: 200, status: "faturada" }]))
      .toEqual({ total: 500, mixed: false });
  });
  it("leaves an empty selection unblocked and with zero total", () => {
    expect(receivableSelection([])).toEqual({ total: 0, mixed: false });
  });
});