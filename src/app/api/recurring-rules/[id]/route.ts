import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { DATE_RE, TIME_RE } from "@/lib/validation";
import { formatDate } from "@/lib/date-utils";
import type { Prisma } from "@/generated/prisma/client";

export async function resolveRule(id: string, userId: string) {
  return prisma.recurringRule.findFirst({ where: { id, userId } });
}

export const GET = withAuth(async (_request, session, context) => {
  const { id } = await context.params;
  const rule = await resolveRule(id, session.userId);
  if (!rule) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(rule);
});

export const PATCH = withAuth(async (request, session, context) => {
  const origin = request.headers.get("origin");
  if (process.env.NODE_ENV === "production" && origin && origin !== process.env.APP_URL)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const existing = await resolveRule(id, session.userId);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  if (!body)
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const { title, customer, description, dayOfWeek, startTime, endTime, firstOccurrence, lastOccurrence } = body;
  const data: Prisma.RecurringRuleUpdateInput = {};

  if (title !== undefined) {
    if (!title || typeof title !== "string" || title.length > 255)
      return NextResponse.json({ error: "Title is required and must be ≤255 chars" }, { status: 400 });
    data.title = title;
  }
  if (customer !== undefined) {
    if (!customer || typeof customer !== "string" || customer.length > 255)
      return NextResponse.json({ error: "Customer is required and must be ≤255 chars" }, { status: 400 });
    data.customer = customer;
  }
  if (description !== undefined) {
    if (description && (typeof description !== "string" || description.length > 5000))
      return NextResponse.json({ error: "Description must be ≤5000 chars" }, { status: 400 });
    data.description = description ?? null;
  }
  if (dayOfWeek !== undefined) {
    if (typeof dayOfWeek !== "number" || !Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6)
      return NextResponse.json({ error: "dayOfWeek must be 0–6" }, { status: 400 });
    data.dayOfWeek = dayOfWeek;
    if (dayOfWeek !== existing.dayOfWeek)
      data.cancelledDates = []; // date strings were tied to old dayOfWeek
  }
  if (startTime !== undefined) {
    if (!TIME_RE.test(startTime))
      return NextResponse.json({ error: "Invalid start time format" }, { status: 400 });
    data.startTime = startTime;
  }
  if (endTime !== undefined) {
    if (!TIME_RE.test(endTime))
      return NextResponse.json({ error: "Invalid end time format" }, { status: 400 });
    data.endTime = endTime;
  }

  const resolvedStart = (data.startTime as string | undefined) ?? existing.startTime;
  const resolvedEnd = (data.endTime as string | undefined) ?? existing.endTime;
  if (resolvedStart >= resolvedEnd)
    return NextResponse.json({ error: "End time must be after start time" }, { status: 400 });

  if (firstOccurrence !== undefined) {
    if (!DATE_RE.test(firstOccurrence))
      return NextResponse.json({ error: "Invalid firstOccurrence date" }, { status: 400 });
    data.firstOccurrence = new Date(firstOccurrence + "T00:00:00");
  }
  if (lastOccurrence !== undefined) {
    if (!DATE_RE.test(lastOccurrence))
      return NextResponse.json({ error: "Invalid lastOccurrence date" }, { status: 400 });
    data.lastOccurrence = new Date(lastOccurrence + "T00:00:00");
  }

  const resolvedFirst = firstOccurrence ?? formatDate(existing.firstOccurrence);
  const resolvedLast = lastOccurrence ?? formatDate(existing.lastOccurrence);
  if (resolvedFirst >= resolvedLast)
    return NextResponse.json({ error: "lastOccurrence must be after firstOccurrence" }, { status: 400 });

  const updated = await prisma.recurringRule.update({ where: { id }, data });
  return NextResponse.json(updated);
});

export const DELETE = withAuth(async (_request, session, context) => {
  const { id } = await context.params;
  const existing = await resolveRule(id, session.userId);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.recurringRule.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
