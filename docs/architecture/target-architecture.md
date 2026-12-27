# HOMIES KONNEKT — Target Architecture

**Company:** VYOM Websolutions Private Limited (Gurugram, Haryana, India)  
**Product:** HOMIES KONNEKT — Privacy-First Family & Trusted-Circle Location-Sharing Platform  
**Founder / Root Admin:** VIPUL (`vipul`)

---

## 1. Architectural Principles

1. **Privacy-First & Consent-Enforced:** Location sharing is opt-in, per-circle, revocable in one tap (Pause Sharing), and enforced server-side via PostgreSQL RLS and `consent_records`.
2. **Least-Privilege Administration:** `member`, `moderator`, `admin`, and `super_admin` roles are preserved. Admins **never** have unrestricted access to `locations_latest` or `location_history`; any emergency/support access requires an audited break-glass workflow.
3. **Map-First Clarity & Design Discipline:** Refined Chocolate Brown, Mint Green, and Warm Cream palette with light/dark modes, Material 3 on mobile, and clean, uncluttered responsive layouts on web.
4. **Preserve Working Assets:** Existing Supabase project, `profiles`, `user_roles`, `invitations`, `conversations`, `messages`, `notifications`, `reports`, `audit_logs`, and founder protection triggers remain intact and are extended additively.

---

## 2. Target Monorepo Structure

```text
homies_konnekt/
├── apps/
│   ├── mobile/                 # Flutter (Android & iOS) — Riverpod, go_router, Freezed, Drift
│   ├── web/                    # Next.js (App Router) — Public website + protected Admin Dashboard
│   ├── legacy-vue/             # (Optional phase-out) Preserved Vue 3 app until Next.js parity
│   └── api/
│       └── contracts/          # OpenAPI / JSON Schema / Edge Function payload contracts
├── packages/
│   ├── design-tokens/          # Shared color, typography, spacing, motion tokens (JSON/TS/Dart)
│   └── api-contracts/          # Shared TypeScript types, Zod schemas, RPC & Realtime contracts
├── supabase/
│   ├── migrations/             # Additive SQL migrations (PostGIS, Circles, Location, SOS, Consent)
│   ├── functions/              # Edge Functions (location-ingest, sos-trigger, account-export, account-delete)
│   ├── seed/                   # Non-production seed data
│   └── tests/                  # pgTAP / SQL RLS verification tests
└── docs/
    ├── architecture/           # Audit, target architecture, migration plan, risk register, checklists
    ├── security/               # Threat model, break-glass policy, RLS matrix
    ├── privacy/                # Privacy policy & data-retention draft (DPDP Act / GDPR aligned)
    ├── product/                # Roadmap, SOS & location engine specs
    ├── funding/                # Product brief & non-confidential one-pager
    └── testing/                # Device test matrix, QA & App Store readiness checklists
```

---

## 3. Mobile Architecture (`apps/mobile` — Flutter)

- **Stack:** Flutter stable, Dart, Material 3 custom theme from `packages/design-tokens`, `flutter_riverpod`, `go_router`, `freezed` + `json_serializable`, `flutter_secure_storage`, `drift` (offline queue & local cache only—never storing raw secrets).
- **Feature Modules:** `authentication`, `onboarding`, `circles`, `live_map`, `location`, `safety`, `notifications`, `chat`, `profile`, `settings`.
- **Location & Lifecycle:**
  - Explicit prominent disclosure before requesting background location (Google Play & Apple App Store compliant).
  - Battery-aware adaptive sampling (stationary vs. moving, low-power mode awareness).
  - Graceful degraded UI when permissions are denied, restricted, or revoked.
  - Visible per-circle sharing toggles and global **Pause Sharing** control.
  - **Verification Gate:** Background tracking will not be claimed as working until tested on physical Android and iOS devices.

---

## 4. Web Architecture (`apps/web` — Next.js)

- **Public Website:** Responsive marketing & trust pages (`/`, `/features`, `/privacy`, `/safety`, `/faq`, `/contact`, `/legal/terms`, `/legal/privacy`, waitlist & app store placeholders).
- **Protected Admin Dashboard (`/admin`):**
  - Authenticated via Supabase Auth + server-side role verification (`moderator`, `admin`, `super_admin`).
  - Views: Overview/System Health, Users, Circles, Abuse Reports, Support, Audit Logs.
  - **Location Isolation:** Admin views do **not** query `locations_latest` or `location_history`. Break-glass access (if ever enabled) requires explicit reason, time-bound token, and immutable `audit_logs` entry.

---

## 5. Backend & Data Architecture (Supabase + PostGIS)

- **Extensions:** `uuid-ossp`, `postgis`.
- **Preserved Tables:** `profiles`, `user_roles`, `invitations`, `conversations`, `conversation_members`, `messages`, `notifications`, `reports`, `audit_logs` (plus existing social tables preserved until explicit deprecation).
- **New Core Tables:**
  - `devices` (device registration, OS, push token, battery/permission telemetry)
  - `circles`, `circle_members` (owner/admin/member + per-circle sharing flags), `circle_invites`
  - `locations_latest` (1 row per user/device, PostGIS `GEOGRAPHY(Point, 4326)`, accuracy, speed, heading, battery_pct, `is_paused`, `updated_at`)
  - `location_history` (sampled, consent-gated, TTL/retention-bounded)
  - `places`, `geofences` (PostGIS radius, duplicate-suppression cooldowns)
  - `sos_events` (idempotent key, status `active|cancelled|resolved`, optional location snapshot only if permitted, delivery audit)
  - `check_ins` (user-initiated safe-arrival / manual check-in)
  - `consent_records` (versioned consent for location, background tracking, history retention, notifications)
- **Edge Functions (`supabase/functions/`):**
  - `location-ingest`: Validates coordinates, accuracy, timestamps, staleness, spoofing heuristics, consent, rate limits; updates `locations_latest`, conditionally samples `location_history`, evaluates `geofences` with duplicate suppression.
  - `sos-trigger` / `sos-cancel`: Idempotent SOS lifecycle, trusted-contact/circle fan-out, push retry tracking, never claims 112/911 dispatch without a real integration.
  - `account-export` / `account-delete`: GDPR/DPDP-aligned self-service export and cascading deletion (with founder safeguard).
