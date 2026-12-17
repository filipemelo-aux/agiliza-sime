/** Continue from the actual response size, including when the server cap is lower. */
export async function fetchCheckRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await fetchPage(rows.length, rows.length + 499);
    if (error) throw new Error(error.message);
    if (!data?.length) return rows;
    rows.push(...data);
  }
}

export function checkPayableDueDate(row: { data_vencimento: string | null; data_emissao: string | null }) {
  return row.data_vencimento || row.data_emissao || null;
}