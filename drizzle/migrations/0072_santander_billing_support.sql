ALTER TABLE public.cobranca_configs ADD COLUMN IF NOT EXISTS codigo_transmissao text;

CREATE OR REPLACE FUNCTION public.reservar_remessa_cnab(_config_id uuid, _conta_receber_ids uuid[])
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _cfg public.cobranca_configs%ROWTYPE;
  _nsa integer; _cr uuid; _nn bigint; _dv int; _s text; _w text := '319731973197319731973'; _t int; _i int; _p int;
  _out jsonb := '[]'::jsonb; _tenant uuid := public.current_tenant_id();
BEGIN
  IF NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'moderator') OR public.has_role(auth.uid(),'operador')) THEN
    RAISE EXCEPTION 'Sem permissão para gerar remessa';
  END IF;
  SELECT * INTO _cfg FROM public.cobranca_configs WHERE id = _config_id AND tenant_id = _tenant AND ativo FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Configuração de cobrança não encontrada'; END IF;
  IF _cfg.layout NOT IN ('sicoob_240','santander_400') THEN
    RAISE EXCEPTION 'Layout de remessa % ainda não disponível', _cfg.layout;
  END IF;
  IF coalesce(array_length(_conta_receber_ids,1),0) = 0 THEN RAISE EXCEPTION 'Nenhuma parcela selecionada'; END IF;
  _nsa := _cfg.ultimo_nsa + 1;
  _nn := _cfg.ultimo_nosso_numero;
  FOREACH _cr IN ARRAY _conta_receber_ids LOOP
    IF NOT EXISTS (SELECT 1 FROM public.contas_receber WHERE id=_cr AND tenant_id=_tenant) THEN
      RAISE EXCEPTION 'Parcela % não encontrada', _cr;
    END IF;
    IF EXISTS (SELECT 1 FROM public.boleto_titulos WHERE conta_receber_id=_cr) THEN
      UPDATE public.boleto_titulos SET ultima_remessa_nsa=_nsa WHERE conta_receber_id=_cr;
    ELSE
      _nn := _nn + 1;
      _t := 0;
      IF _cfg.layout = 'santander_400' THEN
        -- Santander: módulo 11, pesos 2..9 da direita para a esquerda sobre 12 dígitos
        _s := lpad(_nn::text,12,'0'); _p := 2;
        FOR _i IN REVERSE 12..1 LOOP _t := _t + substr(_s,_i,1)::int * _p; _p := CASE WHEN _p = 9 THEN 2 ELSE _p + 1 END; END LOOP;
      ELSE
        _s := lpad(regexp_replace(_cfg.agencia,'\D','','g'),4,'0') || lpad(regexp_replace(_cfg.codigo_beneficiario,'\D','','g'),10,'0') || lpad(_nn::text,7,'0');
        FOR _i IN 1..21 LOOP _t := _t + substr(_s,_i,1)::int * substr(_w,_i,1)::int; END LOOP;
      END IF;
      _dv := CASE WHEN _t % 11 IN (0,1) THEN 0 ELSE 11 - _t % 11 END;
      INSERT INTO public.boleto_titulos(tenant_id, config_id, conta_receber_id, nosso_numero, nosso_numero_dv, primeira_remessa_nsa, ultima_remessa_nsa)
      VALUES (_tenant, _config_id, _cr, _nn, _dv, _nsa, _nsa);
      UPDATE public.contas_receber SET forma_recebimento='boleto' WHERE id=_cr;
    END IF;
    SELECT _out || jsonb_build_object('conta_receber_id', b.conta_receber_id, 'nosso_numero', b.nosso_numero, 'dv', b.nosso_numero_dv)
      INTO _out FROM public.boleto_titulos b WHERE b.conta_receber_id=_cr;
  END LOOP;
  UPDATE public.cobranca_configs SET ultimo_nsa=_nsa, ultimo_nosso_numero=_nn WHERE id=_config_id;
  RETURN jsonb_build_object('nsa', _nsa, 'titulos', _out);
END $function$;