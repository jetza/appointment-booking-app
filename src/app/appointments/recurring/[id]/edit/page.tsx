import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/date-utils";
import { EditRecurringRuleForm } from "./EditRecurringRuleForm";
import { RecurringRuleData } from "@/types";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditRecurringRulePage({ params }: Props) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;

  const raw = await prisma.recurringRule.findFirst({
    where: { id, userId: session.userId },
  });
  if (!raw) notFound();

  const rule: RecurringRuleData = {
    id: raw.id,
    userId: raw.userId,
    title: raw.title,
    customer: raw.customer,
    description: raw.description,
    dayOfWeek: raw.dayOfWeek,
    startTime: raw.startTime,
    endTime: raw.endTime,
    firstOccurrence: formatDate(raw.firstOccurrence),
    lastOccurrence: formatDate(raw.lastOccurrence),
    cancelledDates: raw.cancelledDates,
    createdAt: raw.createdAt.toISOString(),
  };

  return <EditRecurringRuleForm rule={rule} />;
}
