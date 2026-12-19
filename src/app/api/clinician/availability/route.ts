
import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const createSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  startMinute: z.number().int().min(0).max(1439),
  endMinute: z.number().int().min(1).max(1440),
}).refine((data) => data.endMinute > data.startMinute, {
  message: "End time must be after start time",
});

const updateSchema = createSchema.extend({
  id: z.string().min(1),
});

const deleteSchema = z.object({
  id: z.string().min(1),
});

async function getClinicianId(userId: string) {
  const clinician = await prisma.clinician.findUnique({
    where: { userId },
    select: { id: true },
  });

  return clinician?.id;
}

async function hasOverlap(
  clinicianId: string,
  weekday: number,
  startMinute: number,
  endMinute: number,
  excludeId?: string
) {
  const existing = await prisma.availabilityRule.findMany({
    where: {
      clinicianId,
      weekday,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });

  return existing.some(
    (rule) =>
      startMinute < rule.endMinute &&
      endMinute > rule.startMinute
  );
}

// GET: View clinician's weekly availability
export async function GET(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["CLINICIAN"]);
  if ("error" in auth) return auth.error;

  try {
    const clinicianId = await getClinicianId(auth.user.id);

    if (!clinicianId) {
      return NextResponse.json(
        { error: "Clinician profile not found" },
        { status: 403 }
      );
    }

    const availability = await prisma.availabilityRule.findMany({
      where: { clinicianId },
      orderBy: [{ weekday: "asc" }, { startMinute: "asc" }],
    });

    return NextResponse.json({ availability });
  } catch (error) {
    console.error("Availability GET error:", error);
    return NextResponse.json(
      { error: "Unable to fetch availability" },
      { status: 500 }
    );
  }
}

// POST: Add a weekly availability rule
export async function POST(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["CLINICIAN"]);
  if ("error" in auth) return auth.error;

  try {
    const clinicianId = await getClinicianId(auth.user.id);

    if (!clinicianId) {
      return NextResponse.json(
        { error: "Clinician profile not found" },
        { status: 403 }
      );
    }

    const parsed = createSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid availability details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { weekday, startMinute, endMinute } = parsed.data;

    const overlap = await hasOverlap(
      clinicianId,
      weekday,
      startMinute,
      endMinute
    );

    if (overlap) {
      return NextResponse.json(
        { error: "This time overlaps with an existing availability rule" },
        { status: 409 }
      );
    }

    const availability = await prisma.availabilityRule.create({
      data: {
        clinicianId,
        weekday,
        startMinute,
        endMinute,
      },
    });

    return NextResponse.json(
      { message: "Availability added successfully", availability },
      { status: 201 }
    );
  } catch (error) {
    console.error("Availability POST error:", error);
    return NextResponse.json(
      { error: "Unable to add availability" },
      { status: 500 }
    );
  }
}

// PUT: Update an existing availability rule
export async function PUT(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["CLINICIAN"]);
  if ("error" in auth) return auth.error;

  try {
    const clinicianId = await getClinicianId(auth.user.id);

    if (!clinicianId) {
      return NextResponse.json(
        { error: "Clinician profile not found" },
        { status: 403 }
      );
    }

    const parsed = updateSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid availability details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id, weekday, startMinute, endMinute } = parsed.data;

    const existing = await prisma.availabilityRule.findFirst({
      where: { id, clinicianId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Availability rule not found" },
        { status: 404 }
      );
    }

    const overlap = await hasOverlap(
      clinicianId,
      weekday,
      startMinute,
      endMinute,
      id
    );

    if (overlap) {
      return NextResponse.json(
        { error: "This time overlaps with another availability rule" },
        { status: 409 }
      );
    }

    const availability = await prisma.availabilityRule.update({
      where: { id },
      data: { weekday, startMinute, endMinute },
    });

    return NextResponse.json({
      message: "Availability updated successfully",
      availability,
    });
  } catch (error) {
    console.error("Availability PUT error:", error);
    return NextResponse.json(
      { error: "Unable to update availability" },
      { status: 500 }
    );
  }
}

// DELETE: Remove an availability rule
export async function DELETE(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["CLINICIAN"]);
  if ("error" in auth) return auth.error;

  try {
    const clinicianId = await getClinicianId(auth.user.id);

    if (!clinicianId) {
      return NextResponse.json(
        { error: "Clinician profile not found" },
        { status: 403 }
      );
    }

    const parsed = deleteSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid availability rule ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.availabilityRule.findFirst({
      where: {
        id: parsed.data.id,
        clinicianId,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Availability rule not found" },
        { status: 404 }
      );
    }

    await prisma.availabilityRule.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({
      message: "Availability removed successfully",
    });
  } catch (error) {
    console.error("Availability DELETE error:", error);
    return NextResponse.json(
      { error: "Unable to remove availability" },
      { status: 500 }
    );
  }
}
