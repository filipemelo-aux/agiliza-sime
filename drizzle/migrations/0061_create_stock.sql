CREATE TABLE public.stock_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT public.current_tenant_id() REFERENCES public.tenants(id),
  descricao text NOT NULL,
  chave text NOT NULL,
  unidade text NOT NULL DEFAULT 'UN',
  estoque_minimo numeric NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, chave)
);

CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT public.current_tenant_id() REFERENCES public.tenants(id),
  stock_item_id uuid NOT NULL REFERENCES public.stock_items(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida','ajuste')),
  quantidade numeric NOT NULL,
  valor_unitario numeric NOT NULL DEFAULT 0,
  data date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
  expense_id uuid REFERENCES public.expenses(id) ON DELETE CASCADE,
  expense_item_id uuid REFERENCES public.expense_items(id) ON DELETE CASCADE,
  veiculo_id uuid REFERENCES public.vehicles(id),
  km numeric,
  fornecedor_id uuid REFERENCES public.profiles(id),
  observacoes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_stock_movements_item_data ON public.stock_movements (stock_item_id, data DESC);
CREATE INDEX idx_stock_movements_tenant ON public.stock_movements (tenant_id, data DESC);
CREATE INDEX idx_stock_movements_expense ON public.stock_movements (expense_id);
CREATE INDEX idx_stock_movements_expense_item ON public.stock_movements (expense_item_id);
CREATE INDEX idx_stock_movements_veiculo ON public.stock_movements (veiculo_id);
CREATE INDEX idx_stock_movements_fornecedor ON public.stock_movements (fornecedor_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock_items, public.stock_movements TO authenticated;
GRANT ALL ON public.stock_items, public.stock_movements TO service_role;

ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON public.stock_items AS RESTRICTIVE TO authenticated
  USING (tenant_id = (SELECT public.current_tenant_id())) WITH CHECK (tenant_id = (SELECT public.current_tenant_id()));
CREATE POLICY "Staff can select stock_items" ON public.stock_items FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()),'admin')) OR (SELECT public.has_role((SELECT auth.uid()),'moderator')) OR (SELECT public.has_role((SELECT auth.uid()),'operador')) OR (SELECT public.has_role((SELECT auth.uid()),'consultor')));
CREATE POLICY "Staff can insert stock_items" ON public.stock_items FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()),'admin')) OR (SELECT public.has_role((SELECT auth.uid()),'moderator')) OR (SELECT public.has_role((SELECT auth.uid()),'operador')));
CREATE POLICY "Staff can update stock_items" ON public.stock_items FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()),'admin')) OR (SELECT public.has_role((SELECT auth.uid()),'moderator')) OR (SELECT public.has_role((SELECT auth.uid()),'operador')));
CREATE POLICY "Staff can delete stock_items" ON public.stock_items FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()),'admin')) OR (SELECT public.has_role((SELECT auth.uid()),'moderator')));

CREATE POLICY tenant_isolation ON public.stock_movements AS RESTRICTIVE TO authenticated
  USING (tenant_id = (SELECT public.current_tenant_id())) WITH CHECK (tenant_id = (SELECT public.current_tenant_id()));
CREATE POLICY "Staff can select stock_movements" ON public.stock_movements FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()),'admin')) OR (SELECT public.has_role((SELECT auth.uid()),'moderator')) OR (SELECT public.has_role((SELECT auth.uid()),'operador')) OR (SELECT public.has_role((SELECT auth.uid()),'consultor')));
CREATE POLICY "Staff can insert stock_movements" ON public.stock_movements FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()),'admin')) OR (SELECT public.has_role((SELECT auth.uid()),'moderator')) OR (SELECT public.has_role((SELECT auth.uid()),'operador')));
CREATE POLICY "Staff can update stock_movements" ON public.stock_movements FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()),'admin')) OR (SELECT public.has_role((SELECT auth.uid()),'moderator')) OR (SELECT public.has_role((SELECT auth.uid()),'operador')));
CREATE POLICY "Staff can delete stock_movements" ON public.stock_movements FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()),'admin')) OR (SELECT public.has_role((SELECT auth.uid()),'moderator')) OR (SELECT public.has_role((SELECT auth.uid()),'operador')));

CREATE TRIGGER trg_set_tenant_id BEFORE INSERT ON public.stock_items FOR EACH ROW EXECUTE FUNCTION public.fn_set_tenant_id();
CREATE TRIGGER trg_set_tenant_id BEFORE INSERT ON public.stock_movements FOR EACH ROW EXECUTE FUNCTION public.fn_set_tenant_id();
CREATE TRIGGER trg_stock_items_updated BEFORE UPDATE ON public.stock_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.expense_items ADD COLUMN destinado_estoque boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.fn_stock_chave(_desc text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT upper(regexp_replace(trim(coalesce(_desc,'')), '\s+', ' ', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.fn_stock_entry_from_expense_item()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_item uuid;
  v_exp record;
BEGIN
  IF NOT NEW.destinado_estoque OR coalesce(NEW.quantidade,0) <= 0 THEN RETURN NEW; END IF;
  SELECT id, veiculo_id, km_atual, data_emissao, favorecido_id, created_by, deleted_at
    INTO v_exp FROM public.expenses WHERE id = NEW.expense_id;
  IF v_exp.deleted_at IS NOT NULL THEN RETURN NEW; END IF;

  INSERT INTO public.stock_items (tenant_id, descricao, chave, unidade)
  VALUES (NEW.tenant_id, trim(NEW.descricao), public.fn_stock_chave(NEW.descricao), coalesce(nullif(trim(NEW.unidade),''),'UN'))
  ON CONFLICT (tenant_id, chave) DO UPDATE SET ativo = true
  RETURNING id INTO v_item;

  INSERT INTO public.stock_movements (tenant_id, stock_item_id, tipo, quantidade, valor_unitario, data,
    expense_id, expense_item_id, veiculo_id, km, fornecedor_id, created_by, observacoes)
  VALUES (NEW.tenant_id, v_item, 'entrada', NEW.quantidade,
    CASE WHEN NEW.quantidade > 0 THEN round(NEW.valor_total / NEW.quantidade, 4) ELSE NEW.valor_unitario END,
    v_exp.data_emissao, NEW.expense_id, NEW.id, v_exp.veiculo_id, v_exp.km_atual, v_exp.favorecido_id,
    coalesce(auth.uid(), v_exp.created_by), 'Entrada pela conta a pagar');
  RETURN NEW;
END $$;

CREATE TRIGGER trg_stock_entry_from_expense_item AFTER INSERT ON public.expense_items
  FOR EACH ROW EXECUTE FUNCTION public.fn_stock_entry_from_expense_item();

CREATE OR REPLACE FUNCTION public.fn_stock_cleanup_on_expense_delete()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  DELETE FROM public.stock_movements WHERE expense_id = NEW.id AND tipo = 'entrada';
  RETURN NEW;
END $$;

CREATE TRIGGER trg_stock_cleanup_on_expense_delete AFTER UPDATE OF deleted_at ON public.expenses
  FOR EACH ROW WHEN (NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL)
  EXECUTE FUNCTION public.fn_stock_cleanup_on_expense_delete();