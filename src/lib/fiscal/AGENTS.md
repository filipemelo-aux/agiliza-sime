# Fiscal rules

- MDF-e vale-pedágio has an origin (company TAG → emitente pays; shipper → contratante pays with its CPF/CNPJ); `src/lib/fiscal/valePedagio.ts` validates on save and focus-nfe re-validates and sends `vales_pedagio`, so incomplete vouchers never reach SEFAZ.
