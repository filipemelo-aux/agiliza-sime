ALTER TABLE public.freight_contracts
  ADD COLUMN tipo_pagamento text NOT NULL DEFAULT 'total',
  ADD COLUMN valor_adiantamento numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN valor_saldo numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN saldo_expense_id uuid REFERENCES public.expenses(id) ON DELETE SET NULL,
  ADD COLUMN saldo_forma_pagamento text NOT NULL DEFAULT 'pix',
  ADD COLUMN data_vencimento_saldo date;

ALTER TABLE public.freight_contracts
  ADD CONSTRAINT freight_contracts_tipo_pagamento_check
    CHECK (tipo_pagamento IN ('total', 'adiantamento_saldo')),
  ADD CONSTRAINT freight_contracts_payment_split_check
    CHECK (
      (tipo_pagamento = 'total' AND valor_adiantamento = 0 AND valor_saldo = 0)
      OR
      (tipo_pagamento = 'adiantamento_saldo'
        AND valor_adiantamento > 0
        AND valor_saldo > 0
        AND round(valor_adiantamento + valor_saldo, 2) = round(valor_total, 2))
    );

CREATE INDEX idx_freight_contracts_saldo_payable
  ON public.freight_contracts (saldo_expense_id);

COMMENT ON COLUMN public.freight_contracts.expense_id IS
  'Conta a pagar do frete total ou do adiantamento, conforme tipo_pagamento.';
COMMENT ON COLUMN public.freight_contracts.saldo_expense_id IS
  'Conta a pagar do saldo de frete após a entrega, quando houver adiantamento.';

CREATE OR REPLACE FUNCTION public.fn_guard_freight_contract_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_primary_status text;
  v_balance_status text;
  v_primary_locked boolean;
  v_balance_locked boolean;
BEGIN
  IF OLD.expense_id IS NOT NULL THEN
    SELECT status::text INTO v_primary_status
    FROM public.expenses WHERE id = OLD.expense_id;
  END IF;
  IF OLD.saldo_expense_id IS NOT NULL THEN
    SELECT status::text INTO v_balance_status
    FROM public.expenses WHERE id = OLD.saldo_expense_id;
  END IF;

  v_primary_locked := v_primary_status IN ('pago', 'parcial');
  v_balance_locked := v_balance_status IN ('pago', 'parcial');

  IF (v_primary_locked OR v_balance_locked) AND (
    NEW.contratado_id IS DISTINCT FROM OLD.contratado_id OR
    NEW.contratado_nome IS DISTINCT FROM OLD.contratado_nome OR
    NEW.contratado_documento IS DISTINCT FROM OLD.contratado_documento OR
    NEW.contratado_tipo IS DISTINCT FROM OLD.contratado_tipo
  ) THEN
    RAISE EXCEPTION 'O favorecido não pode ser alterado enquanto houver adiantamento, saldo ou frete pago.';
  END IF;

  IF v_primary_locked AND OLD.tipo_pagamento = 'total' AND (
    NEW.tipo_pagamento IS DISTINCT FROM OLD.tipo_pagamento OR
    NEW.valor_total IS DISTINCT FROM OLD.valor_total OR
    NEW.forma_pagamento IS DISTINCT FROM OLD.forma_pagamento OR
    NEW.numero_cheque IS DISTINCT FROM OLD.numero_cheque
  ) THEN
    RAISE EXCEPTION 'O frete total já possui pagamento. Estorne antes de alterar seus valores.';
  END IF;

  IF v_primary_locked AND OLD.tipo_pagamento = 'adiantamento_saldo' AND (
    NEW.tipo_pagamento IS DISTINCT FROM OLD.tipo_pagamento OR
    NEW.valor_adiantamento IS DISTINCT FROM OLD.valor_adiantamento OR
    NEW.forma_pagamento IS DISTINCT FROM OLD.forma_pagamento OR
    NEW.numero_cheque IS DISTINCT FROM OLD.numero_cheque
  ) THEN
    RAISE EXCEPTION 'O adiantamento já possui pagamento e seu valor não pode ser alterado.';
  END IF;

  IF v_balance_locked AND (
    NEW.tipo_pagamento IS DISTINCT FROM OLD.tipo_pagamento OR
    NEW.valor_saldo IS DISTINCT FROM OLD.valor_saldo OR
    NEW.saldo_forma_pagamento IS DISTINCT FROM OLD.saldo_forma_pagamento OR
    NEW.data_vencimento_saldo IS DISTINCT FROM OLD.data_vencimento_saldo
  ) THEN
    RAISE EXCEPTION 'O saldo já possui pagamento e seu valor não pode ser alterado.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_freight_contract_payment
BEFORE UPDATE ON public.freight_contracts
FOR EACH ROW EXECUTE FUNCTION public.fn_guard_freight_contract_payment();

CREATE OR REPLACE FUNCTION public.fn_sync_freight_contract_payable()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plano_id uuid;
  v_empresa_id uuid;
  v_part integer;
  v_target numeric;
  v_current_id uuid;
  v_status text;
  v_description text;
  v_payment_method text;
  v_check_number text;
  v_due_date date;
  v_primary_id uuid := NEW.expense_id;
  v_balance_id uuid := NEW.saldo_expense_id;
BEGIN
  IF COALESCE(NEW.valor_total, 0) > 0 THEN
    SELECT id INTO v_plano_id
    FROM public.chart_of_accounts
    WHERE lower(public.fn_strip_accents(COALESCE(nome, ''))) LIKE '%frete%terceiro%'
      AND NOT EXISTS (
        SELECT 1 FROM public.chart_of_accounts c2
        WHERE c2.conta_pai_id = chart_of_accounts.id
      )
    ORDER BY nome
    LIMIT 1;

    IF v_plano_id IS NULL THEN
      RAISE EXCEPTION 'Plano de contas "Frete Terceiros" não encontrado. Cadastre-o antes de gerar o contrato.';
    END IF;
  END IF;

  v_empresa_id := public.fn_empresa_unificada_id();

  FOR v_part IN 1..2 LOOP
    v_current_id := CASE WHEN v_part = 1 THEN v_primary_id ELSE v_balance_id END;
    v_status := NULL;

    IF v_current_id IS NOT NULL THEN
      SELECT status::text INTO v_status
      FROM public.expenses
      WHERE id = v_current_id AND deleted_at IS NULL;
      IF NOT FOUND THEN
        v_current_id := NULL;
      END IF;
    END IF;

    IF NEW.tipo_pagamento = 'adiantamento_saldo' THEN
      v_target := CASE WHEN v_part = 1 THEN NEW.valor_adiantamento ELSE NEW.valor_saldo END;
      v_description := 'Contrato de Frete Nº ' || COALESCE(NEW.numero::text, '') ||
        CASE WHEN v_part = 1 THEN ' (Adiantamento)' ELSE ' (Saldo de Frete)' END ||
        ' - ' || COALESCE(NEW.municipio_origem, '') || ' → ' || COALESCE(NEW.municipio_destino, '');
      v_payment_method := CASE WHEN v_part = 1 THEN NEW.forma_pagamento ELSE NEW.saldo_forma_pagamento END;
      v_check_number := CASE WHEN v_part = 1 AND NEW.forma_pagamento = 'cheque' THEN NEW.numero_cheque ELSE NULL END;
      v_due_date := CASE WHEN v_part = 1 THEN NEW.data_contrato ELSE COALESCE(NEW.data_vencimento_saldo, NEW.data_contrato) END;
    ELSIF v_part = 1 THEN
      v_target := NEW.valor_total;
      v_description := 'Contrato de Frete Nº ' || COALESCE(NEW.numero::text, '') ||
        ' - ' || COALESCE(NEW.municipio_origem, '') || ' → ' || COALESCE(NEW.municipio_destino, '');
      v_payment_method := NEW.forma_pagamento;
      v_check_number := CASE WHEN NEW.forma_pagamento = 'cheque' THEN NEW.numero_cheque ELSE NULL END;
      v_due_date := NEW.data_contrato;
    ELSE
      v_target := 0;
      v_description := '';
      v_payment_method := NULL;
      v_check_number := NULL;
      v_due_date := NULL;
    END IF;

    IF COALESCE(v_target, 0) > 0 THEN
      IF v_current_id IS NULL THEN
        INSERT INTO public.expenses (
          empresa_id, unidade_id, descricao, plano_contas_id, centro_custo, tipo_despesa,
          valor_total, data_emissao, data_vencimento, data_competencia, status,
          favorecido_id, favorecido_nome, observacoes, created_by, origem,
          forma_pagamento, numero_cheque
        ) VALUES (
          v_empresa_id, v_empresa_id, v_description, v_plano_id, 'operacional', 'outros',
          v_target, NEW.data_contrato, v_due_date, NEW.data_contrato, 'pendente',
          NEW.contratado_id, NEW.contratado_nome, NEW.observacoes, NEW.created_by, 'manual',
          v_payment_method, v_check_number
        ) RETURNING id INTO v_current_id;
      ELSIF v_status NOT IN ('pago', 'parcial') THEN
        UPDATE public.expenses SET
          descricao = v_description,
          valor_total = v_target,
          data_emissao = NEW.data_contrato,
          data_vencimento = v_due_date,
          data_competencia = NEW.data_contrato,
          favorecido_id = NEW.contratado_id,
          favorecido_nome = NEW.contratado_nome,
          observacoes = NEW.observacoes,
          empresa_id = v_empresa_id,
          unidade_id = v_empresa_id,
          forma_pagamento = v_payment_method,
          numero_cheque = v_check_number,
          updated_at = now()
        WHERE id = v_current_id;
      END IF;
    ELSIF v_current_id IS NOT NULL THEN
      UPDATE public.expenses
      SET deleted_at = now(), updated_at = now()
      WHERE id = v_current_id
        AND deleted_at IS NULL
        AND status IN ('pendente', 'atrasado');
      v_current_id := NULL;
    END IF;

    IF v_part = 1 THEN
      v_primary_id := v_current_id;
    ELSE
      v_balance_id := v_current_id;
    END IF;
  END LOOP;

  IF v_primary_id IS DISTINCT FROM NEW.expense_id OR v_balance_id IS DISTINCT FROM NEW.saldo_expense_id THEN
    UPDATE public.freight_contracts
    SET expense_id = v_primary_id, saldo_expense_id = v_balance_id
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER trg_sync_freight_contract_payable ON public.freight_contracts;
CREATE TRIGGER trg_sync_freight_contract_payable
AFTER INSERT OR UPDATE OF valor_total, valor_adiantamento, valor_saldo,
  tipo_pagamento, expense_id, saldo_expense_id, contratado_id, contratado_nome,
  observacoes, municipio_origem, municipio_destino, establishment_id,
  forma_pagamento, numero_cheque, saldo_forma_pagamento, data_vencimento_saldo
ON public.freight_contracts
FOR EACH ROW EXECUTE FUNCTION public.fn_sync_freight_contract_payable();

CREATE OR REPLACE FUNCTION public.fn_cleanup_payable_on_contract_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.expenses
    WHERE id IN (OLD.expense_id, OLD.saldo_expense_id)
      AND status IN ('pago', 'parcial')
      AND deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Contrato com adiantamento, saldo ou frete pago não pode ser excluído. Estorne primeiro.';
  END IF;

  UPDATE public.expenses
  SET deleted_at = now(), updated_at = now()
  WHERE id IN (OLD.expense_id, OLD.saldo_expense_id)
    AND deleted_at IS NULL
    AND status IN ('pendente', 'atrasado');

  RETURN OLD;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_freight_contract_with_payables(
  _cte_id uuid, _establishment_id uuid, _contratado_id uuid, _contratado_nome text,
  _contratado_documento text, _contratado_tipo text, _motorista_id uuid, _motorista_nome text,
  _motorista_cpf text, _vehicle_id uuid, _placa_veiculo text, _veiculo_modelo text,
  _municipio_origem text, _uf_origem text, _municipio_destino text, _uf_destino text,
  _natureza_carga text, _peso_kg numeric, _valor_tonelada numeric, _valor_total numeric,
  _observacoes text, _user_id uuid, _tipo_pagamento text, _valor_adiantamento numeric,
  _forma_pagamento text, _numero_cheque text, _saldo_forma_pagamento text,
  _data_vencimento_saldo date
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _numero integer;
  _contract_id uuid;
  _fiscal_est_id uuid;
  _cte record;
  _origem text;
  _origem_uf text;
  _destino text;
  _destino_uf text;
  _data_cte date;
  _adiantamento numeric := round(COALESCE(_valor_adiantamento, 0), 2);
  _total numeric := round(COALESCE(_valor_total, 0), 2);
  _saldo numeric := 0;
BEGIN
  IF _contratado_id IS NULL THEN
    RAISE EXCEPTION 'Contratado (proprietário do veículo) é obrigatório para gerar contrato.';
  END IF;
  IF _tipo_pagamento NOT IN ('total', 'adiantamento_saldo') THEN
    RAISE EXCEPTION 'Modalidade de pagamento inválida.';
  END IF;
  IF _total < 0 THEN
    RAISE EXCEPTION 'O valor do frete não pode ser negativo.';
  END IF;

  IF _tipo_pagamento = 'adiantamento_saldo' THEN
    IF _total <= 0 OR _adiantamento <= 0 OR _adiantamento >= _total THEN
      RAISE EXCEPTION 'O adiantamento deve ser maior que zero e menor que o valor líquido do frete.';
    END IF;
    IF COALESCE(_forma_pagamento, '') = '' THEN
      RAISE EXCEPTION 'Selecione a forma de pagamento do adiantamento.';
    END IF;
    _saldo := round(_total - _adiantamento, 2);
  ELSE
    _adiantamento := 0;
  END IF;

  SELECT * INTO _cte FROM public.ctes WHERE id = _cte_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CT-e não encontrado.';
  END IF;

  _data_cte := COALESCE((_cte.data_emissao AT TIME ZONE 'America/Sao_Paulo')::date, CURRENT_DATE);
  _origem := COALESCE(NULLIF(_municipio_origem, ''), NULLIF(_cte.municipio_origem_nome, ''),
    public.fn_contract_city_from_address(_cte.expedidor_endereco), NULLIF(_cte.expedidor_nome, ''),
    public.fn_contract_city_from_address(_cte.remetente_endereco), NULLIF(_cte.remetente_nome, ''));
  _origem_uf := COALESCE(NULLIF(_uf_origem, ''), NULLIF(_cte.uf_origem, ''), NULLIF(_cte.expedidor_uf, ''), NULLIF(_cte.remetente_uf, ''));
  _destino := COALESCE(NULLIF(_municipio_destino, ''), NULLIF(_cte.municipio_destino_nome, ''),
    public.fn_contract_city_from_address(_cte.recebedor_endereco), NULLIF(_cte.recebedor_nome, ''),
    public.fn_contract_city_from_address(_cte.destinatario_endereco), NULLIF(_cte.destinatario_nome, ''));
  _destino_uf := COALESCE(NULLIF(_uf_destino, ''), NULLIF(_cte.uf_destino, ''), NULLIF(_cte.recebedor_uf, ''), NULLIF(_cte.destinatario_uf, ''));
  _fiscal_est_id := COALESCE(_establishment_id, _cte.establishment_id, public.fn_empresa_unificada_id());
  _numero := public.next_freight_contract_number(_fiscal_est_id);

  INSERT INTO public.freight_contracts (
    cte_id, establishment_id, numero, data_contrato,
    contratado_id, contratado_nome, contratado_documento, contratado_tipo,
    motorista_id, motorista_nome, motorista_cpf,
    vehicle_id, placa_veiculo, veiculo_modelo,
    municipio_origem, uf_origem, municipio_destino, uf_destino,
    natureza_carga, peso_kg, valor_tonelada, valor_total,
    observacoes, created_by, tipo_pagamento, valor_adiantamento, valor_saldo,
    forma_pagamento, numero_cheque, saldo_forma_pagamento, data_vencimento_saldo
  ) VALUES (
    _cte_id, _fiscal_est_id, _numero, _data_cte,
    _contratado_id, _contratado_nome, _contratado_documento, COALESCE(_contratado_tipo, 'PF'),
    _motorista_id, _motorista_nome, _motorista_cpf,
    _vehicle_id, _placa_veiculo, _veiculo_modelo,
    _origem, _origem_uf, _destino, _destino_uf,
    COALESCE(NULLIF(_natureza_carga, ''), NULLIF(_cte.produto_predominante, ''), NULLIF(_cte.natureza_operacao, '')),
    COALESCE(_peso_kg, 0), COALESCE(_valor_tonelada, 0), _total,
    _observacoes, _user_id, _tipo_pagamento, _adiantamento, _saldo,
    NULLIF(_forma_pagamento, ''),
    CASE WHEN _forma_pagamento = 'cheque' THEN NULLIF(_numero_cheque, '') ELSE NULL END,
    COALESCE(NULLIF(_saldo_forma_pagamento, ''), 'pix'),
    CASE WHEN _tipo_pagamento = 'adiantamento_saldo' THEN COALESCE(_data_vencimento_saldo, _data_cte) ELSE NULL END
  ) RETURNING id INTO _contract_id;

  RETURN _contract_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_freight_contract_with_payables(
  _contract_id uuid, _contratado_id uuid, _contratado_nome text, _contratado_documento text,
  _contratado_tipo text, _motorista_id uuid, _motorista_nome text, _motorista_cpf text,
  _vehicle_id uuid, _placa_veiculo text, _veiculo_modelo text, _municipio_origem text,
  _uf_origem text, _municipio_destino text, _uf_destino text, _natureza_carga text,
  _peso_kg numeric, _valor_tonelada numeric, _valor_total numeric, _observacoes text, _user_id uuid,
  _tipo_pagamento text, _valor_adiantamento numeric, _forma_pagamento text, _numero_cheque text,
  _saldo_forma_pagamento text, _data_vencimento_saldo date
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _contract record;
  _data_cte date;
  _adiantamento numeric := round(COALESCE(_valor_adiantamento, 0), 2);
  _total numeric := round(COALESCE(_valor_total, 0), 2);
  _saldo numeric := 0;
BEGIN
  IF _contratado_id IS NULL THEN
    RAISE EXCEPTION 'Contratado (proprietário do veículo) é obrigatório.';
  END IF;
  IF _tipo_pagamento NOT IN ('total', 'adiantamento_saldo') THEN
    RAISE EXCEPTION 'Modalidade de pagamento inválida.';
  END IF;
  IF _total < 0 THEN
    RAISE EXCEPTION 'O valor do frete não pode ser negativo.';
  END IF;

  SELECT * INTO _contract FROM public.freight_contracts WHERE id = _contract_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Contrato % não encontrado.', _contract_id;
  END IF;

  IF _tipo_pagamento = 'adiantamento_saldo' THEN
    IF _total <= 0 OR _adiantamento <= 0 OR _adiantamento >= _total THEN
      RAISE EXCEPTION 'O adiantamento deve ser maior que zero e menor que o valor líquido do frete.';
    END IF;
    IF COALESCE(_forma_pagamento, '') = '' THEN
      RAISE EXCEPTION 'Selecione a forma de pagamento do adiantamento.';
    END IF;
    _saldo := round(_total - _adiantamento, 2);
  ELSE
    _adiantamento := 0;
  END IF;

  SELECT COALESCE((c.data_emissao AT TIME ZONE 'America/Sao_Paulo')::date, _contract.data_contrato, CURRENT_DATE)
  INTO _data_cte FROM public.ctes c WHERE c.id = _contract.cte_id;

  UPDATE public.freight_contracts SET
    data_contrato = _data_cte,
    contratado_id = _contratado_id,
    contratado_nome = _contratado_nome,
    contratado_documento = _contratado_documento,
    contratado_tipo = COALESCE(_contratado_tipo, 'PF'),
    motorista_id = _motorista_id,
    motorista_nome = _motorista_nome,
    motorista_cpf = _motorista_cpf,
    vehicle_id = _vehicle_id,
    placa_veiculo = _placa_veiculo,
    veiculo_modelo = _veiculo_modelo,
    municipio_origem = _municipio_origem,
    uf_origem = _uf_origem,
    municipio_destino = _municipio_destino,
    uf_destino = _uf_destino,
    natureza_carga = _natureza_carga,
    peso_kg = COALESCE(_peso_kg, 0),
    valor_tonelada = COALESCE(_valor_tonelada, 0),
    valor_total = _total,
    observacoes = _observacoes,
    tipo_pagamento = _tipo_pagamento,
    valor_adiantamento = _adiantamento,
    valor_saldo = _saldo,
    forma_pagamento = NULLIF(_forma_pagamento, ''),
    numero_cheque = CASE WHEN _forma_pagamento = 'cheque' THEN NULLIF(_numero_cheque, '') ELSE NULL END,
    saldo_forma_pagamento = COALESCE(NULLIF(_saldo_forma_pagamento, ''), 'pix'),
    data_vencimento_saldo = CASE WHEN _tipo_pagamento = 'adiantamento_saldo' THEN COALESCE(_data_vencimento_saldo, _data_cte) ELSE NULL END,
    updated_at = now()
  WHERE id = _contract_id;

  RETURN _contract_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_freight_contract_with_payable(
  _cte_id uuid, _establishment_id uuid, _contratado_id uuid, _contratado_nome text,
  _contratado_documento text, _contratado_tipo text, _motorista_id uuid, _motorista_nome text,
  _motorista_cpf text, _vehicle_id uuid, _placa_veiculo text, _veiculo_modelo text,
  _municipio_origem text, _uf_origem text, _municipio_destino text, _uf_destino text,
  _natureza_carga text, _peso_kg numeric, _valor_tonelada numeric, _valor_total numeric,
  _observacoes text, _user_id uuid
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.create_freight_contract_with_payables(
    _cte_id, _establishment_id, _contratado_id, _contratado_nome,
    _contratado_documento, _contratado_tipo, _motorista_id, _motorista_nome,
    _motorista_cpf, _vehicle_id, _placa_veiculo, _veiculo_modelo,
    _municipio_origem, _uf_origem, _municipio_destino, _uf_destino,
    _natureza_carga, _peso_kg, _valor_tonelada, _valor_total,
    _observacoes, _user_id, 'total', 0, NULL, NULL, 'pix', NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.update_freight_contract_with_payable(
  _contract_id uuid, _contratado_id uuid, _contratado_nome text, _contratado_documento text,
  _contratado_tipo text, _motorista_id uuid, _motorista_nome text, _motorista_cpf text,
  _vehicle_id uuid, _placa_veiculo text, _veiculo_modelo text, _municipio_origem text,
  _uf_origem text, _municipio_destino text, _uf_destino text, _natureza_carga text,
  _peso_kg numeric, _valor_tonelada numeric, _valor_total numeric, _observacoes text, _user_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _current record;
BEGIN
  SELECT * INTO _current FROM public.freight_contracts WHERE id = _contract_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Contrato % não encontrado.', _contract_id;
  END IF;

  RETURN public.update_freight_contract_with_payables(
    _contract_id, _contratado_id, _contratado_nome, _contratado_documento,
    _contratado_tipo, _motorista_id, _motorista_nome, _motorista_cpf,
    _vehicle_id, _placa_veiculo, _veiculo_modelo, _municipio_origem,
    _uf_origem, _municipio_destino, _uf_destino, _natureza_carga,
    _peso_kg, _valor_tonelada, _valor_total, _observacoes, _user_id,
    _current.tipo_pagamento, _current.valor_adiantamento, _current.forma_pagamento,
    _current.numero_cheque, _current.saldo_forma_pagamento, _current.data_vencimento_saldo
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_freight_contract_with_payables(
  uuid, uuid, uuid, text, text, text, uuid, text, text, uuid, text, text,
  text, text, text, text, text, numeric, numeric, numeric, text, uuid,
  text, numeric, text, text, text, date
) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_freight_contract_with_payables(
  uuid, uuid, uuid, text, text, text, uuid, text, text, uuid, text, text,
  text, text, text, text, text, numeric, numeric, numeric, text, uuid,
  text, numeric, text, text, text, date
) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.update_freight_contract_with_payables(
  uuid, uuid, text, text, text, uuid, text, text, uuid, text, text,
  text, text, text, text, text, numeric, numeric, numeric, text, uuid,
  text, numeric, text, text, text, date
) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.update_freight_contract_with_payables(
  uuid, uuid, text, text, text, uuid, text, text, uuid, text, text,
  text, text, text, text, text, numeric, numeric, numeric, text, uuid,
  text, numeric, text, text, text, date
) TO authenticated, service_role;
