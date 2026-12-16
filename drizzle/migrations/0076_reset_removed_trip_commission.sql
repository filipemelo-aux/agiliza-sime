CREATE OR REPLACE FUNCTION public.remover_comissao_viagem_acerto(
  _colaborador_id uuid,
  _periodo_inicio date,
  _comissao_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_tenant uuid := public.current_tenant_id();
  v_link_id uuid;
  v_comissao public.comissoes;
BEGIN
  IF auth.uid() IS NULL OR NOT (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'moderator')
    OR public.has_role(auth.uid(), 'operador')
  ) THEN
    RAISE EXCEPTION 'Acesso não permitido';
  END IF;

  SELECT id INTO v_link_id
  FROM public.acerto_movimentos
  WHERE tenant_id = v_tenant
    AND colaborador_id = _colaborador_id
    AND periodo_inicio = _periodo_inicio
    AND origem_tipo = 'comissao'
    AND origem_id = _comissao_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'A comissão não está vinculada a este acerto';
  END IF;

  SELECT * INTO v_comissao
  FROM public.comissoes
  WHERE id = _comissao_id
    AND tenant_id = v_tenant
    AND colaborador_id = _colaborador_id
  FOR UPDATE;

  IF NOT FOUND OR v_comissao.origem <> 'cte' THEN
    RAISE EXCEPTION 'Comissão de viagem não encontrada';
  END IF;

  IF v_comissao.status <> 'pendente' OR v_comissao.folha_pagamento_id IS NOT NULL THEN
    RAISE EXCEPTION 'Comissões enviadas para a folha não podem ser removidas do acerto';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.folhas_pagamento_itens it
    JOIN public.folhas_pagamento f ON f.id = it.folha_id
    WHERE it.tenant_id = v_tenant
      AND it.colaborador_id = _colaborador_id
      AND f.data_inicio = _periodo_inicio
      AND f.status <> 'cancelada'
  ) THEN
    RAISE EXCEPTION 'Acerto já gerado';
  END IF;

  DELETE FROM public.acerto_movimentos WHERE id = v_link_id;
  DELETE FROM public.comissoes WHERE id = _comissao_id;
END;
$$;

REVOKE ALL ON FUNCTION public.remover_comissao_viagem_acerto(uuid, date, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remover_comissao_viagem_acerto(uuid, date, uuid) TO authenticated, service_role;