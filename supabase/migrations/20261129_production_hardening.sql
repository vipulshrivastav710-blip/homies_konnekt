-- ==============================================================================
-- HOMIES CONNECT — PRODUCTION SECURITY & DATABASE HARDENING MIGRATION
-- Migration Version: 20261129_production_hardening
-- Focus: Atomic Invitation Transactions, Storage RLS, Non-Bypassable RBAC, Indexes
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. HIGH-PERFORMANCE DATABASE INDEXES
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_posts_author_created 
  ON public.posts (author_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_posts_visibility_created 
  ON public.posts (visibility, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_post_created 
  ON public.comments (post_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_messages_conv_created 
  ON public.messages (conversation_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_conv_members_user 
  ON public.conversation_members (user_id, conversation_id);

CREATE INDEX IF NOT EXISTS idx_stories_active 
  ON public.stories (expires_at DESC) 
  WHERE expires_at > NOW();

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread 
  ON public.notifications (recipient_id, is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_invitations_lookup 
  ON public.invitations (code, status) 
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created 
  ON public.audit_logs (actor_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 2. HARDENED INVITATIONS & ATOMIC REGISTRATION (TRANSACTION-SAFE)
-- ------------------------------------------------------------------------------

-- Disallow public / member reading of invitation codes table directly
DROP POLICY IF EXISTS "Invitations viewable by admins and valid validation" ON public.invitations;

CREATE POLICY "Only staff can view invitations table" 
ON public.invitations FOR SELECT TO authenticated 
USING (public.is_staff(auth.uid()));

-- Cryptographically secure atomic redemption function
CREATE OR REPLACE FUNCTION public.validate_and_redeem_invitation(
  invite_code TEXT,
  target_user_id UUID,
  target_username TEXT,
  target_full_name TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_invite RECORD;
  v_clean_code TEXT;
  v_clean_username TEXT;
BEGIN
  v_clean_code := UPPER(TRIM(invite_code));
  v_clean_username := LOWER(TRIM(target_username));

  -- Step 1: Validate input syntax
  IF LENGTH(v_clean_username) < 3 OR v_clean_username !~ '^[a-zA-Z0-9_.-]+$' THEN
    RAISE EXCEPTION 'Username must be at least 3 characters and contain only letters, numbers, underscores, and dashes.';
  END IF;

  -- Step 2: Check username uniqueness
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = v_clean_username) THEN
    RAISE EXCEPTION 'Username @% is already registered in the circle.', v_clean_username;
  END IF;

  -- Step 3: Atomic Lock & Fetch Invitation
  SELECT * INTO v_invite
  FROM public.invitations
  WHERE code = v_clean_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invitation key. Homies Connect is strictly invite-only.';
  END IF;

  IF v_invite.status <> 'active' THEN
    RAISE EXCEPTION 'This invitation key has been revoked or deactivated.';
  END IF;

  IF v_invite.expires_at IS NOT NULL AND v_invite.expires_at < NOW() THEN
    UPDATE public.invitations SET status = 'expired' WHERE id = v_invite.id;
    RAISE EXCEPTION 'This invitation key has expired.';
  END IF;

  IF v_invite.max_uses IS NOT NULL AND v_invite.current_uses >= v_invite.max_uses THEN
    RAISE EXCEPTION 'This invitation key has reached its maximum authorized usage limit.';
  END IF;

  -- Step 4: Increment usage & update status if reached max
  UPDATE public.invitations 
  SET 
    current_uses = current_uses + 1,
    status = CASE 
      WHEN max_uses IS NOT NULL AND current_uses + 1 >= max_uses THEN 'expired'
      ELSE 'active'
    END,
    updated_at = NOW()
  WHERE id = v_invite.id;

  -- Step 5: Insert Profile
  INSERT INTO public.profiles (
    id,
    username,
    full_name,
    invitation_code_used,
    is_verified,
    is_suspended,
    created_at,
    updated_at
  ) VALUES (
    target_user_id,
    v_clean_username,
    TRIM(target_full_name),
    v_clean_code,
    true,
    false,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    full_name = EXCLUDED.full_name;

  -- Step 6: Assign Default Role 'member'
  INSERT INTO public.user_roles (user_id, role)
  VALUES (target_user_id, 'member')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Step 7: Record Immutable Audit Log
  INSERT INTO public.audit_logs (
    actor_id,
    action,
    target_type,
    target_id,
    details
  ) VALUES (
    target_user_id,
    'REDEEM_INVITATION_AND_REGISTER',
    'USER',
    target_user_id,
    jsonb_build_object(
      'invitation_id', v_invite.id,
      'code_prefix', SUBSTRING(v_clean_code FROM 1 FOR 6) || '...',
      'username', v_clean_username
    )
  );

  RETURN jsonb_build_object('success', true, 'username', v_clean_username);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ------------------------------------------------------------------------------
-- 3. SUSPENDED ACCOUNT BLOCKING AT DATABASE RLS LEVEL
-- ------------------------------------------------------------------------------

-- Helper function to verify user is active and non-suspended
CREATE OR REPLACE FUNCTION public.is_active_member(uid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = uid AND is_suspended = false
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Update posts policies to enforce non-suspended status
DROP POLICY IF EXISTS "Users can insert their own posts" ON public.posts;
CREATE POLICY "Users can insert their own posts" 
ON public.posts FOR INSERT TO authenticated 
WITH CHECK (
  auth.uid() = author_id AND 
  public.is_active_member(auth.uid())
);

-- Update messages policies to enforce non-suspended status
DROP POLICY IF EXISTS "Members can insert messages" ON public.messages;
CREATE POLICY "Members can insert messages" 
ON public.messages FOR INSERT TO authenticated 
WITH CHECK (
  auth.uid() = sender_id AND 
  public.is_active_member(auth.uid()) AND
  EXISTS (
    SELECT 1 FROM public.conversation_members 
    WHERE conversation_members.conversation_id = messages.conversation_id 
      AND conversation_members.user_id = auth.uid()
  )
);

-- Update comments policies to enforce non-suspended status
DROP POLICY IF EXISTS "Users can insert comments" ON public.comments;
CREATE POLICY "Users can insert comments" 
ON public.comments FOR INSERT TO authenticated 
WITH CHECK (
  auth.uid() = author_id AND 
  public.is_active_member(auth.uid())
);

-- Update stories policies to enforce non-suspended status
DROP POLICY IF EXISTS "Authors can insert stories" ON public.stories;
CREATE POLICY "Authors can insert stories" 
ON public.stories FOR INSERT TO authenticated 
WITH CHECK (
  auth.uid() = author_id AND 
  public.is_active_member(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 4. IMMUTABLE VIPUL FOUNDER ROOT PRIVILEGE PROTECTION
-- ------------------------------------------------------------------------------

-- Trigger function protecting Vipul's account and super_admin status
CREATE OR REPLACE FUNCTION public.protect_founder_privileges()
RETURNS TRIGGER AS $$
DECLARE
  v_vipul_profile RECORD;
BEGIN
  -- Look up Vipul's user ID
  SELECT id, username INTO v_vipul_profile 
  FROM public.profiles 
  WHERE username = 'vipul';

  IF FOUND THEN
    -- If someone attempts to revoke Vipul's super_admin role
    IF (TG_OP = 'DELETE' AND OLD.user_id = v_vipul_profile.id AND OLD.role = 'super_admin') THEN
      RAISE EXCEPTION 'CRITICAL SECURITY: The Founder (VIPUL) Super Admin role is immutable and cannot be deleted.';
    END IF;

    IF (TG_OP = 'UPDATE' AND OLD.user_id = v_vipul_profile.id AND NEW.role <> 'super_admin') THEN
      RAISE EXCEPTION 'CRITICAL SECURITY: The Founder (VIPUL) Super Admin privileges cannot be downgraded.';
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_founder_roles ON public.user_roles;
CREATE TRIGGER trg_protect_founder_roles
BEFORE UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.protect_founder_privileges();

-- Trigger preventing Vipul's profile from being suspended or renamed
CREATE OR REPLACE FUNCTION public.protect_founder_profile()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.username = 'vipul') THEN
    IF (NEW.username <> 'vipul') THEN
      RAISE EXCEPTION 'Founder username "vipul" cannot be changed.';
    END IF;
    IF (NEW.is_suspended = true) THEN
      RAISE EXCEPTION 'Founder account cannot be suspended.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_founder_profile ON public.profiles;
CREATE TRIGGER trg_protect_founder_profile
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_founder_profile();

-- ------------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKETS & GRANULAR RLS POLICIES
-- ------------------------------------------------------------------------------

-- Ensure storage schema buckets are registered
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('avatars', 'avatars', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('post-media', 'post-media', true, 26214400, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4']),
  ('stories', 'stories', true, 26214400, ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4']),
  ('memories', 'memories', true, 26214400, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('chat-media', 'chat-media', false, 26214400, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS: Avatars
CREATE POLICY "Avatars viewable by all authenticated" 
ON storage.objects FOR SELECT TO authenticated 
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar" 
ON storage.objects FOR INSERT TO authenticated 
WITH CHECK (
  bucket_id = 'avatars' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update/delete their own avatar" 
ON storage.objects FOR ALL TO authenticated 
USING (
  bucket_id = 'avatars' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Storage RLS: Post Media
CREATE POLICY "Post media viewable by authenticated circle" 
ON storage.objects FOR SELECT TO authenticated 
USING (bucket_id = 'post-media');

CREATE POLICY "Users can upload post media to own folder" 
ON storage.objects FOR INSERT TO authenticated 
WITH CHECK (
  bucket_id = 'post-media' AND 
  (storage.foldername(name))[1] = auth.uid()::text AND
  public.is_active_member(auth.uid())
);

-- Storage RLS: Stories
CREATE POLICY "Stories viewable by active circle" 
ON storage.objects FOR SELECT TO authenticated 
USING (bucket_id = 'stories');

CREATE POLICY "Users can upload stories to own folder" 
ON storage.objects FOR INSERT TO authenticated 
WITH CHECK (
  bucket_id = 'stories' AND 
  (storage.foldername(name))[1] = auth.uid()::text AND
  public.is_active_member(auth.uid())
);

-- Storage RLS: Memories
CREATE POLICY "Memories viewable by circle" 
ON storage.objects FOR SELECT TO authenticated 
USING (bucket_id = 'memories');

CREATE POLICY "Members can upload memories" 
ON storage.objects FOR INSERT TO authenticated 
WITH CHECK (
  bucket_id = 'memories' AND 
  public.is_active_member(auth.uid())
);

-- Storage RLS: Chat Media (Private to conversation)
CREATE POLICY "Chat media viewable by conversation participants" 
ON storage.objects FOR SELECT TO authenticated 
USING (
  bucket_id = 'chat-media' AND
  EXISTS (
    SELECT 1 FROM public.conversation_members 
    WHERE conversation_members.conversation_id::text = (storage.foldername(name))[1]
      AND conversation_members.user_id = auth.uid()
  )
);

CREATE POLICY "Chat media uploadable by participants" 
ON storage.objects FOR INSERT TO authenticated 
WITH CHECK (
  bucket_id = 'chat-media' AND
  public.is_active_member(auth.uid()) AND
  EXISTS (
    SELECT 1 FROM public.conversation_members 
    WHERE conversation_members.conversation_id::text = (storage.foldername(name))[1]
      AND conversation_members.user_id = auth.uid()
  )
);
