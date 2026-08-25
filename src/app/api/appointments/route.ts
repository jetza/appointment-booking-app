import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { DATE_RE, TIME_RE } from "@/lib/validation";

export const GET = withAuth(async (_request, session) => {
  const appointments = await prisma.appointment.findMany({
    where: { userId: session.userId },
    orderBy: { startsAt: "asc" },
    take: 100,
  });
  return NextResponse.json(appointments);
});

export const POST = withAuth(async (request, session) => {
  const origin = request.headers.get("origin");
  if (
    process.env.NODE_ENV === "production" &&
    origin &&
    origin !== process.env.APP_URL
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (!body)
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );

  const { title, customer, description, date, startTime, endTime } = body;

  if (!title || typeof title !== "string" || title.length > 255)
    return NextResponse.json(
      { error: "Title is required and must be ≤255 chars" },
      { status: 400 },
    );
  if (!customer || typeof customer !== "string" || customer.length > 255)
    return NextResponse.json(
      { error: "Customer is required and must be ≤255 chars" },
      { status: 400 },
    );
  if (
    description &&
    (typeof description !== "string" || description.length > 5000)
  )
    return NextResponse.json(
      { error: "Description must be ≤5000 chars" },
      { status: 400 },
    );
  if (!date || !DATE_RE.test(date))
    return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
  if (!startTime || !TIME_RE.test(startTime))
    return NextResponse.json(
      { error: "Invalid start time format" },
      { status: 400 },
    );
  if (!endTime || !TIME_RE.test(endTime))
    return NextResponse.json(
      { error: "Invalid end time format" },
      { status: 400 },
    );
  if (startTime >= endTime)
    return NextResponse.json(
      { error: "End time must be after start time" },
      { status: 400 },
    );

  const startsAt = new Date(`${date}T${startTime}:00`);
  const endsAt = new Date(`${date}T${endTime}:00`);

  if (startsAt < new Date())
    return NextResponse.json(
      { error: "Cannot book appointments in the past" },
      { status: 400 },
    );

  const appointment = await prisma.appointment.create({
    data: {
      userId: session.userId,
      title,
      customer,
      description: description ?? null,
      startsAt,
      endsAt,
    },
  });

  return NextResponse.json(appointment, { status: 201 });
});
