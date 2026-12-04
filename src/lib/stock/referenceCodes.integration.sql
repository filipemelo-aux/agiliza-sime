-- Run through the privileged data-query tool. All fixtures roll back in a subtransaction.
DO $$
DECLARE
  v_tenant uuid;
  v_id uuid;
  v_code text;
  v_next text;
  v_expected text;
  v_row record;
BEGIN
  SELECT id INTO STRICT v_tenant FROM public.tenants ORDER BY id LIMIT 1;
  BEGIN
    FOR v_row IN SELECT * FROM (VALUES
      ('Peça', 'PEC'), ('Produto', 'PRD'), ('Pneu', 'PNE'),
      ('Lubrificante', 'LUB'), ('Ferramenta', 'FER'), ('Material de consumo', 'MAT')
    ) AS categories(category, prefix)
    LOOP
      SELECT v_row.prefix || '-' || lpad((coalesce(max(substring(codigo from '[0-9]+$')::bigint), 0) + 1)::text,
        greatest(4, length((coalesce(max(substring(codigo from '[0-9]+$')::bigint), 0) + 1)::text)), '0')
      INTO v_expected FROM public.stock_items
      WHERE tenant_id = v_tenant AND codigo ~ ('^' || v_row.prefix || '-[0-9]{4,}$');
      INSERT INTO public.stock_items (tenant_id, descricao, chave, categoria, codigo)
      VALUES (v_tenant, 'Teste código interno ' || gen_random_uuid(), gen_random_uuid()::text, v_row.category, '0103129')
      RETURNING id, codigo INTO v_id, v_code;
      IF v_code IS DISTINCT FROM v_expected THEN
        RAISE EXCEPTION 'Categoria %: esperado %, recebido %', v_row.category, v_expected, v_code;
      END IF;
      UPDATE public.stock_items SET codigo = 'CODIGO-DA-NOTA' WHERE id = v_id RETURNING codigo INTO v_next;
      IF v_next IS DISTINCT FROM v_code THEN RAISE EXCEPTION 'Edição substituiu código interno'; END IF;
      UPDATE public.stock_items SET categoria = CASE WHEN v_row.category = 'Pneu' THEN 'Peça' ELSE 'Pneu' END
      WHERE id = v_id RETURNING codigo INTO v_next;
      IF v_next !~ (CASE WHEN v_row.category = 'Pneu' THEN '^PEC-' ELSE '^PNE-' END || '[0-9]{4,}$') THEN
        RAISE EXCEPTION 'Mudança de categoria não gerou o prefixo correto';
      END IF;
    END LOOP;
    RAISE EXCEPTION USING ERRCODE = 'ZX001', MESSAGE = 'rollback fixtures';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
  RAISE NOTICE '6 categorias aprovadas; códigos da nota ignorados; estabilidade e troca de categoria aprovadas; fixtures revertidas';
END $$;