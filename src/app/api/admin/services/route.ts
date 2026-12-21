
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

// GET: Fetch services and active clinicians
export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const [services, allClinicians] = await Promise.all([
      prisma.service.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          durationMinutes: true,
          isActive: true,
          clinicians: {
            select: {
              clinician: {
                select: {
                  id: true,
                  specialization: true,
                  user: {
                    select: {
                      name: true,
                      isActive: true,
                    },
                  },
                },
              },
            },
          },
          _count: {
            select: { appointments: true },
          },
        },
      }),
      prisma.clinician.findMany({
        select: {
          id: true,
          specialization: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              isActive: true,
            },
          },
        },
        orderBy: { user: { name: "asc" } },
      }),
    ]);

    const clinicians = allClinicians.filter(
      (clinician) => clinician.user.isActive
    );

    return NextResponse.json({ services, clinicians });
  } catch (error) {
    console.error("Admin services API error:", error);
    return NextResponse.json(
      { error: "Unable to fetch services." },
      { status: 500 }
    );
  }
}

// POST: Create service with clinician assignments
export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const body = await req.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const durationMinutes = Number(body.durationMinutes);

    if (!name || name.length > 100) {
      return NextResponse.json(
        { error: "Valid service name is required." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 5 ||
      durationMinutes > 480
    ) {
      return NextResponse.json(
        { error: "Duration must be between 5 and 480 minutes." },
        { status: 400 }
      );
    }

    if (description.length > 500) {
      return NextResponse.json(
        { error: "Description must be under 500 characters." },
        { status: 400 }
      );
    }

    const clinicianIds = body.clinicianIds ?? [];

    if (
      !Array.isArray(clinicianIds) ||
      !clinicianIds.every(
        (id: unknown) => typeof id === "string" && id.trim().length > 0
      )
    ) {
      return NextResponse.json(
        { error: "Invalid clinician selection." },
        { status: 400 }
      );
    }

    const uniqueClinicianIds = [...new Set(clinicianIds)] as string[];

    const existing = await prisma.service.findUnique({
      where: { name },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Service already exists." },
        { status: 409 }
      );
    }

    const service = await prisma.$transaction(async (tx) => {
      if (uniqueClinicianIds.length > 0) {
        const activeClinicians = await tx.clinician.findMany({
          where: {
            id: { in: uniqueClinicianIds },
            user: { isActive: true },
          },
          select: { id: true },
        });

        if (activeClinicians.length !== uniqueClinicianIds.length) {
          throw new Error("INVALID_CLINICIAN_SELECTION");
        }
      }

      const createdService = await tx.service.create({
        data: {
          name,
          description: description || null,
          durationMinutes,
          isActive: true,
        },
      });

      if (uniqueClinicianIds.length > 0) {
        await tx.clinicianService.createMany({
          data: uniqueClinicianIds.map((clinicianId) => ({
            clinicianId,
            serviceId: createdService.id,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          action: "SERVICE_CREATED",
          entityType: "Service",
          entityId: createdService.id,
          metadata: {
            name,
            durationMinutes,
            clinicianIds: uniqueClinicianIds,
          },
        },
      });

      return createdService;
    });

    return NextResponse.json(
      { message: "Service created successfully.", service },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INVALID_CLINICIAN_SELECTION"
    ) {
      return NextResponse.json(
        { error: "One or more selected clinicians are inactive or invalid." },
        { status: 400 }
      );
    }

    console.error("Create service API error:", error);
    return NextResponse.json(
      { error: "Unable to create service." },
      { status: 500 }
    );
  }
}

// PUT: Update service and clinician assignments
export async function PUT(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const body = await req.json();

    const id = typeof body.id === "string" ? body.id.trim() : "";
    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const durationMinutes = Number(body.durationMinutes);

    if (!id) {
      return NextResponse.json(
        { error: "Service ID is required." },
        { status: 400 }
      );
    }

    if (!name || name.length > 100) {
      return NextResponse.json(
        { error: "Valid service name is required." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 5 ||
      durationMinutes > 480
    ) {
      return NextResponse.json(
        { error: "Duration must be between 5 and 480 minutes." },
        { status: 400 }
      );
    }

    if (description.length > 500) {
      return NextResponse.json(
        { error: "Description must be under 500 characters." },
        { status: 400 }
      );
    }

    const clinicianIds = body.clinicianIds ?? [];

    if (
      !Array.isArray(clinicianIds) ||
      !clinicianIds.every(
        (clinicianId: unknown) =>
          typeof clinicianId === "string" && clinicianId.trim().length > 0
      )
    ) {
      return NextResponse.json(
        { error: "Invalid clinician selection." },
        { status: 400 }
      );
    }

    const uniqueClinicianIds = [...new Set(clinicianIds)] as string[];

    const existing = await prisma.service.findUnique({
      where: { id },
      include: {
        clinicians: {
          select: { clinicianId: true },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Service not found." },
        { status: 404 }
      );
    }

    const duplicate = await prisma.service.findFirst({
      where: {
        name,
        NOT: { id },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "Another service already uses this name." },
        { status: 409 }
      );
    }

    const previousClinicianIds = existing.clinicians.map(
      (item) => item.clinicianId
    );

    const updatedService = await prisma.$transaction(async (tx) => {
      if (uniqueClinicianIds.length > 0) {
        const activeClinicians = await tx.clinician.findMany({
          where: {
            id: { in: uniqueClinicianIds },
            user: { isActive: true },
          },
          select: { id: true },
        });

        if (activeClinicians.length !== uniqueClinicianIds.length) {
          throw new Error("INVALID_CLINICIAN_SELECTION");
        }
      }

      const updated = await tx.service.update({
        where: { id },
        data: {
          name,
          description: description || null,
          durationMinutes,
        },
      });

      await tx.clinicianService.deleteMany({
        where: { serviceId: id },
      });

      if (uniqueClinicianIds.length > 0) {
        await tx.clinicianService.createMany({
          data: uniqueClinicianIds.map((clinicianId) => ({
            clinicianId,
            serviceId: id,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          action: "SERVICE_UPDATED",
          entityType: "Service",
          entityId: id,
          metadata: {
            oldName: existing.name,
            newName: name,
            oldDurationMinutes: existing.durationMinutes,
            newDurationMinutes: durationMinutes,
            previousClinicianIds,
            newClinicianIds: uniqueClinicianIds,
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      message: "Service updated successfully.",
      service: updatedService,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INVALID_CLINICIAN_SELECTION"
    ) {
      return NextResponse.json(
        { error: "One or more selected clinicians are inactive or invalid." },
        { status: 400 }
      );
    }

    console.error("Update service API error:", error);
    return NextResponse.json(
      { error: "Unable to update service." },
      { status: 500 }
    );
  }
}

// PATCH: Activate or deactivate service
export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const body = await req.json();

    const id = typeof body.id === "string" ? body.id.trim() : "";
    const isActive = body.isActive;

    if (!id) {
      return NextResponse.json(
        { error: "Service ID is required." },
        { status: 400 }
      );
    }

    if (typeof isActive !== "boolean") {
      return NextResponse.json(
        { error: "Valid service status is required." },
        { status: 400 }
      );
    }

    const existing = await prisma.service.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Service not found." },
        { status: 404 }
      );
    }

    const updatedService = await prisma.$transaction(async (tx) => {
      const updated = await tx.service.update({
        where: { id },
        data: { isActive },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          action: isActive
            ? "SERVICE_ACTIVATED"
            : "SERVICE_DEACTIVATED",
          entityType: "Service",
          entityId: id,
          metadata: {
            name: existing.name,
            previousStatus: existing.isActive,
            newStatus: isActive,
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      message: `Service ${
        isActive ? "activated" : "deactivated"
      } successfully.`,
      service: updatedService,
    });
  } catch (error) {
    console.error("Toggle service status error:", error);
    return NextResponse.json(
      { error: "Unable to update service status." },
      { status: 500 }
    );
  }
}
