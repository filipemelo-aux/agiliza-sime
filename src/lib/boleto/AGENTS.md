# Boleto rules

- Boleto remittances (CNAB 240) are built by `src/lib/boleto/cnab240Sicoob.ts` from per-tenant/establishment `cobranca_configs`; nosso número and NSA are reserved only via the locking `reservar_remessa_cnab` RPC (re-sent installments reuse their number) after client-side validation, so numbers never repeat or skip. Tests reproduce the legacy Sicoob and Santander remittances byte-for-byte; Santander 400 uses `SantanderDDMM.rem`, a 20-digit transmission code and the 12-digit nosso número plus DV on the boleto.

- Boleto PDFs (barcode/linha digitável) are drawn as jsPDF vectors by `boletoPdf.ts` from stored `boleto_titulos`; invoice download and e-mail attach them only when a nosso número exists, so no number is reserved at print time.

- Each `cobranca_configs` row belongs to a `contas_bancarias` row and carries a `layout` (see `layouts.ts`); remittance/PDF dispatch by layout (Sicoob 240 → `cnab240Sicoob.ts`, Santander 400 → `cnab400Santander.ts`), and the RPC computes the nosso-número DV per layout, so adding a bank only adds a module.
- Tenant admins manage bank accounts and billing parameters; the SuperAdmin (via `superadmin-tenants` billing actions) releases layouts per tenant (`tenants.layouts_boleto`) and is the only one who can change sequence counters (DB trigger), so a wrong layout or number never reaches the bank.
- Boleto beneficiary name/CNPJ are derived on save from the bank account's selected establishment (never typed), so remittances always match the account's Matriz/Filial.
