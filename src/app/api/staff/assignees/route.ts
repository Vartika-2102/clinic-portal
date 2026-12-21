
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN", "RECEPTIONIST"]);

    if ("error" in auth) {
      return auth.error;
    }

    const users = await prisma.user.findMany({
      where: {
        isActive: true,
        role: {
          in: ["ADMIN", "RECEPTIONIST"],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Staff assignees API error:", error);

    return NextResponse.json(
      { error: "Unable to fetch staff members" },
      { status: 500 }
    );
  }
}
