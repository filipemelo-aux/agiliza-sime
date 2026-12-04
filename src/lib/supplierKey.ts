/**
 * Chave para comparar fornecedores no pagamento agrupado.
 * Usa o nome normalizado (sem acentos/caixa/espaços extras) quando existe,
 * porque contas geradas automaticamente (ex.: abastecimentos) gravam só o nome,
 * sem o vínculo do cadastro. Sem nome, usa o id do cadastro.
 */
export function supplierKey(e?: { favorecido_id?: string | null; favorecido_nome?: string | null } | null): string {
  if (!e) return "";
  const nome = (e.favorecido_nome || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ").trim().toLowerCase();
  return nome || e.favorecido_id || "";
}
