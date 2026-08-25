import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { AppUser } from "@/types";

export const SESSION_COOKIE = "booking_session";

export async function getSession(): Promise<AppUser | null> {
  const cookieStore = await cookies();
  const userId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!userId) return null;

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    };
  } catch {
    return null;
  }
}
