"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { FormField, inputCls } from "@/components/ui/FormField";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { AppointmentData } from "@/types";
import { formatDate, formatTime } from "@/lib/date-utils";

interface Props {
  appointment: AppointmentData;
}

export function EditAppointmentForm({ appointment }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(appointment.title);
  const [customer, setCustomer] = useState(appointment.customer);
  const [description, setDescription] = useState(appointment.description ?? "");
  const [date, setDate] = useState(formatDate(appointment.startsAt));
  const [startTime, setStartTime] = useState(formatTime(appointment.startsAt));
  const [endTime, setEndTime] = useState(formatTime(appointment.endsAt));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PATCH",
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
        setError(data.error ?? "Failed to update appointment");
        return;
      }

      router.push("/appointments");
      router.refresh();
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError("");

    try {
      const res = await fetch(`/api/appointments/${appointment.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to delete appointment");
        return;
      }

      router.push("/appointments");
      router.refresh();
    } catch {
      setError("Network error — please try again");
    } finally {
      setDeleting(false);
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
            Edit appointment
          </h1>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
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

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Saving…" : "Save changes"}
              </Button>
              <Link href="/appointments">
                <Button variant="secondary" type="button">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>

          {/* Delete section */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            {confirmingDelete ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-600">
                  Delete this appointment?
                </span>
                <Button
                  variant="danger"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? "Deleting…" : "Yes, delete"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setConfirmingDelete(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="danger"
                onClick={() => setConfirmingDelete(true)}
              >
                Delete appointment
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
