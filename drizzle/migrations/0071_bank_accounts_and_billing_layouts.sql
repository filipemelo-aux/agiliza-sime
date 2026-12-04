ALTER TABLE public.contas_bancarias
  ADD COLUMN IF NOT EXISTS banco_codigo text,
  ADD COLUMN IF NOT EXISTS agencia_dv text,
  ADD COLUMN IF NOT EXISTS conta_dv text;

ALTER TABLE public.cobranca_configs
  ADD COLUMN IF NOT EXISTS conta_bancaria_id uuid REFERENCES public.contas_bancarias(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS layout text NOT NULL DEFAULT 'sicoob_240';
CREATE INDEX IF NOT EXISTS cobranca_configs_conta_bancaria_idx ON public.cobranca_configs(conta_bancaria_id);

ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS layouts_boleto text[] NOT NULL DEFAULT ARRAY['sicoob_240']::text[];

-- Operadores passam a apenas consultar contas bancárias
DROP POLICY IF EXISTS "Operador full access" ON public.contas_bancarias;
CREATE POLICY "Operador read contas_bancarias" ON public.contas_bancarias FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'operador'::app_role)));

CREATE OR REPLACE FUNCTION public.fn_guard_cobranca_config()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _allowed text[];
BEGIN
  -- Apenas sessões de usuário comum são restringidas; RPC de remessa (definer) e SuperAdmin (service role) passam.
  IF current_user NOT IN ('authenticated','anon') THEN RETURN NEW; END IF;
  IF public.has_role(auth.uid(), 'superadmin') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF coalesce(NEW.ultimo_nosso_numero,0) <> 0 OR coalesce(NEW.ultimo_nsa,0) <> 0 THEN
      RAISE EXCEPTION 'A numeração inicial do boleto é definida pelo SuperAdmin';
    END IF;
  ELSIF NEW.ultimo_nosso_numero IS DISTINCT FROM OLD.ultimo_nosso_numero OR NEW.ultimo_nsa IS DISTINCT FROM OLD.ultimo_nsa THEN
    RAISE EXCEPTION 'Último nosso número e remessa só podem ser alterados pelo SuperAdmin';
  END IF;
  IF TG_OP = 'INSERT' OR NEW.layout IS DISTINCT FROM OLD.layout THEN
    SELECT layouts_boleto INTO _allowed FROM public.tenants WHERE id = NEW.tenant_id;
    IF NOT (NEW.layout = ANY(coalesce(_allowed, ARRAY[]::text[]))) THEN
      RAISE EXCEPTION 'Layout de remessa % não liberado para esta empresa', NEW.layout;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_cobranca_config ON public.cobranca_configs;
CREATE TRIGGER trg_guard_cobranca_config BEFORE INSERT OR UPDATE ON public.cobranca_configs
  FOR EACH ROW EXECUTE FUNCTION public.fn_guard_cobranca_config();

-- Backfill: cada configuração existente ganha sua conta bancária
DO $$
DECLARE r record; _id uuid;
BEGIN
  FOR r IN SELECT * FROM public.cobranca_configs WHERE conta_bancaria_id IS NULL AND empresa_id IS NOT NULL LOOP
    INSERT INTO public.contas_bancarias(tenant_id, empresa_id, nome, banco, banco_codigo, agencia, agencia_dv, conta, conta_dv, tipo)
    VALUES (r.tenant_id, r.empresa_id, coalesce(r.nome, r.banco_nome, 'Conta'), r.banco_nome, r.banco_codigo, r.agencia, r.agencia_dv, r.conta, r.conta_dv, 'corrente')
    RETURNING id INTO _id;
    UPDATE public.cobranca_configs SET conta_bancaria_id = _id WHERE id = r.id;
  END LOOP;
END $$;