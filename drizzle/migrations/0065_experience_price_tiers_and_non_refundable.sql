CREATE OR REPLACE FUNCTION public.commerce_booking_start_tiered(
  _product_id uuid,
  _departure_id uuid,
  _tiers jsonb,
  _idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_conf jsonb;
  v_total integer := 0;
  v_res jsonb;
  v_order_id uuid;
  v_tpl public.concierge_order_items%ROWTYPE;
  v_req record;
  v_tier jsonb;
  v_label text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'auth_required'; END IF;
  IF _tiers IS NULL OR jsonb_typeof(_tiers) <> 'array' THEN RAISE EXCEPTION 'tiers_invalid'; END IF;

  SELECT COALESCE(p.metadata->'experience_details'->'price_tiers', '[]'::jsonb)
  INTO v_conf FROM public.products p WHERE p.id = _product_id;
  IF v_conf IS NULL OR jsonb_array_length(v_conf) = 0 THEN RAISE EXCEPTION 'tiers_not_configured'; END IF;

  FOR v_req IN SELECT (e->>'key') AS key, COALESCE((e->>'quantity')::int, 0) AS qty FROM jsonb_array_elements(_tiers) e LOOP
    IF v_req.qty < 0 OR v_req.qty > 50 THEN RAISE EXCEPTION 'tiers_invalid'; END IF;
    IF v_req.qty > 0 AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_conf) c WHERE c->>'key' = v_req.key) THEN
      RAISE EXCEPTION 'tiers_invalid';
    END IF;
    v_total := v_total + v_req.qty;
  END LOOP;
  IF v_total < 1 THEN RAISE EXCEPTION 'tiers_empty'; END IF;

  v_res := public.commerce_booking_start(_product_id, _departure_id, v_total, _idempotency_key);
  v_order_id := (v_res->>'order_id')::uuid;

  SELECT i.* INTO v_tpl FROM public.concierge_order_items i
  JOIN public.concierge_orders o ON o.id = i.order_id
  WHERE i.order_id = v_order_id AND i.entity_kind = 'product' AND i.entity_id = _product_id
    AND o.user_id = v_uid AND o.status = 'awaiting_payment'
  ORDER BY i.created_at LIMIT 1;
  IF NOT FOUND THEN RETURN v_res; END IF;

  DELETE FROM public.concierge_order_items
  WHERE order_id = v_order_id AND entity_kind = 'product' AND entity_id = _product_id;

  FOR v_req IN SELECT (e->>'key') AS key, COALESCE((e->>'quantity')::int, 0) AS qty FROM jsonb_array_elements(_tiers) e LOOP
    CONTINUE WHEN v_req.qty = 0;
    SELECT c INTO v_tier FROM jsonb_array_elements(v_conf) c WHERE c->>'key' = v_req.key LIMIT 1;
    v_label := CASE v_req.key WHEN 'adulto' THEN 'Adulto' WHEN 'nino' THEN 'Niño'
      WHEN 'infante' THEN 'Infante' WHEN 'adulto_mayor' THEN 'Adulto mayor' ELSE v_req.key END;
    INSERT INTO public.concierge_order_items (
      order_id, entity_kind, entity_id, business_id, title, description, quantity,
      unit_amount, currency, commission_bps, commission_source, metadata
    ) VALUES (
      v_order_id, 'product', _product_id, v_tpl.business_id,
      v_tpl.title || ' · ' || v_label, v_tpl.description, v_req.qty,
      COALESCE(NULLIF(v_tier->>'amount', '')::bigint, 0), v_tpl.currency,
      v_tpl.commission_bps, v_tpl.commission_source,
      COALESCE(v_tpl.metadata, '{}'::jsonb) || jsonb_build_object('price_tier', v_req.key)
    );
  END LOOP;

  INSERT INTO public.concierge_order_events (order_id, event_type, actor_user_id, payload)
  VALUES (v_order_id, 'price_tiers_applied', v_uid, jsonb_build_object('tiers', _tiers));

  RETURN v_res;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.commerce_booking_start_tiered(uuid, uuid, jsonb, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.commerce_booking_start_tiered(uuid, uuid, jsonb, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.concierge_orders_guard_non_refundable()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status = 'paid' AND NEW.status = 'cancelled'
     AND auth.uid() IS NOT NULL AND auth.uid() = OLD.user_id
     AND NOT EXISTS (
       SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid()
         AND ur.role::text IN ('super_admin','admin','editor','concierge'))
     AND EXISTS (
       SELECT 1 FROM public.concierge_order_items i JOIN public.products p ON p.id = i.entity_id
       WHERE i.order_id = OLD.id AND i.entity_kind = 'product'
         AND COALESCE((p.metadata->'experience_details'->>'non_refundable')::boolean, false))
  THEN
    RAISE EXCEPTION 'non_refundable';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_concierge_orders_non_refundable ON public.concierge_orders;
CREATE TRIGGER trg_concierge_orders_non_refundable
BEFORE UPDATE OF status ON public.concierge_orders
FOR EACH ROW EXECUTE FUNCTION public.concierge_orders_guard_non_refundable();