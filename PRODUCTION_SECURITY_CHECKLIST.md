# 🛡️ PRODUCTION SECURITY CHECKLIST — HOMIES CONNECT

> **Platform:** Homies Connect  
> **Security Clearance:** Level 3 (Hardened Private Circle)  
> **Audit Status:** Certified

---

## 1. Secrets & Credentials Control
- [x] **Zero Service-Role Leakage:** Frontend bundles contain **only** `VITE_SUPABASE_ANON_KEY`.
- [x] **Protected Database Passwords:** No direct Postgres connection strings stored in frontend code.
- [x] **Git Cleanliness:** `.env`, `.env.local`, and build caches are included in `.gitignore`.

---

## 2. Row Level Security (RLS) Matrix
- [x] **`profiles`:** Authenticated read; only owner or staff can update; protected fields (`is_suspended`, `is_verified`, `role`) cannot be self-modified.
- [x] **`user_roles`:** Read allowed for member identification; modifications restricted strictly to `super_admin`. Founder Vipul's role is protected by trigger `trg_protect_founder_roles`.
- [x] **`invitations`:** Table hidden from general member query; read restricted to staff. Validated atomically via PostgreSQL RPC `validate_and_redeem_invitation`.
- [x] **`conversations` & `messages`:** Query and insertion allowed **only** if `auth.uid()` belongs to `conversation_members`. Non-participants are blocked by database RLS.
- [x] **`stories`:** Accessible only while `expires_at > NOW()`. Expired stories are filtered out at both RLS and query layers.
- [x] **`audit_logs`:** Append-only security audit trail; update and delete disabled.

---

## 3. Storage & Media Safeguards
- [x] **Buckets Configured:** `avatars`, `post-media`, `stories`, `memories`, `chat-media`.
- [x] **File Size Enforcement:** Avatars max 5MB; Posts, Stories, and Memories max 25MB.
- [x] **MIME Type Validation:** Client-side and database-level enforcement restricted to `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `video/mp4`.
- [x] **Private Signed URLs:** `chat-media` is private and accessible only via time-limited signed URLs generated for active conversation participants.
- [x] **Path Traversal Protection:** Filenames are sanitized and randomized using `crypto.randomUUID()` to prevent directory traversal.

---

## 4. Abuse Prevention & Account Suspension
- [x] **Suspended User Lockout:** Database RLS function `is_active_member()` prevents suspended users from inserting posts, comments, messages, or stories.
- [x] **Race-Condition-Proof Invites:** PostgreSQL `FOR UPDATE` transaction lock prevents simultaneous redemption of limited-use codes.
- [x] **Continuous Location Tracking Disabled:** The platform **never** tracks background GPS coordinates. Only explicit meeting spots are saved.
- [x] **Demo Isolation:** Persona switcher and quick-login shortcuts are strictly disabled outside development mode.
