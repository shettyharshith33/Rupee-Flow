import mongoose, { Schema, models, model } from "mongoose";

export interface IRecurringBill {
  _id: string;
  title: string;
  amount: number;
  type: "debit" | "credit";
  category: string;
  paymentMethod: string;
  dueDay: number; // 1..31
  isActive: boolean;
  paidMonths: string[]; // ['2027-01', '2027-02']
  notes?: string;
  createdAt: Date;
}

const RecurringBillSchema = new Schema<IRecurringBill>(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 1 },
    type: { type: String, enum: ["debit", "credit"], default: "debit" },
    category: { type: String, required: true, trim: true },
    paymentMethod: { type: String, default: "Google Pay", trim: true },
    dueDay: { type: Number, required: true, min: 1, max: 31 },
    isActive: { type: Boolean, default: true },
    paidMonths: { type: [String], default: [] },
    notes: { type: String, default: "", trim: true, maxlength: 200 },
  },
  { timestamps: true }
);

export const RecurringBill =
  (models.RecurringBill as mongoose.Model<IRecurringBill>) ||
  model<IRecurringBill>("RecurringBill", RecurringBillSchema);
