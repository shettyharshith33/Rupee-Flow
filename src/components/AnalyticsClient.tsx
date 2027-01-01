"use client";

import { useState, useEffect, useMemo } from "react";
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
import { updateCategory } from "@/lib/firestore-data";
import { useFinanceStore } from "./FinanceStoreProvider";
import { SetupBanner } from "./SetupBanner";
import { usePrivacy } from "./PrivacyProvider";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function AnalyticsClient() {
  const { maskAmount } = usePrivacy();
  const {
    configured,
    loading,
    categories,
    transactions: allTransactions,
    ledgers,
    reconnect,
  } = useFinanceStore();

  const [monthKey, setMonthKey] = useState<string>("");
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetInput, setBudgetInput] = useState("");

  useEffect(() => {
    setMonthKey(getCurrentMonthKey());
  }, []);

  const analytics = useMemo(() => {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return null;

    const year = monthKey.slice(0, 4);
    const monthTxs = allTransactions.filter((t) => t.monthKey === monthKey);
    const yearTxs = allTransactions.filter((t) => t.monthKey.startsWith(`${year}-`));
    const catMap = new Map(categories.map((c) => [c.name, c]));

    const debitCatTotals = new Map<string, { total: number; count: number }>();
    const paymentTotals = new Map<string, { total: number; count: number }>();

    let totalDebits = 0;
    let totalCredits = 0;
    let weekdaySpend = 0;
    let weekendSpend = 0;
    const weekdayDays = new Set<string>();
    const weekendDays = new Set<string>();
    let investmentTotal = 0;

    const [yNum, mNum] = monthKey.split("-").map(Number);
    const daysInMonth = new Date(yNum, mNum, 0).getDate();
    const dailyMap = new Map<
      number,
      { day: number; date: string; debit: number; credit: number }
    >();
    for (let d = 1; d <= daysInMonth; d++) {
      dailyMap.set(d, {
        day: d,
        date: `${monthKey}-${String(d).padStart(2, "0")}`,
        debit: 0,
        credit: 0,
      });
    }

    for (const tx of monthTxs) {
      const dayNum = Number(tx.date.slice(8, 10));
      const dayEntry = dailyMap.get(dayNum);

      if (tx.type === "debit") {
        totalDebits += tx.amount;
        if (dayEntry) dayEntry.debit += tx.amount;

        const prev = debitCatTotals.get(tx.category) ?? { total: 0, count: 0 };
        debitCatTotals.set(tx.category, {
          total: prev.total + tx.amount,
          count: prev.count + 1,
        });

        const method = tx.paymentMethod || "Other";
        const prevMethod = paymentTotals.get(method) ?? { total: 0, count: 0 };
        paymentTotals.set(method, {
          total: prevMethod.total + tx.amount,
          count: prevMethod.count + 1,
        });

        const [ty, tm, td] = tx.date.split("-").map(Number);
        const dow = new Date(ty, tm - 1, td).getDay();
        if (dow === 0 || dow === 6) {
          weekendSpend += tx.amount;
          weekendDays.add(tx.date);
        } else {
          weekdaySpend += tx.amount;
          weekdayDays.add(tx.date);
        }

        if (tx.category.toLowerCase().includes("invest")) {
          investmentTotal += tx.amount;
        }
      } else {
        totalCredits += tx.amount;
        if (dayEntry) dayEntry.credit += tx.amount;
      }
    }

    const categoryBreakdown = Array.from(debitCatTotals.entries())
      .map(([name, stat]) => {
        const meta = catMap.get(name);
        return {
          _id: meta?._id ?? "",
          name,
          icon: meta?.icon ?? "🏷️",
          color: meta?.color ?? "#6366f1",
          total: stat.total,
          count: stat.count,
          percent:
            totalDebits > 0
              ? Math.round((stat.total / totalDebits) * 1000) / 10
              : 0,
        };
      })
      .sort((a, b) => b.total - a.total);

    const paymentMethodBreakdown = Array.from(paymentTotals.entries())
      .map(([method, stat]) => ({
        method,
        total: stat.total,
        count: stat.count,
        percent:
          totalDebits > 0
            ? Math.round((stat.total / totalDebits) * 1000) / 10
            : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const dailyTrend = Array.from(dailyMap.values());
    const highestSpendDay = dailyTrend.reduce(
      (best, cur) => (cur.debit > best.debit ? cur : best),
      { day: 0, date: "", debit: 0, credit: 0 }
    );

    const topExpenses = monthTxs
      .filter((t) => t.type === "debit")
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map((t) => ({
        _id: t._id,
        title: t.title,
        amount: t.amount,
        category: t.category,
        date: t.date,
        paymentMethod: t.paymentMethod,
        icon: catMap.get(t.category)?.icon ?? "🏷️",
      }));

    const monthlyOverview = MONTH_NAMES.map((label, idx) => {
      const mk = `${year}-${String(idx + 1).padStart(2, "0")}`;
      let debits = 0;
      let credits = 0;
      for (const tx of yearTxs) {
        if (tx.monthKey === mk) {
          if (tx.type === "debit") debits += tx.amount;
          else credits += tx.amount;
        }
      }
      const openingBalance = ledgers[mk]?.openingBalance ?? 0;
      return {
        monthKey: mk,
        label,
        openingBalance,
        credits,
        debits,
        netBalance: openingBalance + credits - debits,
      };
    });

    const budgets = categories
      .filter((c) => c.kind !== "credit")
      .map((c) => ({
        _id: c._id,
        name: c.name,
        icon: c.icon,
        color: c.color,
        monthlyBudget: c.monthlyBudget ?? 0,
        spent: debitCatTotals.get(c.name)?.total ?? 0,
      }));

    return {
      year,
      summary: {
        totalDebits,
        totalCredits,
        investmentTotal,
        investmentPercent:
          totalDebits > 0
            ? Math.round((investmentTotal / totalDebits) * 1000) / 10
            : 0,
        highestSpendCategory: categoryBreakdown[0] ?? null,
        highestSpendDay: highestSpendDay.debit > 0 ? highestSpendDay : null,
        weekdayVsWeekend: {
          weekdayAvg: weekdayDays.size > 0 ? weekdaySpend / weekdayDays.size : 0,
          weekendAvg: weekendDays.size > 0 ? weekendSpend / weekendDays.size : 0,
        },
      },
      categoryBreakdown,
      paymentMethodBreakdown,
      dailyTrend,
      monthlyOverview,
      topExpenses,
      budgets,
    };
  }, [monthKey, allTransactions, categories, ledgers]);

  async function saveBudget(catId: string) {
    const val = Math.max(0, Number(budgetInput) || 0);
    await updateCategory(catId, { monthlyBudget: val }, categories);
    setEditingBudgetId(null);
  }

  if (!configured) {
    return (
      <div className="px-4 py-6">
        <SetupBanner onRetry={reconnect} />
      </div>
    );
  }

  const s = analytics?.summary;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Month Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Spending Analytics
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Instant live breakdown of where your money goes — including all custom categories.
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

      {/* 4 Insight Cards */}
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
                {maskAmount(formatINR(s.highestSpendCategory.total))} (
                {s.highestSpendCategory.percent}% of spend)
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

      {loading && !analytics ? (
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

              {analytics?.categoryBreakdown.length ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.categoryBreakdown}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={62}
                        outerRadius={105}
                        paddingAngle={2}
                      >
                        {analytics.categoryBreakdown.map((entry) => (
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
              {analytics?.categoryBreakdown.length ? (
                <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
                  {analytics.categoryBreakdown.map((cat) => (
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
                <AreaChart data={analytics?.dailyTrend ?? []}>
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
              {analytics?.year ?? monthKey.slice(0, 4)} Full-Year Overview
            </h2>
            <p className="mb-4 text-xs text-zinc-500">
              Monthly Credits vs Debits across the year
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.monthlyOverview ?? []}>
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
              {analytics?.paymentMethodBreakdown.length ? (
                <div className="space-y-3">
                  {analytics.paymentMethodBreakdown.map((pm) => (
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
              {analytics?.topExpenses.length ? (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {analytics.topExpenses.map((tx, idx) => (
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
              {(analytics?.budgets ?? []).map((b) => {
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
