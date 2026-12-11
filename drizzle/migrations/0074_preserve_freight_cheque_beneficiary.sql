CREATE OR REPLACE FUNCTION public.fn_sync_cheque_favorecido_from_expense()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(NEW.favorecido_nome,'') IS DISTINCT FROM coalesce(OLD.favorecido_nome,'')
     OR NEW.favorecido_id IS DISTINCT FROM OLD.favorecido_id THEN
    UPDATE public.cheques
       SET favorecido_nome = coalesce(NEW.favorecido_nome, favorecido_nome),
           favorecido_id = NEW.favorecido_id, updated_at = now()
     WHERE expense_id = NEW.id AND freight_contract_id IS NULL AND vinculo_tipo IS DISTINCT FROM 'contrato_frete';
    UPDATE public.cheques c
       SET favorecido_nome = coalesce(NEW.favorecido_nome, c.favorecido_nome),
           favorecido_id = NEW.favorecido_id, updated_at = now()
      FROM public.cheque_expense_links l
     WHERE l.cheque_id = c.id AND l.expense_id = NEW.id
       AND c.freight_contract_id IS NULL AND c.vinculo_tipo IS DISTINCT FROM 'contrato_frete';
  END IF;
  RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.fn_sync_cheque_favorecido_from_contract()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.contratado_nome IS DISTINCT FROM OLD.contratado_nome OR NEW.contratado_id IS DISTINCT FROM OLD.contratado_id THEN
    UPDATE public.cheques
       SET favorecido_nome = coalesce(NEW.contratado_nome, favorecido_nome),
           favorecido_id = NEW.contratado_id, updated_at = now()
     WHERE freight_contract_id = NEW.id
       AND ((OLD.contratado_id IS NOT NULL AND favorecido_id = OLD.contratado_id)
         OR (favorecido_id IS NULL AND favorecido_nome = OLD.contratado_nome));
  END IF;
  IF NEW.motorista_nome IS DISTINCT FROM OLD.motorista_nome OR NEW.motorista_id IS DISTINCT FROM OLD.motorista_id THEN
    UPDATE public.cheques
       SET favorecido_nome = coalesce(NEW.motorista_nome, favorecido_nome),
           favorecido_id = NEW.motorista_id, updated_at = now()
     WHERE freight_contract_id = NEW.id
       AND ((OLD.motorista_id IS NOT NULL AND favorecido_id = OLD.motorista_id)
         OR (favorecido_id IS NULL AND favorecido_nome = OLD.motorista_nome));
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.fn_sync_cheque_favorecido_from_expense() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_sync_cheque_favorecido_from_contract() FROM PUBLIC, anon, authenticated;