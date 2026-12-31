export function getLocalTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthKey(): string {
  return getLocalTodayISO().slice(0, 7); // YYYY-MM
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return "Loading...";
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function formatDateHeading(
  isoDate: string,
  todayISO?: string,
  yesterdayISO?: string
): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  const formatted = dateObj.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    weekday: "short",
  });
  if (todayISO && isoDate === todayISO) return `Today · ${formatted}`;
  if (yesterdayISO && isoDate === yesterdayISO) return `Yesterday · ${formatted}`;
  return formatted;
}

export function formatINR(amount: number): string {
  const isNeg = amount < 0;
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
  }).format(abs);
  return isNeg ? `-${formatted}` : formatted;
}

export const PAYMENT_METHODS = [
  "Google Pay",
  "Slice",
  "UPI",
  "Cash",
  "Bank Transfer",
  "Card",
  "Other",
] as const;

export const CATEGORY_COLOR_PRESETS = [
  "#f97316",
  "#22c55e",
  "#6366f1",
  "#06b6d4",
  "#ec4899",
  "#eab308",
  "#a855f7",
  "#f43f5e",
  "#14b8a6",
  "#3b82f6",
  "#10b981",
  "#84cc16",
  "#ef4444",
  "#64748b",
] as const;

export const CATEGORY_EMOJI_PRESETS = [
  "🏷️",
  "☕",
  "🍕",
  "🛒",
  "📈",
  "💎",
  "🚗",
  "✈️",
  "🏠",
  "⚡",
  "🛍️",
  "🎬",
  "🎮",
  "💊",
  "🏋️",
  "📚",
  "💼",
  "💰",
  "🎁",
  "🐾",
  "📱",
  "🧾",
] as const;
