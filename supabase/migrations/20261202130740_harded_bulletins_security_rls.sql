ALTER FUNCTION public.prevent_overlapping_early_warnings()
  SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.next_bulletin_reference_code() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.count_targeted_farmers(text[]) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.next_bulletin_reference_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_year TEXT := to_char(now(), 'YYYY');
  v_next INT;
BEGIN
  IF NOT private.is_office() THEN
    RAISE EXCEPTION 'Unauthorized: Only OCVAS office accounts can generate bulletin reference codes.';
  END IF;

  SELECT COALESCE(MAX(
    NULLIF(regexp_replace(reference_code, '^ADV-' || v_year || '-', ''), '')::INT
  ), 0) + 1
  INTO v_next
  FROM public.ocvas_bulletins
  WHERE reference_code LIKE 'ADV-' || v_year || '-%';

  RETURN 'ADV-' || v_year || '-' || lpad(v_next::TEXT, 2, '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.count_targeted_farmers(p_barangays TEXT[])
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  IF NOT private.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: Only OCVAS staff can query targeted farmer counts.';
  END IF;

  SELECT COUNT(*)::INTEGER
  INTO v_count
  FROM public.profiles
  WHERE role = 'farmer'
    AND COALESCE(is_active, true) = true
    AND (
      COALESCE(array_length(p_barangays, 1), 0) = 0
      OR barangay = ANY(p_barangays)
    );

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.next_bulletin_reference_code() TO authenticated;
GRANT EXECUTE ON FUNCTION public.count_targeted_farmers(text[]) TO authenticated;

DROP POLICY IF EXISTS "Read bulletins policy" ON public.ocvas_bulletins;
DROP POLICY IF EXISTS "Office manage bulletins policy" ON public.ocvas_bulletins;
DROP POLICY IF EXISTS "Select bulletins policy" ON public.ocvas_bulletins;
DROP POLICY IF EXISTS "Insert bulletins policy" ON public.ocvas_bulletins;
DROP POLICY IF EXISTS "Update bulletins policy" ON public.ocvas_bulletins;
DROP POLICY IF EXISTS "Delete bulletins policy" ON public.ocvas_bulletins;

CREATE POLICY "Bulletins: read active or staff"
  ON public.ocvas_bulletins
  FOR SELECT
  TO authenticated
  USING (
    (status = 'active' AND (expires_at IS NULL OR expires_at > now()))
    OR private.is_staff()
  );

CREATE POLICY "Bulletins: office insert"
  ON public.ocvas_bulletins
  FOR INSERT
  TO authenticated
  WITH CHECK (private.is_office());

CREATE POLICY "Bulletins: office update"
  ON public.ocvas_bulletins
  FOR UPDATE
  TO authenticated
  USING (private.is_office())
  WITH CHECK (private.is_office());

CREATE POLICY "Bulletins: office delete"
  ON public.ocvas_bulletins
  FOR DELETE
  TO authenticated
  USING (private.is_office());