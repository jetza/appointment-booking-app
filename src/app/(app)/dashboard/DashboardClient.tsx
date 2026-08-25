"use client";

import { useState } from "react";
import type { Appointment, RecurringRule } from "@/types";
import AppointmentsList from "@/components/AppointmentsList";
import CalendarView from "@/components/CalendarView";

type View = "list" | "calendar";

interface Props {
  appointments: Appointment[];
  recurringRules: RecurringRule[];
}

export default function DashboardClient({
  appointments,
  recurringRules,
}: Props) {
  const [view, setView] = useState<View>("list");

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Appointments</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {appointments.length} one-time · {recurringRules.length} recurring{" "}
            {recurringRules.length === 1 ? "series" : "series"}
          </p>
        </div>
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
          {(["list", "calendar"] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1 text-sm font-medium capitalize transition-colors ${
                view === v
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "list" ? (
        <AppointmentsList
          appointments={appointments}
          recurringRules={recurringRules}
        />
      ) : (
        <CalendarView
          appointments={appointments}
          recurringRules={recurringRules}
        />
      )}
    </>
  );
}
