import type { Appointment, RecurringOccurrence, RecurringRule } from "@/types";
import { generateOccurrencesForWindow } from "@/lib/recurring";
import AppointmentCard from "./AppointmentCard";

interface Props {
  appointments: Appointment[];
  recurringRules: RecurringRule[];
}

type ListItem =
  | { type: "appointment"; data: Appointment }
  | { type: "occurrence"; data: RecurringOccurrence };

export default function AppointmentsList({
  appointments,
  recurringRules,
}: Props) {
  const occurrences = generateOccurrencesForWindow(recurringRules, 3);

  const items: ListItem[] = [
    ...appointments.map((a) => ({ type: "appointment" as const, data: a })),
    ...occurrences.map((o) => ({ type: "occurrence" as const, data: o })),
  ].sort((a, b) =>
    new Date(a.data.startsAt).getTime() - new Date(b.data.startsAt).getTime(),
  );

  if (items.length === 0) {
    return (
      <div className="py-16 text-center text-slate-400">
        <p className="text-4xl">📅</p>
        <p className="mt-2 text-sm">
          No appointments yet. Create your first one!
        </p>
      </div>
    );
  }

  const grouped = groupByDate(items);

  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([date, group]) => (
        <div key={date}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            {date}
          </h3>
          <div className="space-y-2">
            {group.map((item) =>
              item.type === "appointment" ? (
                <AppointmentCard key={item.data.id} appointment={item.data} />
              ) : (
                <AppointmentCard key={item.data.id} occurrence={item.data} />
              ),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function groupByDate(
  items: ListItem[],
): Record<string, ListItem[]> {
  const result: Record<string, ListItem[]> = {};
  for (const item of items) {
    const label = new Date(item.data.startsAt).toLocaleDateString([], {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    (result[label] ??= []).push(item);
  }
  return result;
}
