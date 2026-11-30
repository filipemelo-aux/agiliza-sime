# Stock rules

- Stock balances are derived from `stock_movements` (weighted average cost in `src/lib/stock/stockBalance.ts`), never stored, so edits and deletions always recalculate. Expense items flagged `destinado_estoque` create entries via DB trigger; since items are deleted/reinserted on save and movements cascade, the stock never double-counts.
