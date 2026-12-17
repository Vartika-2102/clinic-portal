import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const cancelSchema = z.object({
  reason: z.string().trim().min(3, "Please give a short reason").max(300, "Reason is too long"),
});

// POST /api/appointments/:id/cancel  -> a patient cancels their own appointment
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(req, ["PATIENT"]);
  if ("error" in auth) return auth.error;
  const user = auth.user;

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const reason = parsed.data.reason;

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: { id: true, status: true, startTime: true, patient: { select: { userId: true } } },
  });

  // Someone else's appointment looks exactly like a missing one (no information leak)
  if (!appointment || appointment.patient.userId !== user.id) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  if (appointment.status !== "REQUESTED" && appointment.status !== "CONFIRMED") {
    return NextResponse.json({ error: "This appointment can no longer be cancelled" }, { status: 409 });
  }
  if (appointment.startTime.getTime() <= Date.now()) {
    return NextResponse.json({ error: "Past appointments cannot be cancelled" }, { status: 409 });
  }

  const fromStatus = appointment.status;

  // Change the status and record it in the history together, or not at all
  const done = await prisma.$transaction(async (tx) => {
    const result = await tx.appointment.updateMany({
      where: { id, status: fromStatus }, // fails if someone changed it a moment ago
      data: { status: "CANCELLED", cancelReason: reason },
    });
    if (result.count === 0) return false;

    await tx.appointmentStatusHistory.create({
      data: { appointmentId: id, fromStatus, toStatus: "CANCELLED", changedById: user.id, reason },
    });
    return true;
  });

  if (!done) {
    return NextResponse.json({ error: "This appointment was just updated. Please refresh." }, { status: 409 });
  }

  await prisma.auditLog.create({
    data: { actorId: user.id, action: "APPOINTMENT_CANCELLED", entityType: "Appointment", entityId: id },
  });
  await prisma.notification.create({
    data: {
      userId: user.id,
      type: "APPOINTMENT_CANCELLED",
      message: "Your appointment was cancelled.",
      link: "/appointments",
    },
  });

  return NextResponse.json({ ok: true });
}
