import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await connection();

  try {
    const auth = await requireRole(req, [
      "PATIENT",
      "RECEPTIONIST",
      "CLINICIAN",
      "ADMIN",
    ]);

    if ("error" in auth) return auth.error;

    const services = await prisma.service.findMany({
      where: {
        isActive: true,
        clinicians: {
          some: {
            clinician: {
              user: {
                role: "CLINICIAN",
                isActive: true,
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        durationMinutes: true,
        clinicians: {
          where: {
            clinician: {
              user: {
                role: "CLINICIAN",
                isActive: true,
              },
            },
          },
          select: {
            clinician: {
              select: {
                id: true,
                specialization: true,
                user: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const formattedServices = services.map((service) => ({
      id: service.id,
      name: service.name,
      durationMinutes: service.durationMinutes,
      clinicians: service.clinicians.map(({ clinician }) => ({
        id: clinician.id,
        name: clinician.user.name,
        specialization: clinician.specialization,
      })),
    }));

    return NextResponse.json({ services: formattedServices });
  } catch (error) {
    console.error("Public services API error:", error);

    return NextResponse.json(
      { error: "Unable to fetch services." },
      { status: 500 }
    );
  }
}