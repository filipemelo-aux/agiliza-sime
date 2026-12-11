import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CrlvDialog } from "./CrlvDialog";

const fixture = vi.hoisted(() => ({ owners: [] as any[] }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => {
    const query: any = {
      select: () => query, eq: () => query,
      or: async () => ({ data: fixture.owners, error: null }),
      maybeSingle: async () => ({ data: table === "vehicles" ? { renavam: "12345678901", owner_id: "owner" } : null, error: null }),
    };
    return query;
  },
} }));

afterEach(cleanup);
describe("UF do proprietário no CRLV", () => {
  it.each(["MA", "TO", "GO", "SP"])("seleciona %s pelo proprietário, sem usar a UF anterior da placa", async (state) => {
    fixture.owners = [{ id: "owner", cnpj: "12345678000199", address_state: ` ${state.toLowerCase()} ` }];
    render(<CrlvDialog open onOpenChange={() => {}} vehicle={{ id: "vehicle", plate: "ABC1D23", uf: state === "MA" ? "TO" : "MA" }} />);
    await waitFor(() => expect(screen.getByRole("combobox", { name: "UF do proprietário" })).toHaveTextContent(state));
    expect(screen.getByRole("button", { name: /^Obter CRLV$/ })).toHaveProperty("disabled", !["MA", "TO"].includes(state));
  });
  it("usa vínculo legado somente quando único", async () => {
    fixture.owners = [{ id: "legacy-profile", user_id: "owner", cnpj: "12345678000199", address_state: "TO" }];
    render(<CrlvDialog open onOpenChange={() => {}} vehicle={{ id: "vehicle", plate: "ABC1D23", uf: "MA" }} />);
    await waitFor(() => expect(screen.getByRole("combobox", { name: "UF do proprietário" })).toHaveTextContent("TO"));
  });
  it("não inventa estado quando o proprietário não tem UF", async () => {
    fixture.owners = [{ id: "owner", cnpj: "12345678000199", address_state: null }];
    render(<CrlvDialog open onOpenChange={() => {}} vehicle={{ id: "vehicle", plate: "ABC1D23", uf: "MA" }} />);
    await screen.findByText("Informe a UF no cadastro do proprietário ou selecione o estado para continuar.");
    expect(screen.getByRole("combobox", { name: "UF do proprietário" })).toHaveTextContent("Selecionar");
  });
});