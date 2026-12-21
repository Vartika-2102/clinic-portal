
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type AppointmentHistoryItem = {
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  createdAt: string;
  changedByName: string;
  changedByRole: string;
};

type Appointment = {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  cancelReason: string | null;
  hasSummary: boolean;
  serviceName: string;
  doctorName: string;
  history: AppointmentHistoryItem[];
};

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Requested",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  NO_SHOW: "Missed",
};

const STATUS_STYLE: Record<string, string> = {
  REQUESTED: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-slate-200 text-slate-700",
  COMPLETED: "bg-blue-100 text-blue-800",
  NO_SHOW: "bg-red-100 text-red-800",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatRole(role: string) {
  const labels: Record<string, string> = {
    PATIENT: "Patient",
    RECEPTIONIST: "Receptionist",
    CLINICIAN: "Doctor",
    ADMIN: "Admin",
  };

  return labels[role] ?? role;
}

export default function AppointmentsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const [summaryId, setSummaryId] = useState<string | null>(null);
  const [summaryText, setSummaryText] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/appointments");

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (!res.ok) throw new Error("failed");

      const data = await res.json();
      setItems(data.appointments);
      setNow(Date.now());
      setError("");
    } catch {
      setError("Could not load your appointments. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function submitCancel(id: string) {
    setSubmitting(true);
    setCancelError("");

    try {
      const res = await fetch(`/api/appointments/${id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });

      const data = await res.json();

      if (!res.ok) {
        setCancelError(
          data.error ?? "Something went wrong. Please try again."
        );

        if (res.status === 409) load();
        return;
      }

      setCancellingId(null);
      setReason("");
      await load();
    } catch {
      setCancelError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function openSummary(id: string) {
    setSummaryId(id);
    setSummaryText("");
    setSummaryError("");
    setSummaryLoading(true);

    try {
      const res = await fetch(`/api/appointments/${id}/summary`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.error ?? "failed");

      setSummaryText(data.summary.notes);
    } catch (e) {
      setSummaryError(
        e instanceof Error ? e.message : "Could not load the summary"
      );
    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900">
          My appointments
        </h1>

        <div className="flex gap-4 text-sm font-medium">
          <Link href="/book" className="text-blue-600 hover:underline">
            Book new
          </Link>

          <Link href="/dashboard" className="text-blue-600 hover:underline">
            Dashboard
          </Link>
        </div>
      </header>

      <div className="mt-6" aria-live="polite">
        {loading && (
          <p className="text-slate-600">Loading your appointments...</p>
        )}

        {!loading && error && (
          <p className="text-red-600">{error}</p>
        )}

        {!loading && !error && items.length === 0 && (
          <p className="text-slate-600">
            You have no appointments yet.{" "}
            <Link
              href="/book"
              className="font-medium text-blue-600 hover:underline"
            >
              Book one now
            </Link>
          </p>
        )}
      </div>

      <ul className="mt-2 space-y-4">
        {items.map((a) => {
          const canCancel =
            (a.status === "REQUESTED" || a.status === "CONFIRMED") &&
            new Date(a.startTime).getTime() > now;

          return (
            <li
              key={a.id}
              className="rounded-lg border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    {a.serviceName}
                  </h2>

                  <p className="text-sm text-slate-600">
                    with {a.doctorName}
                  </p>

                  <p className="mt-1 text-sm text-slate-800">
                    {formatTime(a.startTime)}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    STATUS_STYLE[a.status] ??
                    "bg-slate-100 text-slate-700"
                  }`}
                >
                  {STATUS_LABEL[a.status] ?? a.status}
                </span>
              </div>

              {(a.status === "CANCELLED" || a.status === "REJECTED") &&
                a.cancelReason && (
                  <p className="mt-2 text-sm text-slate-500">
                    Reason: {a.cancelReason}
                  </p>
                )}

              {/* Appointment status timeline */}
              <details className="mt-4 rounded-md border border-slate-200 p-3">
                <summary className="cursor-pointer text-sm font-semibold text-blue-700">
                  View status history ({a.history?.length ?? 0})
                </summary>

                <div className="mt-3 space-y-4">
                  {a.history?.length > 0 ? (
                    a.history.map((h, index) => (
                      <div
                        key={`${a.id}-${index}`}
                        className="border-l-2 border-blue-200 pl-4"
                      >
                        <p className="text-sm font-semibold text-slate-800">
                          {h.fromStatus
                            ? `${STATUS_LABEL[h.fromStatus] ?? h.fromStatus} → ${STATUS_LABEL[h.toStatus] ?? h.toStatus}`
                            : `Appointment ${STATUS_LABEL[h.toStatus]?.toLowerCase() ?? h.toStatus.toLowerCase()}`}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatTime(h.createdAt)}
                        </p>

                        <p className="mt-1 text-xs text-slate-600">
                          Updated by: {h.changedByName} (
                          {formatRole(h.changedByRole)})
                        </p>

                        {h.reason && (
                          <p className="mt-1 text-sm text-slate-600">
                            Reason: {h.reason}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">
                      No status history available.
                    </p>
                  )}
                </div>
              </details>

              {a.status === "COMPLETED" &&
                a.hasSummary &&
                summaryId !== a.id && (
                  <button
                    type="button"
                    onClick={() => openSummary(a.id)}
                    className="mt-3 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                  >
                    View visit summary
                  </button>
                )}

              {summaryId === a.id && (
                <div className="mt-3 rounded-md bg-blue-50 p-3">
                  <h3 className="text-sm font-medium text-slate-800">
                    Visit summary
                  </h3>

                  {summaryLoading && (
                    <p className="mt-1 text-sm text-slate-600">
                      Loading...
                    </p>
                  )}

                  {summaryError && (
                    <p className="mt-1 text-sm text-red-600">
                      {summaryError}
                    </p>
                  )}

                  {!summaryLoading && !summaryError && (
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">
                      {summaryText}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setSummaryId(null)}
                    className="mt-2 rounded-md border border-slate-300 bg-white px-3 py-1 text-sm hover:bg-slate-100"
                  >
                    Close
                  </button>
                </div>
              )}

              {canCancel && cancellingId !== a.id && (
                <button
                  type="button"
                  onClick={() => {
                    setCancellingId(a.id);
                    setReason("");
                    setCancelError("");
                  }}
                  className="mt-3 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                >
                  Cancel appointment
                </button>
              )}

              {cancellingId === a.id && (
                <div className="mt-3 rounded-md bg-slate-50 p-3">
                  <label
                    htmlFor={`reason-${a.id}`}
                    className="block text-sm font-medium text-slate-700"
                  >
                    Reason for cancelling
                  </label>

                  <textarea
                    id={`reason-${a.id}`}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    maxLength={300}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />

                  {cancelError && (
                    <p className="mt-1 text-sm text-red-600">
                      {cancelError}
                    </p>
                  )}

                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => submitCancel(a.id)}
                      disabled={submitting}
                      className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {submitting ? "Cancelling..." : "Yes, cancel it"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setCancellingId(null)}
                      disabled={submitting}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
                    >
                      Keep appointment
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
