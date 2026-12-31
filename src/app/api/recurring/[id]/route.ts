import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { RecurringBill } from "@/models/RecurringBill";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();

    const update: Record<string, unknown> = {};
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);
    if (body.title !== undefined) update.title = String(body.title).trim();
    if (body.amount !== undefined) update.amount = Number(body.amount);
    if (body.dueDay !== undefined) {
      update.dueDay = Math.min(31, Math.max(1, Number(body.dueDay) || 1));
    }

    const updated = await RecurringBill.findByIdAndUpdate(id, update, {
      new: true,
    }).lean();

    if (!updated) {
      return NextResponse.json({ error: "Recurring bill not found" }, { status: 404 });
    }
    return NextResponse.json({ bill: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;
    const deleted = await RecurringBill.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Recurring bill not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
