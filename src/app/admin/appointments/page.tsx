
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Status =
  | "REQUESTED"
  | "CONFIRMED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED"
  | "NO_SHOW";

type Appointment = {
  id: string;
  startTime: string;
  endTime: string;
  status: Status;
  cancelReason: string | null;
  patientName: string;
  patientEmail: string;
  clinicianName: string;
  serviceName: string;
  hasSummary: boolean;
};

type Summary = {
  total: number;
  statuses: Record<Status, number>;
};

const FILTERS = [
  { label: "All Appointments", value: "ALL" },
  { label: "Requested", value: "REQUESTED" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "No Show", value: "NO_SHOW" },
] as const;

const STATUS_STYLES: Record<Status, string> = {
  REQUESTED: "bg-amber-50 text-amber-700 border-amber-200",
  CONFIRMED: "bg-blue-50 text-blue-700 border-blue-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
  CANCELLED: "bg-gray-100 text-gray-600 border-gray-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  NO_SHOW: "bg-orange-50 text-orange-700 border-orange-200",
};

const EMPTY_SUMMARY: Summary = {
  total: 0,
  statuses: {
    REQUESTED: 0,
    CONFIRMED: 0,
    REJECTED: 0,
    CANCELLED: 0,
    COMPLETED: 0,
    NO_SHOW: 0,
  },
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default function AdminAppointmentsPage() {
  const router = useRouter();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const loadAppointments = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const query =
        filter === "ALL" ? "" : `?status=${filter}`;

      const res = await fetch(`/api/admin/appointments${query}`, {
        cache: "no-store",
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (res.status === 403) {
        setError("You are not authorized to access this page.");
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to load appointments.");
      }

      setAppointments(data.appointments || []);
      setSummary(data.summary || EMPTY_SUMMARY);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, router]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const filteredAppointments = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return appointments;

    return appointments.filter((appointment) =>
      [
        appointment.patientName,
        appointment.patientEmail,
        appointment.clinicianName,
        appointment.serviceName,
        appointment.status,
      ].some((value) => value.toLowerCase().includes(term))
    );
  }, [appointments, search]);

  const stats = [
    {
      label: "Total Appointments",
      value: summary.total,
      icon: "▦",
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Requested",
      value: summary.statuses.REQUESTED,
      icon: "◷",
      color: "bg-amber-50 text-amber-700",
    },
    {
      label: "Confirmed",
      value: summary.statuses.CONFIRMED,
      icon: "✓",
      color: "bg-cyan-50 text-cyan-700",
    },
    {
      label: "Completed",
      value: summary.statuses.COMPLETED,
      icon: "✚",
      color: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102c50] text-xl font-bold text-white">
              +
            </div>
            <div>
              <p className="text-lg font-bold text-[#102c50]">
                ClinicPortal
              </p>
              <p className="text-xs text-slate-500">
                Administration workspace
              </p>
            </div>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            ← Dashboard
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 overflow-hidden rounded-2xl bg-gradient-to-r from-[#102c50] to-[#176c83] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-xs font-bold tracking-[0.2em] text-cyan-200">
                ADMINISTRATION
              </p>
              <h1 className="text-2xl font-bold sm:text-3xl">
                All Appointments
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
                Monitor and review clinic appointments, patient
                bookings and consultation schedules in one place.
              </p>
            </div>

            <div className="flex h-20 w-20 items-center justify-center self-start rounded-2xl border border-white/20 bg-white/10 text-4xl sm:self-center">
              ▦
            </div>
          </div>
        </div>

        <div className="mb-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  {stat.label}
                </span>
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${stat.color}`}
                >
                  {stat.icon}
                </span>
              </div>
              <p className="mt-4 text-3xl font-bold text-[#102c50]">
                {loading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </div>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-[#102c50]">
                Appointment Overview
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Search and filter appointment records.
              </p>
            </div>

            <button
              onClick={() => loadAppointments(true)}
              disabled={loading || refreshing}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient, email, doctor or service..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-cyan-600 focus:bg-white focus:ring-2 focus:ring-cyan-100"
              />
            </div>
          </div>

          <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                onClick={() => setFilter(item.value)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  filter === item.value
                    ? "bg-[#102c50] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item.label}
                {item.value === "ALL"
                  ? ` (${summary.total})`
                  : ` (${summary.statuses[item.value as Status]})`}
              </button>
            ))}
          </div>
        </section>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-[#102c50]">
                Appointment Records
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Showing {filteredAppointments.length} records
              </p>
            </div>
            <span className="text-xs font-medium text-slate-400">
              Latest appointments first
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-cyan-600" />
              <p className="text-sm text-slate-500">
                Loading appointments...
              </p>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mb-3 text-4xl text-slate-300">▦</div>
              <h3 className="font-semibold text-slate-700">
                No appointments found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing your search or selected filter.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Patient</th>
                      <th className="px-5 py-4">Clinician</th>
                      <th className="px-5 py-4">Service</th>
                      <th className="px-5 py-4">Date & Time</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Summary</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredAppointments.map((appointment) => (
                      <tr
                        key={appointment.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {appointment.patientName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {appointment.patientEmail}
                          </p>
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-700">
                          {appointment.clinicianName.startsWith("Dr.") ? appointment.clinicianName : `Dr. ${appointment.clinicianName}`}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {appointment.serviceName}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-700">
                            {formatDate(appointment.startTime)}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {formatTime(appointment.startTime)} –{" "}
                            {formatTime(appointment.endTime)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[appointment.status]}`}
                          >
                            {appointment.status.replace("_", " ")}
                          </span>
                          {appointment.cancelReason && (
                            <p className="mt-2 max-w-40 text-xs text-slate-500">
                              Reason: {appointment.cancelReason}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`text-xs font-semibold ${
                              appointment.hasSummary
                                ? "text-emerald-700"
                                : "text-slate-400"
                            }`}
                          >
                            {appointment.hasSummary
                              ? "Available"
                              : "Not added"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {filteredAppointments.map((appointment) => (
                  <article key={appointment.id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-800">
                          {appointment.patientName}
                        </h3>
                        <p className="mt-1 break-all text-xs text-slate-500">
                          {appointment.patientEmail}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${STATUS_STYLES[appointment.status]}`}
                      >
                        {appointment.status.replace("_", " ")}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-slate-400">Clinician</p>
                        <p className="mt-1 font-medium text-slate-700">
                          {appointment.clinicianName.startsWith("Dr.") ? appointment.clinicianName : `Dr. ${appointment.clinicianName}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Service</p>
                        <p className="mt-1 font-medium text-slate-700">
                          {appointment.serviceName}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Date</p>
                        <p className="mt-1 font-medium text-slate-700">
                          {formatDate(appointment.startTime)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Time</p>
                        <p className="mt-1 font-medium text-slate-700">
                          {formatTime(appointment.startTime)} –{" "}
                          {formatTime(appointment.endTime)}
                        </p>
                      </div>
                    </div>

                    {appointment.cancelReason && (
                      <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                        Cancellation reason: {appointment.cancelReason}
                      </p>
                    )}

                    <p className="mt-3 text-xs text-slate-500">
                      Visit summary:{" "}
                      {appointment.hasSummary ? "Available" : "Not added"}
                    </p>
                  </article>
                ))}
              </div>
            </>
          )}

          {!loading && filteredAppointments.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
              {filteredAppointments.length} appointment(s) displayed.
              {filter === "ALL" &&
                summary.total > appointments.length &&
                " Only the latest 200 appointments are loaded."}
            </div>
          )}
        </section>

        <footer className="mt-7 flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 ClinicPortal. Healthcare administration workspace.</p>
          <p>Secure appointment monitoring</p>
        </footer>
      </div>
    </main>
  );
}
