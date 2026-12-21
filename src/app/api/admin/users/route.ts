
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Role } from "@prisma/client";

const MANAGEABLE_ROLES: Role[] = ["ADMIN", "RECEPTIONIST"];

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Admin users API error:", error);
    return NextResponse.json(
      { error: "Unable to fetch users" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireRole(req, ["ADMIN"]);
    if ("error" in auth) return auth.error;

    const body = await req.json();

    const userId =
      typeof body.userId === "string" ? body.userId.trim() : "";

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required." },
        { status: 400 }
      );
    }

    if (userId === auth.user.id) {
      return NextResponse.json(
        { error: "You cannot modify your own admin account here." },
        { status: 400 }
      );
    }

    const hasRole = Object.prototype.hasOwnProperty.call(body, "role");
    const hasStatus = Object.prototype.hasOwnProperty.call(body, "isActive");

    if (!hasRole && !hasStatus) {
      return NextResponse.json(
        { error: "No changes provided." },
        { status: 400 }
      );
    }

    if (hasRole && !MANAGEABLE_ROLES.includes(body.role)) {
      return NextResponse.json(
        { error: "Only Admin and Receptionist roles can be assigned here." },
        { status: 400 }
      );
    }

    if (hasStatus && typeof body.isActive !== "boolean") {
      return NextResponse.json(
        { error: "Invalid account status." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, isActive: true },
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: "User not found." },
        { status: 404 }
      );
    }

    if (existingUser.role === "PATIENT" || existingUser.role === "CLINICIAN") {
      return NextResponse.json(
        { error: "Patient and Clinician roles cannot be modified from this screen." },
        { status: 400 }
      );
    }

    if (existingUser.role === "ADMIN" && hasStatus && body.isActive === false) {
      return NextResponse.json(
        { error: "Admin accounts cannot be deactivated here." },
        { status: 400 }
      );
    }

    const data: { role?: Role; isActive?: boolean } = {};

    if (hasRole) data.role = body.role;
    if (hasStatus) data.isActive = body.isActive;

    const updatedUser = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          action: hasRole ? "USER_ROLE_UPDATED" : "USER_STATUS_UPDATED",
          entityType: "User",
          entityId: userId,
          metadata: {
            previousRole: existingUser.role,
            newRole: updated.role,
            previousStatus: existingUser.isActive,
            newStatus: updated.isActive,
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      message: "User updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Admin user update error:", error);
    return NextResponse.json(
      { error: "Unable to update user." },
      { status: 500 }
    );
  }
}
