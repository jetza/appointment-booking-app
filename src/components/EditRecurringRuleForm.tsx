"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RecurringRule, UpdateRecurringRuleInput } from "@/types";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const INPUT_CLS =
  "mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

interface Props {
  rule: RecurringRule;
}

export default function EditRecurringRuleForm({ rule }: Props) {
  const router = useRouter();

  const [form, setForm] = useState<{
    title: string;
    customer: string;
    description: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    firstOccurrence: string;
    lastOccurrence: string;
  }>({
    title: rule.title,
    customer: rule.customer,
    description: rule.description ?? "",
    dayOfWeek: rule.dayOfWeek,
    startTime: rule.startTime,
    endTime: rule.endTime,
    firstOccurrence: rule.firstOccurrence ?? "",
    lastOccurrence: rule.lastOccurrence ?? "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const value =
      e.target.name === "dayOfWeek"
        ? Number(e.target.value)
        : e.target.value;
    setForm((prev) => ({ ...prev, [e.target.name]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload: UpdateRecurringRuleInput = {
        title: form.title,
        customer: form.customer,
        description: form.description || undefined,
        dayOfWeek: form.dayOfWeek,
        startTime: form.startTime,
        endTime: form.endTime,
        firstOccurrence: form.firstOccurrence || null,
        lastOccurrence: form.lastOccurrence || null,
      };

      const res = await fetch(`/api/recurring-rules/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Something went wrong");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (
      !confirm(
        `Delete the entire "${rule.title}" recurring series? All future occurrences will be removed.`,
      )
    )
      return;

    await fetch(`/api/recurring-rules/${rule.id}`, { method: "DELETE" });
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700">Title</label>
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          required
          className={INPUT_CLS}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Customer</label>
        <input
          name="customer"
          value={form.customer}
          onChange={handleChange}
          required
          className={INPUT_CLS}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Description <span className="text-slate-400">(optional)</span>
        </label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          rows={2}
          className={INPUT_CLS}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Day of week</label>
        <select
          name="dayOfWeek"
          value={form.dayOfWeek}
          onChange={handleChange}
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
            value={form.startTime}
            onChange={handleChange}
            required
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">End time</label>
          <input
            type="time"
            name="endTime"
            value={form.endTime}
            onChange={handleChange}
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
            value={form.firstOccurrence ?? ""}
            onChange={handleChange}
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
            value={form.lastOccurrence ?? ""}
            onChange={handleChange}
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 rounded-md bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Saving…" : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>

      <hr className="border-slate-200" />

      <div className="rounded-md border border-red-200 bg-red-50 p-4">
        <p className="mb-3 text-sm text-red-700">
          Danger zone — deletes the entire recurring series.
        </p>
        <button
          type="button"
          onClick={handleDelete}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Delete entire series
        </button>
      </div>
    </form>
  );
}
