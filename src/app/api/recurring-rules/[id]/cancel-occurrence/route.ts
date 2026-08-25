import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const rule = await prisma.recurringRule.findFirst({
    where: { id, userId: session.id },
  });
  if (!rule) return Response.json({ error: "Not found" }, { status: 404 });

  const body = (await request.json()) as { date: string };

  if (!DATE_RE.test(body.date))
    return Response.json(
      { error: "Invalid date format, expected YYYY-MM-DD" },
      { status: 400 },
    );

  if (rule.cancelledDates.includes(body.date))
    return Response.json(
      { error: "Occurrence already cancelled" },
      { status: 409 },
    );

  const updated = await prisma.recurringRule.update({
    where: { id },
    data: { cancelledDates: { push: body.date } },
  });

  return Response.json(updated);
}
