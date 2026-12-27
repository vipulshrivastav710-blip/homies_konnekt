# HOMIES KONNEKT — Privacy & Data-Retention Policy (Draft)

**Data Fiduciary:** VYOM Websolutions Private Limited (Planned Registered Office: Gurugram, Haryana, India)  
**Alignment:** India Digital Personal Data Protection (DPDP) Act principles & GDPR data minimization.

## 1. Data Collected & Purpose
- **Identity & Circles:** Account ID, username, full name, circle memberships (strictly for circle coordination).
- **Location Data (Opt-In):** `locations_latest` (1 row per user, overwritten) and optional `location_history` (sampled only when `location_history` consent is granted).
- **Device & Battery:** Collected only when permitted and `share_battery` is enabled.
- **Consent Records:** Immutable log of grant/revoke actions with policy version.

## 2. Retention & Deletion Schedule
- `locations_latest`: Overwritten on update; cleared or hidden immediately on Pause Sharing or account deletion.
- `location_history`: Automatic **30-day TTL** (`expires_at`), purged by `purge_expired_location_history()`.
- `account-export`: Self-service JSON export of profile, circles, consents, history, check-ins, and SOS events.
- `account-delete`: Self-service cascading deletion via `auth.admin.deleteUser` (with founder `vipul` safeguard).
