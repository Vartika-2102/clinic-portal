import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "clinic_session";
const SESSION_SECONDS = 60 * 60 * 8; // 8 hours

export type SessionUser = { id: string; name: string; email: string; role: Role };

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET is missing or too short (use at least 32 characters)");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secretKey());
}

const cookieBase = {
  httpOnly: true, // JavaScript in the browser cannot read this cookie
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function setSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SESSION_COOKIE, token, { ...cookieBase, maxAge: SESSION_SECONDS });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { ...cookieBase, maxAge: 0 });
}

/**
 * Returns the logged-in user, or null.
 * The role always comes from the database (not from the cookie), so if an admin
 * changes a role or deactivates an account, it takes effect immediately.
 */
export async function getCurrentUser(req: NextRequest): Promise<SessionUser | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let userId: string | undefined;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    userId = payload.sub;
  } catch {
    return null; // expired or tampered token
  }
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) return null;

  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/**
 * Use at the top of every protected API route:
 *
 *   const auth = await requireRole(req, ["ADMIN"]);
 *   if ("error" in auth) return auth.error;
 *   const user = auth.user;
 */
export async function requireRole(
  req: NextRequest,
  allowed: Role[],
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await getCurrentUser(req);
  if (!user) {
    return { error: NextResponse.json({ error: "Please log in" }, { status: 401 }) };
  }
  if (!allowed.includes(user.role)) {
    return { error: NextResponse.json({ error: "You do not have permission" }, { status: 403 }) };
  }
  return { user };
}
