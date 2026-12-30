CREATE TEMP TABLE _map(antigo text, grupo text, novo text) ON COMMIT DROP;
INSERT INTO _map VALUES
 ('2.1.2.01','01','2.1.2.01.01'),('2.1.2.02','01','2.1.2.01.02'),('2.1.2.03','01','2.1.2.01.03'),
 ('2.1.2.04','02','2.1.2.02.01'),('2.1.2.05','02','2.1.2.02.02'),
 ('2.1.2.06','03','2.1.2.03.01'),('2.1.2.07','03','2.1.2.03.02'),('2.1.2.08','03','2.1.2.03.03'),
 ('2.1.2.09','04','2.1.2.04.01'),('2.1.2.10','04','2.1.2.04.02'),
 ('2.1.2.11','05','2.1.2.05.01'),('2.1.2.12','05','2.1.2.05.02');

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.chart_of_accounts c JOIN public.chart_of_accounts p ON p.id = c.conta_pai_id
             WHERE p.codigo = '2.1.2' AND c.codigo NOT IN (SELECT antigo FROM _map)) THEN
    RAISE EXCEPTION 'Ha contas novas em Frota Utilitarios fora do mapeamento';
  END IF;
END $$;

CREATE TEMP TABLE _contas ON COMMIT DROP AS
SELECT c.id, c.conta_pai_id AS frota_id, m.grupo, m.novo
FROM public.chart_of_accounts c
JOIN public.chart_of_accounts p ON p.id = c.conta_pai_id AND p.codigo = '2.1.2'
JOIN _map m ON m.antigo = c.codigo;

UPDATE public.chart_of_accounts c SET codigo = 'tmp-' || t.novo FROM _contas t WHERE t.id = c.id;

INSERT INTO public.chart_of_accounts (codigo, nome, tipo, conta_pai_id, nivel, ativo, empresa_id, tipo_operacional, centro_custo_default, tenant_id)
SELECT '2.1.2.' || right(g.codigo, 2),
       CASE WHEN g.codigo = '2.1.1.03' THEN 'Manutenção Utilitários' ELSE g.nome END,
       g.tipo, f.id, f.nivel + 1, true, f.empresa_id, g.tipo_operacional, g.centro_custo_default, f.tenant_id
FROM public.chart_of_accounts f
JOIN public.chart_of_accounts g ON g.empresa_id = f.empresa_id AND g.codigo IN ('2.1.1.01','2.1.1.02','2.1.1.03','2.1.1.04','2.1.1.05')
WHERE f.id IN (SELECT frota_id FROM _contas);

UPDATE public.chart_of_accounts c SET codigo = t.novo, conta_pai_id = g.id, nivel = g.nivel + 1,
  nome = CASE WHEN t.novo = '2.1.2.03.02' THEN 'Serviços de Mecânica/Elétrica Utilitários' ELSE c.nome END
FROM _contas t JOIN public.chart_of_accounts g ON g.conta_pai_id = t.frota_id AND g.codigo = '2.1.2.' || t.grupo
WHERE t.id = c.id;

CREATE OR REPLACE FUNCTION public.fn_veiculo_documento_plano(_tenant uuid, _tipo text, _vehicle uuid)
 RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT c.id FROM public.chart_of_accounts c
  WHERE c.tenant_id = _tenant AND c.ativo AND c.codigo = (
    CASE
      WHEN (SELECT unit_category FROM public.vehicles WHERE id = _vehicle) IN ('utilitario','passeio')
        THEN CASE WHEN _tipo = 'Multa' THEN '2.1.2.05.02' ELSE '2.1.2.05.01' END
      WHEN _tipo = 'Multa' THEN '2.1.1.05.06'
      WHEN _tipo = 'Seguro' THEN '2.1.1.05.02'
      ELSE '2.1.1.05.01'
    END)
  LIMIT 1
$function$;