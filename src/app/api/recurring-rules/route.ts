import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { DATE_RE, TIME_RE } from "@/lib/validation";
import { formatDate } from "@/lib/date-utils";

export const GET = withAuth(async (_request, session) => {
  const rules = await prisma.recurringRule.findMany({
    where: { userId: session.userId },
    orderBy: { firstOccurrence: "asc" },
    take: 100,
  });
  return NextResponse.json(rules);
});

export const POST = withAuth(async (request, session) => {
  const origin = request.headers.get("origin");
  if (process.env.NODE_ENV === "production" && origin && origin !== process.env.APP_URL)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (!body)
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const { title, customer, description, dayOfWeek, startTime, endTime, firstOccurrence, lastOccurrence } = body;

  if (!title || typeof title !== "string" || title.length > 255)
    return NextResponse.json({ error: "Title is required and must be ≤255 chars" }, { status: 400 });
  if (!customer || typeof customer !== "string" || customer.length > 255)
    return NextResponse.json({ error: "Customer is required and must be ≤255 chars" }, { status: 400 });
  if (description && (typeof description !== "string" || description.length > 5000))
    return NextResponse.json({ error: "Description must be ≤5000 chars" }, { status: 400 });

  if (typeof dayOfWeek !== "number" || !Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6)
    return NextResponse.json({ error: "dayOfWeek must be 0–6" }, { status: 400 });
  if (!startTime || !TIME_RE.test(startTime))
    return NextResponse.json({ error: "Invalid start time format" }, { status: 400 });
  if (!endTime || !TIME_RE.test(endTime))
    return NextResponse.json({ error: "Invalid end time format" }, { status: 400 });
  if (!firstOccurrence || !DATE_RE.test(firstOccurrence))
    return NextResponse.json({ error: "Invalid firstOccurrence date" }, { status: 400 });
  if (!lastOccurrence || !DATE_RE.test(lastOccurrence))
    return NextResponse.json({ error: "Invalid lastOccurrence date" }, { status: 400 });

  if (startTime >= endTime)
    return NextResponse.json({ error: "End time must be after start time" }, { status: 400 });
  if (firstOccurrence >= lastOccurrence)
    return NextResponse.json({ error: "lastOccurrence must be after firstOccurrence" }, { status: 400 });
  if (firstOccurrence < formatDate(new Date()))
    return NextResponse.json({ error: "firstOccurrence cannot be in the past" }, { status: 400 });

  const firstDate = new Date(firstOccurrence + "T12:00:00");
  if (firstDate.getDay() !== dayOfWeek)
    return NextResponse.json({ error: "firstOccurrence does not match dayOfWeek" }, { status: 400 });

  const rule = await prisma.recurringRule.create({
    data: {
      userId: session.userId,
      title,
      customer,
      description: description ?? null,
      dayOfWeek,
      startTime,
      endTime,
      firstOccurrence: new Date(firstOccurrence + "T00:00:00"),
      lastOccurrence: new Date(lastOccurrence + "T00:00:00"),
      cancelledDates: [],
    },
  });

  return NextResponse.json(rule, { status: 201 });
});
