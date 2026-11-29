# 🚀 PRODUCTION DEPLOYMENT RUNBOOK — HOMIES CONNECT

> **Platform:** Homies Connect (Production Release)  
> **Hosting Target:** Cloudflare Pages (Free Tier)  
> **Backend:** Supabase (PostgreSQL + Auth + Storage + Realtime)  
> **Founder & Super Admin:** VIPUL  
> **Target Domain:** `https://homies-connect.pages.dev`

---

## 1. Pre-Deployment Verification Gate

Before proceeding with deployment, verify that the following gates have passed:

- [x] **TypeScript Validation:** `vue-tsc -b` passes with zero errors.
- [x] **Test Suite:** `npm run test` executes with 100% passing tests (12/12).
- [x] **Production Bundle:** `vite build` generates the PWA service worker and precache chunks.
- [x] **Security Audit:** `PRODUCTION_AUDIT.md` review complete.
- [x] **Zero Secret Leakage:** No `service_role` keys or database passwords present in code.
- [x] **Demo Isolation:** Persona switching is strictly disabled in production builds.

---

## 2. Supabase Production Project Setup

1. In your [Supabase Dashboard](https://app.supabase.com/), create or open your production project.
2. In **SQL Editor**, run:
   - `supabase/migrations/20261129_init.sql` (Creates 24 baseline tables, triggers, and base RLS).
   - `supabase/migrations/20261129_production_hardening.sql` (Applies performance indexes, atomic invitation redemption, storage buckets, storage RLS, and Vipul founder protection triggers).
3. In **Authentication** -> **URL Configuration**:
   - Set **Site URL** to: `https://homies-connect.pages.dev`
   - Add **Redirect URLs**:
     - `https://homies-connect.pages.dev/*`
     - `http://localhost:5173/*` (for local development)
4. In **Project Settings** -> **API**:
   - Note the **Project URL** (`https://<project-ref>.supabase.co`).
   - Note the **anon / public** key.

---

## 3. GitHub & Cloudflare Pages CI/CD Setup

1. Push your audited branch to GitHub:
   ```bash
   git add .
   git commit -m "chore: production release hardening v1.0.0"
   git push origin main
   ```

2. In the [Cloudflare Dashboard](https://dash.cloudflare.com/):
   - Go to **Workers & Pages** -> **Create application** -> **Pages** -> **Connect to Git**.
   - Select your `homies-connect` repository.

3. Configure the Build Pipeline:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** `/`

4. Add Production Environment Variables:
   - `VITE_SUPABASE_URL` = `https://<your-project>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<your-supabase-anon-key>`
   - `VITE_APP_TITLE` = `Homies Connect`
   - `VITE_APP_FOUNDER` = `Vipul`
   - `VITE_APP_TAGLINE` = `Stay Connected With Your Loved Ones.`

5. Click **Save and Deploy**. Cloudflare Pages will execute the build and publish the app to edge locations globally.

---

## 4. Bootstrapping VIPUL as Immutable Super Admin

1. After deployment, navigate to `https://homies-connect.pages.dev/register`.
2. Enter the initial master key: `HOMIES-VIPUL-FOUNDER`.
3. Register using:
   - **Full Name:** `Vipul`
   - **Username:** `vipul`
   - **Email:** `vipul@yourdomain.com`
4. In the Supabase Dashboard -> **SQL Editor**, execute:
   ```sql
   SELECT public.bootstrap_vipul_super_admin(
     'vipul@yourdomain.com',
     (SELECT id FROM public.profiles WHERE username = 'vipul')
   );
   ```
5. Log into the platform. Vipul will now have exclusive access to `/admin` (the Super Admin Command Center).
