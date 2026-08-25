import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { CreateRecurringRuleInput } from "@/types";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function GET() {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const rules = await prisma.recurringRule.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "asc" },
  });

  return Response.json(rules);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as CreateRecurringRuleInput;
  const {
    title,
    customer,
    description,
    dayOfWeek,
    startTime,
    endTime,
    firstOccurrence,
    lastOccurrence,
  } = body;

  if (!title || !customer || dayOfWeek === undefined || !startTime || !endTime)
    return Response.json({ error: "Missing required fields" }, { status: 400 });

  if (dayOfWeek < 0 || dayOfWeek > 6)
    return Response.json(
      { error: "dayOfWeek must be 0–6" },
      { status: 400 },
    );

  if (!TIME_RE.test(startTime) || !TIME_RE.test(endTime))
    return Response.json({ error: "Invalid time format" }, { status: 400 });

  if (startTime >= endTime)
    return Response.json(
      { error: "End time must be after start time" },
      { status: 400 },
    );

  const rule = await prisma.recurringRule.create({
    data: {
      title,
      customer,
      description: description ?? null,
      dayOfWeek,
      startTime,
      endTime,
      firstOccurrence: firstOccurrence ?? null,
      lastOccurrence: lastOccurrence ?? null,
      userId: session.id,
    },
  });

  return Response.json(rule, { status: 201 });
}
