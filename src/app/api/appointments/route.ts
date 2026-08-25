import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { CreateAppointmentInput } from "@/types";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month");
  const year = searchParams.get("year");

  const where: { userId: string; startsAt?: { gte: Date; lt: Date } } = {
    userId: session.id,
  };

  if (month && year) {
    const from = new Date(Number(year), Number(month) - 1, 1);
    const to = new Date(Number(year), Number(month), 1);
    where.startsAt = { gte: from, lt: to };
  }

  const appointments = await prisma.appointment.findMany({
    where,
    orderBy: { startsAt: "asc" },
  });

  return Response.json(appointments);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as CreateAppointmentInput;
  const { title, customer, description, startsAt, endsAt } = body;

  if (!title || !customer || !startsAt || !endsAt) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  const start = new Date(startsAt);
  const end = new Date(endsAt);

  if (end <= start) {
    return Response.json(
      { error: "End time must be after start time" },
      { status: 400 },
    );
  }

  const appointment = await prisma.appointment.create({
    data: {
      title,
      customer,
      description: description ?? null,
      startsAt: start,
      endsAt: end,
      userId: session.id,
    },
  });

  return Response.json(appointment, { status: 201 });
}
