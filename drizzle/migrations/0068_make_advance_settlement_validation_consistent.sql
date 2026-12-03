CREATE OR REPLACE FUNCTION public.validar_vale_quitado_acerto()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expense public.expenses;
BEGIN
  IF NEW.natureza = 'vale' AND NEW.origem_tipo = 'expense' THEN
    SELECT * INTO v_expense
    FROM public.expenses
    WHERE id = NEW.origem_id AND tenant_id = NEW.tenant_id;

    IF NOT FOUND OR v_expense.deleted_at IS NOT NULL THEN
      RAISE EXCEPTION 'Vale não encontrado para este acerto';
    END IF;

    IF v_expense.status IS DISTINCT FROM 'pago'
       AND NOT (v_expense.valor_total > 0 AND v_expense.valor_pago >= v_expense.valor_total - 0.005) THEN
      RAISE EXCEPTION 'Somente vales e adiantamentos totalmente quitados podem entrar no acerto';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validar_vale_quitado_acerto() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validar_vale_quitado_acerto() TO service_role;