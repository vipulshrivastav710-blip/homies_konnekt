-- Require an activated, non-suspended profile for every authenticated data access.
CREATE OR REPLACE FUNCTION public.is_active_member(uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT uid = auth.uid() AND EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = uid
      AND is_suspended IS FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(target_user_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = target_user_id
    AND target_user_id = auth.uid()
  ORDER BY CASE role
    WHEN 'super_admin' THEN 1
    WHEN 'admin' THEN 2
    WHEN 'moderator' THEN 3
    ELSE 4
  END
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(target_user_id UUID)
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
      FROM public.user_roles
      WHERE user_id = target_user_id
        AND role = 'super_admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_super(target_user_id UUID)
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
      FROM public.user_roles
      WHERE user_id = target_user_id
        AND role IN ('super_admin', 'admin')
    );
$$;

CREATE OR REPLACE FUNCTION public.is_staff(target_user_id UUID)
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
      FROM public.user_roles
      WHERE user_id = target_user_id
        AND role IN ('super_admin', 'admin', 'moderator')
    );
$$;

REVOKE ALL ON FUNCTION public.is_active_member(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_user_role(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_super_admin(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_admin_or_super(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_staff(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_or_super(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.check_invitation_code(invite_code TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.invitations
    WHERE code = UPPER(TRIM(invite_code))
      AND status = 'active'
      AND (expires_at IS NULL OR expires_at > NOW())
      AND (max_uses IS NULL OR current_uses < max_uses)
  );
$$;

REVOKE ALL ON FUNCTION public.check_invitation_code(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_invitation_code(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.validate_and_redeem_invitation(
  invite_code TEXT,
  target_user_id UUID,
  target_username TEXT,
  target_full_name TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_invite public.invitations%ROWTYPE;
  v_clean_code TEXT := UPPER(TRIM(invite_code));
  v_clean_username TEXT := LOWER(TRIM(target_username));
  v_clean_full_name TEXT := TRIM(target_full_name);
BEGIN
  IF auth.uid() IS NULL OR auth.uid() <> target_user_id THEN
    RAISE EXCEPTION 'Registration must be completed by the authenticated user.';
  END IF;

  IF LENGTH(v_clean_username) < 3
    OR v_clean_username !~ '^[a-zA-Z0-9_.-]+$'
    OR LENGTH(v_clean_full_name) < 1 THEN
    RAISE EXCEPTION 'A valid username and full name are required.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = target_user_id) THEN
    RAISE EXCEPTION 'This account has already joined the circle.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = v_clean_username) THEN
    RAISE EXCEPTION 'That username is already in use.';
  END IF;

  SELECT *
  INTO v_invite
  FROM public.invitations
  WHERE code = v_clean_code
  FOR UPDATE;

  IF NOT FOUND
    OR v_invite.status <> 'active'
    OR (v_invite.expires_at IS NOT NULL AND v_invite.expires_at <= NOW())
    OR (v_invite.max_uses IS NOT NULL AND v_invite.current_uses >= v_invite.max_uses) THEN
    RAISE EXCEPTION 'Invalid or expired invitation.';
  END IF;

  UPDATE public.invitations
  SET current_uses = current_uses + 1,
      status = CASE
        WHEN max_uses IS NOT NULL AND current_uses + 1 >= max_uses THEN 'expired'
        ELSE 'active'
      END,
      updated_at = NOW()
  WHERE id = v_invite.id;

  INSERT INTO public.profiles (
    id, username, full_name, invitation_code_used, is_verified, is_suspended, created_at, updated_at
  ) VALUES (
    target_user_id, v_clean_username, v_clean_full_name, v_clean_code, TRUE, FALSE, NOW(), NOW()
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (target_user_id, 'member')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    target_user_id,
    'REDEEM_INVITATION_AND_REGISTER',
    'USER',
    target_user_id,
    jsonb_build_object(
      'invitation_id', v_invite.id,
      'code_prefix', LEFT(v_clean_code, 6) || '...',
      'username', v_clean_username
    )
  );

  RETURN jsonb_build_object('success', TRUE, 'username', v_clean_username);
END;
$$;

REVOKE ALL ON FUNCTION public.validate_and_redeem_invitation(TEXT, UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_and_redeem_invitation(TEXT, UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_user_role(target_user_id UUID, new_role TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_target_username TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only an active super admin can change account roles.';
  END IF;

  IF new_role NOT IN ('super_admin', 'admin', 'moderator', 'member') THEN
    RAISE EXCEPTION 'Invalid account role.';
  END IF;

  SELECT username INTO v_target_username
  FROM public.profiles
  WHERE id = target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account not found.';
  END IF;

  IF v_target_username = 'vipul' AND new_role <> 'super_admin' THEN
    RAISE EXCEPTION 'The founder role cannot be downgraded.';
  END IF;

  DELETE FROM public.user_roles
  WHERE user_id = target_user_id
    AND role <> new_role;

  INSERT INTO public.user_roles (user_id, role, granted_by)
  VALUES (target_user_id, new_role, auth.uid())
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    auth.uid(),
    'CHANGE_USER_ROLE',
    'USER',
    target_user_id,
    jsonb_build_object('new_role', new_role)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_account_suspended(target_user_id UUID, should_suspend BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_target_username TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin_or_super(auth.uid()) THEN
    RAISE EXCEPTION 'Only an active admin can suspend or restore an account.';
  END IF;

  SELECT username INTO v_target_username
  FROM public.profiles
  WHERE id = target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account not found.';
  END IF;

  IF v_target_username = 'vipul' AND should_suspend THEN
    RAISE EXCEPTION 'The founder account cannot be suspended.';
  END IF;

  UPDATE public.profiles
  SET is_suspended = should_suspend,
      updated_at = NOW()
  WHERE id = target_user_id;

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    auth.uid(),
    CASE WHEN should_suspend THEN 'SUSPEND_MEMBER' ELSE 'RESTORE_MEMBER' END,
    'USER',
    target_user_id,
    jsonb_build_object('username', v_target_username)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.bootstrap_vipul_super_admin(founder_email TEXT, founder_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_username TEXT;
  v_email TEXT;
BEGIN
  SELECT p.username, u.email
  INTO v_username, v_email
  FROM public.profiles AS p
  JOIN auth.users AS u ON u.id = p.id
  WHERE p.id = founder_user_id;

  IF NOT FOUND OR v_username <> 'vipul' THEN
    RAISE EXCEPTION 'The founder account must be registered with username vipul before bootstrap.';
  END IF;

  IF founder_email IS NOT NULL
    AND LOWER(COALESCE(v_email, '')) <> LOWER(TRIM(founder_email)) THEN
    RAISE EXCEPTION 'The supplied email does not match the founder account.';
  END IF;

  INSERT INTO public.user_roles (user_id, role, granted_by)
  VALUES (founder_user_id, 'super_admin', founder_user_id)
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_user_role(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_account_suspended(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_account_suspended(UUID, BOOLEAN) TO authenticated;

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id AND public.is_active_member(auth.uid()))
WITH CHECK (auth.uid() = id AND public.is_active_member(auth.uid()));
CREATE POLICY "Admins can update any profile"
ON public.profiles FOR UPDATE TO authenticated
USING (public.is_admin_or_super(auth.uid()))
WITH CHECK (public.is_admin_or_super(auth.uid()));

DROP POLICY IF EXISTS "User roles viewable by authenticated users" ON public.user_roles;
DROP POLICY IF EXISTS "Super Admins can insert/update roles" ON public.user_roles;
CREATE POLICY "Users can view their own role and staff can view roles"
ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "Super admins manage roles"
ON public.user_roles FOR ALL TO authenticated
USING (public.is_super_admin(auth.uid()))
WITH CHECK (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Invitations viewable by admins and valid validation" ON public.invitations;
DROP POLICY IF EXISTS "Only staff can view invitations table" ON public.invitations;
DROP POLICY IF EXISTS "Only staff can manage invitations" ON public.invitations;
CREATE POLICY "Staff can view invitations"
ON public.invitations FOR SELECT TO authenticated
USING (public.is_staff(auth.uid()));
CREATE POLICY "Staff can manage invitations"
ON public.invitations FOR ALL TO authenticated
USING (public.is_staff(auth.uid()))
WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff can insert audit logs" ON public.audit_logs;
CREATE POLICY "Staff can insert audit logs"
ON public.audit_logs FOR INSERT TO authenticated
WITH CHECK (public.is_staff(auth.uid()) AND actor_id = auth.uid());

-- Existing permissive policies are retained, but all authenticated operations
-- additionally require a redeemed invitation and an active profile.
DO $$
DECLARE
  v_table RECORD;
BEGIN
  FOR v_table IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p')
      AND c.relrowsecurity
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS active_members_only ON public.%I', v_table.relname);
    EXECUTE format(
      'CREATE POLICY active_members_only ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_active_member(auth.uid())) WITH CHECK (public.is_active_member(auth.uid()))',
      v_table.relname
    );
  END LOOP;
END;
$$;

DROP POLICY IF EXISTS active_members_only ON storage.objects;
CREATE POLICY active_members_only
ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated
USING (public.is_active_member(auth.uid()))
WITH CHECK (public.is_active_member(auth.uid()));

REVOKE ALL ON FUNCTION public.bootstrap_vipul_super_admin(TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_vipul_super_admin(TEXT, UUID) TO service_role;
