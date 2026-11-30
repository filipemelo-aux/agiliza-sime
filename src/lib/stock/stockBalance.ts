export type StockMovementType = "entrada" | "saida" | "ajuste";

export interface StockMovementLite {
  stock_item_id: string;
  tipo: StockMovementType;
  /** entrada/saída: sempre positiva; ajuste: positiva soma, negativa subtrai */
  quantidade: number;
  valor_unitario: number;
  data: string;
  created_at: string;
}

export interface StockBalance {
  saldo: number;
  custoMedio: number;
  valorEstoque: number;
}

const r4 = (n: number) => Math.round(n * 10000) / 10000;

/** Variação de quantidade de uma movimentação no saldo. */
export function signedQty(m: Pick<StockMovementLite, "tipo" | "quantidade">): number {
  const q = Number(m.quantidade) || 0;
  if (m.tipo === "saida") return -Math.abs(q);
  if (m.tipo === "entrada") return Math.abs(q);
  return q;
}

/**
 * Saldo e custo médio ponderado por item: entradas (e ajustes positivos) recalculam o custo médio
 * pelo seu custo unitário; saídas e ajustes negativos baixam ao custo médio vigente.
 */
export function computeStockBalances(movs: StockMovementLite[]): Map<string, StockBalance> {
  const sorted = [...movs].sort((a, b) => a.data.localeCompare(b.data) || a.created_at.localeCompare(b.created_at));
  const out = new Map<string, StockBalance>();
  for (const m of sorted) {
    const cur = out.get(m.stock_item_id) || { saldo: 0, custoMedio: 0, valorEstoque: 0 };
    const q = signedQty(m);
    if (q > 0) {
      const novoSaldo = cur.saldo + q;
      const base = Math.max(cur.saldo, 0) * cur.custoMedio;
      const custo = novoSaldo > 0 ? (base + q * (Number(m.valor_unitario) || cur.custoMedio)) / Math.max(novoSaldo, q) : cur.custoMedio;
      cur.saldo = novoSaldo; cur.custoMedio = r4(custo);
    } else {
      cur.saldo = cur.saldo + q;
    }
    cur.saldo = r4(cur.saldo);
    cur.valorEstoque = Math.round(Math.max(cur.saldo, 0) * cur.custoMedio * 100) / 100;
    out.set(m.stock_item_id, cur);
  }
  return out;
}

/** Valida uma saída: quantidade positiva e não maior que o saldo disponível. */
export function validateStockExit(quantidade: number, saldo: number): string | null {
  if (!(quantidade > 0)) return "Informe a quantidade";
  if (quantidade > saldo + 1e-9) return `Quantidade maior que o saldo disponível (${saldo.toLocaleString("pt-BR")})`;
  return null;
}
