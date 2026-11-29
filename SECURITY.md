# SECURITY ARCHITECTURE & POLICIES 🛡️

**Homies Connect** is built around strict data privacy and security principles. Because it serves as a digital home for a private circle of friends, unauthorized access, content leakage, and privilege escalation are strictly prevented.

---

## 🔐 1. Zero Service-Role Secret Exposure
- Only the Supabase **anon public key** (`VITE_SUPABASE_ANON_KEY`) is bundled with the frontend code.
- The high-privilege **service-role key** is **never** embedded in the repository, frontend builds, or client environment variables.
- All access permissions are enforced directly by PostgreSQL database engine through **Row Level Security (RLS)**.

---

## 🗄️ 2. Comprehensive Row Level Security (RLS)
RLS is explicitly enabled on all 24 exposed tables:

| Table | Policy Highlights |
|---|---|
| `profiles` | Publicly readable by authenticated members. Updatable only by the account owner or Super Admin. |
| `user_roles` | Only Super Admin (**Vipul**) can insert or modify role assignments. |
| `invitations` | Selectable during registration for validation; manageable only by verified staff. |
| `conversations` & `messages` | Strict privacy: Only users present in `conversation_members` can select or insert messages. Non-participants receive 0 rows. |
| `posts` & `comments` | Readable by circle members. Modifiable only by the author or staff moderators. |
| `stories` & `story_views` | Stories automatically become unviewable after 24 hours (`expires_at > NOW()`). Views are visible only to the story author. |
| `audit_logs` | Immutable append-only audit trail readable strictly by Super Admin. |

---

## 👑 3. Founder Privilege Root & Role Integrity
- VIPUL is designated as the immutable root Super Admin.
- The application never hardcodes admin privileges based on a simple client-side string or publicly visible username.
- Roles are queried from the database table `user_roles` using PostgreSQL Security Definer helper functions:
  ```sql
  public.is_super_admin(auth.uid())
  public.is_admin_or_super(auth.uid())
  ```
- The Super Admin cannot be suspended, deleted, or demoted by another user.

---

## 🔑 4. Invite-Only Gatekeeping
- Public registration is closed by default.
- Every registration attempt must supply a valid cryptographic code from the `invitations` table.
- Codes track:
  - `max_uses`: limits the number of friends who can redeem it.
  - `current_uses`: atomically incremented upon verified profile creation.
  - `expires_at`: automated time expiration.
  - `status`: active vs. revoked.

---

## 📍 5. Location Privacy Guarantee
- The application **never** polls or collects background continuous live GPS tracking.
- Location sharing is strictly opt-in and attached only to user-created event records (e.g. coffee shop meeting spot or party address).

---

## 📁 6. Storage & Upload Safeguards
- Allowed file mime types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `video/mp4`.
- Maximum upload size: 10MB per image, 25MB per video.
- All uploads are namespaced by user ID to prevent unauthorized asset overwriting.
