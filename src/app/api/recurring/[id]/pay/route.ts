import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { RecurringBill } from "@/models/RecurringBill";
import { Transaction } from "@/models/Transaction";
import { getLocalTodayISO } from "@/lib/format";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));

    const bill = await RecurringBill.findById(id);
    if (!bill) {
      return NextResponse.json({ error: "Recurring bill not found" }, { status: 404 });
    }

    const date =
      typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : getLocalTodayISO();
    const monthKey =
      typeof body.monthKey === "string" && /^\d{4}-\d{2}$/.test(body.monthKey)
        ? body.monthKey
        : date.slice(0, 7);

    // Log transaction
    const tx = await Transaction.create({
      title: bill.title,
      amount: bill.amount,
      type: bill.type,
      category: bill.category,
      date,
      monthKey,
      paymentMethod: bill.paymentMethod,
      notes: bill.notes ? `Recurring · ${bill.notes}` : "Recurring bill",
      recurringId: String(bill._id),
    });

    if (!bill.paidMonths.includes(monthKey)) {
      bill.paidMonths.push(monthKey);
      await bill.save();
    }

    return NextResponse.json({ transaction: tx, bill }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
