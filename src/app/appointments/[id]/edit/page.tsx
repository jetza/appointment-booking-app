import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { EditAppointmentForm } from "./EditAppointmentForm";
import { AppointmentData } from "@/types";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditAppointmentPage({ params }: Props) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;

  const raw = await prisma.appointment.findFirst({
    where: { id, userId: session.userId },
  });
  if (!raw) notFound();

  const appointment: AppointmentData = {
    id: raw.id,
    userId: raw.userId,
    title: raw.title,
    customer: raw.customer,
    description: raw.description,
    startsAt: raw.startsAt.toISOString(),
    endsAt: raw.endsAt.toISOString(),
    createdAt: raw.createdAt.toISOString(),
  };

  return <EditAppointmentForm appointment={appointment} />;
}
