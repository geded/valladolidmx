CREATE OR REPLACE FUNCTION public.concierge_guard_cash_request_method() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid := auth.uid(); cfg jsonb;
BEGIN
IF NEW.payment_provider='cash' AND NEW.status='awaiting_payment' AND uid IS NOT NULL AND NOT(public.has_role(uid,'admin') OR public.has_role(uid,'super_admin') OR public.has_role(uid,'concierge') OR public.has_role(uid,'concierge_lead')) THEN
SELECT value INTO cfg FROM public.platform_settings WHERE key='payments.methods';
IF FOUND AND coalesce(cfg->>'cash','false')<>'true' THEN RAISE EXCEPTION 'El pago en efectivo no está habilitado. Elige otra forma de pago.'; END IF;
END IF;
RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.concierge_guard_cash_request_method() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER concierge_guard_cash_request_method BEFORE UPDATE OF payment_provider,status ON public.concierge_orders FOR EACH ROW EXECUTE FUNCTION public.concierge_guard_cash_request_method();