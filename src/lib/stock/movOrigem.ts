// Texto "Origem / observação" de uma movimentação de estoque.
// Junta origem, fornecedor e observação sem repetir o que já foi dito:
// a observação automática "Entrada pela conta a pagar" não repete o prefixo
// "Conta a pagar", senão a linha cresce e quebra.

export interface MovOrigemPartes {
  expense_id?: string | null;
  fornecedor?: string | null;
  observacoes?: string | null;
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function movimentoOrigem(m: MovOrigemPartes): string {
  const parts: string[] = [];
  const add = (v?: string | null) => {
    const t = (v || "").trim();
    if (!t) return;
    const n = norm(t);
    if (parts.some((p) => norm(p) === n || n.includes(norm(p)))) return;
    parts.push(t);
  };
  add(m.expense_id ? "Conta a pagar" : null);
  add(m.fornecedor);
  add(m.observacoes);
  return parts.join(" — ") || "—";
}
