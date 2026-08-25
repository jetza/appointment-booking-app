"use client";

import { useRouter } from "next/navigation";
import type { Appointment } from "@/types";

function formatTime(date: Date | string) {
  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function AppointmentCard({
  appointment,
}: {
  appointment: Appointment;
}) {
  const router = useRouter();

  async function handleDelete() {
    if (!confirm(`Delete "${appointment.title}"?`)) return;
    await fetch(`/api/appointments/${appointment.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="flex items-start justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-sm font-semibold">
          {appointment.customer.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <p className="font-medium text-slate-900">{appointment.title}</p>
          <p className="text-sm text-slate-500">{appointment.customer}</p>
          {appointment.description && (
            <p className="mt-1 text-sm text-slate-400">
              {appointment.description}
            </p>
          )}
          <p className="mt-1 text-xs text-indigo-600">
            {formatDate(appointment.startsAt)} &nbsp;
            {formatTime(appointment.startsAt)} –{" "}
            {formatTime(appointment.endsAt)}
          </p>
        </div>
      </div>
      <button
        onClick={handleDelete}
        className="ml-4 text-slate-300 hover:text-red-500 transition-colors"
        title="Delete appointment"
      >
        ✕
      </button>
    </div>
  );
}
