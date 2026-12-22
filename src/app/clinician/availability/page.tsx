
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Rule = {
  id: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
};

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function toTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function displayTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${displayHours}:${String(mins).padStart(2, "0")} ${period}`;
}

function getDuration(start: number, end: number) {
  const total = end - start;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;

  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} hr`;
  return `${hours} hr ${minutes} min`;
}

export default function ClinicianAvailabilityPage() {
  const router = useRouter();

  const [rules, setRules] = useState<Rule[]>([]);
  const [weekday, setWeekday] = useState("1");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRules = useCallback(async () => {
    setLoading(true);

    try {
      const res = await fetch("/api/clinician/availability");

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (res.status === 403) {
        setError("You do not have access to this page.");
        setRules([]);
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not load availability.");
      }

      setRules(data.availability || []);
      setError("");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load availability."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  function resetForm() {
    setEditingId(null);
    setWeekday("1");
    setStartTime("09:00");
    setEndTime("17:00");
    setError("");
  }

  function editRule(rule: Rule) {
    setEditingId(rule.id);
    setWeekday(String(rule.weekday));
    setStartTime(toTime(rule.startMinute));
    setEndTime(toTime(rule.endMinute));
    setError("");
    setNotice("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveRule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    const startMinute = toMinutes(startTime);
    const endMinute = toMinutes(endTime);

    if (endMinute <= startMinute) {
      setError("End time must be later than start time.");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch("/api/clinician/availability", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          weekday: Number(weekday),
          startMinute,
          endMinute,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not save availability.");
        return;
      }

      setNotice(
        editingId
          ? "Availability updated successfully."
          : "Availability added successfully."
      );

      resetForm();
      await loadRules();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRule(id: string) {
    if (
      !window.confirm(
        "Are you sure you want to delete this availability?"
      )
    ) {
      return;
    }

    setError("");
    setNotice("");
    setDeletingId(id);

    try {
      const res = await fetch("/api/clinician/availability", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not delete availability.");
        return;
      }

      if (editingId === id) resetForm();

      setNotice("Availability deleted successfully.");
      await loadRules();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  const totalMinutes = rules.reduce(
    (total, rule) => total + rule.endMinute - rule.startMinute,
    0
  );

  const totalHours = (totalMinutes / 60).toFixed(1);
  const workingDays = new Set(rules.map((rule) => rule.weekday)).size;

  const sortedRules = rules
    .slice()
    .sort(
      (a, b) =>
        a.weekday - b.weekday || a.startMinute - b.startMinute
    );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-950 text-2xl font-bold text-white">
              <span className="text-red-400">+</span>
            </span>
            <span className="text-xl font-extrabold tracking-tight text-blue-950">
              Clinic<span className="text-teal-600">Portal</span>
            </span>
          </Link>

          <nav className="flex items-center gap-3 text-sm font-medium">
            <Link
              href="/dashboard"
              className="hidden rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 sm:block"
            >
              Dashboard
            </Link>
            <span className="rounded-lg bg-teal-50 px-3 py-2 text-teal-700">
              Clinician workspace
            </span>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link href="/dashboard" className="hover:text-teal-700">
              Dashboard
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-800">
              My availability
            </span>
          </div>

          <button
            type="button"
            onClick={loadRules}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            ↻ Refresh schedule
          </button>
        </div>

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-blue-900 to-teal-800 px-6 py-9 text-white shadow-lg md:px-10 md:py-12">
          <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full border-[35px] border-white/5" />
          <div className="absolute -bottom-24 right-40 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />

          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-teal-100">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              Clinician workspace
            </span>

            <h1 className="mt-5 text-3xl font-bold tracking-tight md:text-4xl">
              Manage your availability
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100 md:text-base">
              Set your weekly working hours, organise your consultation
              schedule and help patients find the right time to visit.
            </p>

            <Link
              href="/clinician/appointments"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-950 shadow-sm transition hover:bg-teal-50"
            >
              View appointments <span>→</span>
            </Link>
          </div>

          <div className="relative z-10 mt-8 flex justify-end md:absolute md:bottom-8 md:right-10 md:mt-0">
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/20 bg-white/10 text-5xl shadow-xl backdrop-blur-sm md:h-32 md:w-32 md:text-6xl">
              ◷
            </div>
          </div>
        </section>

        <section className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Working days
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-700">
                ▦
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-950">
              {workingDays}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Days with scheduled hours
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Weekly hours
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-xl text-teal-700">
                ◷
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-950">
              {totalHours}
              <span className="ml-1 text-base font-semibold text-slate-500">
                hrs
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Total scheduled hours per week
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Time slots
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-xl text-indigo-700">
                ✓
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-950">
              {rules.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Saved availability slots
            </p>
          </div>
        </section>

        <div className="mt-8 grid grid-cols-1 items-start gap-7 lg:grid-cols-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="mb-6 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-2xl text-teal-700">
                +
              </div>
              <div>
                <h2 className="text-lg font-bold text-blue-950">
                  {editingId ? "Edit working hours" : "Add working hours"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {editingId
                    ? "Update your selected availability slot."
                    : "Choose a day and set your consultation hours."}
                </p>
              </div>
            </div>

            <form onSubmit={saveRule} className="space-y-5">
              <div>
                <label
                  htmlFor="weekday"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Working day
                </label>

                <select
                  id="weekday"
                  value={weekday}
                  onChange={(e) => setWeekday(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                >
                  {DAYS.map((day, index) => (
                    <option key={day} value={index}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="startTime"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Start time
                </label>

                <input
                  id="startTime"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                />
              </div>

              <div>
                <label
                  htmlFor="endTime"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  End time
                </label>

                <input
                  id="endTime"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                />
              </div>

              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  Selected schedule
                </p>
                <p className="mt-2 text-sm font-bold text-blue-950">
                  {DAYS[Number(weekday)]}
                </p>
                <p className="mt-1 text-sm text-blue-800">
                  {displayTime(toMinutes(startTime))} –{" "}
                  {displayTime(toMinutes(endTime))}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-blue-950 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update availability"
                      : "＋ Add availability"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="mt-6 rounded-xl border border-teal-100 bg-teal-50/70 p-4">
              <p className="text-sm font-bold text-teal-900">
                Helpful tip
              </p>
              <p className="mt-1 text-xs leading-6 text-teal-800">
                Keep your availability updated so patients can choose
                suitable consultation slots when booking appointments.
              </p>
            </div>
          </section>

          <section className="lg:col-span-3">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-blue-950">
                  Your weekly schedule
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Review and manage your saved working hours.
                </p>
              </div>

              <span className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800">
                {rules.length} slots saved
              </span>
            </div>

            <div aria-live="polite" className="mb-4 space-y-3">
              {notice && (
                <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800">
                  <span>✓</span> {notice}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </div>
              )}
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
                <p className="mt-4 text-sm text-slate-500">
                  Loading your weekly schedule...
                </p>
              </div>
            ) : rules.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-800">
                  ◷
                </div>
                <h3 className="mt-4 text-lg font-bold text-blue-950">
                  No working hours yet
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Add your first availability slot using the form to
                  create your weekly schedule.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {DAYS.map((day, dayIndex) => {
                  const dayRules = sortedRules.filter(
                    (rule) => rule.weekday === dayIndex
                  );

                  if (dayRules.length === 0) return null;

                  return (
                    <div
                      key={day}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-950 text-sm font-bold text-white">
                            {day.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="font-bold text-blue-950">
                              {day}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {dayRules.length}{" "}
                              {dayRules.length === 1 ? "time slot" : "time slots"}
                            </p>
                          </div>
                        </div>

                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                          Scheduled
                        </span>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {dayRules.map((rule) => (
                          <div
                            key={rule.id}
                            className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition hover:bg-slate-50/70"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-lg text-teal-700">
                                ◷
                              </div>

                              <div>
                                <p className="font-semibold text-slate-800">
                                  {displayTime(rule.startMinute)} –{" "}
                                  {displayTime(rule.endMinute)}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {getDuration(
                                    rule.startMinute,
                                    rule.endMinute
                                  )}{" "}
                                  consultation availability
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => editRule(rule)}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                              >
                                ✎ Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => deleteRule(rule.id)}
                                disabled={deletingId === rule.id}
                                className="rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                              >
                                {deletingId === rule.id
                                  ? "Deleting..."
                                  : "Delete"}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <section className="mt-8 flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Clinician support
            </p>
            <h2 className="mt-2 text-lg font-bold text-blue-950">
              Your schedule, your way.
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Keep your availability organised and your patient visits on track.
            </p>
          </div>

          <Link
            href="/clinician/appointments"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            Manage appointments →
          </Link>
        </section>
      </div>

      <footer className="border-t border-slate-200 bg-white px-5 py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
          <p>
            <span className="font-bold text-blue-950">ClinicPortal</span>
            {" "}© 2026. All rights reserved.
          </p>
          <Link
            href="/services"
            className="font-semibold text-teal-700 hover:text-teal-900"
          >
            Explore services →
          </Link>
        </div>
      </footer>
    </main>
  );
}
