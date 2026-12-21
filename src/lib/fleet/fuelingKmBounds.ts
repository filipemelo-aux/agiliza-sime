export interface FuelingKmEntry {
  km_atual: number | string | null;
  data_abastecimento: string;
}

/**
 * Leituras que limitam o KM de um abastecimento: a última de uma data anterior
 * e a primeira de uma data posterior. Abastecimentos do mesmo dia não têm ordem
 * conhecida entre si, então não limitam um ao outro (evita bloqueio cruzado).
 */
export function fuelingKmBounds<T extends FuelingKmEntry>(entries: T[], date: string) {
  const day = date.slice(0, 10);
  const valid = entries
    .filter((e) => e.km_atual != null)
    .sort((a, b) => a.data_abastecimento.localeCompare(b.data_abastecimento));
  const before = valid.filter((e) => e.data_abastecimento.slice(0, 10) < day);
  const after = valid.filter((e) => e.data_abastecimento.slice(0, 10) > day);
  const prev = before.length
    ? before.reduce((m, e) => (e.data_abastecimento.slice(0, 10) === before[before.length - 1].data_abastecimento.slice(0, 10) && Number(e.km_atual) > Number(m.km_atual) ? e : m), before[before.length - 1])
    : null;
  const next = after.length
    ? after.reduce((m, e) => (e.data_abastecimento.slice(0, 10) === after[0].data_abastecimento.slice(0, 10) && Number(e.km_atual) < Number(m.km_atual) ? e : m), after[0])
    : null;
  return { prev, next };
}
