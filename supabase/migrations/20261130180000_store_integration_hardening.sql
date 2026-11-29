-- Restrict private conversation membership changes to trusted RPCs.
CREATE OR REPLACE FUNCTION public.is_conversation_member(
  target_conversation_id UUID,
  target_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT target_user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.conversation_members AS member
      WHERE member.conversation_id = target_conversation_id
        AND member.user_id = target_user_id
    );
$$;

REVOKE ALL ON FUNCTION public.is_conversation_member(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_member(UUID, UUID) TO authenticated;

DROP POLICY IF EXISTS "Active members can view circle posts" ON public.posts;
CREATE POLICY "Active members can view circle posts"
ON public.posts FOR SELECT TO authenticated
USING (
  author_id = auth.uid()
  OR visibility <> 'private'
  OR public.is_staff(auth.uid())
);

DROP POLICY IF EXISTS "Comments viewable by authenticated" ON public.comments;
CREATE POLICY "Comments viewable by authenticated"
ON public.comments FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.posts AS post
    WHERE post.id = comments.post_id
      AND (
        post.author_id = auth.uid()
        OR post.visibility <> 'private'
        OR public.is_staff(auth.uid())
      )
  )
);

DROP POLICY IF EXISTS "Users can insert comments" ON public.comments;
CREATE POLICY "Users can insert comments"
ON public.comments FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND EXISTS (
    SELECT 1
    FROM public.posts AS post
    WHERE post.id = comments.post_id
      AND (
        post.author_id = auth.uid()
        OR post.visibility <> 'private'
        OR public.is_staff(auth.uid())
      )
  )
);

DROP POLICY IF EXISTS "Authors or staff can update/delete comments" ON public.comments;
CREATE POLICY "Authors or staff can delete comments"
ON public.comments FOR DELETE TO authenticated
USING (auth.uid() = author_id OR public.is_staff(auth.uid()));
REVOKE UPDATE ON public.comments FROM anon, authenticated;

DROP POLICY IF EXISTS "Likes viewable by authenticated" ON public.post_likes;
DROP POLICY IF EXISTS "Users can toggle own likes" ON public.post_likes;
CREATE POLICY "Members can view likes on visible posts"
ON public.post_likes FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.posts AS post
    WHERE post.id = post_likes.post_id
      AND (
        post.author_id = auth.uid()
        OR post.visibility <> 'private'
        OR public.is_staff(auth.uid())
      )
  )
);
CREATE POLICY "Members can like visible posts"
ON public.post_likes FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.posts AS post
    WHERE post.id = post_likes.post_id
      AND (
        post.author_id = auth.uid()
        OR post.visibility <> 'private'
        OR public.is_staff(auth.uid())
      )
  )
);
CREATE POLICY "Users can remove their own likes"
ON public.post_likes FOR DELETE TO authenticated
USING (user_id = auth.uid());
REVOKE UPDATE ON public.post_likes FROM anon, authenticated;

DROP POLICY IF EXISTS "Users can request friendship" ON public.friendships;
CREATE POLICY "Users can request friendship"
ON public.friendships FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = requester_id
  AND requester_id <> addressee_id
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS recipient
    WHERE recipient.id = addressee_id
      AND recipient.is_suspended IS FALSE
  )
);

DROP POLICY IF EXISTS "Users can update their friendship status" ON public.friendships;
CREATE POLICY "Addressees can respond to pending friendship requests"
ON public.friendships FOR UPDATE TO authenticated
USING (auth.uid() = addressee_id AND status = 'pending')
WITH CHECK (
  auth.uid() = addressee_id
  AND status IN ('accepted', 'rejected', 'blocked')
);
REVOKE UPDATE ON public.friendships FROM anon, authenticated;
GRANT UPDATE (status) ON public.friendships TO authenticated;

REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (username, full_name, avatar_url, cover_url, bio, status_message)
ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Conversation members can view conversation" ON public.conversations;
CREATE POLICY "Conversation members can view conversation"
ON public.conversations FOR SELECT TO authenticated
USING (public.is_conversation_member(id, auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can create conversation" ON public.conversations;
REVOKE INSERT ON public.conversations FROM anon, authenticated;

DROP POLICY IF EXISTS "Members can view conversation members" ON public.conversation_members;
CREATE POLICY "Members can view conversation members"
ON public.conversation_members FOR SELECT TO authenticated
USING (public.is_conversation_member(conversation_id, auth.uid()));

DROP POLICY IF EXISTS "Users can be added to conversations" ON public.conversation_members;
REVOKE INSERT ON public.conversation_members FROM anon, authenticated;

DROP POLICY IF EXISTS "Members can view messages" ON public.messages;
CREATE POLICY "Members can view messages"
ON public.messages FOR SELECT TO authenticated
USING (public.is_conversation_member(conversation_id, auth.uid()));

DROP POLICY IF EXISTS "Members can insert messages" ON public.messages;
CREATE POLICY "Members can insert messages"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND public.is_conversation_member(conversation_id, auth.uid())
);

CREATE OR REPLACE FUNCTION public.create_or_get_direct_conversation(target_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  conversation_id UUID;
  target_name TEXT;
  target_avatar TEXT;
BEGIN
  IF current_user_id IS NULL OR target_user_id IS NULL OR current_user_id = target_user_id THEN
    RAISE EXCEPTION 'A different active member is required to start a direct conversation.';
  END IF;

  IF NOT public.is_active_member(current_user_id) THEN
    RAISE EXCEPTION 'An active membership is required to start a conversation.';
  END IF;

  SELECT full_name, avatar_url
  INTO target_name, target_avatar
  FROM public.profiles
  WHERE id = target_user_id
    AND is_suspended IS FALSE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected account is not an active member.';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      LEAST(current_user_id::TEXT, target_user_id::TEXT) || ':' ||
      GREATEST(current_user_id::TEXT, target_user_id::TEXT),
      0
    )
  );

  SELECT conversation.id
  INTO conversation_id
  FROM public.conversations AS conversation
  WHERE conversation.is_group IS FALSE
    AND EXISTS (
      SELECT 1 FROM public.conversation_members AS member
      WHERE member.conversation_id = conversation.id
        AND member.user_id = current_user_id
    )
    AND EXISTS (
      SELECT 1 FROM public.conversation_members AS member
      WHERE member.conversation_id = conversation.id
        AND member.user_id = target_user_id
    )
    AND (
      SELECT COUNT(*)
      FROM public.conversation_members AS member
      WHERE member.conversation_id = conversation.id
    ) = 2
  ORDER BY conversation.created_at
  LIMIT 1;

  IF conversation_id IS NOT NULL THEN
    RETURN conversation_id;
  END IF;

  INSERT INTO public.conversations (is_group, name, image_url, created_by)
  VALUES (FALSE, target_name, target_avatar, current_user_id)
  RETURNING id INTO conversation_id;

  INSERT INTO public.conversation_members (conversation_id, user_id)
  VALUES (conversation_id, current_user_id), (conversation_id, target_user_id);

  RETURN conversation_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_group_conversation(
  group_name TEXT,
  member_ids UUID[],
  group_image TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  conversation_id UUID;
  clean_name TEXT := TRIM(group_name);
  all_member_ids UUID[];
BEGIN
  IF current_user_id IS NULL OR NOT public.is_active_member(current_user_id) THEN
    RAISE EXCEPTION 'An active membership is required to create a group.';
  END IF;

  IF clean_name IS NULL OR LENGTH(clean_name) < 1 OR LENGTH(clean_name) > 100 THEN
    RAISE EXCEPTION 'Group name must contain between 1 and 100 characters.';
  END IF;

  SELECT ARRAY_AGG(DISTINCT member_id ORDER BY member_id)
  INTO all_member_ids
  FROM UNNEST(COALESCE(member_ids, ARRAY[]::UUID[]) || ARRAY[current_user_id]) AS supplied(member_id);

  IF CARDINALITY(all_member_ids) < 2 OR CARDINALITY(all_member_ids) > 100 THEN
    RAISE EXCEPTION 'A group must have between 2 and 100 members.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM UNNEST(all_member_ids) AS requested(user_id)
    LEFT JOIN public.profiles AS profile ON profile.id = requested.user_id
    WHERE profile.id IS NULL OR profile.is_suspended IS DISTINCT FROM FALSE
  ) THEN
    RAISE EXCEPTION 'All selected accounts must be active members.';
  END IF;

  INSERT INTO public.conversations (is_group, name, image_url, created_by)
  VALUES (TRUE, clean_name, NULLIF(TRIM(group_image), ''), current_user_id)
  RETURNING id INTO conversation_id;

  INSERT INTO public.conversation_members (conversation_id, user_id, role)
  SELECT
    conversation_id,
    member_id,
    CASE WHEN member_id = current_user_id THEN 'admin' ELSE 'member' END
  FROM UNNEST(all_member_ids) AS group_member(member_id);

  RETURN conversation_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_or_get_direct_conversation(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_group_conversation(TEXT, UUID[], TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_or_get_direct_conversation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_group_conversation(TEXT, UUID[], TEXT) TO authenticated;

DROP POLICY IF EXISTS "Chat media viewable by conversation participants" ON storage.objects;
CREATE POLICY "Chat media viewable by conversation participants"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'chat-media'
  AND public.is_conversation_member((storage.foldername(name))[1]::UUID, auth.uid())
);

DROP POLICY IF EXISTS "Chat media uploadable by participants" ON storage.objects;
CREATE POLICY "Chat media uploadable by participants"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'chat-media'
  AND public.is_conversation_member((storage.foldername(name))[1]::UUID, auth.uid())
);

CREATE OR REPLACE FUNCTION public.create_community_poll(
  poll_question TEXT,
  option_texts TEXT[]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  poll_id UUID;
  clean_question TEXT := TRIM(poll_question);
BEGIN
  IF current_user_id IS NULL OR NOT public.is_active_member(current_user_id) THEN
    RAISE EXCEPTION 'An active membership is required to create a poll.';
  END IF;

  IF clean_question IS NULL OR LENGTH(clean_question) < 1 OR LENGTH(clean_question) > 500 THEN
    RAISE EXCEPTION 'Poll question must contain between 1 and 500 characters.';
  END IF;

  IF COALESCE(CARDINALITY(option_texts), 0) < 2 OR CARDINALITY(option_texts) > 10
    OR EXISTS (SELECT 1 FROM UNNEST(option_texts) AS option_text WHERE LENGTH(TRIM(option_text)) = 0) THEN
    RAISE EXCEPTION 'A poll must have between 2 and 10 non-empty options.';
  END IF;

  INSERT INTO public.polls (question, created_by)
  VALUES (clean_question, current_user_id)
  RETURNING id INTO poll_id;

  INSERT INTO public.poll_options (poll_id, option_text, sort_order)
  SELECT poll_id, TRIM(option_text), (ordinality - 1)::INT
  FROM UNNEST(option_texts) WITH ORDINALITY AS options(option_text, ordinality);

  RETURN poll_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_community_poll(TEXT, TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_community_poll(TEXT, TEXT[]) TO authenticated;
REVOKE INSERT ON public.poll_options FROM anon, authenticated;
REVOKE UPDATE ON public.poll_votes FROM anon, authenticated;
GRANT UPDATE (option_id) ON public.poll_votes TO authenticated;

DROP POLICY IF EXISTS "Users can vote in polls" ON public.poll_votes;
CREATE POLICY "Users can vote in active polls"
ON public.poll_votes FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1
    FROM public.polls AS poll
    JOIN public.poll_options AS option ON option.poll_id = poll.id
    WHERE poll.id = poll_votes.poll_id
      AND option.id = poll_votes.option_id
      AND poll.is_closed IS FALSE
      AND (poll.expires_at IS NULL OR poll.expires_at > NOW())
  )
);

DROP POLICY IF EXISTS "Users can update own poll vote" ON public.poll_votes;
CREATE POLICY "Users can update own poll vote"
ON public.poll_votes FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1
    FROM public.polls AS poll
    JOIN public.poll_options AS option ON option.poll_id = poll.id
    WHERE poll.id = poll_votes.poll_id
      AND option.id = poll_votes.option_id
      AND poll.is_closed IS FALSE
      AND (poll.expires_at IS NULL OR poll.expires_at > NOW())
  )
);

CREATE OR REPLACE FUNCTION public.handle_poll_vote_counter()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.poll_options SET votes_count = votes_count + 1 WHERE id = NEW.option_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.poll_options
    SET votes_count = GREATEST(votes_count - 1, 0)
    WHERE id = OLD.option_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.option_id IS DISTINCT FROM NEW.option_id THEN
    UPDATE public.poll_options
    SET votes_count = GREATEST(votes_count - 1, 0)
    WHERE id = OLD.option_id;
    UPDATE public.poll_options SET votes_count = votes_count + 1 WHERE id = NEW.option_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS on_poll_vote_change ON public.poll_votes;
CREATE TRIGGER on_poll_vote_change
AFTER INSERT OR UPDATE OF option_id OR DELETE ON public.poll_votes
FOR EACH ROW EXECUTE FUNCTION public.handle_poll_vote_counter();

CREATE OR REPLACE FUNCTION public.update_conversation_last_message_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.conversations
  SET last_message_at = NOW(), updated_at = NOW()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_message_update_conversation_timestamp ON public.messages;
CREATE TRIGGER on_message_update_conversation_timestamp
AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.update_conversation_last_message_at();

DROP POLICY IF EXISTS "System/users can insert notifications" ON public.notifications;
REVOKE INSERT ON public.notifications FROM anon, authenticated;
REVOKE UPDATE ON public.notifications FROM anon, authenticated;
GRANT UPDATE (is_read) ON public.notifications TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_post_like()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  post_author_id UUID;
BEGIN
  SELECT author_id INTO post_author_id
  FROM public.posts
  WHERE id = NEW.post_id;

  IF post_author_id IS NOT NULL AND post_author_id <> NEW.user_id THEN
    INSERT INTO public.notifications (recipient_id, actor_id, type, entity_id, entity_type, message)
    VALUES (post_author_id, NEW.user_id, 'like', NEW.post_id, 'post', 'liked your post');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_post_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  post_author_id UUID;
BEGIN
  SELECT author_id INTO post_author_id
  FROM public.posts
  WHERE id = NEW.post_id;

  IF post_author_id IS NOT NULL AND post_author_id <> NEW.author_id THEN
    INSERT INTO public.notifications (recipient_id, actor_id, type, entity_id, entity_type, message)
    VALUES (post_author_id, NEW.author_id, 'comment', NEW.post_id, 'post', 'commented on your post');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_conversation_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.notifications (recipient_id, actor_id, type, entity_id, entity_type, message)
  SELECT member.user_id, NEW.sender_id, 'message', NEW.conversation_id, 'conversation', 'sent you a message'
  FROM public.conversation_members AS member
  JOIN public.profiles AS profile ON profile.id = member.user_id
  WHERE member.conversation_id = NEW.conversation_id
    AND member.user_id <> NEW.sender_id
    AND profile.is_suspended IS FALSE;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_friendship_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (recipient_id, actor_id, type, entity_id, entity_type, message)
    VALUES (NEW.addressee_id, NEW.requester_id, 'friend_request', NEW.id, 'friendship', 'sent you a friend request');
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'accepted' THEN
    INSERT INTO public.notifications (recipient_id, actor_id, type, entity_id, entity_type, message)
    VALUES (NEW.requester_id, NEW.addressee_id, 'friend_accept', NEW.id, 'friendship', 'accepted your friend request');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_poll_vote()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  poll_creator_id UUID;
BEGIN
  SELECT created_by INTO poll_creator_id
  FROM public.polls
  WHERE id = NEW.poll_id;

  IF poll_creator_id IS NOT NULL AND poll_creator_id <> NEW.user_id THEN
    INSERT INTO public.notifications (recipient_id, actor_id, type, entity_id, entity_type, message)
    VALUES (poll_creator_id, NEW.user_id, 'poll_vote', NEW.poll_id, 'poll', 'voted in your poll');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_announcement()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.notifications (recipient_id, actor_id, type, entity_id, entity_type, message)
  SELECT profile.id, NEW.created_by, 'announcement', NEW.id, 'announcement', NEW.title
  FROM public.profiles AS profile
  WHERE profile.is_suspended IS FALSE
    AND profile.id <> NEW.created_by;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_post_like_notify ON public.post_likes;
CREATE TRIGGER on_post_like_notify
AFTER INSERT ON public.post_likes
FOR EACH ROW EXECUTE FUNCTION public.notify_post_like();

DROP TRIGGER IF EXISTS on_post_comment_notify ON public.comments;
CREATE TRIGGER on_post_comment_notify
AFTER INSERT ON public.comments
FOR EACH ROW EXECUTE FUNCTION public.notify_post_comment();

DROP TRIGGER IF EXISTS on_message_notify ON public.messages;
CREATE TRIGGER on_message_notify
AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.notify_conversation_message();

DROP TRIGGER IF EXISTS on_friendship_notify ON public.friendships;
CREATE TRIGGER on_friendship_notify
AFTER INSERT OR UPDATE OF status ON public.friendships
FOR EACH ROW EXECUTE FUNCTION public.notify_friendship_change();

DROP TRIGGER IF EXISTS on_poll_vote_notify ON public.poll_votes;
CREATE TRIGGER on_poll_vote_notify
AFTER INSERT ON public.poll_votes
FOR EACH ROW EXECUTE FUNCTION public.notify_poll_vote();

DROP TRIGGER IF EXISTS on_announcement_notify ON public.announcements;
CREATE TRIGGER on_announcement_notify
AFTER INSERT ON public.announcements
FOR EACH ROW EXECUTE FUNCTION public.notify_announcement();

REVOKE ALL ON FUNCTION public.notify_post_like() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_post_comment() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_conversation_message() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_friendship_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_poll_vote() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_announcement() FROM PUBLIC, anon, authenticated;
