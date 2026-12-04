// Layouts de remessa de boleto conhecidos pelo sistema. O SuperAdmin libera quais cada empresa pode usar.
export type LayoutBoleto = "sicoob_240" | "santander_400" | "santander_240";

export const LAYOUTS_BOLETO: { id: LayoutBoleto; banco: string; label: string; disponivel: boolean }[] = [
  { id: "sicoob_240", banco: "756", label: "Sicoob — CNAB 240", disponivel: true },
  { id: "santander_400", banco: "033", label: "Santander — CNAB 400", disponivel: true },
  { id: "santander_240", banco: "033", label: "Santander — CNAB 240 (em desenvolvimento)", disponivel: false },
];

export const layoutLabel = (id?: string | null) => LAYOUTS_BOLETO.find((l) => l.id === id)?.label ?? id ?? "—";
export const bancoDoLayout = (id?: string | null) => LAYOUTS_BOLETO.find((l) => l.id === id)?.banco ?? "";
