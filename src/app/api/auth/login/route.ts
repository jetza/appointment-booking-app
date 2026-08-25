import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signSession } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";

const DEMO_EMAIL = process.env.DEMO_EMAIL;
const DEMO_PASSWORD = process.env.DEMO_PASSWORD;
const DEMO_NAME = process.env.DEMO_NAME ?? "Demo User";
if (!DEMO_EMAIL) throw new Error("DEMO_EMAIL is not set");
if (!DEMO_PASSWORD) throw new Error("DEMO_PASSWORD is not set");

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (
    process.env.NODE_ENV === "production" &&
    origin &&
    origin !== process.env.APP_URL
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (!body)
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );

  const { email, password } = body;
  if (!email || typeof email !== "string" || email.length > 255)
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  if (!password || typeof password !== "string" || password.length > 255)
    return NextResponse.json(
      { error: "Password is required" },
      { status: 400 },
    );

  let user = await prisma.user.findUnique({ where: { email } });

  if (email === DEMO_EMAIL) {
    // Demo user: verify against env var, then upsert with fresh hash
    if (password !== DEMO_PASSWORD)
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD!, 10);
    user = await prisma.user.upsert({
      where: { email },
      update: { passwordHash },
      create: { email, passwordHash, name: DEMO_NAME },
    });
  }

  if (!user)
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid)
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

  const token = await signSession({
    userId: user.id,
    email: user.email,
    name: user.name,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return NextResponse.json({ ok: true });
}
