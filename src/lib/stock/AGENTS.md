# Stock rules

- Stock balances are derived from `stock_movements` (weighted average cost in `src/lib/stock/stockBalance.ts`), never stored, so edits and deletions always recalculate. Expense items flagged `destinado_estoque` create entries via DB trigger; since items are deleted/reinserted on save and movements cascade, the stock never double-counts.
- `stock_items` is also the Cadastros → Peças e Produtos catalog. Matching (code → name key → aliases, accents/punctuation ignored) lives in `catalogMatch.ts` and mirrors `fn_stock_match_item`/`fn_stock_chave` in the DB; keep both in sync. Names linked in payables are learned as aliases by the trigger.
- Internal catalog codes are owned by the DB trigger on every insert and category change; supplied invoice codes never override them, and same-category edits preserve the existing valid internal code. Invoice codes remain in expense items, so fiscal source data stays intact.
