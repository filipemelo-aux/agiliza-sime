CREATE TEMP TABLE _renum ON COMMIT DROP AS
SELECT c.id, CASE
    WHEN c.codigo = '2.1.0' THEN '2.1.1'
    WHEN c.codigo ~ '^2\.1\.[1-5](\.|$)' THEN '2.1.1.0' || substr(c.codigo, 5)
    WHEN c.codigo = '2.1.6' THEN '2.1.2'
    WHEN c.codigo ~ '^2\.1\.6\.' THEN '2.1.2.' || COALESCE((jsonb_build_object(
      '01','01','07','02','08','03','09','04','10','05','05','06','02','07','06','08','11','09','04','10','03','11','12','12'
    ) ->> substr(c.codigo, 7)), substr(c.codigo, 7))
    WHEN c.codigo ~ '^2\.1\.7(\.|$)' THEN '2.1.3' || substr(c.codigo, 6)
    WHEN c.codigo ~ '^2\.1\.8(\.|$)' THEN '2.1.4' || substr(c.codigo, 6)
  END AS novo
FROM public.chart_of_accounts c
WHERE c.codigo ~ '^2\.1\.[0-8](\.|$)'
  AND EXISTS (SELECT 1 FROM public.chart_of_accounts g WHERE g.codigo = '2.1.0' AND g.empresa_id IS NOT DISTINCT FROM c.empresa_id);

UPDATE public.chart_of_accounts c SET codigo = 'tmp-' || r.novo FROM _renum r WHERE r.id = c.id;
UPDATE public.chart_of_accounts c SET codigo = r.novo,
  nome = CASE WHEN r.novo = '2.1.3' THEN 'Frota Terceiros' ELSE c.nome END
FROM _renum r WHERE r.id = c.id;

CREATE OR REPLACE FUNCTION public.fn_conta_grupo_frota(_conta uuid)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH RECURSIVE cadeia AS (
    SELECT id, codigo, conta_pai_id, 1 AS n FROM public.chart_of_accounts WHERE id = _conta
    UNION ALL
    SELECT p.id, p.codigo, p.conta_pai_id, c.n + 1
    FROM public.chart_of_accounts p JOIN cadeia c ON p.id = c.conta_pai_id WHERE c.n < 20
  )
  SELECT CASE codigo WHEN '2.1.1' THEN 'pesada' ELSE 'utilitarios' END
  FROM cadeia WHERE codigo IN ('2.1.1', '2.1.2') ORDER BY n LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.fn_veiculo_documento_plano(_tenant uuid, _tipo text, _vehicle uuid)
 RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT c.id FROM public.chart_of_accounts c
  WHERE c.tenant_id = _tenant AND c.ativo AND c.codigo = (
    CASE
      WHEN (SELECT unit_category FROM public.vehicles WHERE id = _vehicle) IN ('utilitario','passeio')
        THEN CASE WHEN _tipo = 'Multa' THEN '2.1.2.12' ELSE '2.1.2.11' END
      WHEN _tipo = 'Multa' THEN '2.1.1.05.06'
      WHEN _tipo = 'Seguro' THEN '2.1.1.05.02'
      ELSE '2.1.1.05.01'
    END)
  LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.trg_fn_validar_conta_placa_despesa()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  -- O motorista não escolhe a conta: o reembolso é conferido na edição ou aprovação do escritório.
  IF TG_OP = 'INSERT' AND NEW.portal_status = 'em_analise' THEN RETURN NEW; END IF;
  -- Telas abertas antes da renumeração podem procurar números antigos: grupo ou conta inexistente.
  IF TG_OP = 'INSERT' OR NEW.plano_contas_id IS DISTINCT FROM OLD.plano_contas_id THEN
    IF (NEW.plano_contas_id IS NULL AND NEW.origem = 'abastecimento')
       OR (public.fn_conta_grupo_frota(NEW.plano_contas_id) IS NOT NULL
           AND EXISTS (SELECT 1 FROM public.chart_of_accounts WHERE conta_pai_id = NEW.plano_contas_id)) THEN
      RAISE EXCEPTION 'A despesa precisa de uma conta final do Plano de Contas, não de um grupo. Atualize a página do sistema e tente novamente.' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  IF TG_OP = 'INSERT'
     OR NEW.plano_contas_id IS DISTINCT FROM OLD.plano_contas_id
     OR NEW.veiculo_id IS DISTINCT FROM OLD.veiculo_id
     OR (NEW.portal_status = 'aprovado' AND OLD.portal_status IS DISTINCT FROM NEW.portal_status) THEN
    PERFORM public.fn_validar_conta_placa(NEW.plano_contas_id, NEW.veiculo_id);
  END IF;
  RETURN NEW;
END $function$;