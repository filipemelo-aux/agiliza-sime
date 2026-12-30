CREATE OR REPLACE FUNCTION public.fn_conta_grupo_frota(_conta uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH RECURSIVE cadeia AS (
    SELECT id, codigo, conta_pai_id, 1 AS n FROM public.chart_of_accounts WHERE id = _conta
    UNION ALL
    SELECT p.id, p.codigo, p.conta_pai_id, c.n + 1
    FROM public.chart_of_accounts p JOIN cadeia c ON p.id = c.conta_pai_id WHERE c.n < 20
  )
  SELECT CASE codigo WHEN '2.1.0' THEN 'pesada' ELSE 'utilitarios' END
  FROM cadeia WHERE codigo IN ('2.1.0', '2.1.6') ORDER BY n LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.fn_conta_grupo_frota(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.fn_validar_conta_placa(_conta uuid, _veiculo uuid)
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _grupo text; _placa text; _leve boolean;
BEGIN
  IF _conta IS NULL OR _veiculo IS NULL THEN RETURN; END IF;
  _grupo := public.fn_conta_grupo_frota(_conta);
  IF _grupo IS NULL THEN RETURN; END IF;
  SELECT plate, COALESCE(unit_category::text, vehicle_type::text) IN ('utilitario', 'passeio')
    INTO _placa, _leve FROM public.vehicles WHERE id = _veiculo;
  IF NOT FOUND THEN RETURN; END IF;
  IF COALESCE(_leve, false) AND _grupo = 'pesada' THEN
    RAISE EXCEPTION 'A placa % é de utilitário e não pode usar conta de Frota Pesada. Escolha uma conta de Frota Utilitários.', _placa USING ERRCODE = 'check_violation';
  ELSIF NOT COALESCE(_leve, false) AND _grupo = 'utilitarios' THEN
    RAISE EXCEPTION 'A placa % é da frota pesada e não pode usar conta de Frota Utilitários. Escolha uma conta de Frota Pesada.', _placa USING ERRCODE = 'check_violation';
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.fn_validar_conta_placa(uuid, uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_fn_validar_conta_placa_despesa()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  -- O motorista não escolhe a conta: o reembolso é conferido na edição ou aprovação do escritório.
  IF TG_OP = 'INSERT' AND NEW.portal_status = 'em_analise' THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT'
     OR NEW.plano_contas_id IS DISTINCT FROM OLD.plano_contas_id
     OR NEW.veiculo_id IS DISTINCT FROM OLD.veiculo_id
     OR (NEW.portal_status = 'aprovado' AND OLD.portal_status IS DISTINCT FROM NEW.portal_status) THEN
    PERFORM public.fn_validar_conta_placa(NEW.plano_contas_id, NEW.veiculo_id);
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.trg_fn_validar_conta_placa_despesa() FROM public, anon, authenticated;

CREATE TRIGGER trg_validar_conta_placa_despesa
  BEFORE INSERT OR UPDATE OF plano_contas_id, veiculo_id, portal_status ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_validar_conta_placa_despesa();

CREATE OR REPLACE FUNCTION public.trg_fn_validar_conta_placa_rateio()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.expense_id IS NOT NULL THEN
    PERFORM public.fn_validar_conta_placa((SELECT plano_contas_id FROM public.expenses WHERE id = NEW.expense_id), NEW.veiculo_id);
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.trg_fn_validar_conta_placa_rateio() FROM public, anon, authenticated;

CREATE TRIGGER trg_validar_conta_placa_rateio
  BEFORE INSERT OR UPDATE OF veiculo_id, expense_id ON public.despesa_rateio_veiculos
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_validar_conta_placa_rateio();

CREATE OR REPLACE FUNCTION public.fn_veiculo_documento_plano(_tenant uuid, _tipo text, _vehicle uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT c.id FROM public.chart_of_accounts c
  WHERE c.tenant_id = _tenant AND c.ativo AND c.codigo = (
    CASE
      WHEN (SELECT unit_category FROM public.vehicles WHERE id = _vehicle) IN ('utilitario','passeio')
        THEN CASE WHEN _tipo = 'Multa' THEN '2.1.6.12' ELSE '2.1.6.03' END
      WHEN _tipo = 'Multa' THEN '2.1.5.06'
      WHEN _tipo = 'Seguro' THEN '2.1.5.02'
      ELSE '2.1.5.01'
    END)
  LIMIT 1
$$;