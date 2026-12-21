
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
  REQUESTED: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-slate-100 text-slate-700",
  COMPLETED: "bg-green-100 text-green-800",
  NO_SHOW: "bg-purple-100 text-purple-800",
};

const EMPTY_STATUSES: StatusCounts = {
  REQUESTED: 0,
  CONFIRMED: 0,
  REJECTED: 0,
  CANCELLED: 0,
  COMPLETED: 0,
  NO_SHOW: 0,
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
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

  const summaryCards = [
    { label: "Total Appointments", value: report?.summary.total ?? 0 },
    { label: "Requested", value: statuses.REQUESTED },
    { label: "Confirmed", value: statuses.CONFIRMED },
    { label: "Completed", value: statuses.COMPLETED },
    { label: "Cancelled", value: statuses.CANCELLED },
    { label: "Rejected", value: statuses.REJECTED },
    { label: "No-show", value: statuses.NO_SHOW },
  ];

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Operational Reports
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Appointment statistics and clinic performance.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Filter by date</h2>

          <form
            onSubmit={applyFilters}
            className="mt-4 flex flex-wrap items-end gap-4"
          >
            <div>
              <label
                htmlFor="from"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                From
              </label>
              <input
                id="from"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="to"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                To
              </label>
              <input
                id="to"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Apply Filter
            </button>

            <button
              type="button"
              onClick={clearFilters}
              disabled={loading}
              className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Clear
            </button>
          </form>
        </section>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center text-slate-600">
            Loading reports...
          </div>
        ) : report ? (
          <>
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Appointment Summary
                </h2>
                <span className="text-sm text-slate-500">
                  {report.summary.total} total records
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {summaryCards.map((card) => (
                  <div
                    key={card.label}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <p className="text-sm text-slate-500">{card.label}</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-lg font-bold text-slate-900">
                  Service-wise Appointments
                </h2>

                {report.byService.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No service records found.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {report.byService.map((item) => (
                      <div key={item.name}>
                        <div className="mb-1 flex justify-between gap-3 text-sm">
                          <span className="font-medium text-slate-700">
                            {item.name}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {item.count}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{
                              width: `${
                                report.summary.total
                                  ? (item.count / report.summary.total) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-lg font-bold text-slate-900">
                  Clinician-wise Appointments
                </h2>

                {report.byClinician.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No clinician records found.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {report.byClinician.map((item) => (
                      <div key={item.name}>
                        <div className="mb-1 flex justify-between gap-3 text-sm">
                          <span className="font-medium text-slate-700">
                            {item.name}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {item.count}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{
                              width: `${
                                report.summary.total
                                  ? (item.count / report.summary.total) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 p-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Appointment Records
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Latest {report.appointmentsReturned} records.
                </p>
              </div>

              {report.appointments.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">
                  No appointments found for this date range.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Date & Time</th>
                        <th className="px-5 py-3 font-semibold">Patient</th>
                        <th className="px-5 py-3 font-semibold">Clinician</th>
                        <th className="px-5 py-3 font-semibold">Service</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.appointments.map((appointment) => (
                        <tr key={appointment.id} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                            {formatDate(appointment.startTime)}
                          </td>
                          <td className="px-5 py-4 font-medium text-slate-900">
                            {appointment.patientName}
                          </td>
                          <td className="px-5 py-4 text-slate-700">
                            {appointment.clinicianName}
                          </td>
                          <td className="px-5 py-4 text-slate-700">
                            {appointment.serviceName}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[appointment.status]}`}
                            >
                              {STATUS_LABELS[appointment.status]}
                            </span>
                          </td>
                          <td className="max-w-xs px-5 py-4 text-slate-600">
                            {appointment.cancelReason || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}
