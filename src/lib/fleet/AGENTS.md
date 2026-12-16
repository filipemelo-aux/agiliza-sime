# Fleet rules

- Fleet payment status follows the linked original expense or its active expense_group_items parent; database triggers handle settlement, reversal and group removal without duplicating original payments. Document payment must reject soft-deleted originals to avoid paying a grouped debt twice.

- Historical exercises use a shared numeric bucket for manual entry and aggregation; retain imported source years and debt keys for audit and deduplication, displaying their bucket label instead of rewriting consultation data.

- Document/fine status (vencido, a vencer em 30 dias, em dia) comes from the due date in `fleetDocumentStatus.ts`, not the stored status alone, so stale records still show as overdue.
- Detran debts use dedicated endpoints in `normalize.ts` and `[detran:<key>]` updates; MA includes SEFAZ debts in the Detran response, while TO sources run independently in parallel. `resultado.ts` preserves partial results and records failures in history; complete MA/TO responses mark previously imported absent debts as paid, while failed/partial responses preserve them and never make a vehicle clean. No automatic retries. GO retains IPVA-only absence settlement.
- Detran owner documents resolve canonical profile IDs first and legacy auth IDs only when unique, both in the dialog and server; the stored owner's document takes precedence to avoid querying another establishment.
- The selected-vehicles report (`fleetRelacaoPdf.ts`) prints A4 landscape with single-line ellipsis cells and fixed row-height pagination, so long identifiers never split vehicle rows. Plate/year/UF/RENAVAM/document status and money tracks stay fixed; only model/chassis/vehicle status share freed width. FIPE and subsequent body columns use 7pt; money symbols stay in headers. Every column title uses one identical style (monospace, bold, uppercase, smallest size) so text and money headers never differ.
- Vehicle KM suggestions use `getVehicleKmAtDate` (fueling nearest the expense issue date) when a date exists, else `getVehicleLatestKm` (latest fueling, maintenance fallback), because fueling is always recorded; maintenance only rejects KM lower than the last recorded one.
- FIPE lookups choose the Parallelum table through `fipeTipoPorVeiculo`: utilitario/passeio use carros, while trucks and implements keep caminhoes/manual entry, because light-vehicle brands such as Honda are absent from the truck table.
- CRLV uses state-specific InfoSimples MA/TO/PA services (PA only for CNPJ owners); any plate may store a manually attached PDF in the same per-vehicle slot, in an authenticated manual function, with canonical owner documents and strict receipt-host validation; the browser downloads a preloaded PDF Blob so the final download never creates a new paid consultation.
- CRLV state selection comes from the canonical owner's address (unique legacy owner fallback), never a previous debt consultation; all Brazilian states are selectable, but unsupported CRLV services are explicitly blocked.

- Detran presentation uses detranTexto on copies of saved/live responses and print text, repairing misdecoded UTF-8 without rewriting source records or URLs.
