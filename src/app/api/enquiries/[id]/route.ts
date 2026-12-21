import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const replySchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

type Context = {
  params: Promise<{ id: string }>;
};

async function getAuthorizedEnquiry(
  id: string,
  userId: string,
  role: string
) {
  const enquiry = await prisma.enquiry.findUnique({
    where: { id },
    select: {
      id: true,
      patientId: true,
      assignedToId: true,
      subject: true,
      status: true,
      createdAt: true,
      patient: {
        select: {
          userId: true,
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      assignedTo: {
        select: { name: true },
      },
    },
  });

  if (!enquiry) return null;

  const isPatient =
    role === "PATIENT" && enquiry.patient.userId === userId;

  const isAssignedStaff =
    role === "ADMIN" ||
    (role === "RECEPTIONIST" &&
      (enquiry.assignedToId === userId ||
        enquiry.assignedToId === null));

  if (!isPatient && !isAssignedStaff) return null;

  return enquiry;
}

// GET /api/enquiries/:id
export async function GET(req: NextRequest, context: Context) {
  await connection();

  const auth = await requireRole(req, [
    "PATIENT",
    "RECEPTIONIST",
    "ADMIN",
  ]);

  if ("error" in auth) return auth.error;

  const { id } = await context.params;

  try {
    const enquiry = await getAuthorizedEnquiry(
      id,
      auth.user.id,
      auth.user.role
    );

    if (!enquiry) {
      return NextResponse.json(
        { error: "Enquiry not found" },
        { status: 404 }
      );
    }

    const messages = await prisma.enquiryMessage.findMany({
      where: { enquiryId: id },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        body: true,
        createdAt: true,
        author: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: auth.user.id,
        action: "ENQUIRY_VIEWED",
        entityType: "Enquiry",
        entityId: id,
      },
    });

    return NextResponse.json({
      enquiry: { ...enquiry, messages },
      messages,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load enquiry" },
      { status: 500 }
    );
  }
}

// POST /api/enquiries/:id
export async function POST(req: NextRequest, context: Context) {
  await connection();

  const auth = await requireRole(req, [
    "PATIENT",
    "RECEPTIONIST",
    "ADMIN",
  ]);

  if ("error" in auth) return auth.error;

  const { id } = await context.params;

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const parsed = replySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  try {
    const enquiry = await getAuthorizedEnquiry(
      id,
      auth.user.id,
      auth.user.role
    );

    if (!enquiry) {
      return NextResponse.json(
        { error: "Enquiry not found" },
        { status: 404 }
      );
    }

    if (enquiry.status === "CLOSED") {
      return NextResponse.json(
        { error: "This enquiry is closed" },
        { status: 409 }
      );
    }

    const isPatient = auth.user.role === "PATIENT";

    await prisma.$transaction(async (tx) => {
      await tx.enquiryMessage.create({
        data: {
          enquiryId: id,
          authorId: auth.user.id,
          body: parsed.data.message,
        },
      });

      await tx.enquiry.update({
        where: { id },
        data: isPatient
          ? { status: "OPEN" }
          : { status: "ANSWERED" },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          action: "ENQUIRY_MESSAGE_SENT",
          entityType: "Enquiry",
          entityId: id,
        },
      });

      // Generic notification only; never include enquiry content.
      const recipientId = isPatient
        ? enquiry.assignedToId
        : enquiry.patient.userId;

      if (recipientId) {
        await tx.notification.create({
          data: {
            userId: recipientId,
            type: "ENQUIRY_REPLIED",
            message: isPatient
              ? "A patient has sent a new enquiry message."
              : "Your clinic enquiry has received a response.",
            link: isPatient
              ? "/staff/enquiries"
              : `/enquiries/${id}`,
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Could not send message. Please try again." },
      { status: 500 }
    );
  }
}