"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CreateAppointmentInput, CreateRecurringRuleInput } from "@/types";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const toLocalISOString = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const toDateStr = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const toTimeStr = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const INPUT_CLS =
  "mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

export default function CreateAppointmentForm() {
  const router = useRouter();
  const now = new Date();
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);

  const [mode, setMode] = useState<"once" | "recurring">("once");

  const [form, setForm] = useState<CreateAppointmentInput>({
    title: "",
    customer: "",
    description: "",
    startsAt: toLocalISOString(now),
    endsAt: toLocalISOString(inOneHour),
  });

  const [recurring, setRecurring] = useState<CreateRecurringRuleInput>({
    title: "",
    customer: "",
    description: "",
    dayOfWeek: now.getDay(),
    startTime: toTimeStr(now),
    endTime: toTimeStr(inOneHour),
    firstOccurrence: toDateStr(now),
    lastOccurrence: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleOnceChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleRecurringChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const value =
      e.target.name === "dayOfWeek" ? Number(e.target.value) : e.target.value;
    setRecurring((prev) => ({ ...prev, [e.target.name]: value }));
  }

  // Sync shared fields when switching modes
  function switchMode(next: "once" | "recurring") {
    if (next === "recurring") {
      setRecurring((prev) => ({
        ...prev,
        title: form.title || prev.title,
        customer: form.customer || prev.customer,
        description: form.description ?? prev.description,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        title: recurring.title || prev.title,
        customer: recurring.customer || prev.customer,
        description: recurring.description ?? prev.description,
      }));
    }
    setMode(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "once") {
        const res = await fetch("/api/appointments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) {
          const data = await res.json();
          setError(data.error ?? "Something went wrong");
          return;
        }
      } else {
        const payload: CreateRecurringRuleInput = {
          ...recurring,
          lastOccurrence: recurring.lastOccurrence || undefined,
          firstOccurrence: recurring.firstOccurrence || undefined,
        };
        const res = await fetch("/api/recurring-rules", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json();
          setError(data.error ?? "Something went wrong");
          return;
        }
      }

      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Mode toggle */}
      <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
        {(["once", "recurring"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
              mode === m
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {m === "once" ? "One-time" : "Weekly recurring"}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Shared fields */}
      <div>
        <label className="block text-sm font-medium text-slate-700">Title</label>
        <input
          name="title"
          value={mode === "once" ? form.title : recurring.title}
          onChange={mode === "once" ? handleOnceChange : handleRecurringChange}
          required
          placeholder="e.g. Haircut, Consultation"
          className={INPUT_CLS}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Customer</label>
        <input
          name="customer"
          value={mode === "once" ? form.customer : recurring.customer}
          onChange={mode === "once" ? handleOnceChange : handleRecurringChange}
          required
          placeholder="Customer name"
          className={INPUT_CLS}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Description <span className="text-slate-400">(optional)</span>
        </label>
        <textarea
          name="description"
          value={
            mode === "once"
              ? (form.description ?? "")
              : (recurring.description ?? "")
          }
          onChange={mode === "once" ? handleOnceChange : handleRecurringChange}
          rows={2}
          placeholder="Additional notes..."
          className={INPUT_CLS}
        />
      </div>

      {/* One-time fields */}
      {mode === "once" && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Start</label>
            <input
              type="datetime-local"
              name="startsAt"
              value={form.startsAt}
              onChange={handleOnceChange}
              required
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">End</label>
            <input
              type="datetime-local"
              name="endsAt"
              value={form.endsAt}
              onChange={handleOnceChange}
              required
              className={INPUT_CLS}
            />
          </div>
        </div>
      )}

      {/* Recurring fields */}
      {mode === "recurring" && (
        <>
          <div>
            <label className="block text-sm font-medium text-slate-700">Day of week</label>
            <select
              name="dayOfWeek"
              value={recurring.dayOfWeek}
              onChange={handleRecurringChange}
              required
              className={INPUT_CLS}
            >
              {DAY_NAMES.map((name, i) => (
                <option key={i} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Start time</label>
              <input
                type="time"
                name="startTime"
                value={recurring.startTime}
                onChange={handleRecurringChange}
                required
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">End time</label>
              <input
                type="time"
                name="endTime"
                value={recurring.endTime}
                onChange={handleRecurringChange}
                required
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                First occurrence <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="date"
                name="firstOccurrence"
                value={recurring.firstOccurrence ?? ""}
                onChange={handleRecurringChange}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Last occurrence <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="date"
                name="lastOccurrence"
                value={recurring.lastOccurrence ?? ""}
                onChange={handleRecurringChange}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Repeats every {DAY_NAMES[recurring.dayOfWeek]} from {recurring.startTime} to {recurring.endTime}.
            {!recurring.lastOccurrence && " No end date — repeats indefinitely."}
          </p>
        </>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 rounded-md bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading
            ? "Saving…"
            : mode === "once"
              ? "Create Appointment"
              : "Create Recurring Series"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
