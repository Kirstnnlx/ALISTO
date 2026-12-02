-- create the bulletins / warnings table
CREATE TABLE IF NOT EXISTS public.ocvas_bulletins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  bulletin_type TEXT NOT NULL CHECK (bulletin_type IN ('early_warning', 'reference_article')),
  title TEXT NOT NULL,
  target_barangays TEXT[] NOT NULL DEFAULT '{}',
  content TEXT NOT NULL,
  cluster_key TEXT NULL REFERENCES public.outbreak_cluster_insights(cluster_key) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  expires_at TIMESTAMPTZ NULL,
  issued_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  issued_by_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- prevent two active Early Warnings on the exact same spatial cluster_key
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_cluster_early_warning
  ON public.ocvas_bulletins (cluster_key)
  WHERE bulletin_type = 'early_warning'
    AND status = 'active'
    AND cluster_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ocvas_bulletins_status_expires
  ON public.ocvas_bulletins (status, expires_at DESC);

CREATE INDEX IF NOT EXISTS idx_ocvas_bulletins_target_barangays
  ON public.ocvas_bulletins USING GIN (target_barangays);

-- trigger: prevent overlapping active, non-expired Early Warnings on the same barangays
CREATE OR REPLACE FUNCTION public.prevent_overlapping_early_warnings()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_conflict_ref TEXT;
  v_conflict_title TEXT;
BEGIN
  IF NEW.bulletin_type = 'early_warning'
     AND NEW.status = 'active'
     AND (NEW.expires_at IS NULL OR NEW.expires_at > now())
     AND COALESCE(array_length(NEW.target_barangays, 1), 0) > 0
  THEN
    SELECT reference_code, title
      INTO v_conflict_ref, v_conflict_title
      FROM public.ocvas_bulletins
     WHERE id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
       AND bulletin_type = 'early_warning'
       AND status = 'active'
       AND (expires_at IS NULL OR expires_at > now())
       AND target_barangays && NEW.target_barangays
     LIMIT 1;

    IF v_conflict_ref IS NOT NULL THEN
      RAISE EXCEPTION 'CONFLICT_ACTIVE_BARANGAY_WARNING: Active warning % (%) already covers one or more selected barangays.',
        v_conflict_ref, v_conflict_title;
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ocvas_bulletins_guard ON public.ocvas_bulletins;
CREATE TRIGGER trg_ocvas_bulletins_guard
  BEFORE INSERT OR UPDATE ON public.ocvas_bulletins
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_overlapping_early_warnings();

-- hlper RPC: Generate next sequential reference code (e.g., ADV-2026-01)
CREATE OR REPLACE FUNCTION public.next_bulletin_reference_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_year TEXT := to_char(now(), 'YYYY');
  v_next INT;
BEGIN
  SELECT COALESCE(MAX(
    NULLIF(regexp_replace(reference_code, '^ADV-' || v_year || '-', ''), '')::INT
  ), 0) + 1
  INTO v_next
  FROM public.ocvas_bulletins
  WHERE reference_code LIKE 'ADV-' || v_year || '-%';

  RETURN 'ADV-' || v_year || '-' || lpad(v_next::TEXT, 2, '0');
END;
$$;

-- helper RPC: Count active registered farmers in target barangays (or city-wide if empty)
CREATE OR REPLACE FUNCTION public.count_targeted_farmers(p_barangays TEXT[])
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT COUNT(*)::INTEGER
  FROM public.profiles
  WHERE role = 'farmer'
    AND COALESCE(is_active, true) = true
    AND (
      COALESCE(array_length(p_barangays, 1), 0) = 0
      OR barangay = ANY(p_barangays)
    );
$$;

-- RLS
ALTER TABLE public.ocvas_bulletins ENABLE ROW LEVEL SECURITY;

-- anyone authenticated can read active/non-expired bulletins; office/admin/expert can read all
DROP POLICY IF EXISTS "Read bulletins policy" ON public.ocvas_bulletins;
CREATE POLICY "Read bulletins policy"
  ON public.ocvas_bulletins
  FOR SELECT
  TO authenticated
  USING (
    (status = 'active' AND (expires_at IS NULL OR expires_at > now()))
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('office', 'staff', 'admin', 'supervising_agriculturist', 'expert')
    )
  );

-- only office/staff/admin can insert or update bulletins
DROP POLICY IF EXISTS "Office manage bulletins policy" ON public.ocvas_bulletins;
CREATE POLICY "Office manage bulletins policy"
  ON public.ocvas_bulletins
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('office', 'staff', 'admin', 'supervising_agriculturist')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('office', 'staff', 'admin', 'supervising_agriculturist')
    )
  );

-- enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.ocvas_bulletins;