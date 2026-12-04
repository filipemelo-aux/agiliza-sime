CREATE OR REPLACE FUNCTION public.fn_veiculo_documento_plano(_tenant uuid, _tipo text, _vehicle uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT c.id FROM public.chart_of_accounts c
  WHERE c.tenant_id = _tenant AND c.ativo AND c.codigo = (
    CASE
      WHEN _tipo = 'Multa' THEN '2.1.5.06'
      WHEN (SELECT unit_category FROM public.vehicles WHERE id = _vehicle) IN ('utilitario','passeio') THEN '2.1.6.03'
      WHEN _tipo = 'Seguro' THEN '2.1.5.02'
      ELSE '2.1.5.01'
    END)
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.fn_veiculo_documento_criar_despesa(_doc_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE d record; v record; _emp uuid; _creator uuid; _fav text; _exp uuid; _det text;
BEGIN
  SELECT * INTO d FROM public.veiculo_documentos WHERE id = _doc_id;
  IF d IS NULL OR d.expense_id IS NOT NULL THEN RETURN d.expense_id; END IF;
  SELECT id INTO _emp FROM public.fiscal_establishments WHERE tenant_id = d.tenant_id
    ORDER BY (type = 'matriz') DESC, created_at LIMIT 1;
  _creator := COALESCE(d.created_by, auth.uid(), (SELECT user_id FROM public.tenant_members WHERE tenant_id = d.tenant_id ORDER BY created_at LIMIT 1));
  IF _emp IS NULL OR _creator IS NULL THEN RETURN NULL; END IF;
  SELECT plate INTO v FROM public.vehicles WHERE id = d.veiculo_id;
  IF d.favorecido_id IS NOT NULL THEN
    SELECT COALESCE(NULLIF(razao_social,''), NULLIF(nome_fantasia,''), full_name) INTO _fav FROM public.profiles WHERE id = d.favorecido_id;
  END IF;
  _det := NULLIF(btrim(regexp_replace(COALESCE(d.observacoes,''), '\[detran:[^\]]*\]', '', 'g')), '');
  INSERT INTO public.expenses (tenant_id, empresa_id, descricao, tipo_despesa, centro_custo, valor_total,
    data_emissao, data_vencimento, status, favorecido_id, favorecido_nome, veiculo_id, veiculo_placa,
    origem, observacoes, created_by, plano_contas_id)
  VALUES (d.tenant_id, _emp,
    d.tipo_documento || ' ' || d.ano_exercicio || COALESCE(' - ' || v.plate, '') ||
      CASE WHEN d.tipo_documento = 'Multa' AND _det IS NOT NULL THEN ' - ' || left(_det, 80) ELSE '' END,
    (CASE d.tipo_documento WHEN 'Multa' THEN 'multa' WHEN 'Seguro' THEN 'outros' ELSE 'imposto' END)::expense_type,
    'operacional', d.valor_total, (now() AT TIME ZONE 'America/Sao_Paulo')::date, d.data_vencimento,
    (CASE WHEN d.data_vencimento < (now() AT TIME ZONE 'America/Sao_Paulo')::date THEN 'atrasado' ELSE 'pendente' END)::expense_status,
    d.favorecido_id, _fav, d.veiculo_id, v.plate, 'manual', _det, _creator,
    public.fn_veiculo_documento_plano(d.tenant_id, d.tipo_documento::text, d.veiculo_id))
  RETURNING id INTO _exp;
  UPDATE public.veiculo_documentos SET expense_id = _exp WHERE id = _doc_id;
  RETURN _exp;
END $$;
REVOKE EXECUTE ON FUNCTION public.fn_veiculo_documento_criar_despesa(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_fn_veiculo_documento_despesa()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.expense_id IS NULL THEN PERFORM public.fn_veiculo_documento_criar_despesa(NEW.id); END IF;
  ELSIF NEW.expense_id IS NOT NULL AND (NEW.valor_total IS DISTINCT FROM OLD.valor_total
      OR NEW.data_vencimento IS DISTINCT FROM OLD.data_vencimento OR NEW.favorecido_id IS DISTINCT FROM OLD.favorecido_id) THEN
    UPDATE public.expenses e SET valor_total = NEW.valor_total, data_vencimento = NEW.data_vencimento,
      favorecido_id = NEW.favorecido_id,
      favorecido_nome = (SELECT COALESCE(NULLIF(razao_social,''), NULLIF(nome_fantasia,''), full_name) FROM public.profiles WHERE id = NEW.favorecido_id),
      updated_at = now()
    WHERE e.id = NEW.expense_id AND COALESCE(e.valor_pago,0) = 0;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_veiculo_documento_despesa ON public.veiculo_documentos;
CREATE TRIGGER trg_veiculo_documento_despesa AFTER INSERT OR UPDATE OF valor_total, data_vencimento, favorecido_id
  ON public.veiculo_documentos FOR EACH ROW EXECUTE FUNCTION public.trg_fn_veiculo_documento_despesa();

SELECT public.fn_veiculo_documento_criar_despesa(id) FROM public.veiculo_documentos WHERE expense_id IS NULL;