
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

type Status = "REQUESTED" | "CONFIRMED" | "REJECTED" | "CANCELLED";

const RULES: Record<
  string,
  { from: Status[]; to: Status; needsReason: boolean; message: string }
> = {
  confirm: {
    from: ["REQUESTED"],
    to: "CONFIRMED",
    needsReason: false,
    message: "Your appointment was confirmed.",
  },
  reject: {
    from: ["REQUESTED"],
    to: "REJECTED",
    needsReason: true,
    message: "Your appointment request could not be accommodated.",
  },
  cancel: {
    from: ["REQUESTED", "CONFIRMED"],
    to: "CANCELLED",
    needsReason: true,
    message: "Your appointment was cancelled by the clinic.",
  },
};

const bodySchema = z.object({
  action: z.enum(["confirm", "reject", "cancel"]),
  reason: z.string().trim().max(300, "Reason is too long").optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(req, ["RECEPTIONIST", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const user = auth.user;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  const rule = RULES[parsed.data.action];
  const reason = parsed.data.reason || undefined;

  if (rule.needsReason && (!reason || reason.length < 3)) {
    return NextResponse.json(
      { error: "Please give a short reason" },
      { status: 400 }
    );
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      startTime: true,
      patient: { select: { userId: true } },
    },
  });

  if (!appointment) {
    return NextResponse.json(
      { error: "Appointment not found" },
      { status: 404 }
    );
  }

  const current = appointment.status as Status;

  if (!rule.from.includes(current)) {
    return NextResponse.json(
      {
        error:
          "This appointment cannot be changed that way (it may have been updated already)",
      },
      { status: 409 }
    );
  }

  if (
    parsed.data.action === "confirm" &&
    appointment.startTime.getTime() <= Date.now()
  ) {
    return NextResponse.json(
      { error: "Past appointments cannot be confirmed" },
      { status: 409 }
    );
  }

  try {
    const done = await prisma.$transaction(async (tx) => {
      const result = await tx.appointment.updateMany({
        where: { id, status: current },
        data: {
          status: rule.to,
          ...(reason ? { cancelReason: reason } : {}),
        },
      });

      if (result.count === 0) return false;

      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: id,
          fromStatus: current,
          toStatus: rule.to,
          changedById: user.id,
          reason,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: `APPOINTMENT_${rule.to}`,
          entityType: "Appointment",
          entityId: id,
        },
      });

      await tx.notification.create({
        data: {
          userId: appointment.patient.userId,
          type: `APPOINTMENT_${rule.to}`,
          message: rule.message,
          link: "/appointments",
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

    return NextResponse.json({ ok: true, status: rule.to });
  } catch (error) {
    console.error("Staff appointment status update failed:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
