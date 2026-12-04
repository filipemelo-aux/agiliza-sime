import type { SortState } from "@/hooks/useSortableTable";

export type PrevisaoSortKey = "cliente" | "data" | "valor" | "origem" | "documento" | "status";

/**
 * Ordem inicial da tela de Previsões a Receber: a previsão mais recente primeiro.
 * O cabeçalho da coluna continua clicável para inverter a ordem.
 */
export const DEFAULT_PREVISAO_SORT: SortState<PrevisaoSortKey> = { key: "data", direction: "desc" };

/** Ordena previsões pela data prevista, da mais recente para a mais antiga. */
export function ordenarPrevisoesRecentePrimeiro<T extends { data_prevista?: string | null }>(
  rows: T[],
): T[] {
  return [...rows].sort((a, b) => {
    const av = a.data_prevista || "";
    const bv = b.data_prevista || "";
    if (av === bv) return 0;
    return av < bv ? 1 : -1;
  });
}
