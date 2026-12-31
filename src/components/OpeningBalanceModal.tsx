"use client";

import { useState, useEffect } from "react";
import { X, Wallet } from "lucide-react";
import { formatMonthLabel } from "@/lib/format";

interface Props {
  open: boolean;
  monthKey: string;
  initialOpeningBalance: number;
  initialOpeningNote: string;
  initialSavingsGoal: number;
  onClose: () => void;
  onSaved: () => void;
}

export function OpeningBalanceModal({
  open,
  monthKey,
  initialOpeningBalance,
  initialOpeningNote,
  initialSavingsGoal,
  onClose,
  onSaved,
}: Props) {
  const [openingBalance, setOpeningBalance] = useState(
    String(initialOpeningBalance || "")
  );
  const [openingNote, setOpeningNote] = useState(initialOpeningNote);
  const [savingsGoal, setSavingsGoal] = useState(
    String(initialSavingsGoal || "")
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setOpeningBalance(
        initialOpeningBalance ? String(initialOpeningBalance) : ""
      );
      setOpeningNote(initialOpeningNote || "");
      setSavingsGoal(initialSavingsGoal ? String(initialSavingsGoal) : "");
    }
  }, [open, initialOpeningBalance, initialOpeningNote, initialSavingsGoal]);

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/ledger", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthKey,
          openingBalance: Number(openingBalance) || 0,
          openingNote: openingNote.trim(),
          savingsGoal: Number(savingsGoal) || 0,
        }),
      });
      if (res.ok) {
        onSaved();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {formatMonthLabel(monthKey)} Ledger
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Opening Balance (₹) — Salary, Carry-forward, etc.
            </label>
            <input
              type="number"
              step="any"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              placeholder="e.g., 55000"
              autoFocus
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-medium text-zinc-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Source / Note (optional)
            </label>
            <input
              type="text"
              value={openingNote}
              onChange={(e) => setOpeningNote(e.target.value)}
              placeholder="e.g., Salary + freelance balance"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Monthly Savings Target (₹, optional)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={savingsGoal}
              onChange={(e) => setSavingsGoal(e.target.value)}
              placeholder="e.g., 20000"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              Track how close your remaining month balance is to your 2027 savings goal.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Ledger"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
