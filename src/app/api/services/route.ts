import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

// Public, read-only list of clinic services and the clinicians who offer them.
// Contains no patient data, so it does not need a login.
export async function GET() {
  await connection(); // always run on request, never pre-built

  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      durationMinutes: true,
      clinicians: {
        select: {
          clinician: {
            select: {
              id: true,
              specialization: true,
              bio: true,
              user: { select: { name: true, isActive: true } },
            },
          },
        },
      },
    },
  });

  const result = services.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    durationMinutes: s.durationMinutes,
    clinicians: s.clinicians
      .filter((c) => c.clinician.user.isActive)
      .map((c) => ({
        id: c.clinician.id,
        name: c.clinician.user.name,
        specialization: c.clinician.specialization,
        bio: c.clinician.bio,
      })),
  }));

  return NextResponse.json({ services: result });
}
