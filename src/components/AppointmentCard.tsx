"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Appointment, RecurringOccurrence } from "@/types";

type Props =
  | { appointment: Appointment; occurrence?: undefined }
  | { occurrence: RecurringOccurrence; appointment?: undefined };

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

export default function AppointmentCard({ appointment, occurrence }: Props) {
  const router = useRouter();
  const item = appointment ?? occurrence!;
  const isRecurring = !!occurrence;

  async function handleDelete() {
    if (isRecurring) {
      if (!confirm(`Cancel "${item.title}" on ${occurrence!.occurrenceDate}?`))
        return;
      await fetch(
        `/api/recurring-rules/${occurrence!.ruleId}/cancel-occurrence`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: occurrence!.occurrenceDate }),
        },
      );
    } else {
      if (!confirm(`Delete "${item.title}"?`)) return;
      await fetch(`/api/appointments/${appointment!.id}`, {
        method: "DELETE",
      });
    }
    router.refresh();
  }

  return (
    <div className="flex items-start justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-sm font-semibold">
          {item.customer.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium text-slate-900">{item.title}</p>
            {isRecurring && (
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">
                Recurring
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500">{item.customer}</p>
          {item.description && (
            <p className="mt-1 text-sm text-slate-400">{item.description}</p>
          )}
          <p className="mt-1 text-xs text-indigo-600">
            {formatDate(item.startsAt)} &nbsp;
            {formatTime(item.startsAt)} – {formatTime(item.endsAt)}
          </p>
        </div>
      </div>
      <div className="ml-4 flex shrink-0 items-center gap-2">
        {isRecurring && (
          <Link
            href={`/recurring-rules/${occurrence!.ruleId}/edit`}
            className="text-xs text-slate-400 hover:text-indigo-600 transition-colors"
            title="Edit series"
          >
            Edit series
          </Link>
        )}
        <button
          onClick={handleDelete}
          className="text-slate-300 hover:text-red-500 transition-colors"
          title={isRecurring ? "Cancel this occurrence" : "Delete appointment"}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
