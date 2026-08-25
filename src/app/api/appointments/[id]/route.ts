import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { DATE_RE, TIME_RE } from "@/lib/validation";
import type { Prisma } from "@/generated/prisma/client";

export const GET = withAuth(async (_request, session, context) => {
  const { id } = await context.params;
  const appointment = await prisma.appointment.findFirst({
    where: { id, userId: session.userId },
  });
  if (!appointment)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(appointment);
});

export const PATCH = withAuth(async (request, session, context) => {
  const origin = request.headers.get("origin");
  if (
    process.env.NODE_ENV === "production" &&
    origin &&
    origin !== process.env.APP_URL
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const existing = await prisma.appointment.findFirst({
    where: { id, userId: session.userId },
  });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  if (!body)
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );

  const { title, customer, description, date, startTime, endTime } = body;
  const data: Prisma.AppointmentUpdateInput = {};

  if (title !== undefined) {
    if (!title || typeof title !== "string" || title.length > 255)
      return NextResponse.json(
        { error: "Title is required and must be ≤255 chars" },
        { status: 400 },
      );
    data.title = title;
  }
  if (customer !== undefined) {
    if (!customer || typeof customer !== "string" || customer.length > 255)
      return NextResponse.json(
        { error: "Customer is required and must be ≤255 chars" },
        { status: 400 },
      );
    data.customer = customer;
  }
  if (description !== undefined) {
    if (
      description &&
      (typeof description !== "string" || description.length > 5000)
    )
      return NextResponse.json(
        { error: "Description must be ≤5000 chars" },
        { status: 400 },
      );
    data.description = description ?? null;
  }

  if (date !== undefined || startTime !== undefined || endTime !== undefined) {
    const d = date ?? existing.startsAt.toISOString().split("T")[0];
    const st = startTime ?? existing.startsAt.toTimeString().slice(0, 5);
    const et = endTime ?? existing.endsAt.toTimeString().slice(0, 5);

    if (!DATE_RE.test(d))
      return NextResponse.json(
        { error: "Invalid date format" },
        { status: 400 },
      );
    if (!TIME_RE.test(st) || !TIME_RE.test(et))
      return NextResponse.json(
        { error: "Invalid time format" },
        { status: 400 },
      );
    if (st >= et)
      return NextResponse.json(
        { error: "End time must be after start time" },
        { status: 400 },
      );

    data.startsAt = new Date(`${d}T${st}:00`);
    data.endsAt = new Date(`${d}T${et}:00`);
  }

  const updated = await prisma.appointment.update({ where: { id }, data });
  return NextResponse.json(updated);
});

export const DELETE = withAuth(async (_request, session, context) => {
  const { id } = await context.params;
  const existing = await prisma.appointment.findFirst({
    where: { id, userId: session.userId },
  });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.appointment.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
