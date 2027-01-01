"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  CalendarDays,
  TrendingUp,
  Sparkles,
  CreditCard,
  Target,
  Pencil,
  Check,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import {
  getCurrentMonthKey,
  shiftMonthKey,
  formatMonthLabel,
  formatINR,
} from "@/lib/format";
import { SetupBanner } from "./SetupBanner";
import { usePrivacy } from "./PrivacyProvider";
import {
  getCached,
  setCached,
  invalidateAllCache,
  REFRESH_EVENT,
} from "@/lib/client-cache";

interface AnalyticsPayload {
  monthKey: string;
  year: string;
  summary: {
    openingBalance: number;
    savingsGoal: number;
    totalDebits: number;
    totalCredits: number;
    netBalance: number;
    transactionCount: number;
    avgDailySpend: number;
    investmentTotal: number;
    investmentPercent: number;
    highestSpendCategory: {
      name: string;
      icon: string;
      color: string;
      total: number;
      percent: number;
    } | null;
    highestSpendDay: {
      day: number;
      date: string;
      debit: number;
    } | null;
    weekdayVsWeekend: {
      weekdayTotal: number;
      weekendTotal: number;
      weekdayAvg: number;
      weekendAvg: number;
    };
  };
  categoryBreakdown: Array<{
    _id: string;
    name: string;
    icon: string;
    color: string;
    total: number;
    count: number;
    percent: number;
    monthlyBudget: number;
  }>;
  creditBreakdown: Array<{
    name: string;
    icon: string;
    color: string;
    total: number;
    count: number;
    percent: number;
  }>;
  paymentMethodBreakdown: Array<{
    method: string;
    total: number;
    count: number;
    percent: number;
  }>;
  dailyTrend: Array<{
    day: number;
    date: string;
    debit: number;
    credit: number;
  }>;
  monthlyOverview: Array<{
    monthKey: string;
    label: string;
    openingBalance: number;
    credits: number;
    debits: number;
    netBalance: number;
  }>;
  topExpenses: Array<{
    _id: string;
    title: string;
    amount: number;
    category: string;
    date: string;
    paymentMethod: string;
    icon: string;
    color: string;
  }>;
  budgets: Array<{
    _id: string;
    name: string;
    icon: string;
    color: string;
    monthlyBudget: number;
    spent: number;
  }>;
}

export function AnalyticsClient() {
  const { maskAmount } = usePrivacy();
  const [monthKey, setMonthKey] = useState<string>("");
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Inline budget edit state
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetInput, setBudgetInput] = useState("");

  const fetchAnalytics = useCallback(async (targetMonth: string, force = false) => {
    const cacheKey = `analytics:${targetMonth}`;
    if (!force) {
      const cached = getCached<AnalyticsPayload>(cacheKey);
      if (cached) {
        setNeedsSetup(false);
        setData(cached);
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    try {
      const year = targetMonth.slice(0, 4);
      const res = await fetch(
        `/api/analytics?month=${encodeURIComponent(targetMonth)}&year=${encodeURIComponent(year)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.status === 503 && json.error === "MONGODB_NOT_CONFIGURED") {
        setNeedsSetup(true);
        setData(null);
        return;
      }
      if (res.ok) {
        setNeedsSetup(false);
        setCached(cacheKey, json);
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMonthKey(getCurrentMonthKey());
  }, []);

  useEffect(() => {
    if (monthKey) {
      fetchAnalytics(monthKey);
    }
  }, [monthKey, fetchAnalytics]);

  useEffect(() => {
    const onRefresh = () => {
      if (monthKey) fetchAnalytics(monthKey, true);
    };
    window.addEventListener(REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(REFRESH_EVENT, onRefresh);
  }, [monthKey, fetchAnalytics]);

  async function saveBudget(catId: string) {
    const val = Math.max(0, Number(budgetInput) || 0);
    const res = await fetch(`/api/categories/${catId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthlyBudget: val }),
    });
    if (res.ok) {
      invalidateAllCache();
      setEditingBudgetId(null);
      await fetchAnalytics(monthKey, true);
    }
  }

  if (needsSetup) {
    return (
      <div className="px-4 py-6">
        <SetupBanner onRetry={() => fetchAnalytics(monthKey)} />
      </div>
    );
  }

  const s = data?.summary;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Month Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Spending Analytics
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Deep breakdown of where your money goes — including all your custom categories.
          </p>
        </div>

        <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-white p-1 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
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
            className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 4 Creative Insight Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-500">
            <span>Top Spend Category</span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          {s?.highestSpendCategory ? (
            <>
              <p className="mt-2 truncate text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {s.highestSpendCategory.icon} {s.highestSpendCategory.name}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {maskAmount(formatINR(s.highestSpendCategory.total))} ({s.highestSpendCategory.percent}% of spend)
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">No expenses yet</p>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-500">
            <span>Highest Spend Day</span>
            <CalendarDays className="h-4 w-4 text-rose-500" />
          </div>
          {s?.highestSpendDay ? (
            <>
              <p className="mt-2 text-xl font-bold text-rose-600 dark:text-rose-400">
                {maskAmount(formatINR(s.highestSpendDay.debit))}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                on {s.highestSpendDay.date}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">No expenses yet</p>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-500">
            <span>Invested This Month</span>
            <TrendingUp className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {maskAmount(formatINR(s?.investmentTotal ?? 0))}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {s?.investmentPercent ?? 0}% of total debits
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-500">
            <span>Weekday vs Weekend</span>
            <Sparkles className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Weekday avg:{" "}
            <span className="text-indigo-600 dark:text-indigo-400">
              {maskAmount(formatINR(Math.round(s?.weekdayVsWeekend.weekdayAvg ?? 0)))}
            </span>
          </p>
          <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Weekend avg:{" "}
            <span className="text-rose-600 dark:text-rose-400">
              {maskAmount(formatINR(Math.round(s?.weekdayVsWeekend.weekendAvg ?? 0)))}
            </span>
          </p>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-white dark:bg-zinc-900" />
          <div className="h-80 animate-pulse rounded-2xl bg-white dark:bg-zinc-900" />
        </div>
      ) : (
        <>
          {/* Row 1: Category Donut Chart + Ranked Category Breakdown */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Spending by Category
              </h2>
              <p className="mb-4 text-xs text-zinc-500">
                Total Debits: {maskAmount(formatINR(s?.totalDebits ?? 0))}
              </p>

              {data?.categoryBreakdown.length ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.categoryBreakdown}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={62}
                        outerRadius={105}
                        paddingAngle={2}
                      >
                        {data.categoryBreakdown.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatINR(Number(value))}
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid rgba(113,113,122,0.2)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center text-sm text-zinc-400">
                  Log debit transactions to see category distribution.
                </div>
              )}
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Where You Spent More (Ranked)
              </h2>
              {data?.categoryBreakdown.length ? (
                <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
                  {data.categoryBreakdown.map((cat) => (
                    <div key={cat.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span>{cat.icon}</span>
                          <span className="font-medium text-zinc-900 dark:text-zinc-100">
                            {cat.name}
                          </span>
                          <span className="text-xs text-zinc-400">
                            ({cat.count} {cat.count === 1 ? "entry" : "entries"})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-semibold tabular-nums">
                          <span className="text-zinc-900 dark:text-zinc-100">
                            {formatINR(cat.total)}
                          </span>
                          <span className="w-12 text-right text-xs text-zinc-500">
                            {cat.percent}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, cat.percent)}%`,
                            backgroundColor: cat.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-zinc-400">
                  No category spending data for {formatMonthLabel(monthKey)}.
                </p>
              )}
            </div>
          </div>

          {/* Row 2: Daily Spending Trend */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Daily Cashflow Trend — {formatMonthLabel(monthKey)}
            </h2>
            <p className="mb-4 text-xs text-zinc-500">
              Day-by-day debits vs credits across the month
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.dailyTrend ?? []}>
                  <defs>
                    <linearGradient id="debitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="creditGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => formatINR(Number(value))} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="debit"
                    name="Debits (Spent)"
                    stroke="#f43f5e"
                    fill="url(#debitGrad)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="credit"
                    name="Credits (Income)"
                    stroke="#10b981"
                    fill="url(#creditGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Row 3: 12-Month Year Overview */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {data?.year ?? monthKey.slice(0, 4)} Full-Year Overview
            </h2>
            <p className="mb-4 text-xs text-zinc-500">
              Monthly Credits vs Debits across the year
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.monthlyOverview ?? []}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => formatINR(Number(value))} />
                  <Legend />
                  <Bar
                    dataKey="credits"
                    name="Credits"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="debits"
                    name="Debits"
                    fill="#f43f5e"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Row 4: Payment Modes + Top 5 Biggest Expenses */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-4 flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-indigo-500" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Payment Mode Breakdown
                </h2>
              </div>
              {data?.paymentMethodBreakdown.length ? (
                <div className="space-y-3">
                  {data.paymentMethodBreakdown.map((pm) => (
                    <div key={pm.method} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-zinc-800 dark:text-zinc-200">
                          {pm.method}{" "}
                          <span className="text-xs text-zinc-400">
                            ({pm.count})
                          </span>
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatINR(pm.total)}{" "}
                          <span className="text-xs font-normal text-zinc-500">
                            ({pm.percent}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${Math.min(100, pm.percent)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-zinc-400">
                  No payment mode data yet.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Top 5 Biggest Expenses
              </h2>
              {data?.topExpenses.length ? (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {data.topExpenses.map((tx, idx) => (
                    <li
                      key={tx._id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                            {tx.icon} {tx.title}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {tx.category} · {tx.date} · {tx.paymentMethod}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {formatINR(tx.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-sm text-zinc-400">
                  No expenses logged for this month.
                </p>
              )}
            </div>
          </div>

          {/* Row 5: Category Budgets Manager */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-emerald-500" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Monthly Category Budgets
                </h2>
              </div>
              <span className="text-xs text-zinc-500">
                Click pencil to set/edit monthly limit
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(data?.budgets ?? []).map((b) => {
                const pct =
                  b.monthlyBudget > 0
                    ? Math.round((b.spent / b.monthlyBudget) * 100)
                    : 0;
                const over = b.monthlyBudget > 0 && b.spent > b.monthlyBudget;
                return (
                  <div
                    key={b._id}
                    className="rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {b.icon} {b.name}
                      </span>
                      {editingBudgetId === b._id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            value={budgetInput}
                            onChange={(e) => setBudgetInput(e.target.value)}
                            className="w-20 rounded-lg border border-indigo-400 bg-white px-2 py-0.5 text-xs dark:bg-zinc-900"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => saveBudget(b._id)}
                            className="rounded-md bg-indigo-600 p-1 text-white"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBudgetId(b._id);
                            setBudgetInput(String(b.monthlyBudget || ""));
                          }}
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                        >
                          <Pencil className="h-3 w-3" />
                          {b.monthlyBudget > 0
                            ? formatINR(b.monthlyBudget)
                            : "Set limit"}
                        </button>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-zinc-500">
                        Spent: <strong>{formatINR(b.spent)}</strong>
                      </span>
                      {b.monthlyBudget > 0 && (
                        <span
                          className={`font-semibold ${
                            over
                              ? "text-rose-600 dark:text-rose-400"
                              : pct >= 80
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {pct}%
                        </span>
                      )}
                    </div>

                    {b.monthlyBudget > 0 && (
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                        <div
                          className={`h-full rounded-full ${
                            over
                              ? "bg-rose-500"
                              : pct >= 80
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
