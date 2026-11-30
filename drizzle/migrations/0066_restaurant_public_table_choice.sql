CREATE OR REPLACE FUNCTION public._restaurant_table_free(_business_id uuid, _start timestamptz, _party integer, _table_id text, _exclude uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.restaurant_booking_settings; free jsonb; occupied record; v_end timestamptz; chosen text;
BEGIN
 SELECT * INTO s FROM public.restaurant_booking_settings WHERE business_id=_business_id;
 IF NOT FOUND OR jsonb_array_length(COALESCE(s.floor_plan,'[]'::jsonb))=0 OR _table_id IS NULL THEN RETURN false; END IF;
 IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(s.floor_plan) e WHERE e->>'id'=_table_id AND (e->>'seats')::int>=_party) THEN RETURN false; END IF;
 free := s.floor_plan; v_end := _start + make_interval(mins=>s.duration_minutes);
 FOR occupied IN
  SELECT r.table_id FROM public.restaurant_reservations r WHERE r.business_id=_business_id AND r.status IN ('pendiente','confirmada','llego','sentada') AND r.starts_at<v_end AND r.ends_at>_start AND (_exclude IS NULL OR r.id<>_exclude) AND r.table_id IS NOT NULL
  UNION ALL
  SELECT h.table_id FROM public.restaurant_slot_holds h WHERE h.business_id=_business_id AND h.expires_at>now() AND h.starts_at<v_end AND h.ends_at>_start AND (_exclude IS NULL OR h.token<>_exclude) AND h.table_id IS NOT NULL
 LOOP
  IF occupied.table_id=_table_id THEN RETURN false; END IF;
  SELECT COALESCE(jsonb_agg(e),'[]'::jsonb) INTO free FROM jsonb_array_elements(free) e WHERE e->>'id'<>occupied.table_id;
 END LOOP;
 SELECT COALESCE(jsonb_agg(e),'[]'::jsonb) INTO free FROM jsonb_array_elements(free) e WHERE e->>'id'<>_table_id;
 FOR occupied IN
  SELECT x.party_size FROM (
   SELECT r.party_size FROM public.restaurant_reservations r WHERE r.business_id=_business_id AND r.status IN ('pendiente','confirmada','llego','sentada') AND r.starts_at<v_end AND r.ends_at>_start AND (_exclude IS NULL OR r.id<>_exclude) AND r.table_id IS NULL
   UNION ALL
   SELECT h.party_size FROM public.restaurant_slot_holds h WHERE h.business_id=_business_id AND h.expires_at>now() AND h.starts_at<v_end AND h.ends_at>_start AND (_exclude IS NULL OR h.token<>_exclude) AND h.table_id IS NULL
  ) x ORDER BY x.party_size DESC
 LOOP
  SELECT e->>'id' INTO chosen FROM jsonb_array_elements(free) e WHERE (e->>'seats')::int>=occupied.party_size ORDER BY (e->>'seats')::int,e->>'id' LIMIT 1;
  IF chosen IS NULL THEN RETURN false; END IF;
  SELECT COALESCE(jsonb_agg(e),'[]'::jsonb) INTO free FROM jsonb_array_elements(free) e WHERE e->>'id'<>chosen;
 END LOOP;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public._restaurant_table_free(uuid,timestamptz,integer,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._restaurant_table_free(uuid,timestamptz,integer,text,uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.restaurant_public_tables(_business_id uuid,_starts_at timestamptz,_party integer,_hold uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT CASE WHEN public._restaurant_booking_on(_business_id) AND _starts_at>now() THEN
  COALESCE((SELECT jsonb_agg(jsonb_build_object(
    'id',e->>'id','label',e->>'label','seats',(e->>'seats')::int,'zone',e->'zone','x',e->'x','y',e->'y',
    'w',e->'w','h',e->'h','kind',e->'kind','round',e->'round','areaW',e->'areaW','areaL',e->'areaL','features',e->'features',
    'free',public._restaurant_table_free(_business_id,_starts_at,_party,e->>'id',_hold)))
   FROM public.restaurant_booking_settings s, jsonb_array_elements(COALESCE(s.floor_plan,'[]'::jsonb)) e
   WHERE s.business_id=_business_id),'[]'::jsonb)
 ELSE '[]'::jsonb END;
$$;
REVOKE ALL ON FUNCTION public.restaurant_public_tables(uuid,timestamptz,integer,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.restaurant_public_tables(uuid,timestamptz,integer,uuid) TO anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.restaurant_hold_table(_business_id uuid,_starts_at timestamptz,_party integer,_replace uuid,_table_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('restaurant_book:'||_business_id::text));
 result:=public.restaurant_hold_slot(_business_id,_starts_at,_party,_replace);
 IF NOT public._restaurant_table_free(_business_id,_starts_at,_party,_table_id,(result->>'token')::uuid) THEN RAISE EXCEPTION 'slot_unavailable'; END IF;
 UPDATE public.restaurant_slot_holds SET table_id=_table_id WHERE token=(result->>'token')::uuid AND business_id=_business_id;
 RETURN result||jsonb_build_object('table_id',_table_id);
END $$;
REVOKE ALL ON FUNCTION public.restaurant_hold_table(uuid,timestamptz,integer,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.restaurant_hold_table(uuid,timestamptz,integer,uuid,text) TO anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.restaurant_book_table(_business_id uuid,_starts_at timestamptz,_party integer,_name text,_phone text,_email text,_occasion text,_note text,_source text,_hold uuid,_table_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('restaurant_book:'||_business_id::text));
 IF NOT public._restaurant_table_free(_business_id,_starts_at,_party,_table_id,_hold) THEN RAISE EXCEPTION 'slot_unavailable'; END IF;
 result:=public.restaurant_book(_business_id,_starts_at,_party,_name,_phone,_email,_occasion,_note,_source,_hold);
 UPDATE public.restaurant_reservations SET table_id=_table_id WHERE id=(result->>'id')::uuid;
 RETURN result||jsonb_build_object('table_id',_table_id,'zone',(SELECT e->>'zone' FROM public.restaurant_booking_settings s, jsonb_array_elements(s.floor_plan) e WHERE s.business_id=_business_id AND e->>'id'=_table_id LIMIT 1));
END $$;
REVOKE ALL ON FUNCTION public.restaurant_book_table(uuid,timestamptz,integer,text,text,text,text,text,text,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.restaurant_book_table(uuid,timestamptz,integer,text,text,text,text,text,text,uuid,text) TO anon,authenticated,service_role;