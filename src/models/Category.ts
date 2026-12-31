import mongoose, { Schema, models, model } from "mongoose";

export interface ICategory {
  _id: string;
  name: string;
  icon: string;
  color: string;
  kind: "debit" | "credit" | "both";
  monthlyBudget: number;
  isDefault: boolean;
  createdAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 50 },
    icon: { type: String, default: "🏷️" },
    color: { type: String, default: "#6366f1" },
    kind: { type: String, enum: ["debit", "credit", "both"], default: "both" },
    monthlyBudget: { type: Number, default: 0, min: 0 },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Category =
  (models.Category as mongoose.Model<ICategory>) ||
  model<ICategory>("Category", CategorySchema);

export const DEFAULT_CATEGORIES = [
  { name: "Food & Dining", icon: "🍽️", color: "#f97316", kind: "debit", isDefault: true },
  { name: "Groceries", icon: "🛒", color: "#22c55e", kind: "debit", isDefault: true },
  { name: "Investment", icon: "📈", color: "#6366f1", kind: "both", isDefault: true },
  { name: "Transport & Fuel", icon: "🚗", color: "#06b6d4", kind: "debit", isDefault: true },
  { name: "Rent & Housing", icon: "🏠", color: "#ec4899", kind: "debit", isDefault: true },
  { name: "Utilities & Bills", icon: "⚡", color: "#eab308", kind: "debit", isDefault: true },
  { name: "Shopping", icon: "🛍️", color: "#a855f7", kind: "debit", isDefault: true },
  { name: "Entertainment", icon: "🎬", color: "#f43f5e", kind: "debit", isDefault: true },
  { name: "Health & Medical", icon: "💊", color: "#14b8a6", kind: "debit", isDefault: true },
  { name: "Education & Books", icon: "📚", color: "#3b82f6", kind: "debit", isDefault: true },
  { name: "Salary", icon: "💼", color: "#10b981", kind: "credit", isDefault: true },
  { name: "Freelance & Bonus", icon: "💰", color: "#84cc16", kind: "credit", isDefault: true },
  { name: "Other", icon: "🔄", color: "#64748b", kind: "both", isDefault: true },
] as const;

export async function ensureDefaultCategories() {
  const count = await Category.countDocuments();
  if (count === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES, { ordered: false }).catch(() => {});
  }
}
