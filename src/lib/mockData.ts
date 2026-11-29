import { Profile, Post, Story, Conversation, Message, Event, Poll, Challenge, Announcement, AppNotification, Invitation, ContentReport } from '../types'

export const VIPUL_PROFILE: Profile = {
  id: 'vipul-founder-id',
  username: 'vipul',
  full_name: 'Vipul (Founder)',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  cover_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
  bio: 'Founder of Homies Connect. Building spaces for genuine friendship & real moments.',
  status_message: 'Working on next-gen private circle ☕',
  is_online: true,
  last_seen: new Date().toISOString(),
  is_verified: true,
  created_at: '2026-01-01T00:00:00Z',
  role: 'super_admin'
}

export const SEED_PROFILES: Profile[] = [
  VIPUL_PROFILE,
  {
    id: 'user-roxy',
    username: 'roxy',
    full_name: 'Roxy Martinez',
    avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
    cover_url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=1200&q=80',
    bio: 'Photographer & coffee addict 📸 Exploring the unseen angles.',
    status_message: 'Chasing golden hour ✨',
    is_online: true,
    created_at: '2026-01-05T00:00:00Z',
    role: 'moderator'
  },
  {
    id: 'user-sam',
    username: 'sam',
    full_name: 'Sam Rivera',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    cover_url: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=1200&q=80',
    bio: 'Sound designer & vinyl collector 🎧 Always down for a jam session.',
    status_message: 'Mixing synth beats 🎛️',
    is_online: false,
    last_seen: '15m ago',
    created_at: '2026-01-10T00:00:00Z',
    role: 'member'
  },
  {
    id: 'user-ethan',
    username: 'ethan',
    full_name: 'Ethan Clarke',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    cover_url: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=1200&q=80',
    bio: 'Tech lead & indie hacker. Homies forever 🚀',
    status_message: 'Coding in dark chocolate mode',
    is_online: true,
    created_at: '2026-01-12T00:00:00Z',
    role: 'admin'
  },
  {
    id: 'user-thommy',
    username: 'thommy',
    full_name: 'Thommy Vance',
    avatar_url: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80',
    bio: 'Skate, food, adventure. Keep it real.',
    status_message: 'Out on the ramps 🛹',
    is_online: false,
    created_at: '2026-01-15T00:00:00Z',
    role: 'member'
  },
  {
    id: 'user-hanna',
    username: 'hanna',
    full_name: 'Hanna Schmidt',
    avatar_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    bio: 'Plant mom & visual artist. Living gently 🌿',
    status_message: 'Watercoloring at the park 🎨',
    is_online: true,
    created_at: '2026-01-18T00:00:00Z',
    role: 'member'
  },
  {
    id: 'user-kyle',
    username: 'kyle',
    full_name: 'Kyle Chen',
    avatar_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    bio: 'Weekend chef, avid boardgamer. Let’s host a dinner!',
    status_message: 'Prepping Sunday pasta 🍝',
    is_online: true,
    created_at: '2026-01-20T00:00:00Z',
    role: 'member'
  }
]

export const SEED_POSTS: Post[] = [
  {
    id: 'post-1',
    author_id: 'vipul-founder-id',
    author: VIPUL_PROFILE,
    content: 'Welcome to HOMIES CONNECT! 🤎\n\nOur private sanctuary to share our unfiltered thoughts, organize secret meetups, preserve epic road trip memories, and stay tight no matter where life takes us. Stay Connected With Your Loved Ones.',
    media_urls: ['/assets/ui_reference.jpg'],
    media_type: 'image',
    likes_count: 24,
    comments_count: 6,
    shares_count: 3,
    visibility: 'circle',
    is_pinned: true,
    location_tag: 'Homies Sanctuary',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    has_liked: true,
    is_saved: true
  },
  {
    id: 'post-2',
    author_id: 'user-ethan',
    author: SEED_PROFILES.find(p => p.id === 'user-ethan'),
    content: 'Late night rooftop jam with the crew. Nothing beats good music, mint tea and honest conversations under the city stars 🌃✨',
    media_urls: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80'],
    media_type: 'image',
    likes_count: 18,
    comments_count: 4,
    shares_count: 1,
    visibility: 'circle',
    is_pinned: false,
    location_tag: 'Skyline Terrace',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    has_liked: false,
    is_saved: false
  },
  {
    id: 'post-3',
    author_id: 'user-roxy',
    author: SEED_PROFILES.find(p => p.id === 'user-roxy'),
    content: 'Found our old photo album from the summer 2024 camping trip! Look how messy we all were after setting up the campfire in pouring rain ⛺😂 Uploading the full batch to Memories section!',
    media_urls: ['https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1200&q=80'],
    media_type: 'image',
    likes_count: 31,
    comments_count: 9,
    shares_count: 4,
    visibility: 'circle',
    is_pinned: false,
    location_tag: 'Whispering Pines Camp',
    created_at: new Date(Date.now() - 3600000 * 14).toISOString(),
    has_liked: true,
    is_saved: false
  }
]

export const SEED_STORIES: Story[] = [
  {
    id: 'story-vipul',
    author_id: 'vipul-founder-id',
    author: VIPUL_PROFILE,
    media_url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
    media_type: 'image',
    caption: 'Building our private circle together! 🚀',
    expires_at: new Date(Date.now() + 3600000 * 20).toISOString(),
    created_at: new Date().toISOString(),
    views_count: 14
  },
  {
    id: 'story-roxy',
    author_id: 'user-roxy',
    author: SEED_PROFILES.find(p => p.id === 'user-roxy'),
    media_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
    media_type: 'image',
    caption: 'Sunset vibes with the homies 🌅',
    expires_at: new Date(Date.now() + 3600000 * 16).toISOString(),
    created_at: new Date().toISOString(),
    views_count: 19
  },
  {
    id: 'story-sam',
    author_id: 'user-sam',
    author: SEED_PROFILES.find(p => p.id === 'user-sam'),
    media_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
    media_type: 'image',
    caption: 'New acoustic chord progression 🎸',
    expires_at: new Date(Date.now() + 3600000 * 8).toISOString(),
    created_at: new Date().toISOString(),
    views_count: 11
  },
  {
    id: 'story-hanna',
    author_id: 'user-hanna',
    author: SEED_PROFILES.find(p => p.id === 'user-hanna'),
    media_url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
    media_type: 'image',
    caption: 'Weekend mountain hike ⛰️',
    expires_at: new Date(Date.now() + 3600000 * 22).toISOString(),
    created_at: new Date().toISOString(),
    views_count: 16
  }
]

export const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-group-hq',
    is_group: true,
    name: 'The Homies HQ 🏠',
    image_url: '/assets/logo.jpg',
    created_by: 'vipul-founder-id',
    last_message_at: new Date().toISOString(),
    created_at: '2026-01-01T00:00:00Z',
    members: SEED_PROFILES,
    unread_count: 2,
    last_message: {
      id: 'msg-last-1',
      conversation_id: 'conv-group-hq',
      sender_id: 'user-ethan',
      sender: SEED_PROFILES.find(p => p.id === 'user-ethan'),
      content: 'Who is down for dinner this Saturday at Kyle’s place? 🍕',
      media_type: 'text',
      created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString()
    }
  },
  {
    id: 'conv-dm-roxy',
    is_group: false,
    name: 'Roxy Martinez',
    created_by: 'vipul-founder-id',
    last_message_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    created_at: '2026-01-05T00:00:00Z',
    members: [VIPUL_PROFILE, SEED_PROFILES.find(p => p.id === 'user-roxy')!],
    unread_count: 0,
    last_message: {
      id: 'msg-last-2',
      conversation_id: 'conv-dm-roxy',
      sender_id: 'user-roxy',
      sender: SEED_PROFILES.find(p => p.id === 'user-roxy'),
      content: 'I shared the edited photos in the shared album!',
      media_type: 'text',
      created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString()
    }
  }
]

export const SEED_EVENTS: Event[] = [
  {
    id: 'event-1',
    title: 'Vipul’s Birthday Celebration & Barbecue 🎂🍖',
    description: 'Gathering at the backyard terrace! Live grill, cold drinks, acoustic set by Sam, and classic board games all night.',
    cover_url: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80',
    event_type: 'birthday',
    location_name: 'Vipul’s Terrace Lawn',
    location_address: '14 Whispering Brook Lane, Private Gate',
    start_time: new Date(Date.now() + 86400000 * 4).toISOString(),
    end_time: new Date(Date.now() + 86400000 * 4 + 3600000 * 6).toISOString(),
    created_by: 'vipul-founder-id',
    creator: VIPUL_PROFILE,
    is_spontaneous_plan: false,
    created_at: new Date().toISOString(),
    going_count: 7,
    interested_count: 2,
    my_status: 'going'
  },
  {
    id: 'event-2',
    title: 'Spontaneous Coffee & Ideation Sprint ☕⚡',
    description: 'Casual meetup to catch up, drink warm mint mochas, and talk about upcoming travel plans.',
    cover_url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80',
    event_type: 'plan',
    location_name: 'The Velvet Bean Café',
    location_address: 'Downtown Arts Alley #4',
    start_time: new Date(Date.now() + 3600000 * 3).toISOString(),
    created_by: 'user-ethan',
    creator: SEED_PROFILES.find(p => p.id === 'user-ethan'),
    is_spontaneous_plan: true,
    created_at: new Date().toISOString(),
    going_count: 4,
    interested_count: 3,
    my_status: 'interested'
  }
]

export const SEED_POLLS: Poll[] = [
  {
    id: 'poll-1',
    question: 'Where should we go for our annual Homies Summer Weekend Trip? 🏖️🌲',
    created_by: 'vipul-founder-id',
    creator: VIPUL_PROFILE,
    is_closed: false,
    created_at: new Date(Date.now() - 86400000).toISOString(),
    total_votes: 6,
    user_voted_option_id: 'opt-2',
    options: [
      { id: 'opt-1', poll_id: 'poll-1', option_text: 'Cozy Mountain Cabin & Bonfire 🪵', votes_count: 2, has_voted: false },
      { id: 'opt-2', poll_id: 'poll-1', option_text: 'Coastal Villa & Beach Surfing 🌊', votes_count: 3, has_voted: true },
      { id: 'opt-3', poll_id: 'poll-1', option_text: 'Forest Camping & Kayak River 🚣', votes_count: 1, has_voted: false }
    ]
  }
]

export const SEED_CHALLENGES: Challenge[] = [
  {
    id: 'chal-1',
    title: 'No Social Feeds for 48 Hours (Except Homies!) 📵',
    description: 'Disconnect from the toxic public internet noise. Check in only with your real friends right here.',
    reward_points: 100,
    created_by: 'vipul-founder-id',
    creator: VIPUL_PROFILE,
    participants_count: 6,
    created_at: new Date().toISOString(),
    my_submission: { status: 'completed' }
  }
]

export const SEED_INVITATIONS: Invitation[] = [
  {
    id: 'inv-1',
    code: 'HOMIES-VIPUL-FOUNDER',
    max_uses: 50,
    current_uses: 6,
    status: 'active',
    notes: 'Official Founder Circle Key',
    created_at: '2026-01-01T00:00:00Z'
  },
  {
    id: 'inv-2',
    code: 'INNER-CIRCLE-2026',
    max_uses: 10,
    current_uses: 2,
    status: 'active',
    notes: 'Private invite batch for close friends',
    created_at: '2026-02-01T00:00:00Z'
  }
]

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: '🎉 Homies Connect 2.0 Is Live!',
    content: 'Welcome to our brand new platform! Everything is secured with private invite keys, 24h disappearing stories, live chat, shared memories, and our event calendar. Enjoy our safe digital haven.',
    priority: 'urgent',
    is_pinned: true,
    created_by: 'vipul-founder-id',
    creator: VIPUL_PROFILE,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString()
  }
]

export const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    recipient_id: 'vipul-founder-id',
    actor_id: 'user-roxy',
    actor: SEED_PROFILES.find(p => p.id === 'user-roxy'),
    type: 'like',
    message: 'Roxy loved your welcome post!',
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString()
  },
  {
    id: 'notif-2',
    recipient_id: 'vipul-founder-id',
    actor_id: 'user-ethan',
    actor: SEED_PROFILES.find(p => p.id === 'user-ethan'),
    type: 'event_invite',
    message: 'Ethan marked Going to Vipul’s Birthday Celebration!',
    is_read: false,
    created_at: new Date(Date.now() - 3600000).toISOString()
  }
]

export const SEED_REPORTS: ContentReport[] = [
  {
    id: 'rep-1',
    reporter_id: 'user-sam',
    reporter: SEED_PROFILES.find(p => p.id === 'user-sam'),
    reported_user_id: 'user-thommy',
    reported_user: SEED_PROFILES.find(p => p.id === 'user-thommy'),
    entity_type: 'post',
    entity_id: 'post-99',
    reason: 'Accidental duplicate test photo upload',
    status: 'pending',
    created_at: new Date(Date.now() - 3600000 * 6).toISOString()
  }
]
