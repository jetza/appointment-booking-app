import type { RecurringRule, RecurringOccurrence } from "@/types";

function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function generateOccurrencesForMonth(
  rule: RecurringRule,
  year: number,
  month: number, // 0-indexed
): RecurringOccurrence[] {
  const occurrences: RecurringOccurrence[] = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    if (date.getDay() !== rule.dayOfWeek) continue;

    const dateStr = toDateStr(date);
    if (rule.firstOccurrence && dateStr < rule.firstOccurrence) continue;
    if (rule.lastOccurrence && dateStr > rule.lastOccurrence) continue;
    if (rule.cancelledDates.includes(dateStr)) continue;

    const [startH, startM] = rule.startTime.split(":").map(Number);
    const [endH, endM] = rule.endTime.split(":").map(Number);

    occurrences.push({
      id: `${rule.id}_${dateStr}`,
      ruleId: rule.id,
      title: rule.title,
      customer: rule.customer,
      description: rule.description,
      startsAt: new Date(year, month, day, startH, startM).toISOString(),
      endsAt: new Date(year, month, day, endH, endM).toISOString(),
      occurrenceDate: dateStr,
      isRecurring: true,
    });
  }

  return occurrences;
}

/** Generate occurrences for a rolling window of months from today. */
export function generateOccurrencesForWindow(
  rules: RecurringRule[],
  monthsAhead = 3,
): RecurringOccurrence[] {
  const now = new Date();
  const result: RecurringOccurrence[] = [];

  for (let offset = 0; offset <= monthsAhead; offset++) {
    const y = now.getFullYear() + Math.floor((now.getMonth() + offset) / 12);
    const m = (now.getMonth() + offset) % 12;
    for (const rule of rules) {
      result.push(...generateOccurrencesForMonth(rule, y, m));
    }
  }

  return result.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
