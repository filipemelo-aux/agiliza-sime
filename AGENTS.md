# Project architecture rules

<!-- LOVABLE:BEGIN -->
- Driver taxes use a calculated picker and persist only selected sources on add, reusing the ledger callback to avoid a separate launch step.
<!-- LOVABLE:END -->

- Reports use HTML windows and foreign-object capture with isolated batch pages; `pdfImages.ts` decodes and paints images directly to avoid SVG image races. DACTE uses `dactePdf.ts` vectors; cheques use stored `checkPdf.ts` layouts, preserving geometry.
- Long fiscal entry forms are composed from collapsible section blocks and tinted sub-groups, with fields placed inside the block that owns the data, so density stays high while collapsed sections keep their state.
- ANTT minimum-freight coefficients live as versioned constants in one module, and road distance comes from a backend function, so a new ANTT resolution only adds a table version.
- CT-e authorization is initiated only from the list toolbar and uses the Focus NFe backend connector; fiscal forms only save drafts.
- CT-e talões share DACTE and must open Other payer fields with inline person creation; service actors use CteActorSection.
- DAMDFE uses only `damdfePdf.ts` vectors (A4 landscape, approved geometry), never HTML/canvas or Focus PDF, for identical prints.
- SEFAZ operations on a CT-e (transmit, status, DACTE PDF, XML, CC-e, cancel) are grouped in one dialog opened by the toolbar SEFAZ button; the focus-nfe function exposes them per saved CT-e id keeping the environment consistent.
- CT-e CFOP is derived centrally from route states, issuer state (start outside it forces 5932/6932) and service type.
- Fiscal glyphs (SEFAZ, MDF-e) are CDN SVGs exposed only via `src/components/icons` wrappers.
- Operational tables use tenant_id and RESTRICTIVE tenant_isolation. Server has_role permits admin/moderator/operador operations, not admin equivalence; numbering and certificate reads scope tenant, and loading effects depend on resolved access.
- App branding uses useTenant; login stays neutral. SuperAdmin has_role('admin') applies only in tenant-scoped support mode.
- Page-level search, period, ordering, and filter controls live in the collapsed-by-default `SearchFilterCard` titled “Filtrar”; its first row keeps the period at the left edge and the company filter (“Todas as Empresas”) at the right edge; `GlobalToolbar` is reserved for operational icon actions and non-interactive selection context.
- Received NF-es are cached in `nfes_recebidas` (incremental Focus `versao` sync, actor derived from XML) and reused by expense/CT-e dialogs via an `initialXml` prop, so SEFAZ is queried once per note.
- Focus NFe tokens are stored per fiscal establishment in service-role-only `establishment_secrets` (falling back to tenant_secrets/env), managed only from SuperAdmin; tenant users can only upload/replace the A1 certificate, which `certificate-manager` validates (node-forge) and pushes to Focus via `_shared/focusCertificate.ts` with the account master token, so emission credentials never reach tenant UIs.
- Every A1 certificate upload (tenant settings, SuperAdmin company, SuperAdmin branch) goes through `registerCertificate` in `supabase/functions/_shared/focusCertificate.ts`, so validation, storage in fiscal_certificates, establishment links and Focus sync never diverge between entry points.
- Plate inputs mask by position in `maskPlateInput`: 3 letters, digit, letter-or-digit, 2 digits — so both Mercosul (ABC1D23) and old-format (ABC1234) plates can be typed; validation (`validatePlate`) accepts both.
- Each vehicle is an independent tenant-unique plate with a unit category and owner; operational assignments own drivers and implement composition, projecting legacy fields transactionally to preserve existing fiscal and operational consumers. Each vehicle keeps one assignment updated in place (no history/unassign); assignments block category changes and deactivation, and plate edits refresh projections without touching fiscal snapshots.
- DialogContent owns default padding and vertical scrolling directly, without a nested scrolling wrapper; dialogs with their own body scroller override it with overflow-hidden so each window has only one primary scroll area.
- Print headers (except DACTE/DAMDFE/cheques) use `buildPrintHeaderHtml` with the document's establishment (contracts use the invoice layout); brand footers share `printBrand.ts`.
- Freight contracts use fixed wrapping tables, matching A4 margins and an unbreakable signature/brand closing block with compact print spacing to prevent orphaned logos; `fiscalProtocol.ts` extracts protocol numbers to prevent overflow.
- MDF-e printing resolves missing driver snapshots through `mdfeDrivers.ts` and profile IDs, so old manifests gain CPFs without altering authorized data.
- Financial reads wait for auth, paginate with fetchAllRows and surface errors; edits reuse payment-state triggers. Receivables grid uses receivableBalance.ts for cent-rounded remaining principal and visible-row totals, separate from original values.
- Expense composition uses expenseComposition.ts totals; combined parts/service keeps separate payable IDs and aggregates only maintenance cost (no double count).
- Accounting uses `contabilidadeExport.ts` for due-month debt and payment-month history; payables and bank reports share `payableReportState.ts` for signed principal (cash minus interest plus discount), oldest-first unlinked installment allocation and disjoint due filters; summaries total visible balances. DRE uses `dreCompetence.ts` for competence dates and card purchase deduplication, paginated authenticated reads and settlement adjustments without repeating principal.

- Employee reimbursements retain supplier and cost category on the original expense; payroll snapshots reserve their remaining balances, salary payables exclude reimbursements, and the authenticated payroll-item RPC atomically settles originals with one cash movement per employee to avoid double expense/payment.
- RH is split by audience (Motoristas / Administrativo-Operacional) over one is_colaborador_rh population filtered by profile category; per-person movements reuse the shared commission/discount tabs scoped to one collaborator, so payroll generation stays single-sourced.
- Driver commission entry opens the shared commission tab directly with an add-to-ledger callback; all reloads retain the supplied quinzena and date-only displays use formatDateBR to prevent UTC day shifts.
- RH Motoristas grid is single-select; unlinking from RH (is_colaborador_rh) lives only in Cadastros → Pessoas (Desligar), keeping RH focused on acertos.
- RH Motoristas: the closed-quinzena selector on the grid is the only period source; the movements dialog is an entry/exit ledger (credits: commissions, reimbursements; debits: vales, discounts) reusing existing tables, so payroll inputs stay single-sourced. "Gerar acerto" snapshots the driver into a one-item em_aberto folha (lock = non-cancelled folha item for that quinzena) and "Editar acerto" removes that item (reopening if confirmed), so the payroll flow is reused unchanged.
- Expense competence defaults to the invoice date and follows invoice-date edits while equal to it (DB trigger); explicit competences (financing installments, FGTS, salary) are preserved.
- Payroll printing awaits direct PDF generation and download dispatch under ProcessingOverlay, including driver closure previews, so processing remains visible for the whole operation without opening a print window.
- Payroll summaries total monthly stored snapshots regardless of selection; exports fetch profile payment details only for unpaid, non-cancelled items.
- DataGrid column footers render in the same table tracks as body cells for exact total alignment, preserving legacy full-width footers otherwise.
- Driver portal: CPF login via synthetic email; drivers lack tenant roles and use the service-role `driver-portal` function; unapproved `portal_status` blocks payment. Portal logos use global tenant branding via `branding`/`context`, not `useTenant` or CNPJ-specific assets; clear branding on CPF changes to avoid stale company logos.
- CPF is canonical in `profiles.cnpj`; `driver_documents.cpf` is a trigger mirror, so read CPF from profiles.
- Plate dropdowns use `VehicleSelectGroups` (queries include unit_category/vehicle_type) so all pickers group alike.
- Admin routes nest in persistent `AdminShell` (AdminLayout passthrough) so the sidebar never remounts.
- Accounting package bank statement is a fresh Open Finance query (open-finance-sync with ignoreDedup) for the competence, saved as OFX via `ofxExport.ts`, never merged from reconciliation imports.
