# SETUP GUIDE — HOMIES CONNECT 🚀

This document provides step-by-step instructions to get **Homies Connect** running locally and connected to your free-tier Supabase project.

---

## 📋 Prerequisites
1. **Node.js**: v18.0.0 or later (v20+ recommended).
2. **npm** or **pnpm**.
3. A free **Supabase** account ([supabase.com](https://supabase.com)).
4. Modern Web Browser (Chrome, Safari, Edge, Firefox).

---

## 🛠️ Step 1: Install Dependencies

```bash
cd "d:\homies Konnect"
npm install
```

---

## 🗄️ Step 2: Configure Supabase Project

1. Log in to [Supabase](https://app.supabase.com) and click **New project**.
2. Name the project `homies-connect` and choose a secure database password.
3. Once the database is provisioned (1-2 minutes):
   - Go to **Project Settings** -> **API**.
   - Copy **Project URL** (`https://<project-ref>.supabase.co`).
   - Copy **anon / public** API key (`eyJhbGci...`).

---

## 📄 Step 3: Configure Environment Variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` and fill in your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here
VITE_APP_TITLE="Homies Connect"
VITE_APP_FOUNDER="Vipul"
VITE_APP_TAGLINE="Stay Connected With Your Loved Ones."
```

*(Note: Never expose the Supabase `service_role` secret in this frontend configuration).*

---

## 📦 Step 4: Apply Database Schema & Migrations

1. Go to your Supabase Dashboard -> **SQL Editor**.
2. Click **New query**.
3. Open `supabase/migrations/20261129_init.sql` from this repository.
4. Paste the entire SQL content into the Supabase SQL Editor and click **Run**.
5. All 24 tables, Row Level Security policies, indexes, automated triggers, and Realtime publications will be created instantly.

---

## 👑 Step 5: Bootstrap Founder (VIPUL) Super Admin

To securely establish Vipul's account as the initial Super Admin:

1. Register an account on the application with email (e.g., `vipul@homiesconnect.com`) and username `vipul`.
2. In Supabase Dashboard -> **Authentication** -> **Users**, copy the `User UID` generated for Vipul.
3. Run the following SQL query in the **SQL Editor**:

```sql
-- Bootstrap Vipul as the immutable Super Admin
SELECT public.bootstrap_vipul_super_admin(
  'vipul@homiesconnect.com', 
  '<PASTE_VIPUL_USER_UID_HERE>'::uuid
);
```

4. Vipul's account now has permanent root Super Admin privileges.

---

## 💻 Step 6: Run Local Development Server

```bash
npm run dev
```

Open your browser to `http://localhost:5173`. You can now:
- Log in or test demo accounts.
- Generate new invitation keys from `/admin`.
- Share moments, post in the circle, chat in Homies HQ, and organize events!
