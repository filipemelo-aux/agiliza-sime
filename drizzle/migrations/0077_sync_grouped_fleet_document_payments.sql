CREATE OR REPLACE FUNCTION public.fn_refresh_fleet_expense_status(_original uuid, _tenant uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
DECLARE _paid boolean;
BEGIN
 SELECT e.status = 'pago' INTO _paid
 FROM public.expenses original
 JOIN public.expenses e ON e.id = COALESCE((
   SELECT g.grupo_expense_id FROM public.expense_group_items g
   JOIN public.expenses grouped ON grouped.id=g.grupo_expense_id AND grouped.tenant_id=_tenant AND grouped.deleted_at IS NULL
   WHERE g.original_expense_id=_original AND g.tenant_id=_tenant
   ORDER BY g.created_at DESC,g.id DESC LIMIT 1
 ), original.id) AND e.tenant_id=_tenant
 WHERE original.id=_original AND original.tenant_id=_tenant;
 IF NOT FOUND THEN RETURN; END IF;
 UPDATE public.veiculo_documentos SET status_pagamento=CASE WHEN _paid THEN 'Pago'::public.status_pagamento_documento
 WHEN data_vencimento < (now() AT TIME ZONE 'America/Sao_Paulo')::date THEN 'Vencido'::public.status_pagamento_documento ELSE 'A Vencer'::public.status_pagamento_documento END, updated_at=now()
 WHERE expense_id=_original AND tenant_id=_tenant AND status_pagamento IS DISTINCT FROM (CASE WHEN _paid THEN 'Pago'::public.status_pagamento_documento WHEN data_vencimento < (now() AT TIME ZONE 'America/Sao_Paulo')::date THEN 'Vencido'::public.status_pagamento_documento ELSE 'A Vencer'::public.status_pagamento_documento END);
 UPDATE public.veiculo_alienacao_parcelas SET status_pagamento=CASE WHEN _paid THEN 'Pago'::public.status_parcela_alienacao WHEN data_vencimento < (now() AT TIME ZONE 'America/Sao_Paulo')::date THEN 'Atrasado'::public.status_parcela_alienacao ELSE 'Pendente'::public.status_parcela_alienacao END, updated_at=now()
 WHERE expense_id=_original AND tenant_id=_tenant AND status_pagamento IS DISTINCT FROM (CASE WHEN _paid THEN 'Pago'::public.status_parcela_alienacao WHEN data_vencimento < (now() AT TIME ZONE 'America/Sao_Paulo')::date THEN 'Atrasado'::public.status_parcela_alienacao ELSE 'Pendente'::public.status_parcela_alienacao END);
END $$;
REVOKE ALL ON FUNCTION public.fn_refresh_fleet_expense_status(uuid,uuid) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.fn_sync_veiculo_documento_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
DECLARE r record;
BEGIN
 PERFORM public.fn_refresh_fleet_expense_status(NEW.id,NEW.tenant_id);
 FOR r IN SELECT DISTINCT original_expense_id FROM public.expense_group_items WHERE grupo_expense_id=NEW.id AND tenant_id=NEW.tenant_id LOOP
 PERFORM public.fn_refresh_fleet_expense_status(r.original_expense_id,NEW.tenant_id);
 END LOOP;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER trg_sync_veiculo_documento_status AFTER UPDATE OF status,valor_pago,deleted_at ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.fn_sync_veiculo_documento_status();
CREATE OR REPLACE FUNCTION public.fn_sync_fleet_group_link()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
 IF TG_OP <> 'INSERT' THEN PERFORM public.fn_refresh_fleet_expense_status(OLD.original_expense_id,OLD.tenant_id); END IF;
 IF TG_OP <> 'DELETE' THEN PERFORM public.fn_refresh_fleet_expense_status(NEW.original_expense_id,NEW.tenant_id); END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.fn_sync_fleet_group_link() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER trg_sync_fleet_group_link AFTER INSERT OR UPDATE OR DELETE ON public.expense_group_items FOR EACH ROW EXECUTE FUNCTION public.fn_sync_fleet_group_link();
DO $$ DECLARE r record; BEGIN FOR r IN SELECT DISTINCT original_expense_id,tenant_id FROM public.expense_group_items LOOP PERFORM public.fn_refresh_fleet_expense_status(r.original_expense_id,r.tenant_id); END LOOP; END $$;