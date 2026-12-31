import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { RecurringBill } from "@/models/RecurringBill";
import { Category, ensureDefaultCategories } from "@/models/Category";

export async function GET() {
  try {
    await connectDB();
    await ensureDefaultCategories();
    const [bills, categories] = await Promise.all([
      RecurringBill.find().sort({ isActive: -1, dueDay: 1 }).lean(),
      Category.find().sort({ isDefault: -1, name: 1 }).lean(),
    ]);
    return NextResponse.json({ bills, categories });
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
    const paymentMethod = String(body.paymentMethod ?? "Google Pay").trim();
    const dueDay = Math.min(31, Math.max(1, Number(body.dueDay) || 1));
    const notes = String(body.notes ?? "").trim();

    if (!title) {
      return NextResponse.json({ error: "Bill name is required" }, { status: 400 });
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

    const created = await RecurringBill.create({
      title,
      amount,
      type,
      category,
      paymentMethod,
      dueDay,
      notes,
      isActive: true,
      paidMonths: [],
    });

    return NextResponse.json({ bill: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
