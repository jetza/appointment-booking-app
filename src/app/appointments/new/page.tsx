"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { FormField, inputCls } from "@/components/ui/FormField";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { RecurringRuleFields } from "@/components/RecurringRuleFields";
import { formatDate, nextWeekday } from "@/lib/date-utils";

type Mode = "once" | "recurring";

export default function NewAppointmentPage() {
  const router = useRouter();

  // Shared fields
  const [title, setTitle] = useState("");
  const [customer, setCustomer] = useState("");
  const [description, setDescription] = useState("");

  const [mode, setMode] = useState<Mode>("once");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // One-time specific
  const [date, setDate] = useState(formatDate(new Date()));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");

  // Recurring specific
  const [dayOfWeek, setDayOfWeek] = useState("1");
  const [rrStartTime, setRrStartTime] = useState("09:00");
  const [rrEndTime, setRrEndTime] = useState("10:00");
  const [firstOccurrence, setFirstOccurrence] = useState(() => nextWeekday(1));
  const [lastOccurrence, setLastOccurrence] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return formatDate(d);
  });

  function handleDayOfWeekChange(v: string) {
    setDayOfWeek(v);
    setFirstOccurrence(nextWeekday(Number(v)));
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
          body: JSON.stringify({
            title,
            customer,
            description,
            date,
            startTime,
            endTime,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data.error ?? "Failed to create appointment");
          return;
        }
      } else {
        const res = await fetch("/api/recurring-rules", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            customer,
            description,
            dayOfWeek: Number(dayOfWeek),
            startTime: rrStartTime,
            endTime: rrEndTime,
            firstOccurrence,
            lastOccurrence,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data.error ?? "Failed to create recurring rule");
          return;
        }
      }

      router.push("/appointments");
      router.refresh();
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="mb-6">
          <Link
            href="/appointments"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Back to appointments
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-gray-900">
            New appointment
          </h1>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex rounded-md border border-gray-300 overflow-hidden mb-6">
            {(["once", "recurring"] as Mode[]).map((m, i) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 py-2 text-sm font-medium transition-colors ${
                  i > 0 ? "border-l border-gray-300" : ""
                } ${mode === m ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
              >
                {m === "once" ? "One-time" : "Recurring (weekly)"}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-5">
              <ErrorMessage message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <FormField label="Title" id="title">
              <input
                id="title"
                type="text"
                required
                maxLength={255}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputCls}
                placeholder="e.g. Strategy meeting"
              />
            </FormField>

            <FormField label="Customer / attendee" id="customer">
              <input
                id="customer"
                type="text"
                required
                maxLength={255}
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                className={inputCls}
                placeholder="e.g. Acme Corp"
              />
            </FormField>

            <FormField label="Description (optional)" id="description">
              <textarea
                id="description"
                maxLength={5000}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`${inputCls} resize-y`}
                placeholder="Any notes..."
              />
            </FormField>

            {mode === "once" && (
              <>
                <FormField label="Date" id="date">
                  <input
                    id="date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={inputCls}
                  />
                </FormField>
                <div className="grid grid-cols-2 gap-4">
                  <FormField label="Start time" id="startTime">
                    <input
                      id="startTime"
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className={inputCls}
                    />
                  </FormField>
                  <FormField label="End time" id="endTime">
                    <input
                      id="endTime"
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className={inputCls}
                    />
                  </FormField>
                </div>
              </>
            )}

            {mode === "recurring" && (
              <RecurringRuleFields
                dayOfWeek={dayOfWeek}
                startTime={rrStartTime}
                endTime={rrEndTime}
                firstOccurrence={firstOccurrence}
                lastOccurrence={lastOccurrence}
                setDayOfWeek={handleDayOfWeekChange}
                setStartTime={setRrStartTime}
                setEndTime={setRrEndTime}
                setFirstOccurrence={setFirstOccurrence}
                setLastOccurrence={setLastOccurrence}
              />
            )}

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Creating..." : "Create appointment"}
              </Button>
              <Link href="/appointments">
                <Button variant="secondary" type="button">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
