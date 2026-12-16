const MS_DAY = 24 * 60 * 60 * 1000;

/**
 * API `GET /debts` still injects synthetic aggregate rows
 * (`common: "total"`, ids debittotal/credittotal) even when the user has
 * no real debts. Exclude those from UI counts and lists.
 */
export function isAggregateDebt(debt) {
  if (!debt) return true;
  if (debt.common === "total") return true;
  const id = String(debt._id || "");
  if (id === "debittotal" || id === "credittotal") return true;
  if (debt.name === "Total" && !debt.dateIncurred && !debt.dateDue) return true;
  return false;
}

export function filterRealDebts(debts) {
  return (debts || []).filter((d) => !isAggregateDebt(d));
}

export function isRealPersonSummary(row) {
  if (!row || !row.name) return false;
  if (row.common === "total") return false;
  if (row.name === "Total Balance") return false;
  if (String(row.name).startsWith("Total")) return false;
  return true;
}

export function getPaid(debt) {
  if (debt == null) return 0;
  if (debt.paid != null) return Number(debt.paid) || 0;
  const repayments = debt.repayments || [];
  return repayments.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
}

export function getRemaining(debt) {
  if (debt == null) return 0;
  if (debt.remaining != null) return Number(debt.remaining) || 0;
  return Math.max(0, (Number(debt.amount) || 0) - getPaid(debt));
}

export function isSettled(debt) {
  return debt && debt.clearedAt != null;
}

export function isOverdue(debt) {
  if (!debt || isSettled(debt) || !debt.dateDue) return false;
  const due = new Date(debt.dateDue);
  due.setHours(23, 59, 59, 999);
  return due < new Date() && getRemaining(debt) > 0;
}

export function isDueSoon(debt, days = 7) {
  if (!debt || isSettled(debt) || !debt.dateDue || isOverdue(debt)) return false;
  const due = new Date(debt.dateDue);
  due.setHours(23, 59, 59, 999);
  const now = new Date();
  const diff = due - now;
  return diff >= 0 && diff <= days * MS_DAY;
}

export function statusLabel(debt) {
  if (isSettled(debt)) return "Settled";
  if (isOverdue(debt)) return "Overdue";
  return "Pending";
}

export function directionLabel(debt) {
  return debt && debt.status === "dr" ? "Owed by me" : "Owed to me";
}

export function directionShort(debt) {
  return debt && debt.status === "dr" ? "Owed by you" : "Owed to you";
}

export function getInitials(name) {
  if (!name) return "?";
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = [
  "#dbeafe",
  "#fce7f3",
  "#dcfce7",
  "#fef3c7",
  "#e0e7ff",
  "#ffedd5",
  "#f3e8ff",
  "#ccfbf1",
];

export function avatarColor(name) {
  const str = String(name || "");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function formatShortDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatMonthDay(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function daysUntilDue(debt) {
  if (!debt || !debt.dateDue) return null;
  const due = new Date(debt.dateDue);
  due.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((due - now) / MS_DAY);
}

/** Overdue first, then soonest due, then no date, then settled. */
export function sortOverdueFirst(debts, orderBy = "asc") {
  const list = [...(debts || [])];
  list.sort((a, b) => {
    const aSettled = isSettled(a);
    const bSettled = isSettled(b);
    if (aSettled !== bSettled) return aSettled ? 1 : -1;

    const aOverdue = isOverdue(a);
    const bOverdue = isOverdue(b);
    if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;

    const aDue = a.dateDue ? new Date(a.dateDue).getTime() : null;
    const bDue = b.dateDue ? new Date(b.dateDue).getTime() : null;
    if (aDue == null && bDue == null) return 0;
    if (aDue == null) return 1;
    if (bDue == null) return -1;
    return orderBy === "desc" ? bDue - aDue : aDue - bDue;
  });
  return list;
}

export function exportDebtsCsv(debts) {
  const headers = [
    "Name",
    "Description",
    "Direction",
    "Amount",
    "Paid",
    "Remaining",
    "Date Incurred",
    "Date Due",
    "Status",
    "Their email",
  ];
  const rows = filterRealDebts(debts).map((d) => [
    d.name || "",
    String(d.description || "")
      .trim()
      .replace(/"/g, '""'),
    directionLabel(d),
    d.amount || 0,
    getPaid(d),
    getRemaining(d),
    d.dateIncurred ? new Date(d.dateIncurred).toISOString().slice(0, 10) : "",
    d.dateDue ? new Date(d.dateDue).toISOString().slice(0, 10) : "",
    isSettled(d) ? "Settled" : statusLabel(d),
    d.partyEmail || "",
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${cell}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sanwo-debts-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
