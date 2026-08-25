import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { UpdateRecurringRuleInput } from "@/types";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

async function resolveRule(id: string, userId: string) {
  return prisma.recurringRule.findFirst({ where: { id, userId } });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const rule = await resolveRule(id, session.id);
  if (!rule) return Response.json({ error: "Not found" }, { status: 404 });

  return Response.json(rule);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await resolveRule(id, session.id);
  if (!existing)
    return Response.json({ error: "Not found" }, { status: 404 });

  const body = (await request.json()) as UpdateRecurringRuleInput;
  const data: Record<string, unknown> = {};

  if (body.title !== undefined) data.title = body.title;
  if (body.customer !== undefined) data.customer = body.customer;
  if (body.description !== undefined) data.description = body.description;
  if (body.dayOfWeek !== undefined) data.dayOfWeek = body.dayOfWeek;
  if (body.startTime !== undefined) data.startTime = body.startTime;
  if (body.endTime !== undefined) data.endTime = body.endTime;
  if ("firstOccurrence" in body) data.firstOccurrence = body.firstOccurrence;
  if ("lastOccurrence" in body) data.lastOccurrence = body.lastOccurrence;

  const startT =
    typeof body.startTime === "string" ? body.startTime : existing.startTime;
  const endT =
    typeof body.endTime === "string" ? body.endTime : existing.endTime;

  if (!TIME_RE.test(startT) || !TIME_RE.test(endT))
    return Response.json({ error: "Invalid time format" }, { status: 400 });

  if (startT >= endT)
    return Response.json(
      { error: "End time must be after start time" },
      { status: 400 },
    );

  const updated = await prisma.recurringRule.update({ where: { id }, data });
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
  const existing = await resolveRule(id, session.id);
  if (!existing)
    return Response.json({ error: "Not found" }, { status: 404 });

  await prisma.recurringRule.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
