CREATE OR REPLACE FUNCTION public.concierge_order_start_online_payment(_order_id uuid,_provider text,_intent_id text,_actor uuid) RETURNS public.concierge_orders LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.concierge_orders;
BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' OR _actor IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
SELECT * INTO o FROM public.concierge_orders WHERE id=_order_id FOR UPDATE;
IF NOT FOUND OR o.user_id IS DISTINCT FROM _actor THEN RAISE EXCEPTION 'reservation_not_found'; END IF;
IF o.status NOT IN ('draft','awaiting_payment') OR (o.expires_at IS NOT NULL AND o.expires_at<=now()) THEN RAISE EXCEPTION 'reservation_not_payable'; END IF;
IF _provider IS DISTINCT FROM 'stripe' OR length(coalesce(_intent_id,''))<5 THEN RAISE EXCEPTION 'invalid_payment_intent'; END IF;
IF NOT EXISTS(SELECT 1 FROM public.platform_settings WHERE key='payments.methods' AND value->>'card'='true') THEN RAISE EXCEPTION 'El pago con tarjeta no está habilitado.'; END IF;
UPDATE public.concierge_orders SET status='awaiting_payment',payment_provider=_provider,payment_provider_intent_id=_intent_id,updated_at=now() WHERE id=_order_id RETURNING * INTO o;
INSERT INTO public.concierge_order_events(order_id,event_type,actor_user_id,payload) VALUES(_order_id,'payment_initiated',_actor,jsonb_build_object('provider',_provider,'intent_id',_intent_id,'amount',o.total_amount,'currency',o.currency));
RETURN o;
END $$;
REVOKE ALL ON FUNCTION public.concierge_order_start_online_payment(uuid,text,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.concierge_order_start_online_payment(uuid,text,text,uuid) TO service_role;