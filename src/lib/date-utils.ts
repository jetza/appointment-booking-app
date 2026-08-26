export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDisplayDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDisplayTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function toDateStr(date: Date): string {
  return formatDate(date);
}

/** Returns YYYY-MM-DD of the next occurrence of `dayOfWeek` (never today). */
export function nextWeekday(dayOfWeek: number): string {
  const today = new Date();
  const todayDow = today.getDay();
  const daysUntil = ((dayOfWeek - todayDow + 7) % 7) || 7;
  const next = new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysUntil, 12);
  return formatDate(next);
}

/** Adds `n` weeks to a YYYY-MM-DD string. Uses noon to avoid DST shifts. */
export function addWeeks(dateStr: string, n = 1): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d + n * 7, 12);
  return formatDate(date);
}

/** Expands a recurring rule into occurrences within [fromDate, toDate] (both YYYY-MM-DD). */
export function occurrencesInRange(
  rule: {
    dayOfWeek: number;
    firstOccurrence: string;
    lastOccurrence: string;
    cancelledDates: string[];
  },
  fromDate: string,
  toDate: string,
): { date: string; cancelled: boolean }[] {
  const effectiveFrom =
    fromDate > rule.firstOccurrence ? fromDate : rule.firstOccurrence;
  const effectiveTo =
    toDate < rule.lastOccurrence ? toDate : rule.lastOccurrence;
  if (effectiveFrom > effectiveTo) return [];

  const [fy, fm, fd] = effectiveFrom.split("-").map(Number);
  const fromD = new Date(fy, fm - 1, fd, 12);
  const daysUntil = (rule.dayOfWeek - fromD.getDay() + 7) % 7;
  fromD.setDate(fromD.getDate() + daysUntil);

  const results: { date: string; cancelled: boolean }[] = [];
  let current = formatDate(fromD);
  while (current <= effectiveTo) {
    results.push({ date: current, cancelled: rule.cancelledDates.includes(current) });
    current = addWeeks(current);
  }
  return results;
}
