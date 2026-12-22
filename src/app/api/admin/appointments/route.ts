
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

  const statusParam = req.nextUrl.searchParams.get("status");

  if (
    statusParam &&
    !STATUSES.includes(statusParam as (typeof STATUSES)[number])
  ) {
    return NextResponse.json(
      { error: "Invalid appointment status." },
      { status: 400 }
    );
  }

  try {
    const where = statusParam
      ? { status: statusParam as (typeof STATUSES)[number] }
      : {};

    const [total, statusGroups, appointments] = await Promise.all([
      prisma.appointment.count(),

      prisma.appointment.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),

      prisma.appointment.findMany({
        where,
        orderBy: { startTime: "desc" },
        take: 200,
        select: {
          id: true,
          startTime: true,
          endTime: true,
          status: true,
          cancelReason: true,
          service: {
            select: { name: true },
          },
          clinician: {
            select: {
              user: {
                select: { name: true },
              },
            },
          },
          patient: {
            select: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
          visitSummary: {
            select: { id: true },
          },
        },
      }),
    ]);

    const statuses = Object.fromEntries(
      STATUSES.map((status) => [
        status,
        statusGroups.find((item) => item.status === status)
          ?._count._all ?? 0,
      ])
    );

    return NextResponse.json({
      summary: {
        total,
        statuses,
      },
      appointments: appointments.map((item) => ({
        id: item.id,
        startTime: item.startTime,
        endTime: item.endTime,
        status: item.status,
        cancelReason: item.cancelReason,
        patientName: item.patient.user.name,
        patientEmail: item.patient.user.email,
        clinicianName: item.clinician.user.name,
        serviceName: item.service.name,
        hasSummary: item.visitSummary !== null,
      })),
      appointmentsReturned: appointments.length,
      appointmentsLimited: total > appointments.length,
    });
  } catch (error) {
    console.error("Admin appointments fetch failed:", error);

    return NextResponse.json(
      { error: "Unable to load appointments." },
      { status: 500 }
    );
  }
}
