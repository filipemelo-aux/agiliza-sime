CREATE OR REPLACE FUNCTION public.fn_stock_prefixo(_cat text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT CASE _cat WHEN 'Produto' THEN 'PRD' WHEN 'Pneu' THEN 'PNE' WHEN 'Lubrificante' THEN 'LUB'
    WHEN 'Ferramenta' THEN 'FER' WHEN 'Material de consumo' THEN 'MAT' ELSE 'PEC' END
$$;

CREATE OR REPLACE FUNCTION public.fn_stock_auto_codigo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_pre text; v_n int;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.categoria IS NOT DISTINCT FROM OLD.categoria AND coalesce(trim(NEW.codigo),'') <> '' THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' AND coalesce(trim(NEW.codigo),'') <> '' THEN RETURN NEW; END IF;
  v_pre := public.fn_stock_prefixo(NEW.categoria);
  IF TG_OP = 'UPDATE' AND NEW.codigo LIKE v_pre || '-%' THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('stock_codigo:' || NEW.tenant_id::text || v_pre));
  SELECT coalesce(max(nullif(regexp_replace(codigo, '^' || v_pre || '-', ''), '')::int), 0) + 1 INTO v_n
    FROM public.stock_items WHERE tenant_id = NEW.tenant_id AND codigo ~ ('^' || v_pre || '-[0-9]+$');
  NEW.codigo := v_pre || '-' || lpad(v_n::text, 4, '0');
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.fn_stock_auto_codigo() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_stock_auto_codigo ON public.stock_items;
CREATE TRIGGER trg_stock_auto_codigo BEFORE INSERT OR UPDATE OF categoria, codigo ON public.stock_items
  FOR EACH ROW EXECUTE FUNCTION public.fn_stock_auto_codigo();

UPDATE public.stock_items SET codigo = NULL, categoria = categoria WHERE coalesce(trim(codigo),'') = '';