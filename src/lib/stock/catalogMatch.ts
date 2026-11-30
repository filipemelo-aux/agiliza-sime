/** Peça do cadastro "Peças e Produtos" usada na identificação automática. */
export interface CatalogItem { id: string; descricao: string; codigo: string | null; apelidos: string[] | null; unidade?: string }

/** Mesma regra de `fn_stock_chave` no banco: sem acentos, sem pontuação, maiúsculas. */
export function stockKey(desc: string | null | undefined): string {
  return (desc || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, " ").replace(/\s+/g, " ").trim().toUpperCase();
}

/**
 * Encontra a peça do cadastro correspondente a um item: primeiro pelo código de referência,
 * depois pelo nome e nomes alternativos (ignorando acentos e pontuação). Mesma ordem do banco.
 */
export function matchCatalogItem(desc: string, codigo: string | null | undefined, catalog: CatalogItem[]): CatalogItem | null {
  const cod = (codigo || "").trim().toUpperCase();
  if (cod) {
    const byCode = catalog.find((c) => (c.codigo || "").trim().toUpperCase() === cod);
    if (byCode) return byCode;
  }
  const k = stockKey(desc);
  if (!k) return null;
  return catalog.find((c) => stockKey(c.descricao) === k)
    || catalog.find((c) => (c.apelidos || []).some((a) => stockKey(a) === k))
    || null;
}
