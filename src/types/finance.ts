export interface CategoryItem {
  _id: string;
  name: string;
  icon: string;
  color: string;
  kind: "debit" | "credit" | "both";
  monthlyBudget: number;
  isDefault: boolean;
}

export interface TransactionItem {
  _id: string;
  title: string;
  amount: number;
  type: "debit" | "credit";
  category: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  paymentMethod: string;
  notes?: string;
  recurringId?: string;
  createdAt: string;
}

export interface RecurringBillItem {
  _id: string;
  title: string;
  amount: number;
  type: "debit" | "credit";
  category: string;
  paymentMethod: string;
  dueDay: number;
  isActive: boolean;
  paidMonths: string[];
  notes?: string;
}

export interface DashboardPayload {
  monthKey: string;
  openingBalance: number;
  openingNote: string;
  savingsGoal: number;
  monthCredits: number;
  monthDebits: number;
  monthBalance: number;
  totalBalance: number;
  todaySpent: number;
  todayCredits: number;
  todayCount: number;
  dailyBurnRate: number;
  savingsRate: number;
  transactions: TransactionItem[];
  categories: CategoryItem[];
  upcomingBills: RecurringBillItem[];
}
