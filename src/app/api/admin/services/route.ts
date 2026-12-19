
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

// GET: Fetch all services
export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const services = await prisma.service.findMany({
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
    });

    return NextResponse.json({ services });
  } catch (error) {
    console.error("Admin services API error:", error);
    return NextResponse.json(
      { error: "Unable to fetch services" },
      { status: 500 }
    );
  }
}

// POST: Create service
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

    const existing = await prisma.service.findUnique({
      where: { name },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Service already exists." },
        { status: 409 }
      );
    }

    const service = await prisma.service.create({
      data: {
        name,
        description: description || null,
        durationMinutes,
        isActive: true,
      },
    });

    return NextResponse.json(
      { message: "Service created successfully.", service },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create service API error:", error);
    return NextResponse.json(
      { error: "Unable to create service." },
      { status: 500 }
    );
  }
}

// PUT: Update service details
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

    const existing = await prisma.service.findUnique({
      where: { id },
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

    const updatedService = await prisma.service.update({
      where: { id },
      data: {
        name,
        description: description || null,
        durationMinutes,
      },
    });

    return NextResponse.json({
      message: "Service updated successfully.",
      service: updatedService,
    });
  } catch (error) {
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

    const updatedService = await prisma.service.update({
      where: { id },
      data: { isActive },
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
