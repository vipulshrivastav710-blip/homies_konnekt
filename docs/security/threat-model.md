# HOMIES KONNEKT — Threat Model & Security Controls

**Entity:** VYOM Websolutions Private Limited (Gurugram, Haryana, India)  
**Scope:** Mobile (Android/iOS), Web (`apps/web`), Supabase PostgreSQL + PostGIS, Edge Functions

## 1. Key Assets
- User location coordinates (`locations_latest`, `location_history`)
- Consent & pause state (`consent_records`, `circle_members`)
- SOS events (`sos_events`) and trusted-circle membership (`circles`, `circle_members`)
- Authentication tokens & root founder privileges (`vipul` `super_admin`)

## 2. Threat Matrix & Mitigations
| Threat | Mitigation |
|---|---|
| **Unauthorized location read by non-circle member** | `locations_latest` RLS requires active circle membership + `share_location = true` + `is_paused = false`. |
| **Insider / Admin browsing user locations** | Admin console never queries `locations_latest` or `location_history`; no blanket admin SELECT policy exists. Emergency access requires audited `break_glass_requests`. |
| **Client-side location spoofing / replay** | `location-ingest` Edge Function checks staleness (>15m), future timestamps (>2m), `is_mock_location`, impossible jump speeds (>150 m/s), and rate limits (5s). |
| **Accidental or abusive SOS spam** | Hold-to-confirm UI + 60s server cooldown + `idempotency_key` + `emergency_services_contacted = false` DB constraint. |
| **Privilege escalation / founder takeover** | `user_roles` decoupled from `profiles`; `trg_protect_founder_roles` & `trg_protect_founder_profile` protect `vipul`; `service_role` never in client bundles. |
