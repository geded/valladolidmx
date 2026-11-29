CREATE OR REPLACE FUNCTION public.restaurant_cashier_login(_slug text, _pin text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE b public.businesses; s public.restaurant_booking_settings; v_token text;
BEGIN
  SELECT * INTO b FROM public.businesses WHERE slug = _slug AND deleted_at IS NULL LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'bad_pin'; END IF;
  SELECT * INTO s FROM public.restaurant_booking_settings WHERE business_id = b.id FOR UPDATE;
  IF NOT FOUND OR s.cashier_pin_hash IS NULL THEN RAISE EXCEPTION 'no_pin'; END IF;
  IF s.cashier_locked_until IS NOT NULL AND s.cashier_locked_until > now() THEN RAISE EXCEPTION 'locked'; END IF;
  IF COALESCE(_pin, '') !~ '^[0-9]{4,6}$' OR public._cashier_hash(b.id, _pin) <> s.cashier_pin_hash THEN
    UPDATE public.restaurant_booking_settings SET cashier_fail_count = cashier_fail_count + 1,
      cashier_locked_until = CASE WHEN cashier_fail_count + 1 >= 5 THEN now() + interval '15 minutes' ELSE NULL END
     WHERE business_id = b.id;
    RETURN jsonb_build_object('ok', false);
  END IF;
  UPDATE public.restaurant_booking_settings SET cashier_fail_count = 0, cashier_locked_until = NULL WHERE business_id = b.id;
  DELETE FROM public.restaurant_cashier_sessions WHERE expires_at < now();
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  INSERT INTO public.restaurant_cashier_sessions (token_hash, business_id, expires_at)
  VALUES (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), b.id, now() + interval '16 hours');
  RETURN jsonb_build_object('ok', true, 'token', v_token, 'name', b.display_name);
END;
$function$;

CREATE OR REPLACE FUNCTION public.restaurant_cashier_board(_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE v_biz uuid; s public.restaurant_booking_settings; v_name text;
  v_day_start timestamptz := date_trunc('day', now() AT TIME ZONE 'America/Merida') AT TIME ZONE 'America/Merida';
BEGIN
  v_biz := public._cashier_business(_token);
  IF v_biz IS NULL THEN RAISE EXCEPTION 'session_expired'; END IF;
  SELECT * INTO s FROM public.restaurant_booking_settings WHERE business_id = v_biz;
  SELECT display_name INTO v_name FROM public.businesses WHERE id = v_biz;
  RETURN jsonb_build_object(
    'name', v_name,
    'floor_plan', COALESCE(s.floor_plan, '[]'::jsonb),
    'tables', COALESCE(s.tables, '[]'::jsonb),
    'reservations', COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'id', r.id, 'table_id', r.table_id, 'party_size', r.party_size, 'status', r.status,
        'starts_at', r.starts_at, 'ends_at', r.ends_at, 'source', r.source,
        'guest', split_part(r.guest_name, ' ', 1)) ORDER BY r.starts_at)
      FROM public.restaurant_reservations r
      WHERE r.business_id = v_biz AND r.starts_at >= v_day_start AND r.starts_at < v_day_start + interval '1 day'
        AND r.status IN ('pendiente','confirmada','llego','sentada')), '[]'::jsonb));
END;
$function$;