"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  TrendingUp,
  TrendingDown,
  Search,
  Trash2,
  Pencil,
  Download,
  Calendar,
  Sparkles,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  getCurrentMonthKey,
  getLocalTodayISO,
  getLocalYesterdayISO,
  shiftMonthKey,
  formatMonthLabel,
  formatDateHeading,
  formatINR,
  PAYMENT_METHODS,
} from "@/lib/format";
import type {
  DashboardPayload,
  TransactionItem,
  CategoryItem,
} from "@/types/finance";
import { SetupBanner } from "./SetupBanner";
import { CategoryCreatorModal } from "./CategoryCreatorModal";
import { ManageCategoriesModal } from "./ManageCategoriesModal";
import { OpeningBalanceModal } from "./OpeningBalanceModal";
import { usePrivacy } from "./PrivacyProvider";
import {
  getCached,
  setCached,
  invalidateAllCache,
  REFRESH_EVENT,
} from "@/lib/client-cache";

export function DashboardClient() {
  const { maskAmount } = usePrivacy();
  const [monthKey, setMonthKey] = useState<string>("");
  const [todayISO, setTodayISO] = useState<string>("");
  const [yesterdayISO, setYesterdayISO] = useState<string>("");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Quick-log transaction form state (auto-fetches today's local date on mount!)
  const [txType, setTxType] = useState<"debit" | "credit">("debit");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState<string>("");
  const [category, setCategory] = useState<string>("Food & Dining");
  const [paymentMethod, setPaymentMethod] = useState<string>("Google Pay");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  // Modals
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [manageCatsOpen, setManageCatsOpen] = useState(false);
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionItem | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "debit" | "credit">("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterMethod, setFilterMethod] = useState<string>("all");

  // Recurring quick-pay state
  const [payingBillId, setPayingBillId] = useState<string | null>(null);

  const fetchDashboard = useCallback(
    async (targetMonth: string, force = false) => {
      const cacheKey = `dashboard:${targetMonth}`;
      if (!force) {
        const cached = getCached<DashboardPayload>(cacheKey);
        if (cached) {
          setNeedsSetup(false);
          setErrorMsg("");
          setData(cached);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      setErrorMsg("");
      try {
        const today = getLocalTodayISO();
        const res = await fetch(
          `/api/dashboard?month=${encodeURIComponent(targetMonth)}&today=${encodeURIComponent(today)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (res.status === 503 && json.error === "MONGODB_NOT_CONFIGURED") {
          setNeedsSetup(true);
          setData(null);
          return;
        }
        if (!res.ok) {
          setErrorMsg(json.message || json.error || "Failed to load dashboard");
          return;
        }
        setNeedsSetup(false);
        setCached(cacheKey, json);
        setData(json);
      } catch {
        setErrorMsg("Could not reach the server. Please check your connection.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const t = getLocalTodayISO();
    setTodayISO(t);
    setYesterdayISO(getLocalYesterdayISO());
    setDate(t);
    setMonthKey(t.slice(0, 7));
  }, []);

  useEffect(() => {
    if (monthKey) {
      fetchDashboard(monthKey);
    }
  }, [monthKey, fetchDashboard]);

  useEffect(() => {
    const onRefresh = () => {
      if (monthKey) fetchDashboard(monthKey, true);
    };
    window.addEventListener(REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(REFRESH_EVENT, onRefresh);
  }, [monthKey, fetchDashboard]);

  // Keep category selection valid when categories load
  useEffect(() => {
    if (data?.categories.length && !data.categories.some((c) => c.name === category)) {
      setCategory(data.categories[0].name);
    }
  }, [data?.categories, category]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    data?.categories.forEach((c) => map.set(c.name, c));
    return map;
  }, [data?.categories]);

  async function handleLogTransaction(e: React.FormEvent) {
    e.preventDefault();
    setFormFeedback(null);

    if (!title.trim()) {
      setFormFeedback({ kind: "err", text: "Please enter an event name." });
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormFeedback({ kind: "err", text: "Enter a valid amount (₹1 or more)." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          amount: amt,
          type: txType,
          category,
          date,
          paymentMethod,
          notes: notes.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormFeedback({ kind: "err", text: json.error || "Failed to save" });
        return;
      }

      const loggedMonth = date.slice(0, 7);
      invalidateAllCache();
      setTitle("");
      setAmount("");
      setNotes("");
      setFormFeedback({
        kind: "ok",
        text: `Logged ${formatINR(amt)} ${txType} for ${date}`,
      });

      if (loggedMonth !== monthKey) {
        setMonthKey(loggedMonth);
      } else {
        await fetchDashboard(monthKey, true);
      }
      setTimeout(() => setFormFeedback(null), 3500);
    } catch {
      setFormFeedback({ kind: "err", text: "Network error while saving." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteTx(id: string) {
    if (!confirm("Delete this transaction? Balances will recalculate immediately.")) {
      return;
    }
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (res.ok) {
      invalidateAllCache();
      await fetchDashboard(monthKey, true);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTx) return;
    const res = await fetch(`/api/transactions/${editingTx._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editingTx.title,
        amount: Number(editingTx.amount),
        type: editingTx.type,
        category: editingTx.category,
        date: editingTx.date,
        paymentMethod: editingTx.paymentMethod,
        notes: editingTx.notes || "",
      }),
    });
    if (res.ok) {
      invalidateAllCache();
      setEditingTx(null);
      await fetchDashboard(monthKey, true);
    }
  }

  async function handleQuickPayBill(billId: string) {
    setPayingBillId(billId);
    try {
      const res = await fetch(`/api/recurring/${billId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date:
            monthKey === getCurrentMonthKey()
              ? getLocalTodayISO()
              : `${monthKey}-01`,
          monthKey,
        }),
      });
      if (res.ok) {
        invalidateAllCache();
        await fetchDashboard(monthKey, true);
      }
    } finally {
      setPayingBillId(null);
    }
  }

  function handleExportCSV() {
    if (!data?.transactions.length) return;
    const headers = [
      "Date",
      "Event Name",
      "Type",
      "Amount (INR)",
      "Category",
      "Payment Method",
      "Notes",
    ];
    const rows = data.transactions.map((t) => [
      t.date,
      `"${(t.title || "").replace(/"/g, '""')}"`,
      t.type,
      t.amount,
      `"${t.category}"`,
      `"${t.paymentMethod || ""}"`,
      `"${(t.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rupeeflow-${monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredTransactions = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.transactions.filter((tx) => {
      if (filterType !== "all" && tx.type !== filterType) return false;
      if (filterCategory !== "all" && tx.category !== filterCategory) return false;
      if (filterMethod !== "all" && tx.paymentMethod !== filterMethod) return false;
      if (
        q &&
        !tx.title.toLowerCase().includes(q) &&
        !tx.category.toLowerCase().includes(q) &&
        !(tx.notes || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, searchQuery, filterType, filterCategory, filterMethod]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<
      string,
      { date: string; items: TransactionItem[]; dayDebit: number; dayCredit: number }
    >();
    for (const tx of filteredTransactions) {
      const g = groups.get(tx.date) ?? {
        date: tx.date,
        items: [],
        dayDebit: 0,
        dayCredit: 0,
      };
      g.items.push(tx);
      if (tx.type === "debit") g.dayDebit += tx.amount;
      else g.dayCredit += tx.amount;
      groups.set(tx.date, g);
    }
    return Array.from(groups.values());
  }, [filteredTransactions]);

  if (needsSetup) {
    return (
      <div className="px-4 py-6">
        <SetupBanner onRetry={() => fetchDashboard(monthKey)} />
      </div>
    );
  }

  const currentMonthKey = todayISO ? todayISO.slice(0, 7) : "";
  const savingsProgress =
    data && data.savingsGoal > 0
      ? Math.min(100, Math.max(0, Math.round((data.monthBalance / data.savingsGoal) * 100)))
      : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Bar: Month Switcher & Quick Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Daily Expense Ledger
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Track every single rupee — auto-synced in real time with MongoDB Atlas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-white p-1 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
              aria-label="Previous month"
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-36 px-3 text-center text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
              aria-label="Next month"
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {currentMonthKey && monthKey && monthKey !== currentMonthKey && (
            <button
              type="button"
              onClick={() => setMonthKey(currentMonthKey)}
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              Jump to Today
            </button>
          )}

          <button
            type="button"
            onClick={() => setLedgerModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-xs hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Wallet className="h-3.5 w-3.5 text-indigo-500" />
            Opening Balance
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* 4 Real-Time KPI Cards (2x2 compact native-app grid on mobile) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {/* This Month Balance */}
        <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3.5 sm:p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Month Balance
            </span>
            <button
              type="button"
              onClick={() => setLedgerModalOpen(true)}
              className="rounded-md bg-indigo-50 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              Edit
            </button>
          </div>
          <p
            className={`mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold tracking-tight tabular-nums ${
              (data?.monthBalance ?? 0) < 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-zinc-900 dark:text-zinc-50"
            }`}
          >
            {loading && !data ? "—" : maskAmount(formatINR(data?.monthBalance ?? 0))}
          </p>
          <p className="mt-1 truncate text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            Open: <span className="font-medium text-zinc-700 dark:text-zinc-300">{maskAmount(formatINR(data?.openingBalance ?? 0))}</span>
          </p>
        </div>

        {/* Total Overall Balance */}
        <div className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-indigo-600 to-violet-600 p-3.5 sm:p-5 text-white shadow-sm shadow-indigo-500/20 dark:border-indigo-500/30">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-indigo-100">
              Total Balance
            </span>
            <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-200" />
          </div>
          <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold tracking-tight tabular-nums">
            {loading && !data ? "—" : maskAmount(formatINR(data?.totalBalance ?? 0))}
          </p>
          <p className="mt-1 truncate text-[11px] sm:text-xs text-indigo-100/90">
            All-time · Live
          </p>
        </div>

        {/* Month Debits */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 sm:p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Spent
            </span>
            <span className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <TrendingDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums">
            {loading && !data ? "—" : maskAmount(formatINR(data?.monthDebits ?? 0))}
          </p>
          <p className="mt-1 truncate text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            Today: <span className="font-medium text-zinc-700 dark:text-zinc-300">{maskAmount(formatINR(data?.todaySpent ?? 0))}</span>
          </p>
        </div>

        {/* Month Credits */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 sm:p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Credits
            </span>
            <span className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
            {loading && !data ? "—" : maskAmount(formatINR(data?.monthCredits ?? 0))}
          </p>
          <p className="mt-1 truncate text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            Saved: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{data?.savingsRate ?? 0}%</span>
          </p>
        </div>
      </div>

      {/* Savings Goal Progress Bar (Creative 2027 Feature) */}
      {data && data.savingsGoal > 0 && (
        <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              🎯 {formatMonthLabel(monthKey)} Savings Target:{" "}
              <strong>{maskAmount(formatINR(data.savingsGoal))}</strong>
            </span>
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              {maskAmount(formatINR(data.monthBalance))} saved ({savingsProgress}%)
            </span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                savingsProgress >= 100
                  ? "bg-emerald-500"
                  : "bg-gradient-to-r from-indigo-500 to-violet-500"
              }`}
              style={{ width: `${savingsProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Upcoming Recurring Bills Strip */}
      {data && data.upcomingBills.length > 0 && (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-500/20 dark:bg-amber-950/20">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <Clock className="h-4 w-4" />
              Pending Recurring Bills for {formatMonthLabel(monthKey)} ({data.upcomingBills.length})
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.upcomingBills.map((bill) => (
              <div
                key={bill._id}
                className="flex items-center gap-3 rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">
                    {bill.title}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Due {bill.dueDay}th · {formatINR(bill.amount)} · {bill.category}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={payingBillId === bill._id}
                  onClick={() => handleQuickPayBill(bill._id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {payingBillId === bill._id ? "Logging..." : "Log Now"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace: Left = Quick Log Form, Right = Transactions Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick Log Transaction Card */}
        <section id="log-form" className="scroll-mt-20 lg:col-span-5 xl:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Log Transaction
            </h2>

            <form onSubmit={handleLogTransaction} className="space-y-4">
              {/* Debit / Credit Toggle */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => setTxType("debit")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-all ${
                    txType === "debit"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Debit (Spent)
                </button>
                <button
                  type="button"
                  onClick={() => setTxType("credit")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-all ${
                    txType === "credit"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  <ArrowDownLeft className="h-4 w-4" />
                  Credit (Received)
                </button>
              </div>

              {/* Event Name */}
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Event Name
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    txType === "debit"
                      ? "e.g., Chai, Swiggy Dinner, Nifty 50 SIP"
                      : "e.g., Freelance Project, Cashback, Refund"
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              {/* Amount & Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g., 1 or 250"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-semibold text-zinc-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                </div>
              </div>

              {/* Quick Date Shortcuts (Today / Yesterday / Past Date hint) */}
              <div className="flex items-center gap-1.5 text-[11px]">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                <button
                  type="button"
                  onClick={() => setDate(todayISO)}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    date === todayISO
                      ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  Today ({todayISO.slice(8)}/{todayISO.slice(5, 7)})
                </button>
                <button
                  type="button"
                  onClick={() => setDate(yesterdayISO)}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    date === yesterdayISO
                      ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  Yesterday
                </button>
                {date !== todayISO && date !== yesterdayISO && (
                  <span className="text-amber-600 dark:text-amber-400">
                    Past/custom date
                  </span>
                )}
              </div>

              {/* Category Selector + Add New Category */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Category
                  </label>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setManageCatsOpen(true)}
                      className="text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                    >
                      Manage
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatModalOpen(true)}
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New
                    </button>
                  </div>
                </div>
                <select
                  value={category}
                  onChange={(e) => {
                    if (e.target.value === "__NEW__") {
                      setCatModalOpen(true);
                    } else {
                      setCategory(e.target.value);
                    }
                  }}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {(data?.categories ?? []).map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                  <option value="__NEW__">+ Add custom category...</option>
                </select>
              </div>

              {/* Payment Method Pills */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Payment Mode
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PAYMENT_METHODS.map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                        paymentMethod === pm
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                          : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {pm}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any quick remark..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              {formFeedback && (
                <p
                  className={`rounded-xl px-3 py-2 text-xs font-medium ${
                    formFeedback.kind === "ok"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                  }`}
                >
                  {formFeedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-50 ${
                  txType === "debit"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {submitting
                  ? "Saving..."
                  : amount && Number(amount) > 0
                  ? `Log ${formatINR(Number(amount))} ${
                      txType === "debit" ? "Debit" : "Credit"
                    }`
                  : `Log ${txType === "debit" ? "Debit" : "Credit"}`}
              </button>
            </form>
          </div>
        </section>

        {/* Transactions Ledger */}
        <section className="lg:col-span-7 xl:col-span-8 space-y-4">
          {/* Search & Filter Toolbar */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events, categories, notes..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 text-xs text-zinc-500">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </div>
                <select
                  value={filterType}
                  onChange={(e) =>
                    setFilterType(e.target.value as "all" | "debit" | "credit")
                  }
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-700 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
                >
                  <option value="all">All Types</option>
                  <option value="debit">Debits Only</option>
                  <option value="credit">Credits Only</option>
                </select>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-700 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
                >
                  <option value="all">All Categories</option>
                  {(data?.categories ?? []).map((c) => (
                    <option key={c._id} value={c.name}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterMethod}
                  onChange={(e) => setFilterMethod(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-700 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
                >
                  <option value="all">All Modes</option>
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleExportCSV}
                  disabled={!data?.transactions.length}
                  title="Export month to CSV"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
              </div>
            </div>
          </div>

          {/* Grouped Daily Transactions List */}
          {loading && !data ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                />
              ))}
            </div>
          ) : groupedByDate.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
              <p className="text-base font-semibold text-zinc-800 dark:text-zinc-200">
                No transactions for {formatMonthLabel(monthKey)} yet
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Log your first ₹1 transaction on the left — today&apos;s date is already selected!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {groupedByDate.map((group) => (
                <div
                  key={group.date}
                  className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      {formatDateHeading(group.date, todayISO, yesterdayISO)}
                    </span>
                    <div className="flex items-center gap-3 text-xs font-medium">
                      {group.dayCredit > 0 && (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          +{formatINR(group.dayCredit)}
                        </span>
                      )}
                      {group.dayDebit > 0 && (
                        <span className="text-rose-600 dark:text-rose-400">
                          -{formatINR(group.dayDebit)}
                        </span>
                      )}
                    </div>
                  </div>

                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {group.items.map((tx) => {
                      const cat = categoryMap.get(tx.category);
                      return (
                        <li
                          key={tx._id}
                          className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                              style={{
                                backgroundColor: `${cat?.color ?? "#6366f1"}20`,
                              }}
                            >
                              {cat?.icon ?? "🏷️"}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {tx.title}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                <span
                                  className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium"
                                  style={{
                                    backgroundColor: `${cat?.color ?? "#6366f1"}18`,
                                    color: cat?.color ?? "#6366f1",
                                  }}
                                >
                                  {tx.category}
                                </span>
                                <span>·</span>
                                <span>{tx.paymentMethod}</span>
                                {tx.notes && (
                                  <>
                                    <span>·</span>
                                    <span className="truncate max-w-44">
                                      {tx.notes}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`text-sm font-bold tabular-nums ${
                                tx.type === "credit"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              }`}
                            >
                              {tx.type === "credit" ? "+" : "-"}
                              {formatINR(tx.amount)}
                            </span>

                            <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => setEditingTx(tx)}
                                aria-label="Edit transaction"
                                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTx(tx._id)}
                                aria-label="Delete transaction"
                                className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Edit Transaction Modal */}
      {editingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Edit Transaction
              </h3>
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTx({ ...editingTx, type: "debit" })}
                  className={`rounded-xl py-2 text-xs font-semibold ${
                    editingTx.type === "debit"
                      ? "bg-rose-600 text-white"
                      : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  Debit
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTx({ ...editingTx, type: "credit" })}
                  className={`rounded-xl py-2 text-xs font-semibold ${
                    editingTx.type === "credit"
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  Credit
                </button>
              </div>
              <input
                type="text"
                value={editingTx.title}
                onChange={(e) =>
                  setEditingTx({ ...editingTx, title: e.target.value })
                }
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={editingTx.amount}
                  onChange={(e) =>
                    setEditingTx({
                      ...editingTx,
                      amount: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                />
                <input
                  type="date"
                  value={editingTx.date}
                  onChange={(e) =>
                    setEditingTx({ ...editingTx, date: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editingTx.category}
                  onChange={(e) =>
                    setEditingTx({ ...editingTx, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                >
                  {(data?.categories ?? []).map((c) => (
                    <option key={c._id} value={c.name}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={editingTx.paymentMethod}
                  onChange={(e) =>
                    setEditingTx({
                      ...editingTx,
                      paymentMethod: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={editingTx.notes || ""}
                onChange={(e) =>
                  setEditingTx({ ...editingTx, notes: e.target.value })
                }
                placeholder="Note"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Category Modal */}
      <CategoryCreatorModal
        open={catModalOpen}
        defaultKind={txType}
        onClose={() => setCatModalOpen(false)}
        onCreated={(newCat) => {
          invalidateAllCache();
          setData((prev) =>
            prev
              ? { ...prev, categories: [...prev.categories, newCat] }
              : prev
          );
          setCategory(newCat.name);
        }}
      />

      {/* Manage (Edit / Delete) Categories Modal */}
      <ManageCategoriesModal
        open={manageCatsOpen}
        categories={data?.categories ?? []}
        onClose={() => setManageCatsOpen(false)}
        onChanged={() => fetchDashboard(monthKey, true)}
        onAddNew={() => setCatModalOpen(true)}
      />

      {/* Opening Balance & Savings Goal Modal */}
      <OpeningBalanceModal
        open={ledgerModalOpen}
        monthKey={monthKey}
        initialOpeningBalance={data?.openingBalance ?? 0}
        initialOpeningNote={data?.openingNote ?? ""}
        initialSavingsGoal={data?.savingsGoal ?? 0}
        onClose={() => setLedgerModalOpen(false)}
        onSaved={() => {
          invalidateAllCache();
          fetchDashboard(monthKey, true);
        }}
      />
    </div>
  );
}
