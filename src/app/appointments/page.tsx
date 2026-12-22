
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

type Filter = "ALL" | "UPCOMING" | "PAST";

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Awaiting confirmation",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  NO_SHOW: "Missed",
};

const STATUS_STYLE: Record<string, string> = {
  REQUESTED: "bg-amber-50 text-amber-700 ring-amber-200",
  CONFIRMED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  COMPLETED: "bg-blue-50 text-blue-700 ring-blue-200",
  NO_SHOW: "bg-red-50 text-red-700 ring-red-200",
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

function getDuration(start: string, end: string) {
  const minutes = Math.round(
    (new Date(end).getTime() - new Date(start).getTime()) / 60000
  );

  return minutes > 0 ? `${minutes} minutes` : "Appointment";
}

function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
        {eyebrow}
      </p>
      <h2 className="mt-1 text-xl font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

export default function AppointmentsPage() {
  const router = useRouter();

  const [items, setItems] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  const [filter, setFilter] = useState<Filter>("ALL");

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

  const upcomingCount = useMemo(
    () =>
      items.filter(
        (a) =>
          new Date(a.startTime).getTime() >= now &&
          ["REQUESTED", "CONFIRMED"].includes(a.status)
      ).length,
    [items, now]
  );

  const completedCount = useMemo(
    () => items.filter((a) => a.status === "COMPLETED").length,
    [items]
  );

  const filteredItems = useMemo(() => {
    return items.filter((a) => {
      if (filter === "UPCOMING") {
        return new Date(a.startTime).getTime() >= now;
      }

      if (filter === "PAST") {
        return new Date(a.startTime).getTime() < now;
      }

      return true;
    });
  }, [items, filter, now]);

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

        if (res.status === 409) await load();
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

      if (!res.ok) throw new Error(data.error ?? "Could not load summary");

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
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-950 text-2xl font-bold text-red-500">
              +
            </span>
            <span>
              <span className="block text-lg font-extrabold leading-tight text-blue-950">
                ClinicPortal
              </span>
              <span className="text-xs text-slate-500">
                Care made simpler
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-3 text-sm font-semibold sm:gap-6">
            <Link
              href="/services"
              className="hidden text-slate-600 hover:text-teal-700 sm:block"
            >
              Our services
            </Link>
            <Link
              href="/dashboard"
              className="text-slate-600 hover:text-teal-700"
            >
              Dashboard
            </Link>
            <Link
              href="/book"
              className="rounded-xl bg-blue-950 px-4 py-2.5 text-white transition hover:bg-blue-900"
            >
              <span className="hidden sm:inline">+ </span>Book appointment
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-teal-900">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
                YOUR HEALTHCARE SPACE
              </p>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                My appointments
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">
                Keep track of your clinic visits, check appointment updates
                and access your visit summaries in one place.
              </p>
            </div>

            <Link
              href="/book"
              className="inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 shadow-lg transition hover:bg-teal-50"
            >
              <span className="text-xl text-teal-700">+</span>
              Book a new appointment
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        {/* Summary cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Total appointments
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-800">
                ▦
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {loading ? "—" : items.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Your complete appointment history
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Upcoming visits
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-xl text-teal-700">
                ◷
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {loading ? "—" : upcomingCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Requested or confirmed future visits
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Completed visits
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-700">
                ✓
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {loading ? "—" : completedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Successfully completed appointments
            </p>
          </div>
        </div>

        {/* Appointment list */}
        <section className="mt-10">
          <SectionTitle
            eyebrow="YOUR RECORDS"
            title="Appointment history"
            description="View your upcoming visits and previous clinic appointments."
          />

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["ALL", "All appointments"],
                  ["UPCOMING", "Upcoming"],
                  ["PAST", "Past visits"],
                ] as [Filter, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    filter === value
                      ? "bg-blue-950 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-teal-400 hover:text-teal-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              ↻ Refresh
            </button>
          </div>

          {loading && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="font-medium text-slate-700">
                Loading your appointments...
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Please wait a moment.
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <p className="font-semibold text-red-800">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && filteredItems.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-3xl text-teal-700">
                ◷
              </span>

              <h3 className="mt-4 text-lg font-bold text-slate-900">
                {items.length === 0
                  ? "No appointments yet"
                  : "No appointments in this section"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {items.length === 0
                  ? "Your appointments will appear here after you book a clinic visit."
                  : "Try another filter to view your appointments."}
              </p>

              {items.length === 0 && (
                <Link
                  href="/book"
                  className="mt-5 inline-flex rounded-xl bg-blue-950 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-900"
                >
                  Book your first appointment
                </Link>
              )}
            </div>
          )}

          {!loading && !error && filteredItems.length > 0 && (
            <div className="space-y-5">
              {filteredItems.map((a) => {
                const canCancel =
                  (a.status === "REQUESTED" ||
                    a.status === "CONFIRMED") &&
                  new Date(a.startTime).getTime() > now;

                return (
                  <article
                    key={a.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="flex gap-4">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-800">
                            ✚
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              Healthcare appointment
                            </p>
                            <h3 className="mt-1 text-lg font-bold text-slate-900">
                              {a.serviceName}
                            </h3>
                            <p className="mt-1 text-sm text-slate-600">
                              with {a.doctorName}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ring-1 ${
                            STATUS_STYLE[a.status] ??
                            "bg-slate-100 text-slate-700 ring-slate-200"
                          }`}
                        >
                          {STATUS_LABEL[a.status] ?? a.status}
                        </span>
                      </div>

                      <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                        <div className="flex items-start gap-3">
                          <span className="text-xl text-teal-700">▦</span>
                          <div>
                            <p className="text-xs font-medium text-slate-500">
                              Appointment date & time
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                              {formatTime(a.startTime)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <span className="text-xl text-teal-700">◷</span>
                          <div>
                            <p className="text-xs font-medium text-slate-500">
                              Duration
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                              {getDuration(a.startTime, a.endTime)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {(a.status === "CANCELLED" ||
                        a.status === "REJECTED") &&
                        a.cancelReason && (
                          <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4">
                            <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                              Reason
                            </p>
                            <p className="mt-1 text-sm text-red-800">
                              {a.cancelReason}
                            </p>
                          </div>
                        )}

                      {/* Status history */}
                      <details className="mt-5 group rounded-xl border border-slate-200">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-semibold text-slate-700 marker:hidden">
                          <span>
                            <span className="mr-2 text-teal-700">◷</span>
                            View status history ({a.history?.length ?? 0})
                          </span>
                          <span className="text-slate-400 transition group-open:rotate-180">
                            ▼
                          </span>
                        </summary>

                        <div className="border-t border-slate-100 p-4">
                          {a.history?.length > 0 ? (
                            <div className="space-y-5">
                              {a.history.map((h, index) => (
                                <div
                                  key={`${a.id}-${index}`}
                                  className="relative border-l-2 border-teal-200 pb-1 pl-5 last:border-transparent"
                                >
                                  <span className="absolute -left-[7px] top-0 h-3 w-3 rounded-full border-2 border-teal-600 bg-white" />

                                  <p className="text-sm font-bold text-slate-800">
                                    {h.fromStatus
                                      ? `${
                                          STATUS_LABEL[h.fromStatus] ??
                                          h.fromStatus
                                        } → ${
                                          STATUS_LABEL[h.toStatus] ??
                                          h.toStatus
                                        }`
                                      : `Appointment ${
                                          STATUS_LABEL[h.toStatus]?.toLowerCase() ??
                                          h.toStatus.toLowerCase()
                                        }`}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {formatTime(h.createdAt)}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-600">
                                    Updated by: {h.changedByName} (
                                    {formatRole(h.changedByRole)})
                                  </p>

                                  {h.reason && (
                                    <p className="mt-2 text-sm text-slate-600">
                                      Reason: {h.reason}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500">
                              No status history available.
                            </p>
                          )}
                        </div>
                      </details>

                      {/* Visit summary */}
                      {a.status === "COMPLETED" && a.hasSummary && (
                        <div className="mt-4">
                          {summaryId !== a.id ? (
                            <button
                              type="button"
                              onClick={() => openSummary(a.id)}
                              className="w-full rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-blue-800 transition hover:bg-blue-100"
                            >
                              ✚ View visit summary
                              <span className="float-right">→</span>
                            </button>
                          ) : (
                            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                              <div className="flex items-center justify-between gap-3">
                                <h4 className="font-bold text-blue-950">
                                  Visit summary
                                </h4>
                                <button
                                  type="button"
                                  onClick={() => setSummaryId(null)}
                                  className="text-sm font-semibold text-blue-800 hover:underline"
                                >
                                  Close
                                </button>
                              </div>

                              {summaryLoading && (
                                <p className="mt-3 text-sm text-slate-600">
                                  Loading visit summary...
                                </p>
                              )}

                              {summaryError && (
                                <p className="mt-3 text-sm text-red-700">
                                  {summaryError}
                                </p>
                              )}

                              {!summaryLoading && !summaryError && (
                                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-800">
                                  {summaryText}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Cancel appointment */}
                      {canCancel && (
                        <div className="mt-5">
                          {cancellingId !== a.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                setCancellingId(a.id);
                                setReason("");
                                setCancelError("");
                              }}
                              className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                            >
                              Cancel appointment
                            </button>
                          ) : (
                            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                              <h4 className="font-bold text-red-900">
                                Cancel this appointment?
                              </h4>

                              <p className="mt-1 text-sm text-red-700">
                                Please provide a reason for cancelling your
                                appointment.
                              </p>

                              <label
                                htmlFor={`reason-${a.id}`}
                                className="mt-4 block text-sm font-semibold text-slate-700"
                              >
                                Cancellation reason
                              </label>

                              <textarea
                                id={`reason-${a.id}`}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                rows={3}
                                maxLength={300}
                                placeholder="Enter your reason..."
                                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100"
                              />

                              <p className="mt-1 text-right text-xs text-slate-500">
                                {reason.length}/300
                              </p>

                              {cancelError && (
                                <p className="mt-2 text-sm font-medium text-red-700">
                                  {cancelError}
                                </p>
                              )}

                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => submitCancel(a.id)}
                                  disabled={submitting}
                                  className="rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {submitting
                                    ? "Cancelling..."
                                    : "Yes, cancel appointment"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setCancellingId(null);
                                    setReason("");
                                    setCancelError("");
                                  }}
                                  disabled={submitting}
                                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                                >
                                  Keep appointment
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Help section */}
        <section className="mt-10 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-950 to-teal-900 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
                WE ARE HERE TO HELP
              </p>
              <h2 className="mt-2 text-xl font-bold text-white">
                Need assistance with your appointment?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
                If you have questions about your booking or need help, get in
                touch with your clinic team.
              </p>
            </div>

            <Link
              href="/enquiries"
              className="w-fit shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 transition hover:bg-teal-50"
            >
              Contact the clinic →
            </Link>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-6 text-sm sm:flex-row sm:items-center sm:px-8">
          <Link href="/" className="font-bold text-blue-950">
            <span className="text-red-600">+</span> ClinicPortal
          </Link>
          <p className="text-xs text-slate-500">
            © 2026 ClinicPortal. All rights reserved.
          </p>
          <Link
            href="/services"
            className="font-semibold text-teal-700 hover:underline"
          >
            Explore services →
          </Link>
        </div>
      </footer>
    </main>
  );
}
