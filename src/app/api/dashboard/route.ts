import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { Transaction } from "@/models/Transaction";
import { Category, ensureDefaultCategories } from "@/models/Category";
import { MonthlyLedger } from "@/models/MonthlyLedger";
import { RecurringBill } from "@/models/RecurringBill";
import { getCurrentMonthKey, getLocalTodayISO } from "@/lib/format";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    await ensureDefaultCategories();

    const { searchParams } = new URL(req.url);
    const monthKey = searchParams.get("month") || getCurrentMonthKey();
    const todayISO = searchParams.get("today") || getLocalTodayISO();

    const [
      monthTransactions,
      categories,
      monthLedger,
      allLedgers,
      allTimeAgg,
      activeBills,
    ] = await Promise.all([
      Transaction.find({ monthKey })
        .sort({ date: -1, createdAt: -1 })
        .lean(),
      Category.find().sort({ isDefault: -1, name: 1 }).lean(),
      MonthlyLedger.findOne({ monthKey }).lean(),
      MonthlyLedger.find().lean(),
      Transaction.aggregate([
        {
          $group: {
            _id: "$type",
            total: { $sum: "$amount" },
          },
        },
      ]),
      RecurringBill.find({ isActive: true }).sort({ dueDay: 1 }).lean(),
    ]);

    let monthCredits = 0;
    let monthDebits = 0;
    let todaySpent = 0;
    let todayCredits = 0;
    let todayCount = 0;

    for (const tx of monthTransactions) {
      if (tx.type === "credit") {
        monthCredits += tx.amount;
        if (tx.date === todayISO) {
          todayCredits += tx.amount;
          todayCount += 1;
        }
      } else {
        monthDebits += tx.amount;
        if (tx.date === todayISO) {
          todaySpent += tx.amount;
          todayCount += 1;
        }
      }
    }

    const openingBalance = monthLedger?.openingBalance ?? 0;
    const openingNote = monthLedger?.openingNote ?? "";
    const savingsGoal = monthLedger?.savingsGoal ?? 0;
    const monthBalance = openingBalance + monthCredits - monthDebits;

    // Total balance across all time = sum(all monthly opening balances) + all credits - all debits
    const totalOpeningBalances = allLedgers.reduce(
      (sum, l) => sum + (l.openingBalance || 0),
      0
    );
    let allCredits = 0;
    let allDebits = 0;
    for (const row of allTimeAgg) {
      if (row._id === "credit") allCredits = row.total;
      if (row._id === "debit") allDebits = row.total;
    }
    const totalBalance = totalOpeningBalances + allCredits - allDebits;

    // Daily burn rate for this month
    const [yearNum, monthNum] = monthKey.split("-").map(Number);
    const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
    const isCurrentMonth = monthKey === todayISO.slice(0, 7);
    const elapsedDays = isCurrentMonth
      ? Math.max(1, Number(todayISO.slice(8, 10)))
      : daysInMonth;
    const dailyBurnRate = monthDebits / elapsedDays;

    const totalInflow = openingBalance + monthCredits;
    const savingsRate =
      totalInflow > 0 ? Math.round(((totalInflow - monthDebits) / totalInflow) * 100) : 0;

    const upcomingBills = activeBills.filter(
      (bill) => !bill.paidMonths?.includes(monthKey)
    );

    return NextResponse.json({
      monthKey,
      openingBalance,
      openingNote,
      savingsGoal,
      monthCredits,
      monthDebits,
      monthBalance,
      totalBalance,
      todaySpent,
      todayCredits,
      todayCount,
      dailyBurnRate,
      savingsRate,
      transactions: monthTransactions,
      categories,
      upcomingBills,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
