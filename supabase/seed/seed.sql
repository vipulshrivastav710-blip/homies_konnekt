-- Non-production seed template for HOMIES KONNEKT local/staging environments.
-- Never run against production with synthetic accounts.
-- Assumes founder profile 'vipul' exists in public.profiles.

DO $$
DECLARE
  v_founder_id UUID;
  v_circle_id UUID;
BEGIN
  SELECT id INTO v_founder_id FROM public.profiles WHERE username = 'vipul' LIMIT 1;
  IF v_founder_id IS NOT NULL THEN
    INSERT INTO public.circles (name, description, owner_id)
    VALUES ('Vipul Family & Inner Circle', 'Primary trusted circle for local QA.', v_founder_id)
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_circle_id;

    IF v_circle_id IS NOT NULL THEN
      INSERT INTO public.circle_members (circle_id, user_id, role, share_location, share_battery, is_paused)
      VALUES (v_circle_id, v_founder_id, 'owner', false, false, false)
      ON CONFLICT (circle_id, user_id) DO NOTHING;
    END IF;
  END IF;
END;
$$;
