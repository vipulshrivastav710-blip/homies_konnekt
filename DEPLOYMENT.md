# CLOUDFLARE PAGES DEPLOYMENT GUIDE 🌐

Deploy **Homies Connect** to **Cloudflare Pages** on the free tier with automated CI/CD from GitHub.

Proposed URL: `https://homies-connect.pages.dev`

---

## 🧰 Step 1: Push Code to GitHub

1. Initialize Git in the project root (if not already done):
   ```bash
   git init
   git add .
   git commit -m "feat: complete Homies Connect production release"
   ```

2. Create a new private or public repository on GitHub (e.g. `homies-connect`).
3. Connect and push your code:
   ```bash
   git remote add origin https://github.com/your-username/homies-connect.git
   git branch -M main
   git push -u origin main
   ```

---

## ☁️ Step 2: Connect GitHub to Cloudflare Pages

1. Log into your free [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. In the left navigation, go to **Workers & Pages** -> **Create application** -> **Pages** tab.
3. Click **Connect to Git** and authorize your GitHub account.
4. Select the `homies-connect` repository and click **Begin setup**.

---

## ⚙️ Step 3: Configure Build Settings

Configure the deployment settings as follows:

| Field | Setting |
|---|---|
| **Project Name** | `homies-connect` |
| **Production Branch** | `main` |
| **Framework Preset** | `Vite` |
| **Build Command** | `npm run build` |
| **Build Output Directory** | `dist` |
| **Root Directory** | `/` (leave empty) |

---

## 🔑 Step 4: Configure Environment Variables

Under **Environment variables (advanced)**, add:

| Variable Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://your-project-id.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGciOi...` (Your Supabase Anon Key) |
| `VITE_APP_TITLE` | `Homies Connect` |
| `VITE_APP_FOUNDER` | `Vipul` |
| `VITE_APP_TAGLINE` | `Stay Connected With Your Loved Ones.` |

---

## 🚀 Step 5: Deploy & Verify

1. Click **Save and Deploy**.
2. Cloudflare Pages will fetch the code, run `npm run build`, and deploy the production bundle to Cloudflare's global edge network in under 60 seconds.
3. Your app will be live at:
   `https://homies-connect.pages.dev`
4. The included `public/_redirects` ensures all SPA routes (`/chat`, `/moments`, `/events`, `/admin`) reload without 404 errors.

---

## 📱 Step 6: PWA Installation Verification

- On mobile (iOS / Android), tap **Share** -> **Add to Home Screen**.
- The app installs as a standalone native-feeling application with custom icons, chocolate brown splash screen, and offline service worker caching.
