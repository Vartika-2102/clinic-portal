
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  savePrivateDocument,
  deletePrivateDocument,
} from "@/lib/document-storage";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
} as const;

type AllowedMimeType = keyof typeof ALLOWED_TYPES;

function validateFile(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 5).toString() === "%PDF-";
  }

  if (mimeType === "image/png") {
    return buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
  }

  if (mimeType === "image/jpeg") {
    return (
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  return false;
}

function safeFileName(name: string): string {
  const cleaned = name
    .replace(/[\\/]/g, "_")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(-100);

  return cleaned || "document";
}

export async function GET(req: NextRequest) {
  try {
    const result = await requireRole(req, ["PATIENT", "CLINICIAN"]);

    if ("error" in result) return result.error;

    const user = result.user;
    let documents;

    if (user.role === "PATIENT") {
      const patient = await prisma.patient.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      if (!patient) {
        return NextResponse.json(
          { error: "Patient profile not found" },
          { status: 404 },
        );
      }

      documents = await prisma.patientDocument.findMany({
        where: { patientId: patient.id },
        select: {
          id: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          appointmentId: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      });

      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: "PATIENT_DOCUMENT_LIST_VIEWED",
          entityType: "PATIENT_DOCUMENT",
          entityId: patient.id,
        },
      });
    } else {
      const clinician = await prisma.clinician.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      if (!clinician) {
        return NextResponse.json(
          { error: "Clinician profile not found" },
          { status: 404 },
        );
      }

      documents = await prisma.patientDocument.findMany({
        where: {
          appointment: {
            is: {
              clinicianId: clinician.id,
            },
          },
        },
        select: {
          id: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          appointmentId: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      });

      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: "CLINICIAN_PATIENT_DOCUMENT_LIST_VIEWED",
          entityType: "CLINICIAN",
          entityId: clinician.id,
        },
      });
    }

    return NextResponse.json({ documents });
  } catch (error) {
    console.error("Document list error:", error);

    return NextResponse.json(
      { error: "Unable to load documents" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  let savedStorageKey: string | null = null;

  try {
    const result = await requireRole(req, ["PATIENT", "CLINICIAN"]);

    if ("error" in result) return result.error;

    const user = result.user;
    const formData = await req.formData();

    const file = formData.get("file");
    const appointmentIdValue = formData.get("appointmentId");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a document" },
        { status: 400 },
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File must be between 1 byte and 10 MB" },
        { status: 400 },
      );
    }

    const mimeType = file.type;

    if (!Object.prototype.hasOwnProperty.call(ALLOWED_TYPES, mimeType)) {
      return NextResponse.json(
        { error: "Only PDF, JPEG and PNG files are allowed" },
        { status: 400 },
      );
    }

    const appointmentId =
      typeof appointmentIdValue === "string" &&
      appointmentIdValue.trim()
        ? appointmentIdValue.trim()
        : null;

    let patientId: string;

    if (user.role === "PATIENT") {
      const patient = await prisma.patient.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      if (!patient) {
        return NextResponse.json(
          { error: "Patient profile not found" },
          { status: 404 },
        );
      }

      patientId = patient.id;

      if (appointmentId) {
        const appointment = await prisma.appointment.findFirst({
          where: {
            id: appointmentId,
            patientId: patient.id,
          },
          select: { id: true },
        });

        if (!appointment) {
          return NextResponse.json(
            { error: "Appointment not found or access denied" },
            { status: 404 },
          );
        }
      }
    } else {
      if (!appointmentId) {
        return NextResponse.json(
          { error: "Appointment ID is required for clinician uploads" },
          { status: 400 },
        );
      }

      const clinician = await prisma.clinician.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });

      if (!clinician) {
        return NextResponse.json(
          { error: "Clinician profile not found" },
          { status: 404 },
        );
      }

      const appointment = await prisma.appointment.findFirst({
        where: {
          id: appointmentId,
          clinicianId: clinician.id,
          status: {
            in: ["CONFIRMED", "COMPLETED"],
          },
        },
        select: {
          id: true,
          patientId: true,
        },
      });

      if (!appointment) {
        return NextResponse.json(
          { error: "No authorised appointment found" },
          { status: 404 },
        );
      }

      patientId = appointment.patientId;
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (!validateFile(buffer, mimeType)) {
      return NextResponse.json(
        { error: "File content does not match its declared type" },
        { status: 400 },
      );
    }

    savedStorageKey = await savePrivateDocument(buffer);

    const document = await prisma.$transaction(async (tx) => {
      const created = await tx.patientDocument.create({
        data: {
          patientId,
          appointmentId,
          uploadedById: user.id,
          fileName: safeFileName(file.name),
          mimeType: mimeType as AllowedMimeType,
          sizeBytes: file.size,
          storageKey: savedStorageKey!,
        },
        select: {
          id: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          appointmentId: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "PATIENT_DOCUMENT_UPLOADED",
          entityType: "PATIENT_DOCUMENT",
          entityId: created.id,
          metadata: {
            patientId,
            appointmentId,
            mimeType,
            sizeBytes: file.size,
          },
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        ok: true,
        message: "Document uploaded successfully",
        document,
      },
      { status: 201 },
    );
  } catch (error) {
    if (savedStorageKey) {
      try {
        await deletePrivateDocument(savedStorageKey);
      } catch (cleanupError) {
        console.error("Document cleanup error:", cleanupError);
      }
    }

    console.error("Document upload error:", error);

    return NextResponse.json(
      { error: "Unable to upload document" },
      { status: 500 },
    );
  }
}
