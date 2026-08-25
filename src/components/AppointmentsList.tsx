import type { Appointment } from "@/types";
import AppointmentCard from "./AppointmentCard";

interface Props {
  appointments: Appointment[];
}

export default function AppointmentsList({ appointments }: Props) {
  if (appointments.length === 0) {
    return (
      <div className="py-16 text-center text-slate-400">
        <p className="text-4xl">📅</p>
        <p className="mt-2 text-sm">
          No appointments yet. Create your first one!
        </p>
      </div>
    );
  }

  const grouped = groupByDate(appointments);

  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([date, items]) => (
        <div key={date}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            {date}
          </h3>
          <div className="space-y-2">
            {items.map((a) => (
              <AppointmentCard key={a.id} appointment={a} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function groupByDate(
  appointments: Appointment[],
): Record<string, Appointment[]> {
  const result: Record<string, Appointment[]> = {};
  for (const a of appointments) {
    const label = new Date(a.startsAt).toLocaleDateString([], {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    (result[label] ??= []).push(a);
  }
  return result;
}
