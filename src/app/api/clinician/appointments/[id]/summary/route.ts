import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const bodySchema = z.object({
  notes: z.string().trim().min(3, "Please write the visit summary").max(5000, "Summary is too long"),
});

type Ctx = { params: Promise<{ id: string }> };

// Care-relationship rule: only the doctor who treated this appointment may touch its summary.
async function loadOwnAppointment(userId: string, id: string) {
  const clinician = await prisma.clinician.findUnique({ where: { userId } });
  if (!clinician) return null;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      clinicianId: true,
      patient: { select: { userId: true } },
      visitSummary: { select: { notes: true } },
    },
  });
  if (!appointment || appointment.clinicianId !== clinician.id) return null;
  return { clinician, appointment };
}

// GET: the treating doctor opens the summary to read or edit it
export async function GET(req: NextRequest, context: Ctx) {
  const auth = await requireRole(req, ["CLINICIAN"]);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;

  const found = await loadOwnAppointment(auth.user.id, id);
  if (!found) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  if (found.appointment.visitSummary) {
    await prisma.auditLog.create({
      data: { actorId: auth.user.id, action: "VISIT_SUMMARY_VIEWED", entityType: "Appointment", entityId: id },
    });
  }
  return NextResponse.json({ notes: found.appointment.visitSummary?.notes ?? "" });
}

// PUT: create or update the summary
export async function PUT(req: NextRequest, context: Ctx) {
  const auth = await requireRole(req, ["CLINICIAN"]);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const found = await loadOwnAppointment(auth.user.id, id);
  if (!found) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  if (found.appointment.status !== "COMPLETED") {
    return NextResponse.json({ error: "Mark the visit as completed before writing a summary" }, { status: 409 });
  }

  const isNew = !found.appointment.visitSummary;
  await prisma.visitSummary.upsert({
    where: { appointmentId: id },
    create: { appointmentId: id, clinicianId: found.clinician.id, notes: parsed.data.notes },
    update: { notes: parsed.data.notes },
  });

  await prisma.auditLog.create({
    data: {
      actorId: auth.user.id,
      action: isNew ? "VISIT_SUMMARY_CREATED" : "VISIT_SUMMARY_UPDATED",
      entityType: "Appointment",
      entityId: id,
    },
  });

  if (isNew) {
    // Generic text only: the notification never contains medical details
    await prisma.notification.create({
      data: {
        userId: found.appointment.patient.userId,
        type: "VISIT_SUMMARY_AVAILABLE",
        message: "A visit summary is now available in your account.",
        link: "/appointments",
      },
    });
  }

  return NextResponse.json({ ok: true });
}
