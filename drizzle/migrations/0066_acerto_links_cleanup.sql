CREATE OR REPLACE FUNCTION public.fn_cleanup_acerto_links_on_expense()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    DELETE FROM public.acerto_movimentos WHERE origem_tipo = 'expense' AND origem_id = NEW.id;
  ELSIF NEW.is_reembolso AND NEW.status = 'pago' AND OLD.status IS DISTINCT FROM 'pago'
        AND NEW.reembolso_folha_item_id IS NULL THEN
    DELETE FROM public.acerto_movimentos WHERE origem_tipo = 'expense' AND origem_id = NEW.id AND natureza = 'reembolso';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.fn_cleanup_acerto_links_on_expense() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS trg_cleanup_acerto_links_on_expense ON public.expenses;
CREATE TRIGGER trg_cleanup_acerto_links_on_expense AFTER UPDATE OF deleted_at, status ON public.expenses
FOR EACH ROW EXECUTE FUNCTION public.fn_cleanup_acerto_links_on_expense();
DELETE FROM public.acerto_movimentos m USING public.expenses e
WHERE m.origem_tipo = 'expense' AND m.origem_id = e.id AND e.deleted_at IS NOT NULL;