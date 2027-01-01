# RupeeFlow 2027 💸

A fast, privacy-focused, installable **Personal Expense & Wealth Tracker** built with **Next.js (App Router)**, **Tailwind CSS**, **Recharts**, and **MongoDB Atlas**. Track every single rupee — with real-time balances, custom categories, recurring bills, deep spending analytics, dark/light mode, and a native mobile app feel (PWA).

---

## ✨ Features

- **Daily Expense & Income Ledger:** Auto-fetches today's local date with quick `Today` / `Yesterday` shortcuts and a calendar picker for past dates.
- **Real-Time Balances:** Automatically computes **This Month's Balance**, **Total Overall Balance**, **Daily Burn Rate**, and **Savings Rate** on every debit or credit.
- **Monthly Opening Balance & Savings Target:** Set an opening balance (carry-forward / salary) and monthly savings goal with a live progress bar.
- **Custom Categories (Create, Edit & Delete):** Comes pre-seeded with 13 default categories. Add your own categories with custom emoji, chart color, and monthly budget — or rename/delete existing ones (renaming cascades automatically across past transactions & analytics).
- **Dedicated Analytics Page (`/analytics`):**
  - Spending by Category Donut Chart + ranked percentage breakdown
  - Daily Cashflow Trend (Debits vs Credits)
  - 12-Month Full-Year Overview
  - Payment Mode breakdown (Google Pay, Slice, UPI, Cash, Bank Transfer, Card)
  - Top 5 Biggest Expenses, Total Invested, and Weekday vs Weekend spend insights
  - Monthly Category Budgets with live progress bars
- **Recurring Bills & SIPs (`/recurring`):** Track fixed monthly bills/SIPs and log them in one click.
- **Privacy Mode (Eye Toggle):** One-tap eye icon in the header masks sensitive balances (`₹•••••`) when using the app in public.
- **Installable Mobile App (PWA):** Works full-screen on Android, iOS, and Desktop with a native bottom navigation bar, offline-resilient Service Worker caching, and client-side API caching.
- **Dark & Light Mode** + **CSV Export**.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + `next-themes`
- **Database:** MongoDB Atlas (M0 Free Tier) + Mongoose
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

### 3. Set up your own free MongoDB Atlas database

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register).
2. Create a new **Project** and deploy a **Free (`M0`)** cluster (choose a nearby region such as AWS Mumbai `ap-south-1`).
3. Under **Security → Database & Network Access**:
   - **Database Users:** Create a user with a username & password (use only letters/numbers in the password to avoid URL-encoding issues).
   - **IP Access List:** Add your current IP (or **Allow Access from Anywhere** `0.0.0.0/0` if you plan to deploy to Vercel).
4. Click **Connect → Drivers (Node.js)** and copy your `mongodb+srv://...` connection string.

### 4. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Open `.env.local` and paste your MongoDB Atlas URI (replace `<username>`, `<password>`, and cluster host, and include a database name such as `rupeeflow2027`):

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/rupeeflow2027?retryWrites=true&w=majority
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The 13 default categories are automatically seeded on first load!

---

## ☁️ Deploy to Vercel (Free) & Install on Your Phone

1. Fork or push this repo to your own GitHub account.
2. Go to [vercel.com/new](https://vercel.com/new) and import your repository.
3. Under **Environment Variables**, add:
   - **Key:** `MONGODB_URI`
   - **Value:** your MongoDB Atlas connection string
4. Click **Deploy**.
5. *(Make sure `0.0.0.0/0` is added in MongoDB Atlas → **IP Access List** so Vercel can connect.)*

### Install as a Mobile App (PWA)
- **Android (Chrome):** Open your deployed Vercel URL → tap **Install App** in the top bar or bottom banner.
- **iPhone (Safari):** Open your deployed Vercel URL → tap **Share** → **Add to Home Screen**.

---

## 🔒 Privacy & Security Note

- **No personal data or credentials are stored in this repository.** `.env.local` and `*.env` are gitignored.
- This app is designed as a **personal single-user tracker** (no login screen by default). **Keep your deployed Vercel URL private** — anyone with the link to your deployed instance can view/edit your database unless you add authentication.

---

## 📄 License

MIT — feel free to fork, customize, and use it for your own personal finance tracking!
