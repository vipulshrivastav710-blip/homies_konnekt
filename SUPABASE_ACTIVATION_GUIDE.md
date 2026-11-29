# HOMIES CONNECT Supabase Production Activation

This guide is based on merged PR [#1](https://github.com/vipulshrivastav710-blip/homies_konnekt/pull/1) and the local production-integration changes. It does not contain project credentials and does not apply any database changes.

## 1. Create and identify the Supabase project

The user reports that the Supabase project `homies-konnekt` has been created and is Healthy. Before applying anything, open that exact project and verify its organization, project reference, and API settings. The project reference and credentials have not been provided to this guide.

1. Do not create another organization or project unless you have verified that `homies-konnekt` is not the intended project.
2. From **Project Settings → API**, obtain the **Project URL** and public **anon/publishable key** for Cloudflare configuration. The project reference is the subdomain in `https://<project-ref>.supabase.co`.
3. Keep the database password and any service-role key private. They are not needed by the browser app.

## 2. Confirm the database is fresh before applying SQL

The repository does not include `supabase/config.toml` or a CLI migration-history setup; the current setup guide applies these SQL files manually in the Supabase SQL Editor. Use a newly provisioned, empty project for this guide.

Before running migrations, use a read-only SQL Editor query:

```sql
SELECT
  to_regclass('public.profiles') AS profiles,
  to_regclass('public.user_roles') AS user_roles,
  to_regclass('public.invitations') AS invitations;

SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
ORDER BY id;
```

On a fresh project, the three `to_regclass` results should be `NULL` and there should be no HOMIES buckets. If any HOMIES tables or buckets already exist, **stop**; do not run the initial schema or hardening scripts until the existing schema, data, and bucket settings have been reviewed and backed up.

The invite-only guarantee is for **HOMIES membership and protected data**: the app checks an invitation before requesting signup, and the database only creates an active profile after verified signup and invitation redemption. Supabase Auth is a public auth API, so a caller bypassing the app could still create an unactivated Auth user; that does not create a profile, grant a role, or pass the active-member RLS policies. If the requirement is to prevent even unactivated Auth records, add a server-side Auth signup hook before launch.

## 3. Apply migrations once, in this order

In **Supabase → SQL Editor**, run the full contents of each file as a separate query and confirm it succeeds before moving to the next:

1. `supabase/migrations/20261129_init.sql`
2. `supabase/migrations/20261129_production_hardening.sql`
3. `supabase/migrations/20261129170000_invite_auth_hardening.sql`
4. `supabase/migrations/20261130180000_store_integration_hardening.sql`

Do not rerun these scripts on an initialized database. The initial schema uses `CREATE TABLE IF NOT EXISTS`, but creates policies without guarding against duplicates. The hardening scripts replace functions and policies, and the production-hardening script upserts storage bucket settings (including public/private status, size limits, and MIME types). They do not contain `DROP TABLE` or `TRUNCATE`, but they intentionally alter access controls and storage configuration. The third migration adds restrictive active-member policies to RLS-enabled public tables and `storage.objects`.

The fourth migration closes direct conversation-membership insertion, routes direct/group conversation creation through authenticated RPCs, enforces private-post visibility, limits poll creation and voting to validated database operations, and replaces arbitrary client notification insertion with database-generated notifications. It must only run after the first three migrations and after confirming the existing schema is the expected HOMIES schema.

## 4. Configure email OTP

In **Authentication → Sign In / Providers → Email**:

1. Ensure email authentication is enabled.
2. Keep new-user signup enabled so invited first-time users can create an Auth identity; membership is gated by the invitation flow and database policies described above.
3. Edit the **Magic Link** email template so it sends a code, for example:

   ```html
   <h2>Homies Connect sign-in code</h2>
   <p>Enter this one-time code: {{ .Token }}</p>
   ```

The app calls Supabase `signInWithOtp` and verifies the entered code as an email OTP. Supabase's default template is a magic link; without the token template, the app's code-entry flow will not match the email sent.

## 5. Configure SMS OTP

In **Authentication → Sign In / Providers → Phone**:

1. Enable phone authentication and phone sign-ups.
2. Configure a supported SMS provider, such as Twilio, using the provider credentials/IDs requested by the Supabase dashboard. Keep those credentials only in the Supabase provider settings—never in Vite variables or source files.
3. Test delivery to a phone number you control. Check applicable country rules and provider costs before enabling broad access.

Users must enter phone numbers in international format, such as `+15551234567`.

## 6. Configure Google OAuth

1. In Google Cloud Console, select or create a Google Cloud project and configure the OAuth consent screen / Google Auth Platform branding and audience.
2. Create an OAuth client with application type **Web application**.
3. Add authorized JavaScript origins:
   - `https://homies-konnektt.pages.dev`
   - `http://localhost:5173` only if local development sign-in is needed.
4. In Supabase **Authentication → Sign In / Providers → Google**, copy the callback URL shown by Supabase. Add that exact value to the Google OAuth client's **Authorized redirect URIs**. It is normally `https://<project-ref>.supabase.co/auth/v1/callback`; use the dashboard-provided value.
5. Enter the Google client ID and client secret in Supabase's Google provider settings. Do not put the client secret in Cloudflare or the repository.
6. Ensure the Google OAuth consent configuration includes the basic `openid`, email, and profile scopes.

## 7. Set Supabase redirect URLs

In **Authentication → URL Configuration**:

- Set **Site URL** to `https://homies-konnektt.pages.dev`.
- Add these exact redirect URLs:

  ```text
  https://homies-konnektt.pages.dev/auth/callback
  http://localhost:5173/auth/callback
  ```

The local URL is optional for local development. Do not add broad wildcards for production preview URLs; add only specific preview URLs if they are deliberately used.

The application constructs its callback as the current site's origin plus `/auth/callback`.

## 8. Configure Cloudflare Pages

In Cloudflare, select the Pages project connected to `vipulshrivastav710-blip/homies_konnekt`, then open **Settings → Variables and Secrets**. Add the following for the **Production** environment (and Preview only if previews should connect to this Supabase project):

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | The project's public anon/publishable key |

These are build-time Vite variables. The anon/publishable key is public; database security depends on RLS. **Never add the Supabase `service_role` key, database password, or Google client secret.**

Use the Pages build settings:

- Framework: Vue / Vite
- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`

Save the variables and redeploy from `main`. The project is Cloudflare Pages; do not use `npx wrangler deploy` for this site.

## 9. Create the founder invitation and bootstrap VIPUL

After all three migrations succeed, run this once in the SQL Editor to generate a one-use invitation:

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

Keep the returned code private. In the deployed app, open `/register`, select Email OTP, SMS OTP, or Google, enter this invitation, and register with the username `vipul`. Complete the OTP/OAuth verification.

Then open **Authentication → Users**, copy VIPUL's user UID, and run in the SQL Editor:

```sql
SELECT public.bootstrap_vipul_super_admin(
  '<VIPUL_EMAIL>',
  '<VIPUL_AUTH_USER_UID>'::uuid
);
```

Use the email on VIPUL's Supabase Auth account; the function verifies it when supplied and requires the profile username to be exactly `vipul`. If the account has no email (for example, phone-only), pass `NULL` as the first argument. The function is not executable by `anon` or `authenticated`; run it from the Supabase SQL Editor, not the browser app. Sign out and sign back in after bootstrapping.

## 10. Verify the activation

Run these read-only checks in the SQL Editor:

```sql
SELECT schemaname, tablename, permissive, roles, cmd
FROM pg_policies
WHERE policyname = 'active_members_only'
ORDER BY schemaname, tablename;

SELECT
  has_function_privilege(
    'authenticated',
    'public.bootstrap_vipul_super_admin(text,uuid)',
    'EXECUTE'
  ) AS authenticated_can_bootstrap,
  has_function_privilege(
    'service_role',
    'public.bootstrap_vipul_super_admin(text,uuid)',
    'EXECUTE'
  ) AS service_role_can_bootstrap;

SELECT policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'conversation_members'
ORDER BY policyname;

SELECT id, public
FROM storage.buckets
WHERE id IN ('chat-media', 'avatars', 'post-media', 'stories', 'memories')
ORDER BY id;
```

Expected: `active_members_only` is restrictive for authenticated access on the RLS-enabled public tables and `storage.objects`; `authenticated_can_bootstrap` is `false`; `service_role_can_bootstrap` is `true`; no authenticated INSERT policy exists on `conversation_members`; `chat-media` is private. The `avatars`, `post-media`, `stories`, and `memories` buckets are public in the current migration and their object URLs are accessible to anyone who has them.

Then verify through the deployed app:

1. A visitor without a valid invitation cannot activate a HOMIES profile or access protected app data or `/admin`. A direct Supabase Auth API request may create an unactivated Auth user, but that user must have no profile or app access.
2. VIPUL can sign in and open `/admin`.
3. VIPUL can generate an invitation; a new account can join only with that invitation.
4. A regular member cannot open `/admin` or change roles; only the super admin can change roles. Admin/super-admin suspension operations remain protected by the database RPCs.

## Official references

- [Supabase email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [Supabase phone sign-in](https://supabase.com/docs/guides/auth/phone-login)
- [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
- [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [Cloudflare Pages build configuration and variables](https://developers.cloudflare.com/pages/configuration/build-configuration/)
