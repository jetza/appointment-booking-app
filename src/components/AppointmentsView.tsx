"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  List,
  Plus,
  Pencil,
  Trash2,
  Clock,
  User,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  BanIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import {
  AppointmentData,
  RecurringRuleData,
  RecurringOccurrenceData,
  AppointmentItem,
} from "@/types";
import {
  formatDate,
  formatDisplayDate,
  formatDisplayTime,
  occurrencesInRange,
  addWeeks,
  pad,
} from "@/lib/date-utils";
import { DAY_NAMES, MONTH_NAMES } from "@/lib/constants";

interface Props {
  appointments: AppointmentData[];
  recurringRules: RecurringRuleData[];
  userName: string;
}

type View = "list" | "calendar";

export function AppointmentsView({ appointments, recurringRules, userName }: Props) {
  const router = useRouter();
  const [view, setView] = useState<View>("list");
  const [error, setError] = useState("");
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState<{ ruleId: string; date: string } | null>(null);
  const [mutatingOcc, setMutatingOcc] = useState<string | null>(null); // "ruleId:date"

  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());

  // ---------- List items (today → +8 weeks) ----------
  const listItems = useMemo<AppointmentItem[]>(() => {
    const todayStr = formatDate(today);
    const toStr = addWeeks(todayStr, 8);
    const result: AppointmentItem[] = [];

    for (const appt of appointments) {
      if (appt.startsAt.slice(0, 10) >= todayStr)
        result.push({ kind: "appointment", data: appt });
    }

    for (const rule of recurringRules) {
      for (const occ of occurrencesInRange(rule, todayStr, toStr)) {
        result.push({
          kind: "occurrence",
          data: {
            ruleId: rule.id,
            title: rule.title,
            customer: rule.customer,
            description: rule.description,
            date: occ.date,
            startTime: rule.startTime,
            endTime: rule.endTime,
            cancelled: occ.cancelled,
          },
        });
      }
    }

    return result.sort((a, b) => {
      const aKey =
        a.kind === "appointment" ? a.data.startsAt : `${a.data.date}T${a.data.startTime}`;
      const bKey =
        b.kind === "appointment" ? b.data.startsAt : `${b.data.date}T${b.data.startTime}`;
      return aKey.localeCompare(bKey);
    });
  }, [appointments, recurringRules]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Calendar: byDate map for the displayed month ----------
  const calByDate = useMemo<Map<string, AppointmentItem[]>>(() => {
    const firstDay = `${calYear}-${pad(calMonth + 1)}-01`;
    const lastDay = formatDate(new Date(calYear, calMonth + 1, 0));
    const map = new Map<string, AppointmentItem[]>();

    const add = (dateKey: string, item: AppointmentItem) => {
      const list = map.get(dateKey) ?? [];
      list.push(item);
      map.set(dateKey, list);
    };

    for (const appt of appointments) {
      const d = appt.startsAt.slice(0, 10);
      if (d >= firstDay && d <= lastDay) add(d, { kind: "appointment", data: appt });
    }

    for (const rule of recurringRules) {
      for (const occ of occurrencesInRange(rule, firstDay, lastDay)) {
        add(occ.date, {
          kind: "occurrence",
          data: {
            ruleId: rule.id,
            title: rule.title,
            customer: rule.customer,
            description: rule.description,
            date: occ.date,
            startTime: rule.startTime,
            endTime: rule.endTime,
            cancelled: occ.cancelled,
          },
        });
      }
    }

    return map;
  }, [appointments, recurringRules, calYear, calMonth]);

  const calendarDays = useMemo<(number | null)[]>(() => {
    const firstDow = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [calYear, calMonth]);

  // ---------- Mutations ----------
  async function handleLogout() {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (!res.ok) { setError("Logout failed"); return; }
    router.push("/login");
    router.refresh();
  }

  async function handleDeleteAppointment(id: string) {
    setDeletingId(id);
    setError("");
    try {
      const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to delete appointment");
        return;
      }
      setConfirmingDeleteId(null);
      router.refresh();
    } catch { setError("Network error — please try again"); }
    finally { setDeletingId(null); }
  }

  async function handleCancelOccurrence(occ: RecurringOccurrenceData, restore: boolean) {
    const key = `${occ.ruleId}:${occ.date}`;
    setMutatingOcc(key);
    setError("");
    try {
      const res = await fetch(`/api/recurring-rules/${occ.ruleId}/cancel-occurrence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: occ.date, restore }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to update occurrence");
        return;
      }
      setConfirmingCancel(null);
      router.refresh();
    } catch { setError("Network error — please try again"); }
    finally { setMutatingOcc(null); }
  }

  function prevMonth() {
    if (calMonth === 0) { setCalMonth(11); setCalYear((y) => y - 1); }
    else setCalMonth((m) => m - 1);
  }

  function nextMonth() {
    if (calMonth === 11) { setCalMonth(0); setCalYear((y) => y + 1); }
    else setCalMonth((m) => m + 1);
  }

  // ---------- Render helpers ----------
  function renderOccurrenceActions(occ: RecurringOccurrenceData) {
    const key = `${occ.ruleId}:${occ.date}`;
    const busy = mutatingOcc === key;

    if (occ.cancelled) {
      return (
        <Button
          variant="secondary"
          onClick={() => handleCancelOccurrence(occ, true)}
          disabled={busy}
        >
          <RefreshCw size={14} />
          {busy ? "Restoring…" : "Restore"}
        </Button>
      );
    }

    if (confirmingCancel?.ruleId === occ.ruleId && confirmingCancel?.date === occ.date) {
      return (
        <>
          <Button
            variant="danger"
            onClick={() => handleCancelOccurrence(occ, false)}
            disabled={busy}
          >
            {busy ? "Cancelling…" : "Confirm cancel"}
          </Button>
          <Button variant="secondary" onClick={() => setConfirmingCancel(null)}>
            Back
          </Button>
        </>
      );
    }

    return (
      <>
        <Link href={`/appointments/recurring/${occ.ruleId}/edit`}>
          <Button variant="secondary">
            <Pencil size={14} />
            Edit series
          </Button>
        </Link>
        <Button
          variant="secondary"
          onClick={() => setConfirmingCancel({ ruleId: occ.ruleId, date: occ.date })}
        >
          <BanIcon size={14} />
          Cancel
        </Button>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900">Appointments</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500 hidden sm:block">{userName}</span>
            <Button variant="secondary" onClick={handleLogout}>Sign out</Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-6">
        {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

        <div className="flex items-center justify-between mb-6">
          <div className="flex rounded-md border border-gray-300 overflow-hidden">
            {(["list", "calendar"] as View[]).map((v, i) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors ${
                  i > 0 ? "border-l border-gray-300" : ""
                } ${view === v ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
              >
                {v === "list" ? <List size={15} /> : <CalendarDays size={15} />}
                {v === "list" ? "List" : "Calendar"}
              </button>
            ))}
          </div>
          <Link href="/appointments/new">
            <Button><Plus size={15} />New appointment</Button>
          </Link>
        </div>

        {/* ---- LIST VIEW ---- */}
        {view === "list" && (
          <>
            {listItems.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <CalendarDays size={40} className="mx-auto mb-3 opacity-40" />
                <p className="text-sm">No upcoming appointments.</p>
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {listItems.map((item, idx) => {
                  if (item.kind === "appointment") {
                    const appt = item.data;
                    return (
                      <li key={appt.id} className="bg-white rounded-lg border border-gray-200 px-5 py-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate">{appt.title}</p>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                              <span className="flex items-center gap-1"><User size={13} />{appt.customer}</span>
                              <span className="flex items-center gap-1">
                                <Clock size={13} />
                                {formatDisplayDate(appt.startsAt)},{" "}
                                {formatDisplayTime(appt.startsAt)}–{formatDisplayTime(appt.endsAt)}
                              </span>
                            </div>
                            {appt.description && (
                              <p className="mt-1.5 text-sm text-gray-600 line-clamp-2">{appt.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {confirmingDeleteId === appt.id ? (
                              <>
                                <Button variant="danger" onClick={() => handleDeleteAppointment(appt.id)} disabled={deletingId === appt.id}>
                                  {deletingId === appt.id ? "Deleting…" : "Confirm delete"}
                                </Button>
                                <Button variant="secondary" onClick={() => setConfirmingDeleteId(null)}>Cancel</Button>
                              </>
                            ) : (
                              <>
                                <Link href={`/appointments/${appt.id}/edit`}>
                                  <Button variant="secondary"><Pencil size={14} />Edit</Button>
                                </Link>
                                <Button variant="secondary" onClick={() => setConfirmingDeleteId(appt.id)}>
                                  <Trash2 size={14} />Delete
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  }

                  // Recurring occurrence
                  const occ = item.data;
                  return (
                    <li key={`${occ.ruleId}-${occ.date}-${idx}`} className={`rounded-lg border px-5 py-4 ${occ.cancelled ? "bg-gray-50 border-gray-200 opacity-60" : "bg-white border-purple-100"}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={`font-medium truncate ${occ.cancelled ? "line-through text-gray-400" : "text-gray-900"}`}>
                              {occ.title}
                            </p>
                            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${occ.cancelled ? "bg-gray-200 text-gray-500" : "bg-purple-100 text-purple-700"}`}>
                              {occ.cancelled ? "cancelled" : "weekly"}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                            <span className="flex items-center gap-1"><User size={13} />{occ.customer}</span>
                            <span className="flex items-center gap-1">
                              <Clock size={13} />
                              {formatDisplayDate(occ.date + "T12:00:00")},{" "}
                              {occ.startTime}–{occ.endTime}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {renderOccurrenceActions(occ)}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        {/* ---- CALENDAR VIEW ---- */}
        {view === "calendar" && (
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
              <button onClick={prevMonth} className="p-1 rounded hover:bg-gray-100 text-gray-600" aria-label="Previous month">
                <ChevronLeft size={18} />
              </button>
              <span className="font-medium text-gray-900">{MONTH_NAMES[calMonth]} {calYear}</span>
              <button onClick={nextMonth} className="p-1 rounded hover:bg-gray-100 text-gray-600" aria-label="Next month">
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="grid grid-cols-7 border-b border-gray-200">
              {DAY_NAMES.map((d) => (
                <div key={d} className="py-2 text-center text-xs font-medium text-gray-400 uppercase">
                  {d.slice(0, 3)}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {calendarDays.map((day, i) => {
                const dateStr =
                  day !== null
                    ? `${calYear}-${pad(calMonth + 1)}-${pad(day)}`
                    : null;
                const dayItems = dateStr ? (calByDate.get(dateStr) ?? []) : [];
                const isToday =
                  day !== null &&
                  calYear === today.getFullYear() &&
                  calMonth === today.getMonth() &&
                  day === today.getDate();

                return (
                  <div key={i} className={`min-h-20 p-1.5 border-b border-r border-gray-100 ${day === null ? "bg-gray-50" : ""}`}>
                    {day !== null && (
                      <>
                        <span className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full mb-1 ${isToday ? "bg-blue-600 text-white" : "text-gray-700"}`}>
                          {day}
                        </span>
                        <ul className="flex flex-col gap-0.5">
                          {dayItems.map((item, j) => {
                            if (item.kind === "appointment") {
                              return (
                                <li key={item.data.id}>
                                  <Link
                                    href={`/appointments/${item.data.id}/edit`}
                                    className="block truncate text-xs bg-blue-50 text-blue-700 rounded px-1 py-0.5 hover:bg-blue-100 transition-colors"
                                    title={`${item.data.title} — ${item.data.customer}`}
                                  >
                                    {formatDisplayTime(item.data.startsAt)} {item.data.title}
                                  </Link>
                                </li>
                              );
                            }
                            const occ = item.data;
                            return (
                              <li key={`${occ.ruleId}-${j}`}>
                                <Link
                                  href={`/appointments/recurring/${occ.ruleId}/edit`}
                                  className={`block truncate text-xs rounded px-1 py-0.5 transition-colors ${
                                    occ.cancelled
                                      ? "bg-gray-100 text-gray-400 line-through"
                                      : "bg-purple-50 text-purple-700 hover:bg-purple-100"
                                  }`}
                                  title={`${occ.title} — ${occ.customer}${occ.cancelled ? " (cancelled)" : ""}`}
                                >
                                  {occ.startTime} {occ.title}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
