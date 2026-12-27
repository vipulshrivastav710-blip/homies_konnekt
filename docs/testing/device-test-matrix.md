# HOMIES KONNEKT — Physical Device & QA Test Matrix

**Policy:** Background location tracking must NEVER be claimed as verified until every row below is executed on physical Android and iOS hardware.

| Test Case | Android (Physical) | iOS (Physical) | Expected Result | Status |
|---|---|---|---|---|
| Foreground + Background Permission Grant | Pending device | Pending device | Prominent disclosure shown before OS prompt | Not Run |
| Permission Revocation in OS Settings | Pending device | Pending device | App detects on resume, shows degraded banner | Not Run |
| Force-Stop & Reboot Recovery | Pending device | Pending device | Lifecycle & OS-sanctioned recovery documented | Not Run |
| Low-Power / Battery Saver Mode | Pending device | Pending device | Interval adapts (60s → 300s) | Not Run |
| Offline Queue & Recovery | Pending device | Pending device | Drift queue flushes with idempotency keys | Not Run |
| SOS Trigger & Cancel + Push Delivery | Pending device | Pending device | Circle notified; disclaimer shown; 112/911 not called | Not Run |
| Self-Service Account Deletion | Pending device | Pending device | Auth + profile + locations cascade-deleted | Not Run |
