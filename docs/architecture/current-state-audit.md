# HOMIES KONNEKT — Current-State Audit (Phase 0)

**Company:** VYOM Websolutions Private Limited (Planned Registered Office: Gurugram, Haryana, India)  
**Product:** HOMIES KONNEKT (evolving from **Homies Connect**)  
**Founder / Root Admin:** VIPUL (`vipul`)  
**Audit Date:** 2026-12-28  
**Repository:** `vipulshrivastav710-blip/homies_konnekt` (default branch: `main`, HEAD: `3781494`)

---

## 1. Repository & Branch Inventory

- **Remote Origin:** `https://github.com/vipulshrivastav710-blip/homies_konnekt` (Public)
  > Note: The project brief referenced `vipulshrivastava710-blip/homies_konnekt`; the actual GitHub owner handle is `vipulshrivastav710-blip`.
- **Branches:**
  - `main` (active, HEAD `3781494 Integrate Supabase persistence and harden RLS (#2)`)
  - `remotes/origin/invite-only-admin-security`
  - `remotes/origin/vipulshrivastav710-blip-fix-pages-redirect-loop`
- **Local Untracked Files Preserved:** `OOOO.txt`, `ui ux.jpg` (visual reference)
- **Existing Documentation:** `README.md`, `DATABASE.md`, `DEPLOYMENT.md`, `FINAL_RELEASE_REPORT.md`, `INCIDENT_RESPONSE.md`, `PRODUCTION_AUDIT.md`, `PRODUCTION_DEPLOYMENT.md`, `PRODUCTION_ENVIRONMENT.md`, `PRODUCTION_SECURITY_CHECKLIST.md`, `PRODUCTION_TEST_REPORT.md`, `SECURITY.md`, `SETUP.md`, `SUPABASE_ACTIVATION_GUIDE.md`.

---

## 2. Application Stack & Package Manifest (`package.json`)

- **Package Name:** `homies-connect` (`v1.0.0`, `"type": "module"`)
- **Frontend:** Vue 3 (`^3.5.13`), TypeScript (`^5.7.3`), Vite 6 (`^6.2.0`), `vite-plugin-pwa` (`^0.21.1`)
- **State & Routing:** Pinia (`^3.0.1`), Vue Router (`^4.5.0`)
- **UI & Styling:** Tailwind CSS (`^3.4.17`), `lucide-vue-next` (`^0.475.0`), `@vueuse/core` (`^12.7.0`), `date-fns` (`^4.1.0`), `canvas-confetti` (`^1.9.4`)
- **Backend SDK:** `@supabase/supabase-js` (`^2.49.1`)
- **Testing & Typechecking:** `vitest` (`^5.1.2`), `@vue/test-utils` (`^2.6.0`), `jsdom` (`^31.0.1`), `vue-tsc` (`^2.2.4`)
- **Scripts:** `dev` (`vite`), `build` (`vue-tsc -b && vite build`), `preview` (`vite preview`), `test` (`vitest run`)

---

## 3. Existing Routes (`src/router/index.ts`)

All authenticated routes enforce `auth.isAuthenticated` via `router.beforeEach`; `/admin` additionally enforces `auth.isStaff`.

| Path | Name | Access | View |
|---|---|---|---|
| `/` | `feed` | `requiresAuth` | `FeedView.vue` |
| `/chat` | `chat` | `requiresAuth` | `ChatView.vue` |
| `/moments` | `moments` | `requiresAuth` | `MomentsView.vue` |
| `/memories` | `memories` | `requiresAuth` | `MemoriesView.vue` |
| `/events` | `events` | `requiresAuth` | `EventsView.vue` |
| `/fun` | `fun` | `requiresAuth` | `FunView.vue` |
| `/profile/:username?` | `profile` | `requiresAuth` | `ProfileView.vue` |
| `/admin` | `admin` | `requiresAuth`, `requiresStaff` | `AdminView.vue` |
| `/login` | `login` | Public (redirects if authed) | `LoginView.vue` |
| `/register` | `register` | Public (redirects if authed) | `RegisterView.vue` |
| `/auth/callback` | `auth-callback` | Public OAuth/OTP callback | `AuthCallbackView.vue` |
| `/:pathMatch(.*)*` | Fallback | Redirects to `/` | — |

---

## 4. Visual Identity & Design Tokens (`tailwind.config.js`)

- **Palette:**
  - `chocolate` (`50` `#FDF8F5` → `950` `#190A04`)
  - `mint` (`50` `#F0FDF8` → `950` `#062F22`)
  - `cream` (`50` `#FFFEFC` → `950` `#2E2014`)
- **Typography:** `Plus Jakarta Sans`, `Inter`, `Outfit`, `Cabinet Grotesk`, `Playfair Display`
- **Theme:** `darkMode: 'class'`, glassmorphism utilities (`backdropBlur`, `glow-mint`, `glow-chocolate`).

---

## 5. Authentication, RBAC & Security Posture

- **Auth Providers (`src/stores/auth.ts`):** Email OTP, SMS OTP, and Google OAuth via Supabase Auth, gated by invite-only registration (`check_invitation_code` → `sessionStorage` pending state → `validate_and_redeem_invitation` RPC).
- **Roles (`src/types/index.ts`, `public.user_roles`):** `super_admin`, `admin`, `moderator`, `member`.
- **Dev Preview Fallback:** When `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are unset or placeholders (`hasSupabaseConfiguration`), `src/lib/supabase.ts` creates a placeholder client and stores operate in local preview mode.
- **PWA & Security Headers (`public/_headers`, `vite.config.ts`):**
  - `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(), camera=(), microphone=()`, strict CSP.
  - Workbox `NetworkOnly` for `supabase.co/(rest|auth|storage|realtime)/`.

---

## 6. Supabase Database, Migrations, RLS & Edge Functions

- **Edge Functions:** None present (`supabase/functions/` does not exist).
- **Migrations (`supabase/migrations/`):**
  1. `20261129_init.sql`: 26 tables (`profiles`, `user_roles`, `invitations`, `friendships`, `posts`, `post_likes`, `saved_posts`, `comments`, `conversations`, `conversation_members`, `messages`, `stories`, `story_views`, `albums`, `memories`, `events`, `event_participants`, `polls`, `poll_options`, `poll_votes`, `challenges`, `challenge_participants`, `announcements`, `notifications`, `reports`, `audit_logs`). RLS enabled on all 26 tables. Realtime enabled for `messages`, `conversations`, `notifications`, `posts`, `stories`.
  2. `20261129_production_hardening.sql`: Performance indexes, atomic `validate_and_redeem_invitation`, `is_active_member`, founder protection triggers (`trg_protect_founder_roles`, `trg_protect_founder_profile`), and 5 Storage buckets (`avatars`, `post-media`, `stories`, `memories`, `chat-media`) with folder-scoped RLS.
  3. `20261129170000_invite_auth_hardening.sql`: `SET search_path = ''` on all `SECURITY DEFINER` functions, `check_invitation_code`, `admin_set_user_role`, `admin_set_account_suspended`, `RESTRICTIVE` policy `active_members_only` on all RLS-enabled `public` tables and `storage.objects`.
  4. `20261130180000_store_integration_hardening.sql`: `is_conversation_member`, `create_or_get_direct_conversation`, `create_group_conversation`, `create_community_poll`, revoked direct inserts on `conversations`, `conversation_members`, `poll_options`, `notifications`, and server-side notification triggers.

---

## 7. Environment Variables (`.env.example`)

Only placeholder names are present (no secrets committed):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_APP_TITLE`
- `VITE_APP_FOUNDER`
- `VITE_APP_TAGLINE`

---

## 8. Existing Tests (`tests/`)

Six Vitest test files exist:
- `tests/auth.test.ts`
- `tests/rbac.test.ts`
- `tests/storage.test.ts`
- `tests/supabase-config.test.ts`
- `tests/supabase-migration-contract.test.ts`
- `tests/supabase-store-integration.test.ts`

---

## 9. Gaps vs. Target HOMIES KONNEKT Platform & Local Toolchain

1. **Product Domain Gap:** Existing app is a private social network (feed, stories, memories, events, polls). It has **no** PostGIS, circles (`circles`, `circle_members`, `circle_invites`), location engine (`devices`, `locations_latest`, `location_history`, `places`, `geofences`), safety/SOS (`sos_events`, `check_ins`, `consent_records`), or privacy-preserving admin break-glass workflows.
2. **Platform Gap:** No Flutter mobile app (`apps/mobile`), no Next.js public website + admin (`apps/web`), no shared contracts/tokens (`packages/api-contracts`, `packages/design-tokens`, `apps/api/contracts`), and no Supabase Edge Functions (`supabase/functions`).
3. **Local Toolchain Status:** `node` (`v24.18.0`) and `npm` (`11.16.0`) are installed. `flutter`, `dart`, and `supabase` CLI are **not** currently installed or on `PATH` in this environment.
