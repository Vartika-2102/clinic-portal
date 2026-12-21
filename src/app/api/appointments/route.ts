
import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const CLINIC_OFFSET_MINUTES = 330; // clinic works in IST (UTC+5:30)

const bookSchema = z.object({
  serviceId: z.string().min(1),
  clinicianId: z.string().min(1),
  start: z.iso.datetime(),
});

// GET /api/appointments -> a patient sees only their own appointments
export async function GET(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["PATIENT"]);
  if ("error" in auth) return auth.error;

  const patient = await prisma.patient.findUnique({
    where: { userId: auth.user.id },
  });

  if (!patient) {
    return NextResponse.json(
      { error: "Patient profile not found" },
      { status: 403 }
    );
  }

  // Only the logged-in patient's appointments and history are returned.
  const appointments = await prisma.appointment.findMany({
    where: { patientId: patient.id },
    orderBy: { startTime: "desc" },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      status: true,
      cancelReason: true,
      visitSummary: { select: { id: true } },
      service: { select: { name: true } },
      clinician: {
        select: {
          user: { select: { name: true } },
        },
      },
      history: {
        orderBy: { createdAt: "asc" },
        select: {
          fromStatus: true,
          toStatus: true,
          reason: true,
          createdAt: true,
          changedBy: {
            select: {
              name: true,
              role: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    appointments: appointments.map((a) => ({
      id: a.id,
      startTime: a.startTime,
      endTime: a.endTime,
      status: a.status,
      cancelReason: a.cancelReason,
      hasSummary: a.visitSummary !== null,
      serviceName: a.service.name,
      doctorName: a.clinician.user.name,
      history: a.history.map((h) => ({
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        reason: h.reason,
        createdAt: h.createdAt,
        changedByName: h.changedBy.name,
        changedByRole: h.changedBy.role,
      })),
    })),
  });
}

// POST /api/appointments -> a patient requests an appointment
export async function POST(req: NextRequest) {
  // Only logged-in patients can book for themselves
  const auth = await requireRole(req, ["PATIENT"]);
  if ("error" in auth) return auth.error;
  const user = auth.user;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }

  const parsed = bookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please choose a service, doctor and time" },
      { status: 400 }
    );
  }

  const { serviceId, clinicianId } = parsed.data;
  const start = new Date(parsed.data.start);

  if (start.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "Please choose a time in the future" },
      { status: 400 }
    );
  }

  const patient = await prisma.patient.findUnique({
    where: { userId: user.id },
  });

  if (!patient) {
    return NextResponse.json(
      { error: "Patient profile not found" },
      { status: 403 }
    );
  }

  // The doctor must offer this service
  const offer = await prisma.clinicianService.findUnique({
    where: {
      clinicianId_serviceId: { clinicianId, serviceId },
    },
    select: {
      service: {
        select: {
          durationMinutes: true,
          isActive: true,
        },
      },
      clinician: {
        select: {
          user: { select: { isActive: true } },
        },
      },
    },
  });

  if (
    !offer ||
    !offer.service.isActive ||
    !offer.clinician.user.isActive
  ) {
    return NextResponse.json(
      { error: "This doctor does not offer this service" },
      { status: 404 }
    );
  }

  const duration = offer.service.durationMinutes;
  const end = new Date(start.getTime() + duration * 60_000);

  // The requested time must be a real slot inside the doctor's working hours
  const local = new Date(
    start.getTime() + CLINIC_OFFSET_MINUTES * 60_000
  );

  const weekday = local.getUTCDay();
  const minute =
    local.getUTCHours() * 60 + local.getUTCMinutes();

  const onGrid =
    local.getUTCSeconds() === 0 &&
    local.getUTCMilliseconds() === 0;

  const rules = await prisma.availabilityRule.findMany({
    where: { clinicianId, weekday },
  });

  let validSlot = false;

  for (const r of rules) {
    if (
      onGrid &&
      minute >= r.startMinute &&
      minute + duration <= r.endMinute &&
      (minute - r.startMinute) % duration === 0
    ) {
      validSlot = true;
    }
  }

  if (!validSlot) {
    return NextResponse.json(
      { error: "That time is not available" },
      { status: 400 }
    );
  }

  // A patient cannot hold two overlapping appointments
  const clash = await prisma.appointment.findFirst({
    where: {
      patientId: patient.id,
      status: { in: ["REQUESTED", "CONFIRMED"] },
      startTime: { lt: end },
      endTime: { gt: start },
    },
    select: { id: true },
  });

  if (clash) {
    return NextResponse.json(
      { error: "You already have an appointment at this time" },
      { status: 409 }
    );
  }

  try {
    const appointment = await prisma.appointment.create({
      data: {
        patientId: patient.id,
        clinicianId,
        serviceId,
        startTime: start,
        endTime: end,
        status: "REQUESTED",
        history: {
          create: {
            fromStatus: null,
            toStatus: "REQUESTED",
            changedById: user.id,
          },
        },
      },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        status: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "APPOINTMENT_REQUESTED",
        entityType: "Appointment",
        entityId: appointment.id,
      },
    });

    // Notification text stays generic: no medical details
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "APPOINTMENT_REQUESTED",
        message:
          "Your appointment request was received. The clinic will confirm it soon.",
        link: "/appointments",
      },
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (e) {
    // The database refuses overlapping appointments for one doctor
    const message = e instanceof Error ? e.message : "";

    if (
      message.includes("appointment_no_overlap") ||
      message.includes("23P01")
    ) {
      return NextResponse.json(
        {
          error:
            "Sorry, that time was just booked by someone else. Please choose another time.",
        },
        { status: 409 }
      );
    }

    console.error("Booking failed", e);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
