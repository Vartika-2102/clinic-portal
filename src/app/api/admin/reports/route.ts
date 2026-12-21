
import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const STATUSES = [
  "REQUESTED",
  "CONFIRMED",
  "REJECTED",
  "CANCELLED",
  "COMPLETED",
  "NO_SHOW",
] as const;

export async function GET(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["ADMIN"]);
  if ("error" in auth) return auth.error;

  const fromParam = req.nextUrl.searchParams.get("from");
  const toParam = req.nextUrl.searchParams.get("to");

  const from = fromParam ? new Date(`${fromParam}T00:00:00.000Z`) : null;
  const to = toParam ? new Date(`${toParam}T23:59:59.999Z`) : null;

  if (
    (fromParam && (!from || Number.isNaN(from.getTime()))) ||
    (toParam && (!to || Number.isNaN(to.getTime()))) ||
    (from && to && from > to)
  ) {
    return NextResponse.json({ error: "Invalid date range." }, { status: 400 });
  }

  const where = {
    ...(from || to
      ? {
          startTime: {
            ...(from ? { gte: from } : {}),
            ...(to ? { lte: to } : {}),
          },
        }
      : {}),
  };

  const [
    total,
    statusGroups,
    serviceGroups,
    clinicianGroups,
    appointments,
  ] = await Promise.all([
    prisma.appointment.count({ where }),

    prisma.appointment.groupBy({
      by: ["status"],
      where,
      _count: { _all: true },
    }),

    prisma.appointment.groupBy({
      by: ["serviceId"],
      where,
      _count: { _all: true },
    }),

    prisma.appointment.groupBy({
      by: ["clinicianId"],
      where,
      _count: { _all: true },
    }),

    prisma.appointment.findMany({
      where,
      orderBy: { startTime: "desc" },
      take: 200,
      select: {
        id: true,
        startTime: true,
        status: true,
        cancelReason: true,
        service: { select: { name: true } },
        clinician: { select: { user: { select: { name: true } } } },
        patient: { select: { user: { select: { name: true } } } },
      },
    }),
  ]);

  const services = await prisma.service.findMany({
    where: { id: { in: serviceGroups.map((item) => item.serviceId) } },
    select: { id: true, name: true },
  });

  const clinicians = await prisma.clinician.findMany({
    where: { id: { in: clinicianGroups.map((item) => item.clinicianId) } },
    select: {
      id: true,
      user: { select: { name: true } },
    },
  });

  const statusCounts = Object.fromEntries(
    STATUSES.map((status) => [
      status,
      statusGroups.find((item) => item.status === status)?._count._all ?? 0,
    ])
  );

  return NextResponse.json({
    summary: {
      total,
      statuses: statusCounts,
    },
    byService: serviceGroups
      .map((item) => ({
        name: services.find((service) => service.id === item.serviceId)?.name ?? "Unknown",
        count: item._count._all,
      }))
      .sort((a, b) => b.count - a.count),
    byClinician: clinicianGroups
      .map((item) => ({
        name: clinicians.find((clinician) => clinician.id === item.clinicianId)?.user.name ?? "Unknown",
        count: item._count._all,
      }))
      .sort((a, b) => b.count - a.count),
    appointments: appointments.map((item) => ({
      id: item.id,
      startTime: item.startTime,
      status: item.status,
      cancelReason: item.cancelReason,
      serviceName: item.service.name,
      clinicianName: item.clinician.user.name,
      patientName: item.patient.user.name,
    })),
    appointmentsReturned: appointments.length,
    appointmentsLimited: total > appointments.length,
  });
}
