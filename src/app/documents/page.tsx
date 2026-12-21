
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Appointment = {
  id: string;
  startTime: string;
  status: string;
  serviceName: string;
  doctorName?: string;
  patientName?: string;
};

type DocumentItem = {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  appointmentId: string | null;
  createdAt: string;
};

type User = {
  id: string;
  name: string;
  role: "PATIENT" | "CLINICIAN";
};

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

export default function DocumentsPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDocuments = useCallback(async () => {
    const res = await fetch("/api/documents");

    if (res.status === 401) {
      router.replace("/login");
      return;
    }

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Unable to load documents");
    }

    setDocuments(data.documents ?? []);
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      try {
        const meRes = await fetch("/api/auth/me");

        if (meRes.status === 401) {
          router.replace("/login");
          return;
        }

        const meData = await meRes.json();

        if (!meRes.ok) {
          throw new Error("Unable to load account");
        }

        const currentUser = meData.user as User;

        if (!["PATIENT", "CLINICIAN"].includes(currentUser.role)) {
          router.replace("/dashboard");
          return;
        }

        if (!cancelled) setUser(currentUser);

        const [appointmentRes, documentRes] = await Promise.all([
          fetch(
            currentUser.role === "PATIENT"
              ? "/api/appointments"
              : "/api/clinician/appointments?view=all",
          ),
          fetch("/api/documents"),
        ]);

        if (appointmentRes.status === 401 || documentRes.status === 401) {
          router.replace("/login");
          return;
        }

        const appointmentData = await appointmentRes.json();
        const documentData = await documentRes.json();

        if (!appointmentRes.ok) {
          throw new Error(
            appointmentData.error || "Unable to load appointments",
          );
        }

        if (!documentRes.ok) {
          throw new Error(
            documentData.error || "Unable to load documents",
          );
        }

        if (!cancelled) {
          setAppointments(appointmentData.appointments ?? []);
          setDocuments(documentData.documents ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPage();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedFile) {
      setError("Please select a document.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("Maximum file size is 10 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    if (selectedAppointment) {
      formData.append("appointmentId", selectedAppointment);
    }

    setUploading(true);

    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Document upload failed");
      }

      setSuccess("Document uploaded successfully.");
      setSelectedFile(null);

      const fileInput = document.getElementById(
        "document-file",
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";

      await loadDocuments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(document: DocumentItem) {
    setError("");
    setDownloadingId(document.id);

    try {
      const res = await fetch(`/api/documents/${document.id}`);

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Download failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = documentElement();

      anchor.href = url;
      anchor.download = document.fileName;
      window.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Download failed",
      );
    } finally {
      setDownloadingId("");
    }
  }

  function documentElement() {
    return window.document.createElement("a");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Loading documents...</p>
      </main>
    );
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {user.role === "PATIENT"
                ? "My Medical Documents"
                : "Patient Documents"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Secure document storage and access.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Upload Document
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Accepted formats: PDF, JPG and PNG. Maximum size: 10 MB.
          </p>

          <form onSubmit={handleUpload} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="appointment"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Link to appointment
              </label>

              <select
                id="appointment"
                value={selectedAppointment}
                onChange={(e) => setSelectedAppointment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500"
              >
                <option value="">
                  {user.role === "PATIENT"
                    ? "Personal document (no appointment)"
                    : "Select an appointment"}
                </option>

                {appointments
                  .filter((appointment) =>
                    user.role === "PATIENT"
                      ? true
                      : ["CONFIRMED", "COMPLETED"].includes(
                          appointment.status,
                        ),
                  )
                  .map((appointment) => (
                    <option
                      key={appointment.id}
                      value={appointment.id}
                    >
                      {formatDate(appointment.startTime)} —{" "}
                      {appointment.serviceName}
                      {user.role === "PATIENT"
                        ? ` — Dr. ${appointment.doctorName ?? ""}`
                        : ` — ${appointment.patientName ?? ""}`}
                    </option>
                  ))}
              </select>

              {user.role === "CLINICIAN" && (
                <p className="mt-1 text-xs text-slate-500">
                  Only confirmed or completed appointments are available.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="document-file"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Select document
              </label>

              <input
                id="document-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={(e) =>
                  setSelectedFile(e.target.files?.[0] ?? null)
                }
                className="block w-full rounded-lg border border-slate-300 p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploading ? "Uploading..." : "Upload Document"}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {user.role === "PATIENT"
                  ? "My Documents"
                  : "Authorised Patient Documents"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {documents.length} document(s)
              </p>
            </div>

            <button
              onClick={() =>
                loadDocuments().catch((err) =>
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Unable to refresh documents",
                  ),
                )
              }
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Refresh
            </button>
          </div>

          {documents.length === 0 ? (
            <div className="mt-6 rounded-lg bg-slate-50 p-8 text-center">
              <p className="font-medium text-slate-700">
                No documents found.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Uploaded documents will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-slate-100">
              {documents.map((document) => (
                <div
                  key={document.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div className="min-w-0">
                    <p className="break-all font-medium text-slate-900">
                      {document.fileName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {document.mimeType} ·{" "}
                      {formatSize(document.sizeBytes)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Uploaded: {formatDate(document.createdAt)}
                    </p>
                  </div>

                  <button
                    onClick={() => handleDownload(document)}
                    disabled={downloadingId === document.id}
                    className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-60"
                  >
                    {downloadingId === document.id
                      ? "Downloading..."
                      : "Download"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="text-xs leading-5 text-slate-500">
          Documents are stored privately. Access is restricted to the
          document owner and clinicians associated with the relevant
          appointment. Document access is recorded for auditing.
        </p>
      </div>
    </main>
  );
}
