ALTER TABLE public.stock_items
  ADD COLUMN IF NOT EXISTS codigo text,
  ADD COLUMN IF NOT EXISTS categoria text NOT NULL DEFAULT 'Peça',
  ADD COLUMN IF NOT EXISTS apelidos text[] NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX IF NOT EXISTS stock_items_tenant_codigo_key ON public.stock_items (tenant_id, upper(trim(codigo))) WHERE codigo IS NOT NULL AND trim(codigo) <> '';

ALTER TABLE public.expense_items
  ADD COLUMN IF NOT EXISTS codigo text,
  ADD COLUMN IF NOT EXISTS stock_item_id uuid REFERENCES public.stock_items(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.fn_stock_chave(_desc text)
 RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$
  SELECT upper(trim(regexp_replace(regexp_replace(public.fn_strip_accents(coalesce(_desc,'')), '[^A-Za-z0-9]+', ' ', 'g'), '\s+', ' ', 'g')))
$$;

UPDATE public.stock_items SET chave = public.fn_stock_chave(descricao) WHERE chave IS DISTINCT FROM public.fn_stock_chave(descricao);

CREATE OR REPLACE FUNCTION public.fn_stock_match_item(_tenant uuid, _desc text, _codigo text)
 RETURNS uuid LANGUAGE sql STABLE SET search_path TO 'public'
AS $$
  SELECT id FROM (
    SELECT id, 1 AS p FROM public.stock_items
     WHERE tenant_id = _tenant AND nullif(trim(_codigo),'') IS NOT NULL AND upper(trim(codigo)) = upper(trim(_codigo))
    UNION ALL
    SELECT id, 2 FROM public.stock_items WHERE tenant_id = _tenant AND chave = public.fn_stock_chave(_desc)
    UNION ALL
    SELECT id, 3 FROM public.stock_items s WHERE tenant_id = _tenant
       AND EXISTS (SELECT 1 FROM unnest(s.apelidos) a WHERE public.fn_stock_chave(a) = public.fn_stock_chave(_desc))
  ) x ORDER BY p LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.fn_stock_entry_from_expense_item()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE
  v_item uuid;
  v_exp record;
BEGIN
  IF NOT NEW.destinado_estoque OR coalesce(NEW.quantidade,0) <= 0 THEN RETURN NEW; END IF;
  SELECT id, veiculo_id, km_atual, data_emissao, favorecido_id, created_by, deleted_at
    INTO v_exp FROM public.expenses WHERE id = NEW.expense_id;
  IF v_exp.deleted_at IS NOT NULL THEN RETURN NEW; END IF;

  v_item := NEW.stock_item_id;
  IF v_item IS NULL THEN
    v_item := public.fn_stock_match_item(NEW.tenant_id, NEW.descricao, NEW.codigo);
  END IF;

  IF v_item IS NULL THEN
    INSERT INTO public.stock_items (tenant_id, descricao, chave, unidade, codigo)
    VALUES (NEW.tenant_id, trim(NEW.descricao), public.fn_stock_chave(NEW.descricao),
            coalesce(nullif(trim(NEW.unidade),''),'UN'), nullif(trim(NEW.codigo),''))
    ON CONFLICT (tenant_id, chave) DO UPDATE SET ativo = true
    RETURNING id INTO v_item;
  ELSE
    -- aprende o nome usado na nota como nome alternativo
    UPDATE public.stock_items s SET ativo = true,
      apelidos = CASE WHEN s.chave <> public.fn_stock_chave(NEW.descricao)
                       AND NOT EXISTS (SELECT 1 FROM unnest(s.apelidos) a WHERE public.fn_stock_chave(a) = public.fn_stock_chave(NEW.descricao))
                      THEN array_append(s.apelidos, trim(NEW.descricao)) ELSE s.apelidos END
    WHERE s.id = v_item;
  END IF;

  INSERT INTO public.stock_movements (tenant_id, stock_item_id, tipo, quantidade, valor_unitario, data,
    expense_id, expense_item_id, veiculo_id, km, fornecedor_id, created_by, observacoes)
  VALUES (NEW.tenant_id, v_item, 'entrada', NEW.quantidade,
    CASE WHEN NEW.quantidade > 0 THEN round(NEW.valor_total / NEW.quantidade, 4) ELSE NEW.valor_unitario END,
    v_exp.data_emissao, NEW.expense_id, NEW.id, v_exp.veiculo_id, v_exp.km_atual, v_exp.favorecido_id,
    coalesce(auth.uid(), v_exp.created_by), 'Entrada pela conta a pagar');
  RETURN NEW;
END $function$;