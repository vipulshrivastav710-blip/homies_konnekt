# 🚨 INCIDENT RESPONSE & SECURITY RUNBOOK — HOMIES CONNECT

> **Platform:** Homies Connect  
> **Founder & Incident Commander:** VIPUL  
> **Escalation Path:** Super Admin Command Center (`/admin`)

---

## 1. Incident Severity Definitions

| Severity | Definition | Examples | Response Target |
|---|---|---|---|
| **SEV-1 (Critical)** | Data leak, unauthorized access to private chats, or privilege escalation. | Non-member bypasses invitation key; unauthorized user reads private conversation messages. | Immediate (< 1 hour) |
| **SEV-2 (High)** | Platform degradation, Realtime WebSocket outage, or failed media uploads. | Chat messages fail to deliver; Supabase storage quota reached. | < 4 hours |
| **SEV-3 (Medium)** | Non-blocking visual bug, individual post rendering error, or notification delay. | Avatar image fails to render on profile; poll percentage calculation rounding discrepancy. | < 24 hours |

---

## 2. Emergency Operational Procedures

### Incident Scenario A: Compromised Invitation Key
If an invitation code has been leaked to unintended individuals:
1. Log into the **Super Admin Command Center** (`/admin`).
2. Go to the **Invitation Keys** tab.
3. Locate the compromised code and click **Revoke Key**.
4. The database status will instantly update to `revoked`, immediately blocking all future registration attempts using that key.

### Incident Scenario B: Abusive Member or Account Compromise
If an account is compromised or violates community safety:
1. Navigate to `/admin` -> **Member Roster**.
2. Locate the compromised user.
3. Click **Suspend Account**.
4. The database trigger `is_active_member()` immediately revokes their ability to insert posts, send messages, post stories, or comment.
5. In Supabase Dashboard -> **Authentication** -> **Users**, locate the user and click **Revoke Session**.

### Incident Scenario C: Malicious Post or Comment Report
1. Open `/admin` -> **Moderation Reports**.
2. Review the reported entity.
3. Click **Remove & Resolve**. The content is deleted from the public feed and an entry is recorded in `audit_logs`.

### Incident Scenario D: Database Quota Warning
If Supabase storage exceeds 800MB (80% of 1GB free tier):
1. In the Supabase Dashboard -> **Storage**, prune expired stories older than 30 days from the `stories` bucket.
2. In the SQL Editor, execute story prune:
   ```sql
   DELETE FROM public.stories WHERE expires_at < (NOW() - INTERVAL '7 days');
   ```
