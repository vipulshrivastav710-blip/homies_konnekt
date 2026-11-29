# HOMIES CONNECT 🤎✨

> **"Stay Connected With Your Loved Ones."**  
> *Private Social Networking Platform | Founder: Vipul*

![Homies Connect Official Logo](/assets/logo.jpg)

---

## 🌟 Executive Overview
**Homies Connect** is a private digital home designed exclusively for an intimate circle of friends. It moves away from the toxic, algorithmic public internet and offers a protected space to communicate, share memories, organize meetups, vote on weekend plans, and preserve genuine friendship.

### 🎨 Brand Identity & Design System
- **Product Name**: Homies Connect
- **Tagline**: *"Stay Connected With Your Loved Ones."*
- **Founder & Super Admin**: **Vipul**
- **Color Palette**:
  - **Chocolate Brown** (`#2B1408`, `#190A04`, `#3D1B0B`): Warm, comforting, luxe dark foundation.
  - **Mint Green** (`#6EE7B7`, `#34D399`, `#10B981`): Vibrant, energetic accents and real-time status cues.
  - **Warm Cream** (`#FDFBF7`, `#F5EBE0`, `#FEF3C7`): High-legibility typography and gentle contrast.
- **Aesthetic**: Modern glassmorphism, glowing ambient borders, micro-interactions, mobile-first floating navigation, and desktop responsiveness.

---

## 🚀 Core Features Matrix

### 1. 🔒 Private Membership & Authentication
- **Strict Invite-Only Architecture**: Registration requires a cryptographic invitation code authorized by **Vipul**.
- **Verified Sign-In**: Email OTP, SMS OTP, or Google OAuth; new accounts redeem an invitation only after identity verification.
- **Role-Based Access Control (RBAC)**: `super_admin` (Vipul root), `admin`, `moderator`, and `member`.
- **Database-Enforced Admin Access**: Active-profile checks, restricted role-management RPCs, and PostgreSQL RLS protect admin data and actions.
- **Session Management**: Supabase Auth with automated token refreshing and profile hydration.

### 2. 📰 Social Feed & Timeline
- Rich multimedia posts (text, photos, albums, location tags).
- Post interactions: Hearts (with confetti animations), threaded comments & replies, saves/bookmarks, and circle sharing.
- Content visibility levels: `circle`, `public`, and `private`.
- Moderation reporting system directly connected to the Super Admin Command Center.

### 3. ✨ Homies Moments (24-Hour Disappearing Stories)
- 24-hour ephemeral stories matching Instagram & modern social aesthetics.
- Interactive full-screen story viewer with progress countdowns, emoji quick-reactions, and direct private replies.
- Top carousel tray with glowing gradient rings indicating unseen moments.

### 4. 💬 Real-Time Messaging & Homies HQ
- Real-time chat powered by Supabase Realtime WebSocket engine.
- 1-on-1 private direct messaging and group chat rooms ("The Homies HQ").
- Instant message delivery, image sharing, typing indicators, read receipts, and timestamps.
- Zero eavesdropping: Row Level Security restricts message reads to conversation participants only.

### 5. 📸 Our Memories (Shared Photo Gallery & Albums)
- Communal vaults of road trips, vacations, birthday dinners, and celebrations.
- Categorized photo albums with descriptions, memory dates, and high-resolution photo downloads.

### 6. 📅 Homies Events & Spontaneous Plans
- Schedule formal events (birthdays, house parties, trips) with location tags and start times.
- **Spontaneous Meetup Plans**: Instant call-outs (e.g., "Coffee in 30 mins").
- RSVP Tracking: Going, Interested, and Not Going counters.
- **Privacy Assurance**: Continuous background location is **never** tracked. Location sharing is user-entered and event-specific.

### 7. 🔥 Fun Zone (Polls, Challenges & Leaderboard)
- **Interactive Circle Polls**: Instant community decision-making with live voting bars.
- **Friendship Challenges**: Earn community XP by participating in positive friend challenges.
- **Friendship Leaderboard & Birthday Calendar**: Never miss a friend's special day.

### 8. 🛡️ Vipul's Super Admin Command Center
- **Overview Metrics**: Total members, active online members, pending keys, and reported content.
- **Member Management**: Search, suspend accounts, restore accounts, elevate to moderator/admin.
- **Invitation Key Generator**: Configure usage limits, custom code names, and expiry dates.
- **Content Moderation Queue**: Review reported posts/comments, dismiss, or resolve.
- **Audit Logs**: Immutable log trail of administrative actions.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend Framework** | Vue.js 3 (Composition API, `<script setup lang="ts">`) |
| **Build Tool** | Vite 6 |
| **Language** | TypeScript (Strict Mode) |
| **Styling & Design** | Tailwind CSS + Custom Chocolate & Mint Glassmorphism |
| **State Management** | Pinia (Reactive store architecture) |
| **Icons** | Lucide Icons |
| **Animations & FX** | CSS Keyframe Animations & Canvas Confetti |
| **Backend & Database** | Supabase (PostgreSQL 15+, Auth, Realtime, Storage) |
| **Security** | PostgreSQL Row Level Security (RLS) on all 24 tables |
| **PWA Engine** | `vite-plugin-pwa` with Service Worker offline caching |
| **Hosting & CDN** | Cloudflare Pages (Free tier) with SPA routing |

---

## ⚡ Quick Start

```bash
# Clone the repository
git clone https://github.com/your-username/homies-connect.git
cd homies-connect

# Install dependencies
npm install

# Start local development server
npm run dev
```

Visit `http://localhost:5173` to explore the application.

---

## 📄 License & Ownership
Copyright © 2026 Homies Connect. Founded by **Vipul**. All rights reserved.
