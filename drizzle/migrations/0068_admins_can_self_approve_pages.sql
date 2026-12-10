CREATE OR REPLACE FUNCTION public.eb_set_workflow_state(
  _composition_id uuid,
  _next_state text,
  _notes text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _current text;
  _author uuid;
  _draft jsonb;
  _hash text;
  _revision_id uuid;
  _next_revision integer;
  _is_admin boolean;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE = '42501'; END IF;
  _is_admin := public.has_role(_uid, 'super_admin') OR public.has_role(_uid, 'admin');
  IF NOT (_is_admin OR public.has_role(_uid, 'editor')) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF _next_state NOT IN ('draft','in_review','approved') THEN
    RAISE EXCEPTION 'invalid_state:%', _next_state USING ERRCODE = '22023';
  END IF;

  SELECT workflow_state, COALESCE(draft_author_id, updated_by, created_by), current_draft
    INTO _current, _author, _draft
  FROM public.page_compositions
  WHERE id = _composition_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002'; END IF;
  IF _current = _next_state THEN
    RETURN jsonb_build_object('workflow_state', _current, 'changed', false);
  END IF;

  IF _next_state = 'in_review' AND _current <> 'draft' THEN
    RAISE EXCEPTION 'invalid_transition:%->%', _current, _next_state USING ERRCODE = '22023';
  ELSIF _next_state = 'approved' AND _current <> 'in_review' THEN
    RAISE EXCEPTION 'invalid_transition:%->%', _current, _next_state USING ERRCODE = '22023';
  ELSIF _next_state = 'draft' AND _current NOT IN ('in_review','approved','scheduled','published') THEN
    RAISE EXCEPTION 'invalid_transition:%->%', _current, _next_state USING ERRCODE = '22023';
  END IF;

  IF _next_state = 'approved' THEN
    IF NOT _is_admin THEN RAISE EXCEPTION 'forbidden_approve' USING ERRCODE = '42501'; END IF;
    IF _author IS NULL THEN RAISE EXCEPTION 'missing_author_identity' USING ERRCODE = '22023'; END IF;
    _hash := public.eb_i4_snapshot_hash(_draft);
    SELECT COALESCE(MAX(revision_number), 0) + 1 INTO _next_revision
    FROM public.page_revisions WHERE composition_id = _composition_id;
    INSERT INTO public.page_revisions(
      composition_id, revision_number, snapshot, snapshot_hash, notes, created_by
    ) VALUES (
      _composition_id, _next_revision, _draft, _hash,
      COALESCE(_notes, 'Snapshot aprobado I4-B'), _author
    ) RETURNING id INTO _revision_id;

    UPDATE public.page_compositions
       SET workflow_state = 'approved',
           workflow_updated_at = now(),
           workflow_updated_by = _uid,
           workflow_notes = _notes,
           approved_revision_id = _revision_id,
           approved_snapshot_hash = _hash,
           approved_by = _uid,
           approved_at = now(),
           scheduled_publish_at = NULL,
           scheduled_publish_by = NULL,
           scheduled_publish_notes = NULL,
           scheduled_revision_id = NULL,
           scheduled_snapshot_hash = NULL
     WHERE id = _composition_id;
  ELSE
    UPDATE public.page_compositions
       SET workflow_state = _next_state,
           workflow_updated_at = now(),
           workflow_updated_by = _uid,
           workflow_notes = _notes,
           approved_revision_id = CASE WHEN _next_state = 'draft' THEN NULL ELSE approved_revision_id END,
           approved_snapshot_hash = CASE WHEN _next_state = 'draft' THEN NULL ELSE approved_snapshot_hash END,
           approved_by = CASE WHEN _next_state = 'draft' THEN NULL ELSE approved_by END,
           approved_at = CASE WHEN _next_state = 'draft' THEN NULL ELSE approved_at END,
           scheduled_publish_at = CASE WHEN _next_state = 'draft' THEN NULL ELSE scheduled_publish_at END,
           scheduled_publish_by = CASE WHEN _next_state = 'draft' THEN NULL ELSE scheduled_publish_by END,
           scheduled_publish_notes = CASE WHEN _next_state = 'draft' THEN NULL ELSE scheduled_publish_notes END,
           scheduled_revision_id = CASE WHEN _next_state = 'draft' THEN NULL ELSE scheduled_revision_id END,
           scheduled_snapshot_hash = CASE WHEN _next_state = 'draft' THEN NULL ELSE scheduled_snapshot_hash END
     WHERE id = _composition_id;
  END IF;

  INSERT INTO public.content_audit_log(
    entity_kind, entity_id, action, actor_user_id, notes, metadata
  ) VALUES (
    'composition', _composition_id, 'Composition.WorkflowTransition', _uid, _notes,
    jsonb_build_object(
      'from', _current, 'to', _next_state, 'author_id', _author,
      'approver_id', CASE WHEN _next_state = 'approved' THEN _uid ELSE NULL END,
      'approved_revision_id', _revision_id, 'snapshot_hash', _hash
    )
  );
  RETURN jsonb_build_object(
    'workflow_state', _next_state,
    'changed', true,
    'approved_revision_id', _revision_id,
    'approved_snapshot_hash', _hash
  );
END;
$$;
REVOKE ALL ON FUNCTION public.eb_set_workflow_state(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.eb_set_workflow_state(uuid, text, text) TO authenticated;