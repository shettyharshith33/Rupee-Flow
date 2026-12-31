import mongoose, { Schema, models, model } from "mongoose";

export interface IMonthlyLedger {
  _id: string;
  monthKey: string; // YYYY-MM
  openingBalance: number;
  openingNote: string;
  savingsGoal: number;
  createdAt: Date;
  updatedAt: Date;
}

const MonthlyLedgerSchema = new Schema<IMonthlyLedger>(
  {
    monthKey: { type: String, required: true, unique: true, index: true },
    openingBalance: { type: Number, default: 0 },
    openingNote: { type: String, default: "", trim: true, maxlength: 160 },
    savingsGoal: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const MonthlyLedger =
  (models.MonthlyLedger as mongoose.Model<IMonthlyLedger>) ||
  model<IMonthlyLedger>("MonthlyLedger", MonthlyLedgerSchema);
