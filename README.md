# RupeeFlow 2027 💸

A blazing-fast, offline-first, installable **Personal Expense & Wealth Tracker** built with **Next.js (App Router)**, **Tailwind CSS**, **Recharts**, and **Firebase Cloud Firestore**. Track every single rupee with **0ms optimistic writes**, **real-time cross-device sync**, custom categories, recurring bills, deep analytics, privacy mode, dark/light mode, and a native mobile app feel (PWA).

---

## ✨ Features

- **Instant 0ms Writes & Offline-First PWA:** Powered by Cloud Firestore's persistent IndexedDB cache — log expenses even without internet, and watch them sync automatically across your phone and laptop in real time.
- **Daily Expense & Income Ledger:** Auto-fetches today's local date with quick `Today` / `Yesterday` shortcuts and a calendar picker for past dates.
- **Real-Time Balances:** Automatically computes **This Month's Balance**, **Total Overall Balance**, **Daily Burn Rate**, and **Savings Rate** on every debit or credit.
- **Monthly Opening Balance & Savings Target:** Set an opening balance and monthly savings goal with a live progress bar.
- **Custom Categories (Create, Edit & Delete):** Pre-seeded with 13 default categories. Add your own categories with custom emoji, chart color, and monthly budget — or rename/delete existing ones (renaming cascades automatically across past transactions & analytics).
- **Dedicated Analytics Page (`/analytics`):**
  - Spending by Category Donut Chart + ranked percentage breakdown
  - Daily Cashflow Trend (Debits vs Credits)
  - 12-Month Full-Year Overview
  - Payment Mode breakdown (Google Pay, Slice, UPI, Cash, Bank Transfer, Card)
  - Top 5 Biggest Expenses, Total Invested, and Weekday vs Weekend spend insights
  - Monthly Category Budgets with live progress bars
- **Recurring Bills & SIPs (`/recurring`):** Track fixed monthly bills/SIPs and log them in one click.
- **Privacy Mode (Eye Toggle):** One-tap eye icon in the header masks sensitive balances (`₹•••••`) when using the app in public.
- **Dark & Light Mode** + **CSV Export**.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + `next-themes`
- **Database:** Firebase Cloud Firestore (Spark Free Tier — real-time + IndexedDB offline cache)
- **Charts & Icons:** Recharts + Lucide React

---

## 🚀 Getting Started (Local Setup)

### 1. Clone the repository

```bash
git clone https://github.com/shettyharshith33/Rupee-Flow.git
cd Rupee-Flow
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up your own free Firebase Cloud Firestore database

1. Create a free project at [Firebase Console](https://console.firebase.google.com/).
2. Go to **Build → Firestore Database → Create database** → select **Standard edition** → pick a nearby region (e.g., `asia-south1` Mumbai) → start in **test mode**.
   - *(Tip: Default test mode expires after 30 days. Under **Firestore → Rules**, update the rule or add Firebase Authentication before day 30 so your tracker keeps working all year.)*
3. Go to **Project Settings (⚙️) → Your apps → Add Web App (`</>`)** and copy your `firebaseConfig` values.

### 4. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your Firebase Web App config in `.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the 13 default categories auto-seed into Firestore on first load!

---

## ☁️ Deploy to Vercel (Free) & Install on Your Phone

1. Fork or push this repo to your own GitHub account.
2. Go to [vercel.com/new](https://vercel.com/new) and import your repository.
3. Under **Environment Variables**, add the 6 `NEXT_PUBLIC_FIREBASE_*` keys from `.env.local`.
4. Click **Deploy**.

### Install as a Mobile App (PWA)
- **Android (Chrome):** Open your deployed Vercel URL → tap **Install App** in the top bar or bottom banner.
- **iPhone (Safari):** Open your deployed Vercel URL → tap **Share** → **Add to Home Screen**.

---

## 🔒 Privacy & Security Note

- **No personal data or credentials are stored in this repository.** `.env.local` and `*.env` are gitignored.
- This app is designed as a **personal single-user tracker** (no login screen by default). **Keep your deployed Vercel URL private** or add Firebase Authentication + Security Rules if sharing publicly.

---

## 📄 License

MIT — feel free to fork, customize, and use it for your own personal finance tracking!
