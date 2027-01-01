# RupeeFlow 2027 💸

**RupeeFlow 2027** is a fast, offline-first, installable **Personal Expense & Wealth Tracker** built with **Next.js** and **Firebase Cloud Firestore**. Log every single ₹1 transaction in seconds with real-time balances, custom categories (create/edit/delete), monthly opening balances & savings goals, recurring bills/SIPs, rich spending analytics, privacy mode (eye toggle), dark/light mode, and a native mobile app feel (PWA) — 100% free to self-host.

### What You Get
- **0ms Instant Writes & Offline Support:** Works even without internet (IndexedDB cache) and syncs live across your phone & laptop.
- **Daily Ledger:** Auto-fetches today's local date, supports past dates, debit/credit tracking, payment modes (Google Pay, Slice, UPI, Cash, Card, Bank), search/filters, and CSV export.
- **Analytics (`/analytics`):** Category donut chart, daily cashflow trend, 12-month overview, payment mode breakdown, top 5 expenses, weekday vs weekend spend, investments tracker, and monthly category budgets.
- **Recurring Bills (`/recurring`):** Track monthly rent, WiFi, EMIs, or SIPs and log them in one tap.
- **Privacy Eye Toggle & Installable Mobile App (PWA):** Hide sensitive balances (`₹•••••`) in public and install full-screen on Android, iPhone, or Desktop.

---

## 🚀 Step-by-Step Setup Guide

Anyone can run their own private instance of RupeeFlow in **~5 minutes for free** using Firebase Spark (Free Tier) + Vercel Hobby (Free Tier).

### Prerequisites
- [Node.js 18+](https://nodejs.org/) installed on your computer
- A free [Google / Firebase account](https://console.firebase.google.com/)
- A free [GitHub](https://github.com/) & [Vercel](https://vercel.com/) account (for hosting & installing on your phone)

---

### Step 1: Clone the Repository & Install Dependencies

```bash
git clone https://github.com/shettyharshith33/Rupee-Flow.git
cd Rupee-Flow
npm install
```

---

### Step 2: Create a Free Firebase Project

1. Go to **[console.firebase.google.com](https://console.firebase.google.com/)** and sign in with Google.
2. Click **Create a Firebase project** (or **Add project**).
3. Enter a project name (e.g., `RupeeFlow 2027`) and click **Continue**.
4. Google Analytics is optional (you can toggle it off) → click **Create project** → **Continue**.

![Step 1: Create a Firebase Project](./docs/images/step1-firebase-project.jpg)

---

### Step 3: Create Your Cloud Firestore Database

1. In the left sidebar of your Firebase project, open **Build → Firestore Database**.
2. Click **Create database** and keep **Standard edition**.
3. Choose the **Location** closest to you (e.g., **`asia-south1 (Mumbai)`** for India) and click **Next**.
4. Select **Start in test mode** and click **Create**.

![Step 2: Create Cloud Firestore Database](./docs/images/step2-firestore-database.jpg)

> **Important (30-Day Test Mode Note):** Firebase's default "test mode" rule expires after **30 days**. Before day 30, go to **Firestore Database → Rules** in Firebase Console and update the expiration date (or add Firebase Authentication) so your tracker continues working smoothly all year.

---

### Step 4: Register a Web App & Configure `.env.local`

1. Click the **⚙️ gear icon** next to *Project Overview* (top left) → **Project settings**.
2. Scroll down to **Your apps** and click the **`</>` (Web)** icon.
3. Enter an app nickname (e.g., `RupeeFlow Web`) and click **Register app**.
4. Copy the 6 values from the `firebaseConfig` snippet shown on screen.

![Step 3: Copy Firebase Web Config to .env.local](./docs/images/step3-firebase-config.jpg)

5. In the root of your cloned project, copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

6. Open `.env.local` and paste your 6 Firebase values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

7. Start the app locally to verify everything works:

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** — the 13 default categories will automatically seed into your Firestore database on first load!

---

### Step 5: Host for Free on Vercel & Install as a Mobile App (PWA)

Browsers require **HTTPS** to install a Progressive Web App on your phone. Deploying to Vercel takes ~1 minute:

1. **Fork** this repository (or push your own copy to GitHub).
2. Go to **[vercel.com/new](https://vercel.com/new)**, sign in with GitHub, find **`Rupee-Flow`**, and click **Import**.
3. Expand **Environment Variables** and add all **6 `NEXT_PUBLIC_FIREBASE_*` keys** from your `.env.local`.
4. Click **Deploy** and wait ~45 seconds for your live `https://your-app.vercel.app` URL.
5. **Install on your phone:**
   - **Android (Chrome):** Open your Vercel URL → tap **Install App** in the top bar or bottom banner.
   - **iPhone (Safari):** Open your Vercel URL → tap **Share** → **Add to Home Screen**.

![Step 4: Deploy on Vercel and Install PWA](./docs/images/step4-vercel-deploy.jpg)

---

## 🔒 Privacy & Security

- **No personal data or secrets are stored in this repository.** `.env.local` and `*.env` are gitignored.
- Each user connects their **own** Firebase project.
- RupeeFlow is designed as a **personal single-user app** (no login screen by default) — **keep your deployed Vercel URL private** so only you can access your data.

---

## 🛠️ Tech Stack

- **Next.js 16** (App Router, TypeScript) · **Tailwind CSS v4** · **Recharts** · **Lucide React**
- **Firebase Cloud Firestore** (Spark Free Tier: 1 GiB storage, 50K reads/day, 20K writes/day, offline IndexedDB cache)

## 📄 License

MIT — free to fork, customize, and use for your own personal finance tracking.
