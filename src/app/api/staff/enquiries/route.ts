
import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const querySchema = z.object({
  status: z.enum(["OPEN", "ASSIGNED", "ANSWERED", "CLOSED", "ALL"])
    .default("ALL"),
});

// GET /api/staff/enquiries?status=OPEN|ASSIGNED|ANSWERED|CLOSED|ALL
export async function GET(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["RECEPTIONIST", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const parsed = querySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams)
  );

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid enquiry filter" },
      { status: 400 }
    );
  }

  try {
    const enquiries = await prisma.enquiry.findMany({
      where:
        parsed.data.status === "ALL"
          ? {}
          : { status: parsed.data.status },
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: {
        id: true,
        subject: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        patient: {
          select: {
            user: {
              select: { name: true },
            },
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        _count: {
          select: { messages: true },
        },
      },
    });

    return NextResponse.json({
      enquiries: enquiries.map((item) => ({
        id: item.id,
        subject: item.subject,
        status: item.status,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        patientName: item.patient.user.name,
        assignedTo: item.assignedTo,
        messageCount: item._count.messages,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load enquiries" },
      { status: 500 }
    );
  }
}
