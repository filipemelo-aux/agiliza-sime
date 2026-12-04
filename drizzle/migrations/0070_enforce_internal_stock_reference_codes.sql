CREATE OR REPLACE FUNCTION public.fn_stock_auto_codigo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_pre text; v_n bigint;
BEGIN
  v_pre := public.fn_stock_prefixo(NEW.categoria);
  IF TG_OP = 'UPDATE' THEN
    IF NEW.categoria IS NOT DISTINCT FROM OLD.categoria
       AND OLD.codigo ~ ('^' || v_pre || '-[0-9]{4,}$') THEN
      NEW.codigo := OLD.codigo;
      RETURN NEW;
    END IF;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('stock_codigo:' || NEW.tenant_id::text || v_pre));
  SELECT coalesce(max(substring(codigo from '[0-9]+$')::bigint), 0) + 1 INTO v_n
    FROM public.stock_items WHERE tenant_id = NEW.tenant_id AND codigo ~ ('^' || v_pre || '-[0-9]{4,}$');
  NEW.codigo := v_pre || '-' || lpad(v_n::text, greatest(4, length(v_n::text)), '0');
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.fn_stock_auto_codigo() FROM public, anon, authenticated;

-- Retain explicit links to the existing catalog before replacing invoice-derived references.
UPDATE public.expense_items i SET stock_item_id = m.stock_item_id
FROM public.stock_movements m
WHERE m.expense_item_id = i.id AND i.stock_item_id IS NULL AND m.tenant_id = i.tenant_id;

-- The trigger allocates category sequences; existing valid internal codes are untouched.
DO $$
DECLARE v_row record;
BEGIN
  FOR v_row IN SELECT id FROM public.stock_items
    WHERE codigo IS NULL OR codigo !~ ('^' || public.fn_stock_prefixo(categoria) || '-[0-9]{4,}$')
    ORDER BY tenant_id, categoria, created_at, id
  LOOP
    UPDATE public.stock_items SET codigo = NULL WHERE id = v_row.id;
  END LOOP;
END $$;