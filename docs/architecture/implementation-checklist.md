# HOMIES KONNEKT — Implementation Checklist

## Phase 0: Audit & Planning
- [x] Inspect repository, branches, git status, and untracked assets
- [x] Audit `package.json`, routes, auth, RBAC, storage, and `.env.example`
- [x] Audit `supabase/migrations/` schema, RLS, triggers, and Edge Functions
- [x] Produce `docs/architecture/current-state-audit.md`
- [x] Produce `docs/architecture/target-architecture.md`
- [x] Produce `docs/architecture/migration-plan.md`
- [x] Produce `docs/architecture/risk-register.md`
- [x] Produce `docs/architecture/implementation-checklist.md`
- [x] Run existing Vitest suite & Vite build after dependency install

## Phase 1: Foundation & Shared Packages
- [ ] Create `packages/design-tokens` (Chocolate Brown, Mint Green, Warm Cream; light/dark)
- [ ] Create `packages/api-contracts` & `apps/api/contracts`
- [ ] Configure CI workflow (lint, typecheck, unit tests, migration contract tests)

## Phase 2: Backend Schema & RLS (Additive)
- [ ] Enable `postgis` extension in additive migration
- [ ] Create `devices`, `circles`, `circle_members`, `circle_invites` + RLS
- [ ] Create `locations_latest`, `location_history`, `places`, `geofences` + PostGIS indexes + RLS
- [ ] Create `sos_events`, `check_ins`, `consent_records` + RLS
- [ ] Add retention/expiry policies, seed data, and rollback notes
- [ ] Add SQL/RLS security tests

## Phase 3: Edge Functions & Location/SOS Engine
- [ ] Implement `location-ingest` (validation, staleness, spoofing signals, sampling, geofences)
- [ ] Implement `sos-trigger` and `sos-cancel` (idempotency, rate limits, delivery audit)
- [ ] Implement `account-export` and `account-delete`

## Phase 4: Next.js Public Website & Admin (`apps/web`)
- [ ] Build public website (Home, Features, Privacy, Safety, FAQ, Contact, Legal, Waitlist)
- [ ] Build protected Admin Dashboard (Users, Circles, Reports, Support, Health, Audit Logs)
- [ ] Enforce least-privilege (no unrestricted location access; audited break-glass only)

## Phase 5: Flutter Mobile MVP (`apps/mobile`)
- [ ] Scaffold Flutter app (Material 3, Riverpod, `go_router`, Freezed, secure storage, Drift)
- [ ] Implement Auth, Email Verification, Password Reset, Invite/Onboarding, Consent
- [ ] Implement Circles, Live Map, Location Engine, Pause Sharing, Place Alerts, Check-ins
- [ ] Implement SOS flow, Push Notifications, Profile, Settings, Account Export/Deletion

## Phase 6: Real-Device QA & Release Hardening
- [ ] Physical Android & iOS testing (background location, force-stop, low-power, revocation, offline)
- [ ] Complete Threat Model, Privacy/Retention Policy, App Store Readiness Checklist
- [ ] Complete `docs/funding/product-brief.md` and non-confidential one-pager
