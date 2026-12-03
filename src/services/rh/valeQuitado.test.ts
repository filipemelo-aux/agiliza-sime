import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { valeQuitado } from "./acertoMotoristaService";
describe("vale só entra no acerto quitado", () => {
  it("vale pendente não entra", () => expect(valeQuitado({ status: "pendente", valor_total: 500, valor_pago: 0 })).toBe(false));
  it("vale parcialmente pago não entra", () => expect(valeQuitado({ status: "parcial", valor_total: 500, valor_pago: 200 })).toBe(false));
  it("vale pago entra", () => expect(valeQuitado({ status: "pago", valor_total: 500, valor_pago: 500 })).toBe(true));
});
