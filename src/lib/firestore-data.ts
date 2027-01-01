import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  getDocs,
  query,
  where,
  arrayUnion,
} from "firebase/firestore";
import { getFirebaseDb } from "./firebase";
import type { CategoryItem, RecurringBillItem } from "@/types/finance";

export const DEFAULT_CATEGORIES = [
  { name: "Food & Dining", icon: "🍽️", color: "#f97316", kind: "debit", isDefault: true },
  { name: "Groceries", icon: "🛒", color: "#22c55e", kind: "debit", isDefault: true },
  { name: "Investment", icon: "📈", color: "#6366f1", kind: "both", isDefault: true },
  { name: "Transport & Fuel", icon: "🚗", color: "#06b6d4", kind: "debit", isDefault: true },
  { name: "Rent & Housing", icon: "🏠", color: "#ec4899", kind: "debit", isDefault: true },
  { name: "Utilities & Bills", icon: "⚡", color: "#eab308", kind: "debit", isDefault: true },
  { name: "Shopping", icon: "🛍️", color: "#a855f7", kind: "debit", isDefault: true },
  { name: "Entertainment", icon: "🎬", color: "#f43f5e", kind: "debit", isDefault: true },
  { name: "Health & Medical", icon: "💊", color: "#14b8a6", kind: "debit", isDefault: true },
  { name: "Education & Books", icon: "📚", color: "#3b82f6", kind: "debit", isDefault: true },
  { name: "Salary", icon: "💼", color: "#10b981", kind: "credit", isDefault: true },
  { name: "Freelance & Bonus", icon: "💰", color: "#84cc16", kind: "credit", isDefault: true },
  { name: "Other", icon: "🔄", color: "#64748b", kind: "both", isDefault: true },
] as const;

function requireDb() {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  return db;
}

export async function seedDefaultCategoriesIfEmpty() {
  const db = requireDb();
  const snap = await getDocs(collection(db, "categories"));
  if (!snap.empty) return;

  const batch = writeBatch(db);
  const now = new Date().toISOString();
  for (const cat of DEFAULT_CATEGORIES) {
    const id = `default_${cat.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
    batch.set(doc(db, "categories", id), {
      ...cat,
      monthlyBudget: 0,
      createdAt: now,
    });
  }
  await batch.commit();
}

export async function createTransaction(input: {
  title: string;
  amount: number;
  type: "debit" | "credit";
  category: string;
  date: string;
  paymentMethod: string;
  notes?: string;
}) {
  const db = requireDb();
  const now = new Date().toISOString();
  const ref = await addDoc(collection(db, "transactions"), {
    title: input.title.trim(),
    amount: Number(input.amount),
    type: input.type,
    category: input.category.trim(),
    date: input.date,
    monthKey: input.date.slice(0, 7),
    paymentMethod: input.paymentMethod.trim() || "Google Pay",
    notes: (input.notes || "").trim(),
    recurringId: "",
    createdAt: now,
  });
  return ref.id;
}

export async function updateTransaction(
  id: string,
  input: {
    title: string;
    amount: number;
    type: "debit" | "credit";
    category: string;
    date: string;
    paymentMethod: string;
    notes?: string;
  }
) {
  const db = requireDb();
  await updateDoc(doc(db, "transactions", id), {
    title: input.title.trim(),
    amount: Number(input.amount),
    type: input.type,
    category: input.category.trim(),
    date: input.date,
    monthKey: input.date.slice(0, 7),
    paymentMethod: input.paymentMethod.trim() || "Google Pay",
    notes: (input.notes || "").trim(),
  });
}

export async function deleteTransaction(id: string) {
  const db = requireDb();
  await deleteDoc(doc(db, "transactions", id));
}

export async function createCategory(
  input: {
    name: string;
    icon: string;
    color: string;
    kind: "debit" | "credit" | "both";
    monthlyBudget: number;
  },
  existingCategories: CategoryItem[]
): Promise<CategoryItem> {
  const db = requireDb();
  const trimmed = input.name.trim();
  if (!trimmed) throw new Error("Category name is required");

  const dup = existingCategories.find(
    (c) => c.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (dup) throw new Error("A category with this name already exists");

  const payload = {
    name: trimmed,
    icon: input.icon || "🏷️",
    color: input.color || "#6366f1",
    kind: input.kind || "both",
    monthlyBudget: Math.max(0, Number(input.monthlyBudget) || 0),
    isDefault: false,
    createdAt: new Date().toISOString(),
  };

  const ref = await addDoc(collection(db, "categories"), payload);
  return { _id: ref.id, ...payload };
}

export async function updateCategory(
  id: string,
  input: {
    name?: string;
    icon?: string;
    color?: string;
    kind?: "debit" | "credit" | "both";
    monthlyBudget?: number;
  },
  existingCategories: CategoryItem[]
) {
  const db = requireDb();
  const current = existingCategories.find((c) => c._id === id);
  if (!current) throw new Error("Category not found");

  const update: Record<string, unknown> = {};
  let renamedFrom: string | null = null;
  let renamedTo: string | null = null;

  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    if (!trimmed) throw new Error("Category name cannot be empty");
    const dup = existingCategories.find(
      (c) => c._id !== id && c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) throw new Error("Another category with this name already exists");
    update.name = trimmed;
    if (trimmed !== current.name) {
      renamedFrom = current.name;
      renamedTo = trimmed;
    }
  }
  if (input.icon !== undefined) update.icon = input.icon || "🏷️";
  if (input.color !== undefined) update.color = input.color || "#6366f1";
  if (input.kind !== undefined) update.kind = input.kind;
  if (input.monthlyBudget !== undefined) {
    update.monthlyBudget = Math.max(0, Number(input.monthlyBudget) || 0);
  }

  await updateDoc(doc(db, "categories", id), update);

  // Cascade rename across existing transactions & recurring bills
  if (renamedFrom && renamedTo) {
    const [txSnap, billSnap] = await Promise.all([
      getDocs(
        query(collection(db, "transactions"), where("category", "==", renamedFrom))
      ),
      getDocs(
        query(
          collection(db, "recurringbills"),
          where("category", "==", renamedFrom)
        )
      ),
    ]);

    if (!txSnap.empty || !billSnap.empty) {
      const batch = writeBatch(db);
      txSnap.forEach((d) => batch.update(d.ref, { category: renamedTo }));
      billSnap.forEach((d) => batch.update(d.ref, { category: renamedTo }));
      await batch.commit();
    }
  }
}

export async function deleteCategory(id: string) {
  const db = requireDb();
  await deleteDoc(doc(db, "categories", id));
}

export async function saveMonthlyLedger(
  monthKey: string,
  input: {
    openingBalance: number;
    openingNote: string;
    savingsGoal: number;
  }
) {
  const db = requireDb();
  await setDoc(
    doc(db, "monthlyledgers", monthKey),
    {
      monthKey,
      openingBalance: Number(input.openingBalance) || 0,
      openingNote: (input.openingNote || "").trim(),
      savingsGoal: Math.max(0, Number(input.savingsGoal) || 0),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function createRecurringBill(input: {
  title: string;
  amount: number;
  type: "debit" | "credit";
  category: string;
  paymentMethod: string;
  dueDay: number;
  notes?: string;
}) {
  const db = requireDb();
  await addDoc(collection(db, "recurringbills"), {
    title: input.title.trim(),
    amount: Number(input.amount),
    type: input.type,
    category: input.category.trim(),
    paymentMethod: input.paymentMethod.trim() || "Google Pay",
    dueDay: Math.min(31, Math.max(1, Number(input.dueDay) || 1)),
    isActive: true,
    paidMonths: [],
    notes: (input.notes || "").trim(),
    createdAt: new Date().toISOString(),
  });
}

export async function toggleRecurringBillActive(id: string, isActive: boolean) {
  const db = requireDb();
  await updateDoc(doc(db, "recurringbills", id), { isActive });
}

export async function deleteRecurringBill(id: string) {
  const db = requireDb();
  await deleteDoc(doc(db, "recurringbills", id));
}

export async function payRecurringBill(
  bill: RecurringBillItem,
  date: string,
  monthKey: string
) {
  const db = requireDb();
  const batch = writeBatch(db);
  const txRef = doc(collection(db, "transactions"));

  batch.set(txRef, {
    title: bill.title,
    amount: bill.amount,
    type: bill.type,
    category: bill.category,
    date,
    monthKey,
    paymentMethod: bill.paymentMethod,
    notes: bill.notes ? `Recurring · ${bill.notes}` : "Recurring bill",
    recurringId: bill._id,
    createdAt: new Date().toISOString(),
  });

  batch.update(doc(db, "recurringbills", bill._id), {
    paidMonths: arrayUnion(monthKey),
  });

  await batch.commit();
}
