CREATE OR REPLACE FUNCTION public._restaurant_notify(_r public.restaurant_reservations, _event text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE recipient record; payload jsonb; event_key text; label text; day text;
BEGIN
 SELECT display_name INTO label FROM public.businesses WHERE id=_r.business_id;
 day := to_char(_r.starts_at AT TIME ZONE 'America/Merida','YYYY-MM-DD');
 payload := jsonb_build_object('reservation_id',_r.id,'business_id',_r.business_id,'folio',_r.folio,'starts_at',_r.starts_at,'party_size',_r.party_size,'status',_r.status,
   'alt_text',coalesce(label,'Restaurante') || ' · ' || _r.folio || ' · ' || to_char(_r.starts_at AT TIME ZONE 'America/Merida','DD/MM/YYYY HH24:MI') || ' · ' || _r.party_size || ' personas');
 FOR recipient IN SELECT DISTINCT bu.user_id,'business'::text AS audience FROM public.business_users bu WHERE bu.business_id=_r.business_id AND bu.status='active' AND bu.role IN ('owner','manager','editor')
  UNION SELECT _r.user_id,'traveler'::text WHERE _r.user_id IS NOT NULL
 LOOP
   event_key := _event || ':' || _r.id::text || ':' || _r.updated_at::text || ':' || recipient.audience || ':' || recipient.user_id::text;
   payload := payload || jsonb_build_object('url',CASE WHEN recipient.audience='traveler' THEN '/reservacion-mesa/' || _r.manage_token::text ELSE '/portal/reservaciones-mesa?businessId=' || _r.business_id::text || '&date=' || day || '&reservation=' || _r.id::text END);
   PERFORM public.unc_publish_in_app(event_key,_event,recipient.user_id,recipient.audience,'transactional',payload);
   INSERT INTO public.notification_deliveries(event_id,event_type,category,channel,recipient_user_id,audience,status,payload_ref)
   VALUES(event_key,_event,'transactional','push',recipient.user_id,recipient.audience,'pending',payload)
   ON CONFLICT(event_id,channel,recipient_user_id) DO NOTHING;
 END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public._restaurant_notify(public.restaurant_reservations,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._restaurant_notify(public.restaurant_reservations,text) TO service_role;

CREATE OR REPLACE FUNCTION public.restaurant_notice_on_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF TG_OP='INSERT' THEN
   PERFORM public._restaurant_notify(NEW,'Restaurant.Booking.Created');
 ELSIF ROW(NEW.status,NEW.starts_at,NEW.party_size,NEW.table_id) IS DISTINCT FROM ROW(OLD.status,OLD.starts_at,OLD.party_size,OLD.table_id) THEN
   PERFORM public._restaurant_notify(NEW,'Restaurant.Booking.Updated');
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.restaurant_notice_on_change() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.restaurant_notice_on_change() TO service_role;
CREATE TRIGGER restaurant_notice_events AFTER INSERT OR UPDATE OF status,starts_at,party_size,table_id ON public.restaurant_reservations FOR EACH ROW EXECUTE FUNCTION public.restaurant_notice_on_change();

CREATE OR REPLACE FUNCTION public.restaurant_claim_contact_notice(_event_id text,_user_id uuid,_audience text,_payload jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF length(_event_id)>600 OR _event_id NOT LIKE 'Restaurant.Booking.%' OR _audience NOT IN ('traveler','business','admin') THEN RAISE EXCEPTION 'invalid_notice'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('table-contact:' || _event_id));
 IF EXISTS(SELECT 1 FROM public.notification_deliveries WHERE event_id=_event_id AND channel='webhook') THEN RETURN false; END IF;
 INSERT INTO public.notification_deliveries(event_id,event_type,category,channel,recipient_user_id,audience,status,payload_ref)
 VALUES(_event_id,'Restaurant.Booking.Delivery','transactional','webhook',_user_id,_audience,'pending',_payload);
 RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.restaurant_claim_contact_notice(text,uuid,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.restaurant_claim_contact_notice(text,uuid,text,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.restaurant_manage_modify(_token uuid,_starts_at timestamptz,_party int)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.restaurant_reservations; s public.restaurant_booking_settings; valid boolean;
BEGIN
 SELECT * INTO r FROM public.restaurant_reservations WHERE manage_token=_token;
 IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('restaurant_book:' || r.business_id::text));
 SELECT * INTO r FROM public.restaurant_reservations WHERE manage_token=_token FOR UPDATE;
 IF r.status NOT IN ('pendiente','confirmada') OR r.starts_at<=now() THEN RAISE EXCEPTION 'cannot_change'; END IF;
 SELECT * INTO s FROM public.restaurant_booking_settings WHERE business_id=r.business_id;
 IF _party<s.min_party OR _party>s.max_party OR _starts_at<now()+make_interval(mins=>s.min_notice_minutes) THEN RAISE EXCEPTION 'slot_unavailable'; END IF;
 SELECT EXISTS(SELECT 1 FROM public.restaurant_public_slots(r.business_id,(_starts_at AT TIME ZONE 'America/Merida')::date,GREATEST(s.min_party,1)) x WHERE x.starts_at=_starts_at) INTO valid;
 IF NOT valid OR NOT public._restaurant_fits(r.business_id,_starts_at,_party,r.id) THEN RAISE EXCEPTION 'slot_unavailable'; END IF;
 IF r.table_id IS NOT NULL AND NOT public._restaurant_table_free(r.business_id,_starts_at,_party,r.table_id,r.id) THEN RAISE EXCEPTION 'selected_table_unavailable'; END IF;
 UPDATE public.restaurant_reservations SET starts_at=_starts_at,ends_at=_starts_at+make_interval(mins=>s.duration_minutes),party_size=_party,
   status=CASE WHEN s.confirm_mode='confirmacion' THEN 'pendiente' ELSE status END,status_changed_at=now(),updated_at=now()
 WHERE id=r.id RETURNING * INTO r;
 RETURN jsonb_build_object('status',r.status,'starts_at',r.starts_at,'party_size',r.party_size,'table_id',r.table_id);
END $$;

CREATE OR REPLACE FUNCTION public.restaurant_manage_get(_token uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT jsonb_build_object('id',r.id,'folio',r.folio,'status',r.status,'starts_at',r.starts_at,'party_size',r.party_size,'guest_name',r.guest_name,'business_id',r.business_id,'business_name',b.display_name,
  'policies',s.policies,'max_party',s.max_party,'min_party',s.min_party,'max_days_ahead',s.max_days_ahead,'table_id',r.table_id,
  'table_label',(SELECT e->>'label' FROM jsonb_array_elements(COALESCE(s.floor_plan,'[]'::jsonb)) e WHERE e->>'id'=r.table_id LIMIT 1),
  'zone',(SELECT e->>'zone' FROM jsonb_array_elements(COALESCE(s.floor_plan,'[]'::jsonb)) e WHERE e->>'id'=r.table_id LIMIT 1),
  'can_change',r.status IN ('pendiente','confirmada') AND r.starts_at>now())
 FROM public.restaurant_reservations r JOIN public.businesses b ON b.id=r.business_id LEFT JOIN public.restaurant_booking_settings s ON s.business_id=r.business_id WHERE r.manage_token=_token;
$$;