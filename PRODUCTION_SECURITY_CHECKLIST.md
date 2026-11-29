# 🛡️ PRODUCTION SECURITY CHECKLIST — HOMIES CONNECT

> **Platform:** Homies Connect  
> **Security Scope:** Repository configuration and migration source
> **Audit Status:** Not production-certified; apply and verify the migrations before launch

---

This checklist documents the intended controls in the repository. The Supabase project has not been connected to or modified in this work, so live schema, policy, bucket, and provider settings remain unverified.

## 1. Secrets & Credentials Control
- [x] **Zero Service-Role Leakage:** Frontend bundles contain **only** `VITE_SUPABASE_ANON_KEY`.
- [x] **Protected Database Passwords:** No direct Postgres connection strings stored in frontend code.
- [x] **Git Cleanliness:** `.env`, `.env.local`, and build caches are included in `.gitignore`.

---

## 2. Row Level Security (RLS) Matrix
- [x] **`profiles`:** Authenticated read; updates are limited to public profile fields; suspension and verification fields cannot be changed through the client.
- [x] **`user_roles`:** Members can read their own role; staff can read roles; role changes use protected admin operations. Founder Vipul's role is protected by trigger `trg_protect_founder_roles`.
- [x] **`invitations`:** Table hidden from general member query; read restricted to staff. Validated atomically via PostgreSQL RPC `validate_and_redeem_invitation`.
- [x] **`conversations` & `messages`:** Membership insertion is revoked for clients; membership changes are made by authenticated, active-member RPCs. Reads and message inserts require current membership.
- [x] **Private posts:** `visibility = 'private'` posts and their comments/likes are limited to the author and staff; circle/public posts remain visible to active members.
- [x] **Polls:** Creation is atomic through an RPC; votes must match an open poll option and are limited to one vote per member.
- [x] **Notifications:** Client insertion is revoked; database triggers create notifications for supported events. Members can update only their own read flag.
- [x] **`stories`:** Accessible only while `expires_at > NOW()`. Expired stories are filtered out at both RLS and query layers.
- [x] **`audit_logs`:** Member updates and deletes are denied by RLS; staff inserts are attributed to the authenticated staff member.

---

## 3. Storage & Media Safeguards
- [x] **Buckets Configured:** `avatars`, `post-media`, `stories`, `memories`, `chat-media`.
- [x] **File Size Enforcement:** Avatars max 5MB; Posts, Stories, and Memories max 25MB.
- [x] **MIME Type Validation:** Client-side and database-level enforcement restricted to `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `video/mp4`.
- [x] **Private Signed URLs:** `chat-media` is private and uploaded/read only by conversation members; signed URLs are short-lived. The chat is not end-to-end encrypted.
- [x] **Public Media Buckets:** `avatars`, `post-media`, `stories`, and `memories` are configured as public buckets in the migration; anyone with an object URL can read those files.
- [x] **Path Traversal Protection:** Filenames are sanitized and randomized using `crypto.randomUUID()` to prevent directory traversal.

---

## 4. Abuse Prevention & Account Suspension
- [x] **Suspended User Lockout:** Database RLS function `is_active_member()` prevents suspended users from inserting posts, comments, messages, or stories.
- [x] **Race-Condition-Proof Invites:** PostgreSQL `FOR UPDATE` transaction lock prevents simultaneous redemption of limited-use codes.
- [x] **Continuous Location Tracking Disabled:** The platform **never** tracks background GPS coordinates. Only explicit meeting spots are saved.
- [x] **Demo Isolation:** Persona switcher and quick-login shortcuts are strictly disabled outside development mode.
