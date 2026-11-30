CREATE UNIQUE INDEX IF NOT EXISTS concierge_events_experience_arrival_item_uidx
ON public.concierge_order_events (order_id, (payload->>'item_id'))
WHERE event_type = 'experience_arrived';

CREATE OR REPLACE FUNCTION public.commerce_experience_agenda(
  _business_id uuid DEFAULT NULL, _order_id uuid DEFAULT NULL,
  _day date DEFAULT NULL, _search text DEFAULT '',
  _offset integer DEFAULT 0, _limit integer DEFAULT 50
) RETURNS TABLE (
  item_id uuid, order_id uuid, business_id uuid, folio text,
  title text, traveler_name text, quantity integer, order_status text,
  starts_at timestamptz, timezone text, arrived_at timestamptz,
  arrived_by text, can_mark boolean
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_uid uuid := auth.uid(); v_can_mark boolean; v_search text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'auth_required'; END IF;
  IF _business_id IS NOT NULL THEN
    IF NOT public.has_business_access(v_uid, _business_id, 'viewer') THEN RAISE EXCEPTION 'forbidden'; END IF;
    v_can_mark := public.has_business_access(v_uid, _business_id, 'editor');
  ELSIF _order_id IS NOT NULL AND public.is_admin(v_uid) THEN
    v_can_mark := true;
  ELSE RAISE EXCEPTION 'forbidden'; END IF;
  IF _offset < 0 OR _offset > 100000 OR _limit < 1 OR _limit > 51 THEN RAISE EXCEPTION 'invalid_page'; END IF;
  IF length(COALESCE(_search,'')) > 100 THEN RAISE EXCEPTION 'invalid_search'; END IF;
  v_search := replace(replace(replace(trim(COALESCE(_search,'')), '\', '\\'), '%', '\%'), '_', '\_');
  RETURN QUERY
  SELECT i.id, o.id, i.business_id, o.folio, i.title, o.traveler_name,
    i.quantity, o.status, COALESCE(dep.starts_at, i.scheduled_for),
    COALESCE(NULLIF(dep.timezone,''),'America/Merida'), ev.created_at,
    ev.payload->>'actor_name',
    v_can_mark AND o.status IN ('paid','fulfilled') AND ev.id IS NULL
      AND i.fulfillment_status <> 'cancelled'
  FROM public.concierge_order_items i
  JOIN public.concierge_orders o ON o.id=i.order_id
  JOIN public.products p ON p.id=i.entity_id AND i.entity_kind='product'
  LEFT JOIN LATERAL (
    SELECT d.starts_at, d.timezone
    FROM public.commerce_reservation_holds h
    JOIN public.commerce_departures d ON d.id=h.departure_id
    WHERE h.order_id=o.id AND h.product_id=p.id
    ORDER BY (h.status='confirmed') DESC, h.created_at DESC, h.id
    LIMIT 1
  ) dep ON true
  LEFT JOIN public.concierge_order_events ev ON ev.order_id=o.id
    AND ev.event_type='experience_arrived' AND ev.payload->>'item_id'=i.id::text
  WHERE p.product_type IN ('experiencia','tour')
    AND (_business_id IS NULL OR i.business_id=_business_id)
    AND (_order_id IS NULL OR o.id=_order_id)
    AND (_day IS NULL OR (COALESCE(dep.starts_at,i.scheduled_for) AT TIME ZONE COALESCE(NULLIF(dep.timezone,''),'America/Merida'))::date=_day)
    AND (v_search='' OR o.folio ILIKE '%' || v_search || '%' OR o.traveler_name ILIKE '%' || v_search || '%')
  ORDER BY COALESCE(dep.starts_at,i.scheduled_for) ASC NULLS LAST, o.created_at DESC, i.id
  OFFSET _offset LIMIT _limit;
END;
$$;
REVOKE ALL ON FUNCTION public.commerce_experience_agenda(uuid,uuid,date,text,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commerce_experience_agenda(uuid,uuid,date,text,integer,integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.commerce_experience_arrive(_item_id uuid, _channel text DEFAULT 'manual')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_uid uuid := auth.uid(); v_item record; v_order record; v_event public.concierge_order_events%ROWTYPE; v_name text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'auth_required'; END IF;
  IF _channel NOT IN ('manual','qr') OR _channel IS NULL THEN RAISE EXCEPTION 'invalid_channel'; END IF;
  SELECT i.order_id, i.business_id INTO v_item FROM public.concierge_order_items i WHERE i.id=_item_id;
  IF NOT FOUND OR v_item.business_id IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF NOT public.has_business_access(v_uid,v_item.business_id,'editor') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT o.id,o.status INTO v_order FROM public.concierge_orders o WHERE o.id=v_item.order_id FOR UPDATE;
  SELECT i.*,p.product_type INTO v_item FROM public.concierge_order_items i
    JOIN public.products p ON p.id=i.entity_id AND i.entity_kind='product'
    WHERE i.id=_item_id FOR UPDATE OF i;
  IF NOT FOUND OR v_item.product_type NOT IN ('experiencia','tour') THEN RAISE EXCEPTION 'not_experience'; END IF;
  IF NOT public.has_business_access(v_uid,v_item.business_id,'editor') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF v_order.status NOT IN ('paid','fulfilled') OR v_item.fulfillment_status='cancelled' THEN RAISE EXCEPTION 'reservation_not_confirmed'; END IF;
  SELECT * INTO v_event FROM public.concierge_order_events e
    WHERE e.order_id=v_item.order_id AND e.event_type='experience_arrived' AND e.payload->>'item_id'=_item_id::text;
  IF FOUND THEN RETURN jsonb_build_object('arrived_at',v_event.created_at,'already_arrived',true); END IF;
  SELECT COALESCE(NULLIF(display_name,''),'Personal autorizado') INTO v_name FROM public.profiles WHERE user_id=v_uid;
  INSERT INTO public.concierge_order_events(order_id,event_type,actor_user_id,payload)
  VALUES(v_item.order_id,'experience_arrived',v_uid,jsonb_build_object(
    'item_id',_item_id,'business_id',v_item.business_id,'actor_name',COALESCE(v_name,'Personal autorizado'),
    'channel',_channel,'quantity',v_item.quantity,'title',v_item.title)) RETURNING * INTO v_event;
  RETURN jsonb_build_object('arrived_at',v_event.created_at,'already_arrived',false);
END;
$$;
REVOKE ALL ON FUNCTION public.commerce_experience_arrive(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commerce_experience_arrive(uuid,text) TO authenticated, service_role;