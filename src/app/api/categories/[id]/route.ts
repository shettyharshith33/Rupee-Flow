import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { Category } from "@/models/Category";
import { Transaction } from "@/models/Transaction";
import { RecurringBill } from "@/models/RecurringBill";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();

    const existing = await Category.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const update: Record<string, unknown> = {};
    let newName: string | null = null;

    if (body.name !== undefined) {
      const trimmed = String(body.name).trim();
      if (!trimmed) {
        return NextResponse.json(
          { error: "Category name cannot be empty" },
          { status: 400 }
        );
      }
      if (trimmed.toLowerCase() !== existing.name.toLowerCase()) {
        const dup = await Category.findOne({
          _id: { $ne: id },
          name: {
            $regex: new RegExp(
              `^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
              "i"
            ),
          },
        }).lean();
        if (dup) {
          return NextResponse.json(
            { error: "Another category with this name already exists" },
            { status: 409 }
          );
        }
      }
      update.name = trimmed;
      if (trimmed !== existing.name) {
        newName = trimmed;
      }
    }

    if (body.icon !== undefined) update.icon = String(body.icon).trim() || "🏷️";
    if (body.color !== undefined) update.color = String(body.color).trim() || "#6366f1";
    if (body.kind === "debit" || body.kind === "credit" || body.kind === "both") {
      update.kind = body.kind;
    }
    if (body.monthlyBudget !== undefined) {
      update.monthlyBudget = Math.max(0, Number(body.monthlyBudget) || 0);
    }

    const updated = await Category.findByIdAndUpdate(id, update, {
      new: true,
    }).lean();

    // Cascade category rename to existing transactions and recurring bills
    if (newName) {
      await Promise.all([
        Transaction.updateMany(
          { category: existing.name },
          { $set: { category: newName } }
        ),
        RecurringBill.updateMany(
          { category: existing.name },
          { $set: { category: newName } }
        ),
      ]);
    }

    return NextResponse.json({ category: updated });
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
    const deleted = await Category.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
