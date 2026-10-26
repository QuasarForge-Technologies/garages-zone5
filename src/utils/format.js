export const currency = (amount = 0) =>
  new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 }).format(Number(amount) || 0);

export const dateLabel = (value) => {
  if (!value) return "—";
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat("en-GH", { day: "2-digit", month: "short", year: "numeric" }).format(parsed);
};

export const makeId = (prefix) => `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;

export function createReceiptNumber(sequence, date = new Date()) {
  return `GNAG-Z5-${date.getFullYear()}-${String(sequence).padStart(6, "0")}`;
}

export const getInitials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");
