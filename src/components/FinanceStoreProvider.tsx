"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";
import { seedDefaultCategoriesIfEmpty } from "@/lib/firestore-data";
import type {
  CategoryItem,
  TransactionItem,
  RecurringBillItem,
} from "@/types/finance";

export interface MonthlyLedgerItem {
  monthKey: string;
  openingBalance: number;
  openingNote: string;
  savingsGoal: number;
}

interface FinanceStoreValue {
  configured: boolean;
  loading: boolean;
  error: string;
  categories: CategoryItem[];
  transactions: TransactionItem[];
  ledgers: Record<string, MonthlyLedgerItem>;
  recurringBills: RecurringBillItem[];
  reconnect: () => void;
}

const FinanceStoreContext = createContext<FinanceStoreValue>({
  configured: true,
  loading: true,
  error: "",
  categories: [],
  transactions: [],
  ledgers: {},
  recurringBills: [],
  reconnect: () => {},
});

export function FinanceStoreProvider({ children }: { children: ReactNode }) {
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [ledgers, setLedgers] = useState<Record<string, MonthlyLedgerItem>>({});
  const [recurringBills, setRecurringBills] = useState<RecurringBillItem[]>([]);
  const [sessionKey, setSessionKey] = useState(0);

  const reconnect = useCallback(() => {
    setError("");
    setSessionKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setConfigured(false);
      setLoading(false);
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      setConfigured(false);
      setLoading(false);
      return;
    }

    setConfigured(true);
    setLoading(true);
    setError("");

    let catsReady = false;
    let txsReady = false;
    let ledgersReady = false;
    let billsReady = false;
    let seededOnce = false;

    const checkAllReady = () => {
      if (catsReady && txsReady && ledgersReady && billsReady) {
        setLoading(false);
      }
    };

    const onErr = (err: Error) => {
      console.error("[Firestore Snapshot Error]", err);
      setError(err.message || "Could not connect to Cloud Firestore.");
      setLoading(false);
    };

    const unsubCats = onSnapshot(
      collection(db, "categories"),
      (snap) => {
        if (snap.empty && !snap.metadata.fromCache && !seededOnce) {
          seededOnce = true;
          seedDefaultCategoriesIfEmpty().catch(() => {});
        }
        const list: CategoryItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              _id: d.id,
              name: String(data.name || ""),
              icon: String(data.icon || "🏷️"),
              color: String(data.color || "#6366f1"),
              kind:
                data.kind === "debit" || data.kind === "credit"
                  ? data.kind
                  : "both",
              monthlyBudget: Number(data.monthlyBudget) || 0,
              isDefault: Boolean(data.isDefault),
            } as CategoryItem;
          })
          .sort((a, b) => {
            if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
            return a.name.localeCompare(b.name);
          });
        setCategories(list);
        catsReady = true;
        checkAllReady();
      },
      onErr
    );

    const unsubTxs = onSnapshot(
      collection(db, "transactions"),
      (snap) => {
        const list: TransactionItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            const date = String(data.date || "");
            return {
              _id: d.id,
              title: String(data.title || ""),
              amount: Number(data.amount) || 0,
              type: data.type === "credit" ? "credit" : "debit",
              category: String(data.category || "Other"),
              date,
              monthKey: String(data.monthKey || date.slice(0, 7)),
              paymentMethod: String(data.paymentMethod || "Google Pay"),
              notes: String(data.notes || ""),
              recurringId: String(data.recurringId || ""),
              createdAt: String(data.createdAt || ""),
            } as TransactionItem;
          })
          .sort((a, b) => {
            if (a.date !== b.date) return b.date.localeCompare(a.date);
            return b.createdAt.localeCompare(a.createdAt);
          });
        setTransactions(list);
        txsReady = true;
        checkAllReady();
      },
      onErr
    );

    const unsubLedgers = onSnapshot(
      collection(db, "monthlyledgers"),
      (snap) => {
        const map: Record<string, MonthlyLedgerItem> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          const mk = String(data.monthKey || d.id);
          map[mk] = {
            monthKey: mk,
            openingBalance: Number(data.openingBalance) || 0,
            openingNote: String(data.openingNote || ""),
            savingsGoal: Number(data.savingsGoal) || 0,
          };
        });
        setLedgers(map);
        ledgersReady = true;
        checkAllReady();
      },
      onErr
    );

    const unsubBills = onSnapshot(
      collection(db, "recurringbills"),
      (snap) => {
        const list: RecurringBillItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              _id: d.id,
              title: String(data.title || ""),
              amount: Number(data.amount) || 0,
              type: data.type === "credit" ? "credit" : "debit",
              category: String(data.category || "Utilities & Bills"),
              paymentMethod: String(data.paymentMethod || "Google Pay"),
              dueDay: Number(data.dueDay) || 1,
              isActive: data.isActive !== false,
              paidMonths: Array.isArray(data.paidMonths)
                ? data.paidMonths.map(String)
                : [],
              notes: String(data.notes || ""),
            } as RecurringBillItem;
          })
          .sort((a, b) => {
            if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
            return a.dueDay - b.dueDay;
          });
        setRecurringBills(list);
        billsReady = true;
        checkAllReady();
      },
      onErr
    );

    return () => {
      unsubCats();
      unsubTxs();
      unsubLedgers();
      unsubBills();
    };
  }, [sessionKey]);

  return (
    <FinanceStoreContext.Provider
      value={{
        configured,
        loading,
        error,
        categories,
        transactions,
        ledgers,
        recurringBills,
        reconnect,
      }}
    >
      {children}
    </FinanceStoreContext.Provider>
  );
}

export function useFinanceStore() {
  return useContext(FinanceStoreContext);
}
