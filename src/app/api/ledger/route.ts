import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { MonthlyLedger } from "@/models/MonthlyLedger";

export async function PUT(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const monthKey = String(body.monthKey ?? "").trim();
    if (!/^\d{4}-\d{2}$/.test(monthKey)) {
      return NextResponse.json(
        { error: "Valid monthKey (YYYY-MM) is required" },
        { status: 400 }
      );
    }

    const openingBalance = Number(body.openingBalance) || 0;
    const openingNote = String(body.openingNote ?? "").trim();
    const savingsGoal = Math.max(0, Number(body.savingsGoal) || 0);

    const ledger = await MonthlyLedger.findOneAndUpdate(
      { monthKey },
      { openingBalance, openingNote, savingsGoal },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({ ledger });
  } catch (err) {
    return handleApiError(err);
  }
}
