CREATE OR REPLACE FUNCTION public.concierge_submit_transfer_proof(_order_id uuid,_actor uuid,_path text,_name text,_mime text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.concierge_orders; proof_id uuid;
BEGIN
SELECT * INTO o FROM public.concierge_orders WHERE id=_order_id FOR UPDATE;
IF NOT FOUND OR o.user_id IS DISTINCT FROM _actor THEN RAISE EXCEPTION 'reservation_not_found'; END IF;
IF o.status NOT IN ('draft','awaiting_payment') OR (o.expires_at IS NOT NULL AND o.expires_at<=now()) THEN RAISE EXCEPTION 'reservation_not_payable'; END IF;
IF o.payment_provider_intent_id IS NOT NULL AND o.payment_provider NOT IN ('cash','bank_transfer') THEN RAISE EXCEPTION 'Ya hay un pago en línea en proceso. Revisa su estado antes de enviar una transferencia.'; END IF;
IF NOT EXISTS(SELECT 1 FROM public.platform_settings WHERE key='payments.methods' AND value->>'transfer'='true') THEN RAISE EXCEPTION 'La transferencia no está habilitada.'; END IF;
IF _path NOT LIKE ('payment-proofs/'||_actor::text||'/'||_order_id::text||'/%') OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='documents' AND name=_path) THEN RAISE EXCEPTION 'invalid_transfer_proof'; END IF;
INSERT INTO public.concierge_order_events(order_id,event_type,actor_user_id,payload) VALUES(_order_id,'transfer_proof_submitted',_actor,jsonb_build_object('path',_path,'name',left(_name,150),'mime',_mime,'amount',o.total_amount,'currency',o.currency)) RETURNING id INTO proof_id;
UPDATE public.concierge_orders SET status='awaiting_payment',payment_provider='bank_transfer',updated_at=now() WHERE id=_order_id;
RETURN proof_id;
END $$;
REVOKE ALL ON FUNCTION public.concierge_submit_transfer_proof(uuid,uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.concierge_submit_transfer_proof(uuid,uuid,text,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.concierge_review_transfer_proof(_order_id uuid,_proof_id uuid,_accept boolean,_note text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.concierge_orders; p public.concierge_order_events; v_plan uuid; uid uuid:=auth.uid();
BEGIN
IF uid IS NULL OR NOT(public.has_role(uid,'admin') OR public.has_role(uid,'super_admin') OR public.has_role(uid,'concierge') OR public.has_role(uid,'concierge_lead')) THEN RAISE EXCEPTION 'forbidden'; END IF;
SELECT * INTO o FROM public.concierge_orders WHERE id=_order_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'reservation_not_found'; END IF;
SELECT * INTO p FROM public.concierge_order_events WHERE order_id=_order_id AND event_type='transfer_proof_submitted' ORDER BY created_at DESC,id DESC LIMIT 1;
IF p.id IS NULL OR p.id<>_proof_id THEN RAISE EXCEPTION 'El comprobante cambió. Abre la reserva de nuevo.'; END IF;
IF EXISTS(SELECT 1 FROM public.concierge_order_events WHERE order_id=_order_id AND event_type='transfer_proof_reviewed' AND payload->>'proof_id'=_proof_id::text) THEN RETURN jsonb_build_object('status',o.status,'changed',false); END IF;
IF o.status NOT IN ('draft','awaiting_payment') OR o.payment_provider<>'bank_transfer' OR (o.expires_at IS NOT NULL AND o.expires_at<=now()) THEN RAISE EXCEPTION 'reservation_not_payable'; END IF;
IF NOT _accept AND length(trim(coalesce(_note,'')))<3 THEN RAISE EXCEPTION 'Explica por qué no se acepta el comprobante.'; END IF;
INSERT INTO public.concierge_order_events(order_id,event_type,actor_user_id,payload) VALUES(_order_id,'transfer_proof_reviewed',uid,jsonb_build_object('proof_id',_proof_id,'accepted',_accept,'note',left(_note,500)));
IF _accept THEN
v_plan:=o.travel_plan_id;
IF v_plan IS NULL AND o.source_case_id IS NOT NULL THEN SELECT target_id INTO v_plan FROM public.concierge_case_links WHERE case_id=o.source_case_id AND link_type='travel_plan' ORDER BY created_at DESC LIMIT 1; END IF;
UPDATE public.concierge_orders SET status='paid',paid_at=now(),payment_provider='bank_transfer',payment_provider_intent_id='transfer_'||_proof_id::text,travel_plan_id=coalesce(travel_plan_id,v_plan),updated_at=now() WHERE id=_order_id;
INSERT INTO public.concierge_order_events(order_id,event_type,actor_user_id,payload) VALUES(_order_id,'payment_succeeded',uid,jsonb_build_object('method','bank_transfer','proof_id',_proof_id,'amount',o.total_amount,'currency',o.currency));
IF o.source_proposal_id IS NOT NULL THEN UPDATE public.concierge_proposals SET status='accepted',responded_at=coalesce(responded_at,now()),updated_at=now() WHERE id=o.source_proposal_id AND status<>'accepted'; END IF;
IF o.source_case_id IS NOT NULL THEN UPDATE public.concierge_cases SET status='closed_won',updated_at=now(),last_activity_at=now() WHERE id=o.source_case_id AND status<>'closed_won'; END IF;
END IF;
RETURN jsonb_build_object('status',CASE WHEN _accept THEN 'paid' ELSE o.status END,'changed',true);
END $$;
REVOKE ALL ON FUNCTION public.concierge_review_transfer_proof(uuid,uuid,boolean,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.concierge_review_transfer_proof(uuid,uuid,boolean,text) TO authenticated,service_role;