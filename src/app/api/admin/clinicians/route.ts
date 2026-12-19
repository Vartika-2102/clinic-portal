
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

// GET: Fetch all clinicians with assigned services
export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const clinicians = await prisma.clinician.findMany({
      orderBy: {
        user: { name: "asc" },
      },
      select: {
        id: true,
        specialization: true,
        bio: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            createdAt: true,
          },
        },
        services: {
          select: {
            service: {
              select: {
                id: true,
                name: true,
                isActive: true,
              },
            },
          },
        },
        _count: {
          select: {
            appointments: true,
          },
        },
      },
    });

    return NextResponse.json({ clinicians });
  } catch (error) {
    console.error("Admin clinicians API error:", error);
    return NextResponse.json(
      { error: "Unable to fetch clinicians" },
      { status: 500 }
    );
  }
}

// POST: Assign service to clinician
export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const body = await req.json();

    const clinicianId =
      typeof body.clinicianId === "string"
        ? body.clinicianId.trim()
        : "";

    const serviceId =
      typeof body.serviceId === "string"
        ? body.serviceId.trim()
        : "";

    if (!clinicianId || !serviceId) {
      return NextResponse.json(
        { error: "Clinician ID and Service ID are required." },
        { status: 400 }
      );
    }

    const clinician = await prisma.clinician.findUnique({
      where: { id: clinicianId },
    });

    if (!clinician) {
      return NextResponse.json(
        { error: "Clinician not found." },
        { status: 404 }
      );
    }

    const service = await prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!service) {
      return NextResponse.json(
        { error: "Service not found." },
        { status: 404 }
      );
    }

    if (!service.isActive) {
      return NextResponse.json(
        { error: "Cannot assign an inactive service." },
        { status: 400 }
      );
    }

    const existing = await prisma.clinicianService.findUnique({
      where: {
        clinicianId_serviceId: {
          clinicianId,
          serviceId,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This service is already assigned to the clinician." },
        { status: 409 }
      );
    }

    const assignment = await prisma.clinicianService.create({
      data: {
        clinicianId,
        serviceId,
      },
    });

    return NextResponse.json(
      {
        message: "Service assigned successfully.",
        assignment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Assign clinician service error:", error);
    return NextResponse.json(
      { error: "Unable to assign service." },
      { status: 500 }
    );
  }
}

// DELETE: Remove service assignment from clinician
export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const body = await req.json();

    const clinicianId =
      typeof body.clinicianId === "string"
        ? body.clinicianId.trim()
        : "";

    const serviceId =
      typeof body.serviceId === "string"
        ? body.serviceId.trim()
        : "";

    if (!clinicianId || !serviceId) {
      return NextResponse.json(
        { error: "Clinician ID and Service ID are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.clinicianService.findUnique({
      where: {
        clinicianId_serviceId: {
          clinicianId,
          serviceId,
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Service assignment not found." },
        { status: 404 }
      );
    }

    await prisma.clinicianService.delete({
      where: {
        clinicianId_serviceId: {
          clinicianId,
          serviceId,
        },
      },
    });

    return NextResponse.json({
      message: "Service unassigned successfully.",
    });
  } catch (error) {
    console.error("Unassign clinician service error:", error);
    return NextResponse.json(
      { error: "Unable to unassign service." },
      { status: 500 }
    );
  }
}
