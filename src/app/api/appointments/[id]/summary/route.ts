import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

// GET /api/appointments/:id/summary  -> a patient reads the summary of THEIR OWN visit
export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  await connection();

  // Only patients. Receptionists and admins are refused here.
  const auth = await requireRole(req, ["PATIENT"]);
  if ("error" in auth) return auth.error;
  const user = auth.user;

  const { id } = await context.params;

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: {
      id: true,
      patient: { select: { userId: true } },
      clinician: { select: { user: { select: { name: true } } } },
      visitSummary: { select: { notes: true, updatedAt: true } },
    },
  });

  // Someone else's record looks exactly like a missing one
  if (!appointment || appointment.patient.userId !== user.id || !appointment.visitSummary) {
    return NextResponse.json({ error: "No visit summary found" }, { status: 404 });
  }

  // Every read of a medical record is logged
  await prisma.auditLog.create({
    data: { actorId: user.id, action: "VISIT_SUMMARY_VIEWED", entityType: "Appointment", entityId: id },
  });

  return NextResponse.json({
    summary: {
      notes: appointment.visitSummary.notes,
      updatedAt: appointment.visitSummary.updatedAt,
      doctorName: appointment.clinician.user.name,
    },
  });
}
