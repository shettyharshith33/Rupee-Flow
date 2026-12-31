import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { Transaction } from "@/models/Transaction";
import { Category, ensureDefaultCategories } from "@/models/Category";
import { MonthlyLedger } from "@/models/MonthlyLedger";
import { getCurrentMonthKey } from "@/lib/format";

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

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    await ensureDefaultCategories();

    const { searchParams } = new URL(req.url);
    const monthKey = searchParams.get("month") || getCurrentMonthKey();
    const year = searchParams.get("year") || monthKey.slice(0, 4);

    const [monthTxs, yearTxs, categories, monthLedger, yearLedgers] =
      await Promise.all([
        Transaction.find({ monthKey }).sort({ date: 1 }).lean(),
        Transaction.find({ monthKey: { $regex: `^${year}-` } }).lean(),
        Category.find().sort({ isDefault: -1, name: 1 }).lean(),
        MonthlyLedger.findOne({ monthKey }).lean(),
        MonthlyLedger.find({ monthKey: { $regex: `^${year}-` } }).lean(),
      ]);

    const catMap = new Map(categories.map((c) => [c.name, c]));

    // 1. Category breakdown (debits + credits)
    const debitCatTotals = new Map<string, { total: number; count: number }>();
    const creditCatTotals = new Map<string, { total: number; count: number }>();
    const paymentTotals = new Map<string, { total: number; count: number }>();

    let totalDebits = 0;
    let totalCredits = 0;
    let weekdaySpend = 0;
    let weekendSpend = 0;
    let weekdayDays = new Set<string>();
    let weekendDays = new Set<string>();
    let investmentTotal = 0;

    // 2. Daily trend for the selected month
    const [yNum, mNum] = monthKey.split("-").map(Number);
    const daysInMonth = new Date(yNum, mNum, 0).getDate();
    const dailyMap = new Map<number, { day: number; date: string; debit: number; credit: number }>();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${monthKey}-${String(d).padStart(2, "0")}`;
      dailyMap.set(d, { day: d, date: dateStr, debit: 0, credit: 0 });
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

        const prev = creditCatTotals.get(tx.category) ?? { total: 0, count: 0 };
        creditCatTotals.set(tx.category, {
          total: prev.total + tx.amount,
          count: prev.count + 1,
        });
      }
    }

    const categoryBreakdown = Array.from(debitCatTotals.entries())
      .map(([name, stat]) => {
        const meta = catMap.get(name);
        return {
          _id: meta?._id ? String(meta._id) : "",
          name,
          icon: meta?.icon ?? "🏷️",
          color: meta?.color ?? "#6366f1",
          total: stat.total,
          count: stat.count,
          percent: totalDebits > 0 ? Math.round((stat.total / totalDebits) * 1000) / 10 : 0,
          monthlyBudget: meta?.monthlyBudget ?? 0,
        };
      })
      .sort((a, b) => b.total - a.total);

    const creditBreakdown = Array.from(creditCatTotals.entries())
      .map(([name, stat]) => {
        const meta = catMap.get(name);
        return {
          name,
          icon: meta?.icon ?? "💰",
          color: meta?.color ?? "#10b981",
          total: stat.total,
          count: stat.count,
          percent: totalCredits > 0 ? Math.round((stat.total / totalCredits) * 1000) / 10 : 0,
        };
      })
      .sort((a, b) => b.total - a.total);

    const paymentMethodBreakdown = Array.from(paymentTotals.entries())
      .map(([method, stat]) => ({
        method,
        total: stat.total,
        count: stat.count,
        percent: totalDebits > 0 ? Math.round((stat.total / totalDebits) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const dailyTrend = Array.from(dailyMap.values());

    // Highest spend day
    const highestSpendDay = dailyTrend.reduce(
      (best, cur) => (cur.debit > best.debit ? cur : best),
      { day: 0, date: "", debit: 0, credit: 0 }
    );

    // Top 5 biggest expenses
    const topExpenses = monthTxs
      .filter((t) => t.type === "debit")
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map((t) => ({
        _id: String(t._id),
        title: t.title,
        amount: t.amount,
        category: t.category,
        date: t.date,
        paymentMethod: t.paymentMethod,
        icon: catMap.get(t.category)?.icon ?? "🏷️",
        color: catMap.get(t.category)?.color ?? "#6366f1",
      }));

    // 3. Yearly 12-month overview
    const ledgerByMonth = new Map(yearLedgers.map((l) => [l.monthKey, l.openingBalance || 0]));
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
      const openingBalance = ledgerByMonth.get(mk) ?? 0;
      return {
        monthKey: mk,
        label,
        openingBalance,
        credits,
        debits,
        netBalance: openingBalance + credits - debits,
      };
    });

    // Budget overview for ALL categories (so users can set budgets even for 0-spend categories)
    const budgets = categories
      .filter((c) => c.kind !== "credit")
      .map((c) => {
        const spent = debitCatTotals.get(c.name)?.total ?? 0;
        return {
          _id: String(c._id),
          name: c.name,
          icon: c.icon,
          color: c.color,
          monthlyBudget: c.monthlyBudget ?? 0,
          spent,
        };
      });

    const openingBalance = monthLedger?.openingBalance ?? 0;
    const savingsGoal = monthLedger?.savingsGoal ?? 0;
    const netBalance = openingBalance + totalCredits - totalDebits;

    return NextResponse.json({
      monthKey,
      year,
      summary: {
        openingBalance,
        savingsGoal,
        totalDebits,
        totalCredits,
        netBalance,
        transactionCount: monthTxs.length,
        avgDailySpend: daysInMonth > 0 ? totalDebits / daysInMonth : 0,
        investmentTotal,
        investmentPercent:
          totalDebits > 0 ? Math.round((investmentTotal / totalDebits) * 1000) / 10 : 0,
        highestSpendCategory: categoryBreakdown[0] ?? null,
        highestSpendDay: highestSpendDay.debit > 0 ? highestSpendDay : null,
        weekdayVsWeekend: {
          weekdayTotal: weekdaySpend,
          weekendTotal: weekendSpend,
          weekdayAvg: weekdayDays.size > 0 ? weekdaySpend / weekdayDays.size : 0,
          weekendAvg: weekendDays.size > 0 ? weekendSpend / weekendDays.size : 0,
        },
      },
      categoryBreakdown,
      creditBreakdown,
      paymentMethodBreakdown,
      dailyTrend,
      monthlyOverview,
      topExpenses,
      budgets,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
