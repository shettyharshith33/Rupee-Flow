import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { Transaction } from "@/models/Transaction";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month");
    const type = searchParams.get("type");
    const category = searchParams.get("category");

    const filter: Record<string, unknown> = {};
    if (month) filter.monthKey = month;
    if (type === "debit" || type === "credit") filter.type = type;
    if (category) filter.category = category;

    const transactions = await Transaction.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({ transactions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const title = String(body.title ?? "").trim();
    const amount = Number(body.amount);
    const type = body.type === "credit" ? "credit" : "debit";
    const category = String(body.category ?? "").trim();
    const date = String(body.date ?? "").trim();
    const paymentMethod = String(body.paymentMethod ?? "Google Pay").trim();
    const notes = String(body.notes ?? "").trim();

    if (!title) {
      return NextResponse.json({ error: "Event name is required" }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }
    if (!category) {
      return NextResponse.json({ error: "Category is required" }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "Valid date (YYYY-MM-DD) is required" },
        { status: 400 }
      );
    }

    const monthKey = date.slice(0, 7);

    const created = await Transaction.create({
      title,
      amount,
      type,
      category,
      date,
      monthKey,
      paymentMethod,
      notes,
    });

    return NextResponse.json({ transaction: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
