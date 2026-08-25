import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE } from "@/lib/auth";

const DEMO_PASSWORD = "demo123";

export async function POST(request: Request) {
  const body = await request.json();
  const { email, password, name } = body as {
    email: string;
    password: string;
    name?: string;
  };

  if (!email || !password) {
    return Response.json(
      { error: "Email and password are required" },
      { status: 400 },
    );
  }

  if (password !== DEMO_PASSWORD) {
    return Response.json({ error: "Invalid credentials" }, { status: 401 });
  }

  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        name: name ?? email.split("@")[0],
        password: DEMO_PASSWORD,
      },
    });
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return Response.json({ id: user.id, email: user.email, name: user.name });
}
