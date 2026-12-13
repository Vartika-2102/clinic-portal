import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req);
  if (!user) {
    const res = NextResponse.json({ error: "Not logged in" }, { status: 401 });
    clearSessionCookie(res);
    return res;
  }
  return NextResponse.json({ user });
}
