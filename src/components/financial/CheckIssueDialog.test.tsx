import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CheckIssueDialog, type CheckIssueData } from "./CheckIssueDialog";

const mocks = vi.hoisted(() => ({
  pdf: vi.fn(async () => new Uint8Array([1])),
  insert: vi.fn(),
  existing: null as any,
}));
vi.mock("@/lib/checkPdf", () => ({ buildCheckPdf: mocks.pdf, downloadPdfBytes: vi.fn() }));
vi.mock("./CheckPdfPreview", () => ({ CheckPdfPreview: () => null }));
vi.mock("@/lib/notice", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: any) => <select value={value} onChange={(e) => onValueChange(e.target.value)}>{children}</select>,
  SelectTrigger: () => null, SelectValue: () => null,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ value, children }: any) => <option value={value}>{children}</option>,
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => {
    const query: any = {
      select: () => query, eq: () => query, limit: () => query,
      order: () => table === "check_layouts" ? Promise.resolve({ data: [{ id: "layout", banco_nome: "Banco" }] }) : query,
      maybeSingle: async () => ({ data: mocks.existing }),
      single: async () => ({ data: { id: "check" }, error: null }),
      insert: (payload: any) => { if (table === "cheques") mocks.insert(payload); return query; },
      update: (payload: any) => { if (table === "cheques") mocks.insert(payload); return query; },
      delete: () => query,
    };
    return query;
  },
} }));

const data: CheckIssueData = {
  valor: 700, nominal: "Motorista", favorecidoId: "driver", freightContractId: "contract", vinculoTipo: "contrato_frete",
  beneficiaryOptions: [
    { role: "motorista", id: "driver", name: "Motorista" },
    { role: "proprietario", id: "owner", name: "Empresa Proprietária" },
  ],
};
beforeEach(() => {
  vi.clearAllMocks(); mocks.existing = null;
  vi.stubGlobal("URL", { createObjectURL: () => "blob:test", revokeObjectURL: vi.fn() });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("favorecido na emissão de cheque de frete", () => {
  it.each([
    ["proprietario", "owner", "Empresa Proprietária"], ["motorista", "driver", "Motorista"],
  ])("imprime e registra o nominal selecionado: %s", async (role, id, name) => {
    render(<CheckIssueDialog open onOpenChange={() => {}} data={data} />);
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: role } });
    await waitFor(() => expect(screen.getByRole("option", { name: "Banco" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Gerar e baixar PDF" }));
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ favorecido_id: id, favorecido_nome: name })));
    expect(mocks.pdf).toHaveBeenCalledWith(expect.objectContaining({ nominal: name, valor: 700 }));
  });
  it("não apresenta escolha quando motorista e proprietário são a mesma pessoa", async () => {
    render(<CheckIssueDialog open onOpenChange={() => {}} data={{ ...data, beneficiaryOptions: [data.beneficiaryOptions[0]] }} />);
    await screen.findByRole("option", { name: "Banco" });
    expect(screen.queryByText("Cheque nominal a")).not.toBeInTheDocument();
  });
  it("restaura o favorecido do cheque já registrado ao reabrir", async () => {
    mocks.existing = { id: "check", favorecido_id: "owner", favorecido_nome: "Empresa Proprietária" };
    render(<CheckIssueDialog open onOpenChange={() => {}} data={data} />);
    await waitFor(() => expect(screen.getAllByRole("combobox")[0]).toHaveValue("proprietario"));
  });
  it("não vincula um proprietário sem ID ao cadastro do motorista", async () => {
    render(<CheckIssueDialog open onOpenChange={() => {}} data={{ ...data,
      beneficiaryOptions: [data.beneficiaryOptions[0], { ...data.beneficiaryOptions[1], id: null }],
    }} />);
    fireEvent.change(screen.getAllByRole("combobox")[0], { target: { value: "proprietario" } });
    await screen.findByRole("option", { name: "Banco" });
    fireEvent.click(screen.getByRole("button", { name: "Gerar e baixar PDF" }));
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
      favorecido_id: null, favorecido_nome: "Empresa Proprietária",
    })));
  });
});