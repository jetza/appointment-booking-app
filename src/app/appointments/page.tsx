import { redirect } from "next/navigation";
import { getSession } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { AppointmentsView } from "@/components/AppointmentsView";
import { AppointmentData, RecurringRuleData } from "@/types";
import { formatDate } from "@/lib/date-utils";

export default async function AppointmentsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [rawAppts, rawRules] = await Promise.all([
    prisma.appointment.findMany({
      where: { userId: session.userId },
      orderBy: { startsAt: "asc" },
      take: 100,
    }),
    prisma.recurringRule.findMany({
      where: { userId: session.userId },
      orderBy: { firstOccurrence: "asc" },
      take: 100,
    }),
  ]);

  const appointments: AppointmentData[] = rawAppts.map((a) => ({
    id: a.id,
    userId: a.userId,
    title: a.title,
    customer: a.customer,
    description: a.description,
    startsAt: a.startsAt.toISOString(),
    endsAt: a.endsAt.toISOString(),
    createdAt: a.createdAt.toISOString(),
  }));

  const recurringRules: RecurringRuleData[] = rawRules.map((r) => ({
    id: r.id,
    userId: r.userId,
    title: r.title,
    customer: r.customer,
    description: r.description,
    dayOfWeek: r.dayOfWeek,
    startTime: r.startTime,
    endTime: r.endTime,
    firstOccurrence: formatDate(r.firstOccurrence),
    lastOccurrence: formatDate(r.lastOccurrence),
    cancelledDates: r.cancelledDates,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <AppointmentsView
      appointments={appointments}
      recurringRules={recurringRules}
      userName={session.name}
    />
  );
}
