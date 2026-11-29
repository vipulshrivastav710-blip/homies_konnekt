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
5. Apply `20261129_production_hardening.sql`, then `20261129170000_invite_auth_hardening.sql`, in that order.
6. The final migration makes profile activation invitation-only, restricts authenticated table access to active members, limits role changes to super admins, and adds server-side authorization to admin actions.

---

## 🔐 Step 5: Configure Supabase Auth Providers

In **Authentication -> Providers**, enable:

- **Email** and use an OTP token template (the app accepts email verification codes).
- **Phone** and configure an SMS provider such as Twilio. Supabase sends the SMS OTP.
- **Google** and configure its OAuth client credentials in Supabase; never put the Google client secret in Vite environment variables.

In **Authentication -> URL Configuration**, set the production Site URL to your Pages domain and add these Redirect URLs:

```text
http://localhost:5173/auth/callback
https://<your-pages-domain>/auth/callback
```

For Google OAuth, also add the Supabase-provided Auth callback URL to the Google OAuth client's authorized redirect URIs.

---

## 👑 Step 6: Bootstrap Founder (VIPUL) Super Admin

To securely establish Vipul's account as the initial Super Admin:

1. Before the first registration, create a private one-use founder invitation in the SQL Editor:

   ```sql
   INSERT INTO public.invitations (code, max_uses, status, notes)
   VALUES (
     'HC-' || UPPER(REPLACE(uuid_generate_v4()::text, '-', '')),
     1,
     'active',
     'Founder bootstrap invitation'
   )
   RETURNING code;
   ```

2. Keep the returned code private and use it to register Vipul with one of the enabled OTP/OAuth methods and username `vipul`.
3. In Supabase Dashboard -> **Authentication** -> **Users**, copy the `User UID` generated for Vipul.
4. Run the following SQL query in the **SQL Editor**:

```sql
-- Bootstrap Vipul as the immutable Super Admin
SELECT public.bootstrap_vipul_super_admin(
  '<VIPUL_EMAIL>',
  '<PASTE_VIPUL_USER_UID_HERE>'::uuid
);
```

5. Vipul's account now has permanent root Super Admin privileges.

---

## 💻 Step 7: Run Local Development Server

```bash
npm run dev
```

Open your browser to `http://localhost:5173`. You can now:
- Sign in with email OTP, SMS OTP, or Google.
- Generate new invitation keys from `/admin`.
- Share moments, post in the circle, chat in Homies HQ, and organize events!
