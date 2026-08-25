import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardClient from "./DashboardClient";
import type { Appointment, RecurringRule } from "@/types";

export default async function DashboardPage() {
  const user = await getSession();
  if (!user) redirect("/login");

  const [rawAppts, rawRules] = await Promise.all([
    prisma.appointment.findMany({
      where: { userId: user.id },
      orderBy: { startsAt: "asc" },
    }),
    prisma.recurringRule.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const appointments: Appointment[] = rawAppts.map((a) => ({
    ...a,
    recurringRuleId: a.recurringRuleId ?? null,
    startsAt: a.startsAt.toISOString(),
    endsAt: a.endsAt.toISOString(),
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  }));

  const recurringRules: RecurringRule[] = rawRules.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <DashboardClient
      appointments={appointments}
      recurringRules={recurringRules}
    />
  );
}
