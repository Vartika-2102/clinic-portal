
import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const createSchema = z.object({
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(5).max(2000),
});

// GET /api/enquiries
// A patient can only see their own enquiries.
export async function GET(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["PATIENT"]);
  if ("error" in auth) return auth.error;

  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: auth.user.id },
      select: { id: true },
    });

    if (!patient) {
      return NextResponse.json(
        { error: "Patient profile not found" },
        { status: 404 }
      );
    }

    const enquiries = await prisma.enquiry.findMany({
      where: { patientId: patient.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        subject: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            body: true,
            createdAt: true,
            author: {
              select: { name: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ enquiries });
  } catch {
    return NextResponse.json(
      { error: "Could not load enquiries" },
      { status: 500 }
    );
  }
}

// POST /api/enquiries
// Creates an enquiry and its first message atomically.
export async function POST(req: NextRequest) {
  await connection();

  const auth = await requireRole(req, ["PATIENT"]);
  if ("error" in auth) return auth.error;

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: auth.user.id },
      select: { id: true },
    });

    if (!patient) {
      return NextResponse.json(
        { error: "Patient profile not found" },
        { status: 404 }
      );
    }

    const enquiry = await prisma.$transaction(async (tx) => {
      const created = await tx.enquiry.create({
        data: {
          patientId: patient.id,
          subject: parsed.data.subject,
          messages: {
            create: {
              authorId: auth.user.id,
              body: parsed.data.message,
            },
          },
        },
        select: {
          id: true,
          subject: true,
          status: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          action: "ENQUIRY_CREATED",
          entityType: "Enquiry",
          entityId: created.id,
        },
      });

      return created;
    });

    return NextResponse.json({ ok: true, enquiry }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not create enquiry. Please try again." },
      { status: 500 }
    );
  }
}
