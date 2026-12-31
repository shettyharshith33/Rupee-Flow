import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/api-error";
import { Category, ensureDefaultCategories } from "@/models/Category";

export async function GET() {
  try {
    await connectDB();
    await ensureDefaultCategories();
    const categories = await Category.find()
      .sort({ isDefault: -1, name: 1 })
      .lean();
    return NextResponse.json({ categories });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    await ensureDefaultCategories();
    const body = await req.json();

    const name = String(body.name ?? "").trim();
    const icon = String(body.icon ?? "🏷️").trim() || "🏷️";
    const color = String(body.color ?? "#6366f1").trim() || "#6366f1";
    const kind =
      body.kind === "debit" || body.kind === "credit" ? body.kind : "both";
    const monthlyBudget = Math.max(0, Number(body.monthlyBudget) || 0);

    if (!name) {
      return NextResponse.json(
        { error: "Category name is required" },
        { status: 400 }
      );
    }

    const existing = await Category.findOne({
      name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    }).lean();

    if (existing) {
      return NextResponse.json(
        { error: "A category with this name already exists", category: existing },
        { status: 409 }
      );
    }

    const created = await Category.create({
      name,
      icon,
      color,
      kind,
      monthlyBudget,
      isDefault: false,
    });

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
