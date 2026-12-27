-- ==============================================================================
-- HOMIES KONNEKT — CORE LOCATION, CIRCLES, CONSENT & SOS SCHEMA (ADDITIVE)
-- Company: VYOM Websolutions Private Limited (Gurugram, Haryana, India)
-- Founder / Root Admin: VIPUL
-- ==============================================================================

-- Enable PostGIS for geospatial queries and geofencing
CREATE EXTENSION IF NOT EXISTS postgis;

-- ------------------------------------------------------------------------------
-- 1. DEVICES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.devices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('android', 'ios', 'web')),
  device_label TEXT NOT NULL,
  push_token TEXT,
  app_version TEXT,
  permission_state TEXT NOT NULL DEFAULT 'unknown'
    CHECK (permission_state IN ('granted', 'while_in_use', 'denied', 'restricted', 'unknown')),
  battery_pct INT CHECK (battery_pct IS NULL OR (battery_pct >= 0 AND battery_pct <= 100)),
  is_charging BOOLEAN,
  last_heartbeat_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_devices_user ON public.devices (user_id, updated_at DESC);

-- ------------------------------------------------------------------------------
-- 2. CIRCLES, MEMBERS & INVITES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.circles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL CHECK (LENGTH(TRIM(name)) BETWEEN 1 AND 80),
  description TEXT,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.circle_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  circle_id UUID NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  share_location BOOLEAN NOT NULL DEFAULT false,
  share_battery BOOLEAN NOT NULL DEFAULT false,
  is_paused BOOLEAN NOT NULL DEFAULT false,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (circle_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_circle_members_user ON public.circle_members (user_id, circle_id);
CREATE INDEX IF NOT EXISTS idx_circle_members_circle ON public.circle_members (circle_id, user_id);

CREATE TABLE IF NOT EXISTS public.circle_invites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  circle_id UUID NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  max_uses INT NOT NULL DEFAULT 5 CHECK (max_uses >= 1 AND max_uses <= 50),
  current_uses INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'expired')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 3. CONSENT RECORDS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.consent_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  circle_id UUID REFERENCES public.circles(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL CHECK (
    consent_type IN (
      'location_foreground',
      'location_background',
      'location_history',
      'battery_telemetry',
      'push_notifications'
    )
  ),
  granted BOOLEAN NOT NULL,
  policy_version TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_consent_user_type
  ON public.consent_records (user_id, consent_type, recorded_at DESC);

-- ------------------------------------------------------------------------------
-- 4. LOCATIONS (LATEST SEPARATE FROM SAMPLED HISTORY)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.locations_latest (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  device_id UUID REFERENCES public.devices(id) ON DELETE SET NULL,
  coords GEOGRAPHY(Point, 4326) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  accuracy_meters DOUBLE PRECISION NOT NULL CHECK (accuracy_meters >= 0 AND accuracy_meters <= 5000),
  speed_mps DOUBLE PRECISION,
  heading_deg DOUBLE PRECISION,
  battery_pct INT CHECK (battery_pct IS NULL OR (battery_pct >= 0 AND battery_pct <= 100)),
  is_paused BOOLEAN NOT NULL DEFAULT false,
  is_mock_suspected BOOLEAN NOT NULL DEFAULT false,
  recorded_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_locations_latest_coords
  ON public.locations_latest USING GIST (coords);

CREATE TABLE IF NOT EXISTS public.location_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  device_id UUID REFERENCES public.devices(id) ON DELETE SET NULL,
  coords GEOGRAPHY(Point, 4326) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  accuracy_meters DOUBLE PRECISION NOT NULL CHECK (accuracy_meters >= 0 AND accuracy_meters <= 5000),
  recorded_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_location_history_user_time
  ON public.location_history (user_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_location_history_expires
  ON public.location_history (expires_at);
CREATE INDEX IF NOT EXISTS idx_location_history_coords
  ON public.location_history USING GIST (coords);

-- ------------------------------------------------------------------------------
-- 5. PLACES & GEOFENCES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.places (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  circle_id UUID NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (LENGTH(TRIM(name)) BETWEEN 1 AND 80),
  address TEXT,
  coords GEOGRAPHY(Point, 4326) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  radius_meters INT NOT NULL DEFAULT 150 CHECK (radius_meters BETWEEN 30 AND 5000),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_places_circle ON public.places (circle_id);
CREATE INDEX IF NOT EXISTS idx_places_coords ON public.places USING GIST (coords);

CREATE TABLE IF NOT EXISTS public.geofences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  place_id UUID NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notify_on_enter BOOLEAN NOT NULL DEFAULT true,
  notify_on_exit BOOLEAN NOT NULL DEFAULT true,
  last_state TEXT NOT NULL DEFAULT 'unknown' CHECK (last_state IN ('inside', 'outside', 'unknown')),
  last_triggered_at TIMESTAMPTZ,
  cooldown_seconds INT NOT NULL DEFAULT 300 CHECK (cooldown_seconds >= 60),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (place_id, user_id)
);

-- ------------------------------------------------------------------------------
-- 6. SOS EVENTS & CHECK-INS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sos_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  circle_id UUID REFERENCES public.circles(id) ON DELETE SET NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'resolved')),
  note TEXT,
  coords GEOGRAPHY(Point, 4326),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  accuracy_meters DOUBLE PRECISION,
  emergency_services_contacted BOOLEAN NOT NULL DEFAULT false CHECK (emergency_services_contacted = false),
  delivery_status JSONB NOT NULL DEFAULT '{}'::jsonb,
  triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sos_events_user_time
  ON public.sos_events (user_id, triggered_at DESC);

CREATE TABLE IF NOT EXISTS public.check_ins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  circle_id UUID NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  place_id UUID REFERENCES public.places(id) ON DELETE SET NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  message TEXT,
  coords GEOGRAPHY(Point, 4326),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 7. PUBLIC WAITLIST & AUDITED BREAK-GLASS LOGS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.waitlist_leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  city TEXT,
  platform_interest TEXT DEFAULT 'both' CHECK (platform_interest IN ('android', 'ios', 'both')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.break_glass_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (LENGTH(TRIM(reason)) >= 10),
  ticket_ref TEXT NOT NULL,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 8. HELPER FUNCTIONS & ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_circle_member(
  target_circle_id UUID,
  target_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT target_user_id = auth.uid()
    AND public.is_active_member(target_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.circle_members cm
      JOIN public.circles c ON c.id = cm.circle_id
      WHERE cm.circle_id = target_circle_id
        AND cm.user_id = target_user_id
        AND c.is_active IS TRUE
    );
$$;

REVOKE ALL ON FUNCTION public.is_circle_member(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_circle_member(UUID, UUID) TO authenticated;

-- Enable RLS on all new tables
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations_latest ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geofences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sos_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.break_glass_requests ENABLE ROW LEVEL SECURITY;

-- Restrictive active-member gate on all member tables
DO $$
DECLARE
  v_table TEXT;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'devices', 'circles', 'circle_members', 'circle_invites',
    'consent_records', 'locations_latest', 'location_history',
    'places', 'geofences', 'sos_events', 'check_ins', 'break_glass_requests'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS active_members_only ON public.%I', v_table);
    EXECUTE format(
      'CREATE POLICY active_members_only ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_active_member(auth.uid())) WITH CHECK (public.is_active_member(auth.uid()))',
      v_table
    );
  END LOOP;
END;
$$;

-- Devices: user owns their own devices
CREATE POLICY "Users manage own devices"
ON public.devices FOR ALL TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Circles: members can view their circles; active members can create
CREATE POLICY "Circle members view circles"
ON public.circles FOR SELECT TO authenticated
USING (public.is_circle_member(id, auth.uid()) OR owner_id = auth.uid());

CREATE POLICY "Members can create circles"
ON public.circles FOR INSERT TO authenticated
WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Circle owners can update circles"
ON public.circles FOR UPDATE TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

-- Circle Members: members see fellow members; user can update own sharing/pause flags
CREATE POLICY "Circle members view membership"
ON public.circle_members FOR SELECT TO authenticated
USING (public.is_circle_member(circle_id, auth.uid()));

CREATE POLICY "Users update own circle sharing flags"
ON public.circle_members FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Circle Invites: circle members view; owner/admin manage
CREATE POLICY "Circle members view invites"
ON public.circle_invites FOR SELECT TO authenticated
USING (public.is_circle_member(circle_id, auth.uid()));

-- Consent Records: strictly self-owned
CREATE POLICY "Users manage own consent records"
ON public.consent_records FOR ALL TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Locations Latest: STRICTLY consent-gated & circle-scoped; NO blanket admin access
REVOKE INSERT, UPDATE, DELETE ON public.locations_latest FROM anon, authenticated;
CREATE POLICY "Consent-gated circle location read"
ON public.locations_latest FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR (
    is_paused IS FALSE
    AND EXISTS (
      SELECT 1
      FROM public.circle_members self_cm
      JOIN public.circle_members target_cm
        ON target_cm.circle_id = self_cm.circle_id
      WHERE self_cm.user_id = auth.uid()
        AND target_cm.user_id = locations_latest.user_id
        AND target_cm.share_location IS TRUE
        AND target_cm.is_paused IS FALSE
    )
  )
);

-- Location History: strictly owner-only read; writes only via Edge Function
REVOKE INSERT, UPDATE, DELETE ON public.location_history FROM anon, authenticated;
CREATE POLICY "Users view own location history"
ON public.location_history FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- Places & Geofences
CREATE POLICY "Circle members view places"
ON public.places FOR SELECT TO authenticated
USING (public.is_circle_member(circle_id, auth.uid()));

CREATE POLICY "Circle members create places"
ON public.places FOR INSERT TO authenticated
WITH CHECK (
  created_by = auth.uid()
  AND public.is_circle_member(circle_id, auth.uid())
);

CREATE POLICY "Users manage own geofences"
ON public.geofences FOR ALL TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- SOS Events & Check-ins
CREATE POLICY "SOS visible to user and circle members"
ON public.sos_events FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR (circle_id IS NOT NULL AND public.is_circle_member(circle_id, auth.uid()))
);

CREATE POLICY "Check-ins visible to circle members"
ON public.check_ins FOR SELECT TO authenticated
USING (public.is_circle_member(circle_id, auth.uid()));

CREATE POLICY "Users create own check-ins"
ON public.check_ins FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND public.is_circle_member(circle_id, auth.uid())
);

-- Waitlist: anon/authenticated can submit; only staff can read
CREATE POLICY "Anyone can join waitlist"
ON public.waitlist_leads FOR INSERT TO anon, authenticated
WITH CHECK (LENGTH(TRIM(email)) > 3);

CREATE POLICY "Staff can view waitlist"
ON public.waitlist_leads FOR SELECT TO authenticated
USING (public.is_staff(auth.uid()));

-- Break-glass requests: super_admin / admin only
CREATE POLICY "Admins manage break glass log"
ON public.break_glass_requests FOR ALL TO authenticated
USING (public.is_admin_or_super(auth.uid()))
WITH CHECK (public.is_admin_or_super(auth.uid()));

-- ------------------------------------------------------------------------------
-- 9. RETENTION & REALTIME
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.purge_expired_location_history()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_deleted INT;
BEGIN
  DELETE FROM public.location_history
  WHERE expires_at < NOW();
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_expired_location_history() FROM PUBLIC, anon, authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.locations_latest;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sos_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.check_ins;

-- ==============================================================================
-- ROLLBACK NOTES (MANUAL, ONLY WITH FOUNDER APPROVAL)
-- ==============================================================================
-- DROP TABLE IF EXISTS public.break_glass_requests CASCADE;
-- DROP TABLE IF EXISTS public.waitlist_leads CASCADE;
-- DROP TABLE IF EXISTS public.check_ins CASCADE;
-- DROP TABLE IF EXISTS public.sos_events CASCADE;
-- DROP TABLE IF EXISTS public.geofences CASCADE;
-- DROP TABLE IF EXISTS public.places CASCADE;
-- DROP TABLE IF EXISTS public.location_history CASCADE;
-- DROP TABLE IF EXISTS public.locations_latest CASCADE;
-- DROP TABLE IF EXISTS public.consent_records CASCADE;
-- DROP TABLE IF EXISTS public.circle_invites CASCADE;
-- DROP TABLE IF EXISTS public.circle_members CASCADE;
-- DROP TABLE IF EXISTS public.circles CASCADE;
-- DROP TABLE IF EXISTS public.devices CASCADE;
