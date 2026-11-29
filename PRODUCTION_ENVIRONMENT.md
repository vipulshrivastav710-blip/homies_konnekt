# 🌐 PRODUCTION ENVIRONMENT SPECIFICATION — HOMIES CONNECT

> **Platform:** Homies Connect  
> **Target Cloud Environment:** Cloudflare Pages + Supabase Managed PostgreSQL

---

## 1. Environment Variable Reference

| Variable Name | Environment | Required | Description | Example Value |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | Production & Local | **YES** | Supabase Project REST / Auth base URL | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Production & Local | **YES** | Supabase Anonymous Client Key (Public-safe via RLS) | `eyJhbGciOi...` |
| `VITE_APP_TITLE` | Production & Local | Optional | App display header title | `Homies Connect` |
| `VITE_APP_FOUNDER` | Production & Local | Optional | Founder identifier | `Vipul` |
| `VITE_APP_TAGLINE` | Production & Local | Optional | Brand tagline | `Stay Connected With Your Loved Ones.` |

---

## 2. Quota Management & Free-Tier Boundaries

| Service | Free-Tier Allocation | Homies Connect Usage Pattern | Hardening Policy |
|---|---|---|---|
| **Cloudflare Pages** | Unlimited requests, 500 builds/month, 100 custom domains | SPA static file serving (HTML, JS, CSS, PWA assets) | Global CDN edge caching with zero backend cold-starts. |
| **Supabase Database** | 500 MB PostgreSQL storage | Profiles, posts, comments, messages, events, polls | Automated cleanup of 24h expired story records; efficient foreign key indexes. |
| **Supabase Storage** | 1 GB file storage | Photos and short video moments | Maximum file sizes enforced (5MB avatar, 25MB media); auto-compression advised. |
| **Supabase Auth** | 50,000 Monthly Active Users | Private circle accounts | Invite-only gatekeeping prevents unauthorized account proliferation. |
| **Supabase Realtime** | 200 Concurrent WebSocket connections | Active chat rooms and notifications | Auto-unsubscribe on component unmount (`chatStore.unsubscribe()`). |

---

## 3. Database Backup & Disaster Recovery

1. **Daily Logical Backups (Supabase):**
   - In Supabase Dashboard -> **Database** -> **Backups**, automated 7-day rolling backups are enabled by default.
2. **Manual Schema Snapshot:**
   - To export the latest database snapshot:
     ```bash
     # Using Supabase CLI
     supabase db dump -f homies_backup_$(date +%Y%m%d).sql
     ```
3. **Recovery Procedure:**
   - In the event of a disaster, restore the SQL dump into a new Supabase project and point the Cloudflare Pages `VITE_SUPABASE_URL` to the restored instance.
