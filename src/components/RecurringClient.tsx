"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Repeat,
  CheckCircle2,
  Trash2,
  PauseCircle,
  PlayCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getCurrentMonthKey,
  getLocalTodayISO,
  shiftMonthKey,
  formatMonthLabel,
  formatINR,
  PAYMENT_METHODS,
} from "@/lib/format";
import type { CategoryItem, RecurringBillItem } from "@/types/finance";
import { SetupBanner } from "./SetupBanner";
import { CategoryCreatorModal } from "./CategoryCreatorModal";
import {
  getCached,
  setCached,
  invalidateAllCache,
  REFRESH_EVENT,
} from "@/lib/client-cache";

export function RecurringClient() {
  const [monthKey, setMonthKey] = useState<string>("");
  const [bills, setBills] = useState<RecurringBillItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // New bill form
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"debit" | "credit">("debit");
  const [category, setCategory] = useState("Utilities & Bills");
  const [paymentMethod, setPaymentMethod] = useState<string>("Google Pay");
  const [dueDay, setDueDay] = useState("5");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);

  const fetchBills = useCallback(async (force = false) => {
    const cacheKey = "recurring:all";
    if (!force) {
      const cached = getCached<{
        bills: RecurringBillItem[];
        categories: CategoryItem[];
      }>(cacheKey);
      if (cached) {
        setNeedsSetup(false);
        setBills(cached.bills || []);
        setCategories(cached.categories || []);
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/recurring", { cache: "no-store" });
      const json = await res.json();
      if (res.status === 503 && json.error === "MONGODB_NOT_CONFIGURED") {
        setNeedsSetup(true);
        return;
      }
      if (res.ok) {
        setNeedsSetup(false);
        setCached(cacheKey, json);
        setBills(json.bills || []);
        setCategories(json.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMonthKey(getCurrentMonthKey());
    fetchBills();
  }, [fetchBills]);

  useEffect(() => {
    const onRefresh = () => fetchBills(true);
    window.addEventListener(REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(REFRESH_EVENT, onRefresh);
  }, [fetchBills]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || Number(amount) <= 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/recurring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          amount: Number(amount),
          type,
          category,
          paymentMethod,
          dueDay: Number(dueDay) || 1,
          notes: notes.trim(),
        }),
      });
      if (res.ok) {
        invalidateAllCache();
        setTitle("");
        setAmount("");
        setNotes("");
        await fetchBills(true);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handlePay(billId: string) {
    setPayingId(billId);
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
        await fetchBills(true);
      }
    } finally {
      setPayingId(null);
    }
  }

  async function handleToggleActive(bill: RecurringBillItem) {
    const res = await fetch(`/api/recurring/${bill._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !bill.isActive }),
    });
    if (res.ok) {
      invalidateAllCache();
      await fetchBills(true);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this recurring bill template?")) return;
    const res = await fetch(`/api/recurring/${id}`, { method: "DELETE" });
    if (res.ok) {
      invalidateAllCache();
      await fetchBills(true);
    }
  }

  if (needsSetup) {
    return (
      <div className="px-4 py-6">
        <SetupBanner onRetry={fetchBills} />
      </div>
    );
  }

  const totalMonthlyFixedDebits = bills
    .filter((b) => b.isActive && b.type === "debit")
    .reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Recurring Bills & SIPs
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Fixed monthly commitments: Rent, WiFi, Slice EMI, Mutual Fund SIPs — log them in one click.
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
          <span className="min-w-36 px-3 text-center text-sm font-semibold">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add Recurring Bill Form */}
        <section className="lg:col-span-5 xl:col-span-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center gap-2">
              <Repeat className="h-4 w-4 text-indigo-500" />
              <h2 className="text-base font-semibold">Add Recurring Entry</h2>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => setType("debit")}
                  className={`rounded-lg py-1.5 text-xs font-semibold ${
                    type === "debit"
                      ? "bg-rose-600 text-white"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  Debit (Bill / SIP)
                </button>
                <button
                  type="button"
                  onClick={() => setType("credit")}
                  className={`rounded-lg py-1.5 text-xs font-semibold ${
                    type === "credit"
                      ? "bg-emerald-600 text-white"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  Credit (Salary / Rent)
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Name
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., House Rent, Nifty 50 SIP, WiFi"
                  required
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="5000"
                    required
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Due Day (1–31)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Category
                  </label>
                  <button
                    type="button"
                    onClick={() => setCatModalOpen(true)}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
                  >
                    <Plus className="h-3 w-3" />
                    New
                  </button>
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c.name}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Payment Mode
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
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
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Note (optional)"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
              />

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Adding..." : "Save Recurring Bill"}
              </button>
            </form>
          </div>
        </section>

        {/* Recurring List */}
        <section className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Active Monthly Fixed Debits
            </span>
            <span className="text-xl font-bold text-rose-600 dark:text-rose-400">
              {formatINR(totalMonthlyFixedDebits)}/mo
            </span>
          </div>

          {loading ? (
            <div className="h-40 animate-pulse rounded-2xl bg-white dark:bg-zinc-900" />
          ) : bills.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
              <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                No recurring bills added yet
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Add your monthly Rent, WiFi, SIPs, or Slice EMI so you never forget to log them.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {bills.map((bill) => {
                const isPaid = bill.paidMonths?.includes(monthKey);
                return (
                  <div
                    key={bill._id}
                    className={`flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:bg-zinc-900 ${
                      bill.isActive
                        ? "border-zinc-200 dark:border-zinc-800"
                        : "border-zinc-200/50 opacity-60 dark:border-zinc-800/50"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {bill.title}
                        </h3>
                        {isPaid ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                            Logged for {formatMonthLabel(monthKey)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                            Due {bill.dueDay}th
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {bill.category} · {bill.paymentMethod}
                        {bill.notes ? ` · ${bill.notes}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`text-base font-bold tabular-nums ${
                          bill.type === "credit"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {bill.type === "credit" ? "+" : "-"}
                        {formatINR(bill.amount)}
                      </span>

                      {!isPaid && bill.isActive && (
                        <button
                          type="button"
                          disabled={payingId === bill._id}
                          onClick={() => handlePay(bill._id)}
                          className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {payingId === bill._id ? "Logging..." : "Log & Mark Paid"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleActive(bill)}
                        title={bill.isActive ? "Pause" : "Resume"}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                      >
                        {bill.isActive ? (
                          <PauseCircle className="h-4 w-4" />
                        ) : (
                          <PlayCircle className="h-4 w-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(bill._id)}
                        title="Delete"
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <CategoryCreatorModal
        open={catModalOpen}
        defaultKind={type}
        onClose={() => setCatModalOpen(false)}
        onCreated={(newCat) => {
          invalidateAllCache();
          setCategories((prev) => [...prev, newCat]);
          setCategory(newCat.name);
        }}
      />
    </div>
  );
}
