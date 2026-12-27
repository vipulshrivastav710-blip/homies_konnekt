# HOMIES KONNEKT — Investor & Grant Product Brief

**Company:** VYOM Websolutions Private Limited (Planned Registered Office: Gurugram, Haryana, India)  
**Founder:** VIPUL  
**Product:** HOMIES KONNEKT  

## Executive Summary
HOMIES KONNEKT is a privacy-first family and trusted-circle location-sharing platform engineered for global reliability and Indian urban/suburban realities. Unlike surveillance-heavy incumbents, HOMIES KONNEKT enforces consent at the database layer (PostgreSQL Row Level Security), separates live state from opt-in 30-day history, and isolates platform administrators from private user coordinates.

## Technical Differentiators
1. **Database-Enforced Consent:** PostGIS + RLS ensures location reads fail closed when paused or unconsented.
2. **Adaptive Location Engine:** Server-side staleness, spoofing-jump detection, and geofence cooldown suppression reduce battery drain and alert fatigue.
3. **Least-Privilege Operations:** Admins manage abuse, circles, and system health without unrestricted location access; emergency support requires audited break-glass logs.
4. **Honest Safety Design:** Confirm-to-send SOS with explicit non-911/112 clarity, idempotency, and false-alarm cooldowns.

## Status (Verified)
- Core PostgreSQL/PostGIS schema, RLS contracts, Edge Functions, shared design tokens, Next.js web/admin, and Flutter MVP scaffold are implemented in-repo.
- Physical device testing and store submissions are the immediate pre-beta milestones.
