import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const querySchema = z.object({ view: z.enum(["upcoming", "past", "all"]).default("upcoming") });

// GET /api/clinician/appointments?view=upcoming|past|all  -> only THIS doctor's appointments
export async function GET(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["CLINICIAN"]);
  if ("error" in auth) return auth.error;

  const parsed = querySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Invalid filter" }, { status: 400 });
  const { view } = parsed.data;

  const clinician = await prisma.clinician.findUnique({ where: { userId: auth.user.id } });
  if (!clinician) return NextResponse.json({ error: "Clinician profile not found" }, { status: 403 });

  const now = new Date();
  const appointments = await prisma.appointment.findMany({
    where: {
      clinicianId: clinician.id, // the filter that keeps doctors apart
      ...(view === "upcoming" ? { startTime: { gt: now } } : view === "past" ? { startTime: { lte: now } } : {}),
    },
    orderBy: { startTime: view === "upcoming" ? "asc" : "desc" },
    take: 100,
    select: {
      id: true,
      startTime: true,
      status: true,
      service: { select: { name: true } },
      patient: { select: { user: { select: { name: true } } } },
      visitSummary: { select: { id: true } },
    },
  });

  return NextResponse.json({
    appointments: appointments.map((a) => ({
      id: a.id,
      startTime: a.startTime,
      status: a.status,
      serviceName: a.service.name,
      patientName: a.patient.user.name,
      hasSummary: a.visitSummary !== null,
    })),
  });
}
