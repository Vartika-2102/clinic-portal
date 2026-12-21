
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const bodySchema = z.object({
  action: z.enum(["complete", "no_show"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(req, ["CLINICIAN"]);
  if ("error" in auth) return auth.error;

  const user = auth.user;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    );
  }

  const to =
    parsed.data.action === "complete" ? "COMPLETED" : "NO_SHOW";

  const clinician = await prisma.clinician.findUnique({
    where: { userId: user.id },
  });

  if (!clinician) {
    return NextResponse.json(
      { error: "Clinician profile not found" },
      { status: 403 }
    );
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      startTime: true,
      clinicianId: true,
    },
  });

  if (!appointment || appointment.clinicianId !== clinician.id) {
    return NextResponse.json(
      { error: "Appointment not found" },
      { status: 404 }
    );
  }

  if (appointment.status !== "CONFIRMED") {
    return NextResponse.json(
      { error: "Only confirmed appointments can be closed" },
      { status: 409 }
    );
  }

  if (appointment.startTime.getTime() > Date.now()) {
    return NextResponse.json(
      { error: "You can close an appointment only after it has started" },
      { status: 409 }
    );
  }

  try {
    const done = await prisma.$transaction(async (tx) => {
      const result = await tx.appointment.updateMany({
        where: {
          id,
          clinicianId: clinician.id,
          status: "CONFIRMED",
        },
        data: { status: to },
      });

      if (result.count === 0) return false;

      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: id,
          fromStatus: "CONFIRMED",
          toStatus: to,
          changedById: user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: `APPOINTMENT_${to}`,
          entityType: "Appointment",
          entityId: id,
        },
      });

      return true;
    });

    if (!done) {
      return NextResponse.json(
        { error: "This appointment was just updated. Please refresh." },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, status: to });
  } catch (error) {
    console.error("Clinician appointment status update failed:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
