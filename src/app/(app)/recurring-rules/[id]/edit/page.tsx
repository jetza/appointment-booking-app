import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import EditRecurringRuleForm from "@/components/EditRecurringRuleForm";
import type { RecurringRule } from "@/types";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditRecurringRulePage({ params }: Props) {
  const user = await getSession();
  if (!user) redirect("/login");

  const { id } = await params;
  const raw = await prisma.recurringRule.findFirst({
    where: { id, userId: user.id },
  });

  if (!raw) notFound();

  const rule: RecurringRule = {
    ...raw,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
  };

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Edit Recurring Series</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Changes apply to all future occurrences
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <EditRecurringRuleForm rule={rule} />
      </div>
    </div>
  );
}
