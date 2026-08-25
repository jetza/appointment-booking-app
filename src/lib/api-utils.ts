import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { verifySession, SessionPayload } from "./auth";
import { SESSION_COOKIE } from "./constants";

type RouteContext = { params: Promise<Record<string, string>> };

type AuthHandler = (
  request: NextRequest,
  session: SessionPayload,
  context: RouteContext,
) => Promise<Response>;

export function withAuth(handler: AuthHandler) {
  return async (request: NextRequest, context: RouteContext) => {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const session = await verifySession(token);
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    return handler(request, session, context);
  };
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}
