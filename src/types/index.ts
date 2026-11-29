export type UserRole = 'super_admin' | 'admin' | 'moderator' | 'member';

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  cover_url?: string;
  bio?: string;
  status_message?: string;
  is_online?: boolean;
  last_seen?: string;
  invitation_code_used?: string;
  is_verified?: boolean;
  is_suspended?: boolean;
  created_at: string;
  role?: UserRole;
}

export interface Invitation {
  id: string;
  code: string;
  created_by?: string;
  max_uses: number;
  current_uses: number;
  expires_at?: string;
  status: 'active' | 'revoked' | 'expired';
  notes?: string;
  created_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  author?: Profile;
  content: string;
  media_urls: string[];
  media_type: 'text' | 'image' | 'video' | 'mixed';
  likes_count: number;
  comments_count: number;
  shares_count: number;
  visibility: 'circle' | 'public' | 'private';
  is_pinned?: boolean;
  location_tag?: string;
  created_at: string;
  has_liked?: boolean;
  is_saved?: boolean;
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  author?: Profile;
  parent_id?: string;
  content: string;
  likes_count: number;
  created_at: string;
  replies?: Comment[];
}

export interface Story {
  id: string;
  author_id: string;
  author?: Profile;
  media_url: string;
  media_type: 'image' | 'video';
  caption?: string;
  expires_at: string;
  created_at: string;
  views_count?: number;
  viewers?: {
    viewer: Profile;
    reaction?: string;
    viewed_at: string;
  }[];
}

export interface Conversation {
  id: string;
  is_group: boolean;
  name?: string;
  image_url?: string;
  created_by?: string;
  last_message_at: string;
  created_at: string;
  members: Profile[];
  last_message?: Message;
  unread_count?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender?: Profile;
  reply_to_id?: string;
  reply_to?: Message;
  content?: string;
  media_url?: string;
  media_type: 'text' | 'image' | 'video' | 'audio' | 'file';
  is_deleted?: boolean;
  created_at: string;
}

export interface Album {
  id: string;
  title: string;
  description?: string;
  cover_url?: string;
  created_by: string;
  author?: Profile;
  memories_count?: number;
  created_at: string;
}

export interface Memory {
  id: string;
  album_id?: string;
  author_id: string;
  author?: Profile;
  media_url: string;
  caption?: string;
  memory_date: string;
  created_at: string;
}

export interface Event {
  id: string;
  title: string;
  description?: string;
  cover_url?: string;
  event_type: 'birthday' | 'meetup' | 'party' | 'trip' | 'plan' | 'other';
  location_name: string;
  location_address?: string;
  start_time: string;
  end_time?: string;
  created_by: string;
  creator?: Profile;
  is_spontaneous_plan?: boolean;
  created_at: string;
  going_count: number;
  interested_count: number;
  my_status?: 'going' | 'interested' | 'not_going';
}

export interface Poll {
  id: string;
  question: string;
  created_by: string;
  creator?: Profile;
  expires_at?: string;
  is_closed: boolean;
  created_at: string;
  options: {
    id: string;
    poll_id: string;
    option_text: string;
    votes_count: number;
    has_voted?: boolean;
  }[];
  total_votes: number;
  user_voted_option_id?: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  reward_points: number;
  created_by: string;
  creator?: Profile;
  expires_at?: string;
  created_at: string;
  participants_count: number;
  my_submission?: {
    status: 'submitted' | 'verified' | 'completed';
    submission_url?: string;
  };
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'normal' | 'high' | 'urgent';
  is_pinned: boolean;
  created_by: string;
  creator?: Profile;
  created_at: string;
}

export interface AppNotification {
  id: string;
  recipient_id: string;
  actor_id?: string;
  actor?: Profile;
  type: 'friend_request' | 'friend_accept' | 'like' | 'comment' | 'message' | 'event_invite' | 'announcement' | 'poll_vote';
  entity_id?: string;
  entity_type?: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface ContentReport {
  id: string;
  reporter_id: string;
  reporter?: Profile;
  reported_user_id?: string;
  reported_user?: Profile;
  entity_type: 'post' | 'comment' | 'message' | 'user';
  entity_id: string;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  reviewed_by?: string;
  resolution_notes?: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id?: string;
  actor?: Profile;
  action: string;
  target_type: string;
  target_id?: string;
  details?: Record<string, any>;
  created_at: string;
}
