import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardClient from "./DashboardClient";
import type { Appointment } from "@/types";

export default async function DashboardPage() {
  const user = await getSession();
  if (!user) redirect("/login");

  const raw = await prisma.appointment.findMany({
    where: { userId: user.id },
    orderBy: { startsAt: "asc" },
  });

  const appointments: Appointment[] = raw.map((a: (typeof raw)[number]) => ({
    ...a,
    startsAt: a.startsAt.toISOString(),
    endsAt: a.endsAt.toISOString(),
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  }));

  return <DashboardClient appointments={appointments} />;
}
