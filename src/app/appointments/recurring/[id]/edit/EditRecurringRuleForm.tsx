"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { FormField, inputCls } from "@/components/ui/FormField";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { RecurringRuleFields } from "@/components/RecurringRuleFields";
import { RecurringRuleData } from "@/types";
import { nextWeekday } from "@/lib/date-utils";
import { DAY_NAMES } from "@/lib/constants";

interface Props {
  rule: RecurringRuleData;
}

export function EditRecurringRuleForm({ rule }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(rule.title);
  const [customer, setCustomer] = useState(rule.customer);
  const [description, setDescription] = useState(rule.description ?? "");
  const [dayOfWeek, setDayOfWeek] = useState(String(rule.dayOfWeek));
  const [startTime, setStartTime] = useState(rule.startTime);
  const [endTime, setEndTime] = useState(rule.endTime);
  const [firstOccurrence, setFirstOccurrence] = useState(rule.firstOccurrence);
  const [lastOccurrence, setLastOccurrence] = useState(rule.lastOccurrence);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function handleDayOfWeekChange(v: string) {
    setDayOfWeek(v);
    setFirstOccurrence(nextWeekday(Number(v)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/recurring-rules/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          customer,
          description,
          dayOfWeek: Number(dayOfWeek),
          startTime,
          endTime,
          firstOccurrence,
          lastOccurrence,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to save changes");
        return;
      }
      router.push("/appointments");
      router.refresh();
    } catch { setError("Network error — please try again"); }
    finally { setLoading(false); }
  }

  async function handleDelete() {
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/recurring-rules/${rule.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to delete series");
        return;
      }
      router.push("/appointments");
      router.refresh();
    } catch { setError("Network error — please try again"); }
    finally { setDeleting(false); }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="mb-6">
          <Link href="/appointments" className="text-sm text-blue-600 hover:underline">
            ← Back to appointments
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-gray-900">Edit recurring series</h1>
          <p className="mt-1 text-sm text-gray-500">
            Every {DAY_NAMES[rule.dayOfWeek]}, {rule.startTime}–{rule.endTime}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          {error && <div className="mb-5"><ErrorMessage message={error} /></div>}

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
              />
            </FormField>

            <RecurringRuleFields
              dayOfWeek={dayOfWeek}
              startTime={startTime}
              endTime={endTime}
              firstOccurrence={firstOccurrence}
              lastOccurrence={lastOccurrence}
              setDayOfWeek={handleDayOfWeekChange}
              setStartTime={setStartTime}
              setEndTime={setEndTime}
              setFirstOccurrence={setFirstOccurrence}
              setLastOccurrence={setLastOccurrence}
            />

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Saving…" : "Save changes"}
              </Button>
              <Link href="/appointments">
                <Button variant="secondary" type="button">Cancel</Button>
              </Link>
            </div>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200">
            {confirmingDelete ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-600">Delete entire series?</span>
                <Button variant="danger" onClick={handleDelete} disabled={deleting}>
                  {deleting ? "Deleting…" : "Yes, delete all"}
                </Button>
                <Button variant="secondary" onClick={() => setConfirmingDelete(false)}>Cancel</Button>
              </div>
            ) : (
              <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
                Delete entire series
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
