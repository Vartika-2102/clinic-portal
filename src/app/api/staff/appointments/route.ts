import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const querySchema = z.object({
  status: z.enum(["REQUESTED", "CONFIRMED", "ALL"]).default("REQUESTED"),
});

// GET /api/staff/appointments?status=REQUESTED|CONFIRMED|ALL
// Receptionists and admins see every patient's appointments (names only, no medical data).
export async function GET(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["RECEPTIONIST", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const parsed = querySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid filter" }, { status: 400 });
  }
  const { status } = parsed.data;

  const appointments = await prisma.appointment.findMany({
    where: status === "ALL" ? {} : { status },
    orderBy: { startTime: status === "ALL" ? "desc" : "asc" },
    take: 100,
    select: {
      id: true,
      startTime: true,
      status: true,
      cancelReason: true,
      service: { select: { name: true } },
      clinician: { select: { user: { select: { name: true } } } },
      patient: { select: { user: { select: { name: true } } } },
    },
  });

  return NextResponse.json({
    appointments: appointments.map((a) => ({
      id: a.id,
      startTime: a.startTime,
      status: a.status,
      cancelReason: a.cancelReason,
      serviceName: a.service.name,
      doctorName: a.clinician.user.name,
      patientName: a.patient.user.name,
    })),
  });
}
