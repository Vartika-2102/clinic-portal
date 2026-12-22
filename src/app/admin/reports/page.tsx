
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type StatusCounts = {
  REQUESTED: number;
  CONFIRMED: number;
  REJECTED: number;
  CANCELLED: number;
  COMPLETED: number;
  NO_SHOW: number;
};

type Appointment = {
  id: string;
  startTime: string;
  status: keyof StatusCounts;
  cancelReason: string | null;
  serviceName: string;
  clinicianName: string;
  patientName: string;
};

type ReportData = {
  summary: {
    total: number;
    statuses: StatusCounts;
  };
  byService: { name: string; count: number }[];
  byClinician: { name: string; count: number }[];
  appointments: Appointment[];
  appointmentsReturned: number;
  appointmentsLimited: boolean;
};

const STATUS_LABELS: Record<keyof StatusCounts, string> = {
  REQUESTED: "Requested",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  NO_SHOW: "No-show",
};

const STATUS_STYLES: Record<keyof StatusCounts, string> = {
  REQUESTED: "bg-amber-50 text-amber-700 ring-amber-200",
  CONFIRMED: "bg-blue-50 text-blue-700 ring-blue-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  NO_SHOW: "bg-purple-50 text-purple-700 ring-purple-200",
};

const EMPTY_STATUSES: StatusCounts = {
  REQUESTED: 0,
  CONFIRMED: 0,
  REJECTED: 0,
  CANCELLED: 0,
  COMPLETED: 0,
  NO_SHOW: 0,
};

const SUMMARY_CARDS: {
  label: string;
  key: keyof StatusCounts | "total";
  icon: string;
  accent: string;
}[] = [
  { label: "Total Appointments", key: "total", icon: "▦", accent: "bg-blue-50 text-blue-700" },
  { label: "Requested", key: "REQUESTED", icon: "◷", accent: "bg-amber-50 text-amber-700" },
  { label: "Confirmed", key: "CONFIRMED", icon: "✓", accent: "bg-sky-50 text-sky-700" },
  { label: "Completed", key: "COMPLETED", icon: "✚", accent: "bg-emerald-50 text-emerald-700" },
  { label: "Cancelled", key: "CANCELLED", icon: "×", accent: "bg-slate-100 text-slate-600" },
  { label: "Rejected", key: "REJECTED", icon: "!", accent: "bg-red-50 text-red-700" },
  { label: "No-show", key: "NO_SHOW", icon: "↗", accent: "bg-purple-50 text-purple-700" },
];

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function ReportBars({
  title,
  subtitle,
  items,
  emptyMessage,
  color,
  total,
}: {
  title: string;
  subtitle: string;
  items: { name: string; count: number }[];
  emptyMessage: string;
  color: string;
  total: number;
}) {
  const maxCount = Math.max(...items.map((item) => item.count), 1);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <span className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
          {items.length} categories
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
          <p className="text-sm text-slate-500">{emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {items.map((item) => (
            <div key={item.name}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="truncate text-sm font-semibold text-slate-700">
                  {item.name}
                </span>
                <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                  {item.count}
                  <span className="ml-1 text-xs font-normal text-slate-400">
                    ({total ? Math.round((item.count / total) * 100) : 0}%)
                  </span>
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${color}`}
                  style={{
                    width: `${(item.count / maxCount) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function AdminReportsPage() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadReport = useCallback(async (startDate: string, endDate: string) => {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const params = new URLSearchParams();

      if (startDate) params.set("from", startDate);
      if (endDate) params.set("to", endDate);

      const query = params.toString();
      const response = await fetch(
        `/api/admin/reports${query ? `?${query}` : ""}`,
        { cache: "no-store" }
      );

      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }

      if (response.status === 403) {
        setError("You do not have permission to view admin reports.");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load reports.");
      }

      setReport(data);

      if (data.appointmentsLimited) {
        setNotice(
          `Showing the latest ${data.appointmentsReturned} appointments. Summary totals include all matching appointments.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load reports."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport("", "");
  }, [loadReport]);

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (from && to && from > to) {
      setError("Start date cannot be later than end date.");
      return;
    }

    loadReport(from, to);
  }

  function clearFilters() {
    setFrom("");
    setTo("");
    loadReport("", "");
  }

  const statuses = report?.summary.statuses ?? EMPTY_STATUSES;

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102b4e] text-xl font-bold text-white">
              +
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-[#102b4e]">
                ClinicPortal
              </p>
              <p className="text-xs font-medium text-slate-500">
                Administration workspace
              </p>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-[#102b4e] hover:bg-slate-50 hover:text-[#102b4e]"
          >
            ← Dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#102b4e] via-[#153e63] to-[#087f8c] px-6 py-8 text-white shadow-lg sm:px-9 sm:py-10">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-cyan-100">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              ADMINISTRATION / ANALYTICS
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Operational Reports
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
              Understand appointment trends, monitor clinic activity and
              review performance across services and clinicians.
            </p>
          </div>
          <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border-[30px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-28 right-28 h-64 w-64 rounded-full border-[24px] border-cyan-200/10" />
          <div className="pointer-events-none absolute right-12 top-10 hidden text-7xl font-light text-white/10 sm:block">
            ▥
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Report date range
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Select a period to view appointment statistics.
              </p>
            </div>
            <span className="rounded-lg bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-800">
              <span className="mr-1">◷</span> Date filter
            </span>
          </div>

          <form
            onSubmit={applyFilters}
            className="flex flex-col gap-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="from"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                From date
              </label>
              <input
                id="from"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
              />
            </div>

            <div className="flex-1">
              <label
                htmlFor="to"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                To date
              </label>
              <input
                id="to"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-[#102b4e] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#183e66] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Loading..." : "Apply Filter →"}
              </button>
              <button
                type="button"
                onClick={clearFilters}
                disabled={loading}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Clear
              </button>
            </div>
          </form>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <span className="mr-2">ⓘ</span>
            {notice}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
            <p className="text-sm font-medium text-slate-500">
              Loading operational reports...
            </p>
          </div>
        ) : report ? (
          <>
            <section>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    CLINIC OVERVIEW
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                    Appointment Summary
                  </h2>
                </div>
                <p className="text-sm text-slate-500">
                  {report.summary.total} total records
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {SUMMARY_CARDS.map((card) => {
                  const value =
                    card.key === "total"
                      ? report.summary.total
                      : statuses[card.key];

                  return (
                    <div
                      key={card.key}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-500">
                          {card.label}
                        </p>
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${card.accent}`}
                        >
                          {card.icon}
                        </span>
                      </div>
                      <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
                        {value}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {card.key === "total"
                          ? "All matching appointments"
                          : "Appointments by status"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <div className="mb-4">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  PERFORMANCE BREAKDOWN
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                  Clinic Performance
                </h2>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <ReportBars
                  title="Service-wise Appointments"
                  subtitle="Appointment distribution by service"
                  items={report.byService}
                  emptyMessage="No service records found."
                  color="bg-gradient-to-r from-blue-600 to-cyan-500"
                  total={report.summary.total}
                />
                <ReportBars
                  title="Clinician-wise Appointments"
                  subtitle="Appointment distribution by clinician"
                  items={report.byClinician}
                  emptyMessage="No clinician records found."
                  color="bg-gradient-to-r from-teal-600 to-emerald-500"
                  total={report.summary.total}
                />
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    RECORDS
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                    Appointment Records
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Latest {report.appointmentsReturned} records.
                  </p>
                </div>
                <span className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                  ▤ {report.appointmentsReturned} records
                </span>
              </div>

              {report.appointments.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl text-slate-400">
                    ▦
                  </div>
                  <p className="font-semibold text-slate-700">
                    No appointments found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    There are no appointments in the selected date range.
                  </p>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[900px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-5 py-4 font-bold">Date & Time</th>
                          <th className="px-5 py-4 font-bold">Patient</th>
                          <th className="px-5 py-4 font-bold">Clinician</th>
                          <th className="px-5 py-4 font-bold">Service</th>
                          <th className="px-5 py-4 font-bold">Status</th>
                          <th className="px-5 py-4 font-bold">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {report.appointments.map((appointment) => (
                          <tr
                            key={appointment.id}
                            className="transition hover:bg-slate-50/80"
                          >
                            <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">
                              {formatDate(appointment.startTime)}
                            </td>
                            <td className="px-5 py-4 font-semibold text-slate-900">
                              {appointment.patientName}
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              {appointment.clinicianName}
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              {appointment.serviceName}
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${STATUS_STYLES[appointment.status]}`}
                              >
                                {STATUS_LABELS[appointment.status]}
                              </span>
                            </td>
                            <td className="max-w-xs px-5 py-4 text-slate-500">
                              <span className="block truncate">
                                {appointment.cancelReason || "—"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-slate-100 md:hidden">
                    {report.appointments.map((appointment) => (
                      <article key={appointment.id} className="space-y-3 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${STATUS_STYLES[appointment.status]}`}
                          >
                            {STATUS_LABELS[appointment.status]}
                          </span>
                          <span className="text-xs font-medium text-slate-500">
                            {formatDate(appointment.startTime)}
                          </span>
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">
                            {appointment.patientName}
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            {appointment.serviceName}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-xs text-slate-400">Clinician</p>
                            <p className="mt-1 font-medium text-slate-700">
                              {appointment.clinicianName}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400">Reason</p>
                            <p className="mt-1 font-medium text-slate-700">
                              {appointment.cancelReason || "—"}
                            </p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
          </>
        ) : null}

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          ClinicPortal Administration · Operational Reports
        </footer>
      </div>
    </main>
  );
}
