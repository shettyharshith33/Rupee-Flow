"use client";

import { useState } from "react";
import { X, Pencil, Trash2, Check, Plus } from "lucide-react";
import {
  CATEGORY_COLOR_PRESETS,
  CATEGORY_EMOJI_PRESETS,
  formatINR,
} from "@/lib/format";
import { invalidateAllCache } from "@/lib/client-cache";
import type { CategoryItem } from "@/types/finance";

interface Props {
  open: boolean;
  categories: CategoryItem[];
  onClose: () => void;
  onChanged: () => void;
  onAddNew: () => void;
}

export function ManageCategoriesModal({
  open,
  categories,
  onClose,
  onChanged,
  onAddNew,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editIcon, setEditIcon] = useState("🏷️");
  const [editColor, setEditColor] = useState("#6366f1");
  const [editKind, setEditKind] = useState<"debit" | "credit" | "both">("both");
  const [editBudget, setEditBudget] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (!open) return null;

  function startEdit(cat: CategoryItem) {
    setError("");
    setEditingId(cat._id);
    setEditName(cat.name);
    setEditIcon(cat.icon);
    setEditColor(cat.color);
    setEditKind(cat.kind || "both");
    setEditBudget(cat.monthlyBudget ? String(cat.monthlyBudget) : "");
  }

  async function saveEdit(id: string) {
    setError("");
    if (!editName.trim()) {
      setError("Category name cannot be empty.");
      return;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          icon: editIcon,
          color: editColor,
          kind: editKind,
          monthlyBudget: Math.max(0, Number(editBudget) || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to update category");
        return;
      }
      invalidateAllCache();
      setEditingId(null);
      onChanged();
    } catch {
      setError("Network error while updating category.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteCategory(cat: CategoryItem) {
    if (
      !confirm(
        `Delete "${cat.name}"? It will be removed from dropdowns. (Existing transactions keep their label.)`
      )
    ) {
      return;
    }
    setError("");
    setBusyId(cat._id);
    try {
      const res = await fetch(`/api/categories/${cat._id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error || "Failed to delete category");
        return;
      }
      invalidateAllCache();
      if (editingId === cat._id) setEditingId(null);
      onChanged();
    } catch {
      setError("Network error while deleting category.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center sm:p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Manage Categories ({categories.length})
            </h3>
            <p className="text-xs text-zinc-500">
              Edit name, icon, color, budget, or delete any category.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddNew();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-5 mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
            {error}
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {categories.map((cat) => {
            const isEditing = editingId === cat._id;
            return (
              <div
                key={cat._id}
                className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/60"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Category name"
                        autoFocus
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={editKind}
                          onChange={(e) =>
                            setEditKind(
                              e.target.value as "debit" | "credit" | "both"
                            )
                          }
                          className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        >
                          <option value="both">Both</option>
                          <option value="debit">Debit</option>
                          <option value="credit">Credit</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={editBudget}
                          onChange={(e) => setEditBudget(e.target.value)}
                          placeholder="Budget ₹"
                          className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                    </div>

                    {/* Emoji quick picker */}
                    <div className="flex flex-wrap gap-1">
                      {CATEGORY_EMOJI_PRESETS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setEditIcon(em)}
                          className={`flex h-7 w-7 items-center justify-center rounded-md text-sm ${
                            editIcon === em
                              ? "bg-indigo-100 ring-1 ring-indigo-500 dark:bg-indigo-500/30"
                              : "hover:bg-zinc-200 dark:hover:bg-zinc-800"
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>

                    {/* Color quick picker */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORY_COLOR_PRESETS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setEditColor(c)}
                            style={{ backgroundColor: c }}
                            className={`h-5 w-5 rounded-full ${
                              editColor === c
                                ? "ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-zinc-900"
                                : "opacity-80"
                            }`}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={busyId === cat._id}
                          onClick={() => saveEdit(cat._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base"
                        style={{ backgroundColor: `${cat.color}22` }}
                      >
                        {cat.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {cat.name}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {cat.kind === "both"
                            ? "Debit & Credit"
                            : cat.kind === "debit"
                            ? "Debit"
                            : "Credit"}
                          {cat.monthlyBudget > 0
                            ? ` · Budget ${formatINR(cat.monthlyBudget)}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        aria-label={`Edit ${cat.name}`}
                        className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cat._id}
                        onClick={() => deleteCategory(cat)}
                        aria-label={`Delete ${cat.name}`}
                        className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
