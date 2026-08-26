import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { DATE_RE } from "@/lib/validation";
import { formatDate } from "@/lib/date-utils";
import { resolveRule } from "../route";

export const POST = withAuth(async (request, session, context) => {
  const origin = request.headers.get("origin");
  if (process.env.NODE_ENV === "production" && origin && origin !== process.env.APP_URL)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const rule = await resolveRule(id, session.userId);
  if (!rule) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  if (!body)
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const { date, restore } = body;
  if (!date || typeof date !== "string" || !DATE_RE.test(date))
    return NextResponse.json({ error: "Invalid date format" }, { status: 400 });

  const occDate = new Date(date + "T12:00:00");
  if (occDate.getDay() !== rule.dayOfWeek)
    return NextResponse.json({ error: "Date is not an occurrence of this rule" }, { status: 400 });

  const first = formatDate(rule.firstOccurrence);
  const last = formatDate(rule.lastOccurrence);
  if (date < first || date > last)
    return NextResponse.json({ error: "Date is outside rule range" }, { status: 400 });

  const cancelledDates = restore
    ? rule.cancelledDates.filter((d) => d !== date)
    : rule.cancelledDates.includes(date)
      ? rule.cancelledDates
      : [...rule.cancelledDates, date];

  const updated = await prisma.recurringRule.update({
    where: { id },
    data: { cancelledDates },
  });
  return NextResponse.json(updated);
});
