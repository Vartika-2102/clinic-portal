"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Item = {
  id: string;
  startTime: string;
  status: string;
  serviceName: string;
  patientName: string;
  hasSummary: boolean;
};

const TABS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "all", label: "All appointments" },
];

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Awaiting confirmation",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  NO_SHOW: "Patient missed visit",
};

const STATUS_STYLE: Record<string, string> = {
  REQUESTED: "bg-amber-50 text-amber-700 border-amber-200",
  CONFIRMED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
  COMPLETED: "bg-blue-50 text-blue-700 border-blue-200",
  NO_SHOW: "bg-rose-50 text-rose-700 border-rose-200",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ClinicianAppointmentsPage() {
  const router = useRouter();

  const [view, setView] = useState("upcoming");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [saving, setSaving] = useState(false);

  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/clinician/appointments?view=${view}`
      );

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (res.status === 403) {
        setError("You do not have access to this page.");
        setItems([]);
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to load appointments");
      }

      const data = await res.json();

      setItems(data.appointments);
      setNow(Date.now());
    } catch {
      setError("Could not load appointments. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [view, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function closeVisit(
    id: string,
    action: "complete" | "no_show"
  ) {
    setBusyId(id);
    setActionError("");
    setNotice("");

    try {
      const res = await fetch(
        `/api/clinician/appointments/${id}/status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setActionError(
          data.error ?? "Something went wrong. Please try again."
        );

        if (res.status === 409) {
          await load();
        }

        return;
      }

      setNotice(
        action === "complete"
          ? "Visit marked as completed."
          : "Visit marked as missed."
      );

      await load();
    } catch {
      setActionError("Could not reach the server. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function openEditor(id: string) {
    setEditingId(id);
    setNotes("");
    setActionError("");
    setNotice("");
    setLoadingNotes(true);

    try {
      const res = await fetch(
        `/api/clinician/appointments/${id}/summary`
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Could not open the summary");
      }

      setNotes(data.notes);
    } catch (e) {
      setActionError(
        e instanceof Error
          ? e.message
          : "Could not open the summary"
      );
      setEditingId(null);
    } finally {
      setLoadingNotes(false);
    }
  }

  async function saveNotes(id: string) {
    setSaving(true);
    setActionError("");

    try {
      const res = await fetch(
        `/api/clinician/appointments/${id}/summary`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setActionError(data.error ?? "Could not save the summary");
        return;
      }

      setNotice("Visit summary saved successfully.");
      setEditingId(null);

      await load();
    } catch {
      setActionError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const confirmedCount = items.filter(
    (a) => a.status === "CONFIRMED"
  ).length;

  const completedCount = items.filter(
    (a) => a.status === "COMPLETED"
  ).length;

  const requestedCount = items.filter(
    (a) => a.status === "REQUESTED"
  ).length;

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-950 text-xl font-bold text-white">
              <span className="text-red-400">+</span>
            </span>

            <span className="text-xl font-extrabold tracking-tight text-blue-950">
              ClinicPortal
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-blue-950"
            >
              Dashboard
            </Link>

            <Link
              href="/clinician/availability"
              className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-900 transition hover:bg-blue-100"
            >
              My availability
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-teal-800">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-widest text-teal-100">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              CLINICIAN WORKSPACE
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              My patients&apos; appointments
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
              Manage your consultations, keep track of patient visits
              and prepare meaningful visit summaries — all in one place.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 shadow-lg transition hover:bg-blue-50 disabled:opacity-60"
              >
                {loading ? "Refreshing..." : "↻ Refresh appointments"}
              </button>

              <Link
                href="/dashboard"
                className="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Back to dashboard →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main content */}
      <section className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">
        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Confirmed visits
                </p>
                <p className="mt-2 text-3xl font-extrabold text-blue-950">
                  {loading ? "—" : confirmedCount}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-2xl text-emerald-700">
                ✓
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Confirmed appointments in this view
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Awaiting confirmation
                </p>
                <p className="mt-2 text-3xl font-extrabold text-blue-950">
                  {loading ? "—" : requestedCount}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-2xl text-amber-700">
                ◷
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Requests awaiting an update
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Completed visits
                </p>
                <p className="mt-2 text-3xl font-extrabold text-blue-950">
                  {loading ? "—" : completedCount}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl text-blue-700">
                ✓
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Successfully completed consultations
            </p>
          </div>
        </div>

        {/* Appointment section */}
        <div className="mt-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-widest text-teal-700">
                PATIENT CARE
              </p>

              <h2 className="mt-2 text-2xl font-extrabold text-blue-950 sm:text-3xl">
                Appointment management
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Review patient bookings and manage consultation outcomes.
              </p>
            </div>

            <span className="text-sm font-medium text-slate-500">
              {loading ? "Loading..." : `${items.length} appointments shown`}
            </span>
          </div>

          {/* Tabs */}
          <div
            className="mt-7 flex flex-wrap gap-2 border-b border-slate-200 pb-4"
            role="tablist"
            aria-label="Appointment filter"
          >
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={view === tab.value}
                onClick={() => {
                  setView(tab.value);
                  setEditingId(null);
                  setActionError("");
                  setNotice("");
                }}
                className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                  view === tab.value
                    ? "bg-blue-950 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-950"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notifications */}
          <div className="mt-5 space-y-3" aria-live="polite">
            {notice && (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                <span className="text-lg">✓</span>
                {notice}
              </div>
            )}

            {actionError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {actionError}
              </div>
            )}

            {!loading && error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                <p className="font-semibold">{error}</p>
                <button
                  type="button"
                  onClick={load}
                  className="mt-3 font-bold underline"
                >
                  Try again
                </button>
              </div>
            )}
          </div>

          {/* Loading */}
          {loading && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-900" />
              <p className="mt-4 text-sm font-medium text-slate-500">
                Loading your appointments...
              </p>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && items.length === 0 && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-900">
                ▦
              </div>

              <h3 className="mt-5 text-lg font-bold text-blue-950">
                No appointments found
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                There are no appointments to display in this section.
                Try selecting another filter.
              </p>
            </div>
          )}

          {/* Appointment cards */}
          {!loading && !error && items.length > 0 && (
            <div className="mt-6 space-y-5">
              {items.map((a) => {
                const started =
                  new Date(a.startTime).getTime() <= now;

                const busy = busyId === a.id;

                return (
                  <article
                    key={a.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-blue-200 hover:shadow-md"
                  >
                    <div className="p-5 sm:p-6">
                      {/* Card header */}
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="flex gap-4">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl font-bold text-blue-900">
                            {a.patientName?.charAt(0)?.toUpperCase() || "P"}
                          </div>

                          <div>
                            <p className="text-xs font-bold tracking-widest text-teal-700">
                              PATIENT APPOINTMENT
                            </p>

                            <h3 className="mt-1 text-lg font-bold text-blue-950">
                              {a.patientName}
                            </h3>

                            <p className="mt-1 text-sm text-slate-500">
                              {a.serviceName}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-bold ${
                            STATUS_STYLE[a.status] ??
                            "border-slate-200 bg-slate-100 text-slate-700"
                          }`}
                        >
                          {STATUS_LABEL[a.status] ?? a.status}
                        </span>
                      </div>

                      {/* Appointment details */}
                      <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                        <div className="flex gap-3">
                          <span className="text-xl text-blue-800">▦</span>
                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              APPOINTMENT DATE
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                              {formatShortDate(a.startTime)}
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-3">
                          <span className="text-xl text-blue-800">◷</span>
                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              APPOINTMENT TIME
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                              {new Date(a.startTime).toLocaleTimeString(
                                "en-IN",
                                {
                                  timeZone: "Asia/Kolkata",
                                  hour: "numeric",
                                  minute: "2-digit",
                                }
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 text-xs text-slate-400">
                        Full schedule: {formatTime(a.startTime)}
                      </p>

                      {/* Visit actions */}
                      {a.status === "CONFIRMED" && started && (
                        <div className="mt-5 border-t border-slate-100 pt-5">
                          <p className="mb-3 text-sm font-bold text-slate-700">
                            Update consultation status
                          </p>

                          <div className="flex flex-wrap gap-3">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                closeVisit(a.id, "complete")
                              }
                              className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {busy ? "Processing..." : "✓ Mark completed"}
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                closeVisit(a.id, "no_show")
                              }
                              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                              Patient did not come
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Visit summary button */}
                      {a.status === "COMPLETED" &&
                        editingId !== a.id && (
                          <div className="mt-5 border-t border-slate-100 pt-5">
                            <button
                              type="button"
                              onClick={() => openEditor(a.id)}
                              className="rounded-xl border border-teal-200 bg-teal-50 px-5 py-2.5 text-sm font-bold text-teal-800 transition hover:bg-teal-100"
                            >
                              {a.hasSummary
                                ? "▤ View / edit visit summary"
                                : "+ Write visit summary"}
                            </button>

                            {a.hasSummary && (
                              <p className="mt-2 text-xs text-slate-500">
                                A visit summary is available for this patient.
                              </p>
                            )}
                          </div>
                        )}

                      {/* Summary editor */}
                      {editingId === a.id && (
                        <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold tracking-widest text-teal-700">
                                PATIENT RECORD
                              </p>

                              <h4 className="mt-1 text-lg font-bold text-blue-950">
                                Visit summary
                              </h4>

                              <p className="mt-1 text-xs text-slate-500">
                                The patient can read this summary.
                              </p>
                            </div>

                            <span className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-blue-900">
                              {notes.length}/5000
                            </span>
                          </div>

                          {loadingNotes ? (
                            <p className="mt-5 text-sm text-slate-500">
                              Loading visit summary...
                            </p>
                          ) : (
                            <div className="mt-4">
                              <label
                                htmlFor={`notes-${a.id}`}
                                className="mb-2 block text-sm font-semibold text-slate-700"
                              >
                                Clinical notes
                              </label>

                              <textarea
                                id={`notes-${a.id}`}
                                value={notes}
                                onChange={(e) =>
                                  setNotes(e.target.value)
                                }
                                rows={6}
                                maxLength={5000}
                                placeholder="Enter consultation findings, recommendations and follow-up instructions..."
                                className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                              />
                            </div>
                          )}

                          <div className="mt-4 flex flex-wrap gap-3">
                            <button
                              type="button"
                              disabled={saving || loadingNotes}
                              onClick={() => saveNotes(a.id)}
                              className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {saving ? "Saving..." : "Save summary"}
                            </button>

                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => setEditingId(null)}
                              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                              Close
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Help section */}
        <div className="mt-12 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-950 to-teal-800 p-6 sm:p-9">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-widest text-teal-200">
              CLINICIAN SUPPORT
            </p>

            <h2 className="mt-3 text-2xl font-extrabold text-white">
              Your clinical workspace, connected.
            </h2>

            <p className="mt-3 text-sm leading-7 text-blue-100">
              Manage your working hours and keep patient appointments
              organised. Visit summaries help patients stay informed
              about their care.
            </p>

            <Link
              href="/clinician/availability"
              className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 transition hover:bg-blue-50"
            >
              Manage my availability →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-8">
          <Link
            href="/"
            className="text-base font-extrabold text-blue-950"
          >
            <span className="text-red-500">+</span> ClinicPortal
          </Link>

          <p>© 2026 ClinicPortal. All rights reserved.</p>

          <Link
            href="/services"
            className="font-semibold text-blue-800 hover:text-teal-700"
          >
            Explore services →
          </Link>
        </div>
      </footer>
    </main>
  );
}