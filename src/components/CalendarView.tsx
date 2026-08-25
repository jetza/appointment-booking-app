"use client";

import { useState } from "react";
import type { Appointment, RecurringRule, RecurringOccurrence } from "@/types";
import { generateOccurrencesForMonth } from "@/lib/recurring";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type DayItem =
  | { kind: "appointment"; data: Appointment }
  | { kind: "occurrence"; data: RecurringOccurrence };

interface Props {
  appointments: Appointment[];
  recurringRules: RecurringRule[];
}

export default function CalendarView({ appointments, recurringRules }: Props) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  function prevMonth() {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  }

  function nextMonth() {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  }

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const byDay: Record<number, DayItem[]> = {};

  for (const a of appointments) {
    const d = new Date(a.startsAt);
    if (d.getFullYear() === year && d.getMonth() === month) {
      (byDay[d.getDate()] ??= []).push({ kind: "appointment", data: a });
    }
  }

  for (const rule of recurringRules) {
    for (const occ of generateOccurrencesForMonth(rule, year, month)) {
      const day = new Date(occ.startsAt).getDate();
      (byDay[day] ??= []).push({ kind: "occurrence", data: occ });
    }
  }

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="rounded p-1 text-slate-500 hover:bg-slate-100"
        >
          ‹
        </button>
        <h2 className="font-semibold text-slate-800">
          {MONTH_NAMES[month]} {year}
        </h2>
        <button
          onClick={nextMonth}
          className="rounded p-1 text-slate-500 hover:bg-slate-100"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-px">
        {DAY_NAMES.map((d) => (
          <div
            key={d}
            className="pb-1 text-center text-xs font-medium text-slate-400"
          >
            {d}
          </div>
        ))}
        {cells.map((day, idx) => {
          const isToday =
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear();
          const dayItems = day ? (byDay[day] ?? []) : [];

          return (
            <div
              key={idx}
              className={`min-h-12 rounded p-1 text-center text-sm ${
                day ? "hover:bg-slate-50" : ""
              }`}
            >
              {day && (
                <>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                      isToday
                        ? "bg-indigo-600 font-semibold text-white"
                        : "text-slate-700"
                    }`}
                  >
                    {day}
                  </span>
                  {dayItems.length > 0 && (
                    <div className="mt-1 space-y-0.5">
                      {dayItems.slice(0, 2).map((item) => (
                        <div
                          key={item.data.id}
                          title={`${item.data.title} – ${item.data.customer}`}
                          className={`truncate rounded px-1 text-left text-xs ${
                            item.kind === "occurrence"
                              ? "bg-violet-100 text-violet-700"
                              : "bg-indigo-100 text-indigo-700"
                          }`}
                        >
                          {item.data.title}
                        </div>
                      ))}
                      {dayItems.length > 2 && (
                        <div className="text-xs text-slate-400">
                          +{dayItems.length - 2} more
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded bg-indigo-400" />
          One-time
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded bg-violet-400" />
          Recurring
        </span>
      </div>
    </div>
  );
}
