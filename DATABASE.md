# DATABASE SPECIFICATION & SCHEMA REFERENCE 🗄️

**Homies Connect** utilizes PostgreSQL with Supabase extensions.

---

## 📊 Entity Relationship Diagram

```mermaid
erDiagram
    PROFILES ||--o{ USER_ROLES : has
    PROFILES ||--o{ POSTS : authors
    PROFILES ||--o{ COMMENTS : writes
    PROFILES ||--o{ POST_LIKES : likes
    PROFILES ||--o{ STORIES : publishes
    PROFILES ||--o{ MEMORIES : uploads
    PROFILES ||--o{ CONVERSATION_MEMBERS : joins
    PROFILES ||--o{ MESSAGES : sends
    PROFILES ||--o{ EVENTS : organizes
    PROFILES ||--o{ EVENT_PARTICIPANTS : attends
    PROFILES ||--o{ POLL_VOTES : casts

    CONVERSATIONS ||--o{ CONVERSATION_MEMBERS : includes
    CONVERSATIONS ||--o{ MESSAGES : contains

    POSTS ||--o{ COMMENTS : contains
    POSTS ||--o{ POST_LIKES : receives
    POSTS ||--o{ SAVED_POSTS : bookmarked_in

    STORIES ||--o{ STORY_VIEWS : viewed_by

    ALBUMS ||--o{ MEMORIES : contains

    EVENTS ||--o{ EVENT_PARTICIPANTS : gathers

    POLLS ||--o{ POLL_OPTIONS : offers
    POLL_OPTIONS ||--o{ POLL_VOTES : receives
```

---

## 🗂️ Table Summary

1. `profiles`: User identities, usernames, avatars, status messages, and online presence.
2. `user_roles`: Decoupled role assignments (`super_admin`, `admin`, `moderator`, `member`).
3. `invitations`: Cryptographic access keys with usage limits and expirations.
4. `friendships`: Friend requests, accepted friendships, and blocking.
5. `posts`: Circle posts, text, media arrays, location tags, and pinned announcements.
6. `post_likes`: Unique user likes on posts.
7. `saved_posts`: Personal bookmarks.
8. `comments`: Threaded comments and replies on posts.
9. `conversations`: 1-on-1 and group chat rooms.
10. `conversation_members`: Participants in conversations with read status.
11. `messages`: Real-time chat messages, media attachments, and replies.
12. `stories`: 24-hour ephemeral Homies Moments.
13. `story_views`: View tracking and emoji reactions for stories.
14. `albums`: Communal photo albums (trips, dinners, meetups).
15. `memories`: High-resolution photos within albums.
16. `events`: Scheduled meetups, birthday parties, and road trips.
17. `event_participants`: RSVPs (Going, Interested, Not Going).
18. `polls`: Community polls for group decision-making.
19. `poll_options`: Voting choices within a poll.
20. `poll_votes`: Individual votes recorded per member.
21. `challenges`: Friendly circle challenges.
22. `challenge_participants`: Challenge submissions and XP logs.
23. `announcements`: Official broadcasts from Super Admin Vipul.
24. `notifications`: In-app notification alerts for interactions.
25. `reports`: Content and safety flags submitted to Super Admin.
26. `audit_logs`: Immutable security log of administrative actions.

---

## ⚡ Database Triggers & Functions
- `on_post_like_change`: Automatically updates `posts.likes_count` upon INSERT or DELETE.
- `on_post_comment_change`: Automatically updates `posts.comments_count` upon INSERT or DELETE.
- `on_poll_vote_change`: Automatically updates `poll_options.votes_count`.
- `bootstrap_vipul_super_admin`: Initial function to securely assign Super Admin role to Vipul.
- `get_user_role(uuid)`: Security Definer helper returning prioritized role.
