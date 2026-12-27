# HOMIES KONNEKT — Phased Migration Plan

**Guiding Rule:** Additive, non-destructive evolution. Do not reset the database, rotate keys, or delete existing working Vue/Supabase assets without explicit founder approval.

---

## Phase 0 — Audit & Architecture (Current Phase)
- Inspect repository, branches, routes, migrations, RLS, auth, env vars, and tests.
- Produce `current-state-audit.md`, `target-architecture.md`, `migration-plan.md`, `risk-register.md`, and `implementation-checklist.md`.
- **Exit Gate:** Founder review and approval of target architecture and Phase 1 start.

## Phase 1 — Monorepo Foundation & Design System
- Initialize monorepo workspaces (`apps/web`, `apps/mobile`, `apps/api/contracts`, `packages/design-tokens`, `packages/api-contracts`).
- Keep existing Vue 3 app intact at root (or move to `apps/legacy-vue` only with explicit approval) while standing up `packages/design-tokens` (Chocolate Brown, Mint Green, Warm Cream) and `packages/api-contracts`.
- Set up CI checks (lint, typecheck, test, migration syntax/contract checks).

## Phase 2 — Additive Supabase Schema, PostGIS & RLS
- Add new migration files (`supabase/migrations/`) enabling `postgis` and creating `devices`, `circles`, `circle_members`, `circle_invites`, `locations_latest`, `location_history`, `places`, `geofences`, `sos_events`, `check_ins`, `consent_records`.
- Add strict RLS policies (circle-membership + consent-gated) and `RESTRICTIVE active_members_only` policies.
- Add retention/expiry policies and rollback notes for every migration.
- **No destructive `DROP` on existing tables.**

## Phase 3 — Edge Functions & Location/SOS Engine
- Implement `location-ingest`, `sos-trigger`, `sos-cancel`, `account-export`, `account-delete` in `supabase/functions/`.
- Enforce server-side validation, rate limiting, idempotency keys, and geofence duplicate suppression.
- Add API & RLS integration tests.

## Phase 4 — Next.js Public Website & Protected Admin (`apps/web`)
- Build public website (Home, Features, Privacy, Safety, FAQ, Contact, Legal, Waitlist).
- Build protected Admin Dashboard preserving `member`, `moderator`, `admin`, `super_admin` roles, reusing `invitations`, `reports`, `audit_logs`, `profiles`, `user_roles`, and adding Circle/Safety health views **without** unrestricted user location access.

## Phase 5 — Flutter Mobile MVP (`apps/mobile`)
- Scaffold Flutter app with Riverpod, `go_router`, Freezed, Material 3 tokens, `flutter_secure_storage`, Drift.
- Implement Auth (email/password, OAuth, verification, reset, invite onboarding), Consent flows, Circles, Live Map, Location Engine, Check-ins, SOS, Notifications, Profile/Settings, Account Export/Deletion.

## Phase 6 — Real-Device Verification & Release Hardening
- Physical Android & iOS testing: background location, force-stop, low-power mode, permission revocation, offline recovery, battery impact, push delivery, account deletion.
- Complete threat model, privacy/data-retention policy, App Store / Play Store readiness checklists, and investor/grant technical brief.
