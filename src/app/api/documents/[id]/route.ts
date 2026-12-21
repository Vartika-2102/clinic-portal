
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { readPrivateDocument } from "@/lib/document-storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  req: NextRequest,
  context: RouteContext,
) {
  try {
    const result = await requireRole(req, ["PATIENT", "CLINICIAN"]);

    if ("error" in result) return result.error;

    const user = result.user;
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 },
      );
    }

    const document = await prisma.patientDocument.findUnique({
      where: { id },
      select: {
        id: true,
        patientId: true,
        appointmentId: true,
        uploadedById: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        storageKey: true,
        createdAt: true,
        appointment: {
          select: {
            clinicianId: true,
          },
        },
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 },
      );
    }

    let authorised = false;

    if (user.role === "PATIENT") {
      const patient = await prisma.patient.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      authorised = !!patient && document.patientId === patient.id;
    }

    if (user.role === "CLINICIAN") {
      const clinician = await prisma.clinician.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      authorised =
        !!clinician &&
        document.appointment?.clinicianId === clinician.id;
    }

    if (!authorised) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 },
      );
    }

    const buffer = await readPrivateDocument(document.storageKey);

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "PATIENT_DOCUMENT_DOWNLOADED",
        entityType: "PATIENT_DOCUMENT",
        entityId: document.id,
        metadata: {
          mimeType: document.mimeType,
          sizeBytes: document.sizeBytes,
        },
      },
    });

    const safeName = document.fileName.replace(/["\\\r\n]/g, "_");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": document.mimeType,
        "Content-Length": String(buffer.length),
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Document download error:", error);

    return NextResponse.json(
      { error: "Unable to download document" },
      { status: 500 },
    );
  }
}
