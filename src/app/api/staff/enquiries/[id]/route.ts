
import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const updateSchema = z.object({
  assignedToId: z.string().nullable().optional(),
  status: z.enum(["OPEN", "ASSIGNED", "ANSWERED", "CLOSED"]).optional(),
}).refine(
  (data) => data.assignedToId !== undefined || data.status !== undefined,
  { message: "At least one field is required." }
);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connection();

    const auth = await requireRole(req, ["RECEPTIONIST", "ADMIN"]);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid enquiry update data." },
        { status: 400 }
      );
    }

    const enquiry = await prisma.enquiry.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        assignedToId: true,
      },
    });

    if (!enquiry) {
      return NextResponse.json(
        { error: "Enquiry not found." },
        { status: 404 }
      );
    }

    if (enquiry.status === "CLOSED") {
      return NextResponse.json(
        { error: "Closed enquiries cannot be updated." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.assignedToId) {
      const assignee = await prisma.user.findFirst({
        where: {
          id: data.assignedToId,
          isActive: true,
          role: { in: ["RECEPTIONIST", "ADMIN"] },
        },
        select: { id: true },
      });

      if (!assignee) {
        return NextResponse.json(
          { error: "Invalid or inactive staff member." },
          { status: 400 }
        );
      }
    }

    const newAssignedToId =
      data.assignedToId !== undefined
        ? data.assignedToId
        : enquiry.assignedToId;

    const newStatus =
      data.status ??
      (data.assignedToId !== undefined
        ? newAssignedToId
          ? "ASSIGNED"
          : "OPEN"
        : enquiry.status);

    if (
      newStatus === "ASSIGNED" &&
      !newAssignedToId
    ) {
      return NextResponse.json(
        { error: "Assign a staff member before setting ASSIGNED status." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.enquiry.updateMany({
        where: {
          id,
          status: enquiry.status,
          assignedToId: enquiry.assignedToId,
        },
        data: {
          assignedToId: newAssignedToId,
          status: newStatus,
        },
      });

      if (updated.count !== 1) {
        throw new Error("ENQUIRY_UPDATE_CONFLICT");
      }

      if (data.assignedToId !== undefined &&
          data.assignedToId !== enquiry.assignedToId) {
        await tx.auditLog.create({
          data: {
            actorId: auth.user.id,
            action: "ENQUIRY_ASSIGNED",
            entityType: "Enquiry",
            entityId: id,
            metadata: {
              previousAssignee: enquiry.assignedToId,
              newAssignee: newAssignedToId,
            },
          },
        });
      }

      if (newStatus !== enquiry.status) {
        await tx.auditLog.create({
          data: {
            actorId: auth.user.id,
            action: "ENQUIRY_STATUS_UPDATED",
            entityType: "Enquiry",
            entityId: id,
            metadata: {
              previousStatus: enquiry.status,
              newStatus,
            },
          },
        });
      }

      return tx.enquiry.findUnique({
        where: { id },
        select: {
          id: true,
          subject: true,
          status: true,
          assignedToId: true,
          updatedAt: true,
        },
      });
    });

    return NextResponse.json({
      message: "Enquiry updated successfully.",
      enquiry: result,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "ENQUIRY_UPDATE_CONFLICT"
    ) {
      return NextResponse.json(
        { error: "Enquiry was updated by someone else. Please refresh." },
        { status: 409 }
      );
    }

    console.error("Staff enquiry update error:", error);
    return NextResponse.json(
      { error: "Unable to update enquiry." },
      { status: 500 }
    );
  }
}
