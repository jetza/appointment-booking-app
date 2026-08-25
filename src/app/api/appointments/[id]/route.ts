import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { UpdateAppointmentInput } from "@/types";

async function resolveAppointment(id: string, userId: string) {
  return prisma.appointment.findFirst({ where: { id, userId } });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const appointment = await resolveAppointment(id, session.id);
  if (!appointment)
    return Response.json({ error: "Not found" }, { status: 404 });

  return Response.json(appointment);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await resolveAppointment(id, session.id);
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  const body = (await request.json()) as UpdateAppointmentInput;
  const data: Record<string, unknown> = {};

  if (body.title !== undefined) data.title = body.title;
  if (body.customer !== undefined) data.customer = body.customer;
  if (body.description !== undefined) data.description = body.description;
  if (body.startsAt !== undefined) data.startsAt = new Date(body.startsAt);
  if (body.endsAt !== undefined) data.endsAt = new Date(body.endsAt);

  const updated = await prisma.appointment.update({ where: { id }, data });
  return Response.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await resolveAppointment(id, session.id);
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  await prisma.appointment.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
