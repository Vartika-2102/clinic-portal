
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Status = "OPEN" | "ASSIGNED" | "ANSWERED" | "CLOSED";
type Filter = "ALL" | Status;

type Enquiry = {
  id: string;
  subject: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
  patientName: string;
  assignedTo: {
    id: string;
    name: string;
    role: string;
  } | null;
  messageCount: number;
};

const filters: Filter[] = [
  "ALL",
  "OPEN",
  "ASSIGNED",
  "ANSWERED",
  "CLOSED",
];

const statusStyles: Record<Status, string> = {
  OPEN: "bg-amber-50 text-amber-700 ring-amber-200",
  ASSIGNED: "bg-blue-50 text-blue-700 ring-blue-200",
  ANSWERED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CLOSED: "bg-slate-100 text-slate-600 ring-slate-200",
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/staff/enquiries?status=ALL", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load enquiries.");
      }

      setEnquiries(Array.isArray(data.enquiries) ? data.enquiries : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const counts = useMemo(() => ({
    ALL: enquiries.length,
    OPEN: enquiries.filter((item) => item.status === "OPEN").length,
    ASSIGNED: enquiries.filter((item) => item.status === "ASSIGNED").length,
    ANSWERED: enquiries.filter((item) => item.status === "ANSWERED").length,
    CLOSED: enquiries.filter((item) => item.status === "CLOSED").length,
  }), [enquiries]);

  const filteredEnquiries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return enquiries.filter((item) => {
      const matchesStatus =
        filter === "ALL" || item.status === filter;

      const matchesSearch =
        !query ||
        item.subject.toLowerCase().includes(query) ||
        item.patientName.toLowerCase().includes(query) ||
        (item.assignedTo?.name || "").toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [enquiries, filter, search]);

  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#102d50] via-[#164568] to-[#087e83] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <Link
                href="/dashboard"
                className="mb-4 inline-flex text-sm text-cyan-100 transition hover:text-white"
              >
                ← Back to Dashboard
              </Link>

              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">
                Administration workspace
              </p>

              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                Patient Enquiries
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
                Review patient concerns, monitor conversations and
                manage enquiry assignments from one place.
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm">
              <p className="text-xs font-medium text-cyan-100">
                Total enquiries
              </p>
              <p className="mt-1 text-4xl font-bold tabular-nums">
                {counts.ALL}
              </p>
              <p className="mt-1 text-xs text-blue-100">
                Patient support records
              </p>
            </div>
          </div>
        </section>

        {/* Summary cards */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            {
              label: "Open",
              count: counts.OPEN,
              icon: "◷",
              color: "text-amber-600",
              bg: "bg-amber-50",
            },
            {
              label: "Assigned",
              count: counts.ASSIGNED,
              icon: "↗",
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
            {
              label: "Answered",
              count: counts.ANSWERED,
              icon: "✓",
              color: "text-emerald-600",
              bg: "bg-emerald-50",
            },
            {
              label: "Closed",
              count: counts.CLOSED,
              icon: "▣",
              color: "text-slate-600",
              bg: "bg-slate-100",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  {item.label}
                </span>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${item.bg} ${item.color}`}>
                  {item.icon}
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-[#153653] tabular-nums">
                {item.count}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Enquiries
              </p>
            </div>
          ))}
        </section>

        {/* Enquiry list */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#173653]">
                  Enquiry Management
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Search, filter and review patient enquiries.
                </p>
              </div>

              <button
                onClick={loadEnquiries}
                disabled={loading}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                ↻ Refresh
              </button>
            </div>

            <div className="mt-5">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  ⌕
                </span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by subject, patient or assigned staff..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-50"
                />
              </div>
            </div>

            <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
              {filters.map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    filter === item
                      ? "bg-[#153d5c] text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item === "ALL"
                    ? "All"
                    : item.charAt(0) + item.slice(1).toLowerCase()}
                  <span className={`ml-2 text-xs ${
                    filter === item ? "text-cyan-100" : "text-slate-400"
                  }`}>
                    {counts[item]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
              <p className="mt-3 text-sm text-slate-500">
                Loading patient enquiries...
              </p>
            </div>
          ) : filteredEnquiries.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">
                ✉
              </div>
              <h3 className="mt-4 font-semibold text-slate-700">
                No enquiries found
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Try changing the search or status filter.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Patient / Subject</th>
                      <th className="px-6 py-4 font-semibold">Assigned Staff</th>
                      <th className="px-6 py-4 font-semibold">Messages</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 font-semibold">Created</th>
                      <th className="px-6 py-4 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEnquiries.map((item) => (
                      <tr key={item.id} className="transition hover:bg-slate-50/80">
                        <td className="px-6 py-5">
                          <p className="font-semibold text-slate-800">
                            {item.subject}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Patient: {item.patientName}
                          </p>
                        </td>
                        <td className="px-6 py-5">
                          {item.assignedTo ? (
                            <>
                              <p className="text-sm font-medium text-slate-700">
                                {item.assignedTo.name}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {item.assignedTo.role}
                              </p>
                            </>
                          ) : (
                            <span className="text-sm text-slate-400">
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-5">
                          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600">
                            {item.messageCount}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${statusStyles[item.status]}`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-sm text-slate-500">
                          {formatDate(item.createdAt)}
                        </td>
                        <td className="px-6 py-5 text-right">
                          <Link
                            href={`/admin/enquiries/${item.id}`}
                            className="inline-flex items-center rounded-lg bg-[#e8f6f5] px-3 py-2 text-sm font-semibold text-[#087e83] transition hover:bg-[#d6efed]"
                          >
                            View Enquiry →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 p-4 md:hidden">
                {filteredEnquiries.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-semibold text-slate-800">
                        {item.subject}
                      </h3>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyles[item.status]}`}>
                        {item.status}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-500">
                      Patient: {item.patientName}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Assigned to: {item.assignedTo?.name || "Unassigned"}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs text-slate-400">
                        {item.messageCount} messages · {formatDate(item.createdAt)}
                      </span>
                      <Link
                        href={`/admin/enquiries/${item.id}`}
                        className="text-sm font-semibold text-teal-700"
                      >
                        View →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {!loading && filteredEnquiries.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
              Showing {filteredEnquiries.length} of {enquiries.length} enquiries
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
