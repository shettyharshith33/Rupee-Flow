import mongoose, { Schema, models, model } from "mongoose";

export interface ITransaction {
  _id: string;
  title: string;
  amount: number;
  type: "debit" | "credit";
  category: string;
  date: string; // YYYY-MM-DD (local calendar date)
  monthKey: string; // YYYY-MM
  paymentMethod: string;
  notes?: string;
  recurringId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0.01 },
    type: { type: String, enum: ["debit", "credit"], required: true },
    category: { type: String, required: true, trim: true },
    date: { type: String, required: true, index: true },
    monthKey: { type: String, required: true, index: true },
    paymentMethod: { type: String, default: "Google Pay", trim: true },
    notes: { type: String, default: "", trim: true, maxlength: 300 },
    recurringId: { type: String, default: "" },
  },
  { timestamps: true }
);

TransactionSchema.index({ monthKey: 1, date: -1, createdAt: -1 });

export const Transaction =
  (models.Transaction as mongoose.Model<ITransaction>) ||
  model<ITransaction>("Transaction", TransactionSchema);
