
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type AuditLog = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor: {
    name: string;
    email: string;
    role: string;
  } | null;
};

export default function AuditLogsPage() {
  const router = useRouter();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState("ALL");

  useEffect(() => {
    async function fetchLogs() {
      try {
        const response = await fetch("/api/admin/audit-logs");

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        if (response.status === 403) {
          setError("You are not authorized to view audit logs.");
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to fetch audit logs");
        }

        setLogs(data.logs || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    }

    fetchLogs();
  }, [router]);

  const roles = useMemo(
    () => [...new Set(logs.map((log) => log.actor?.role).filter(Boolean))] as string[],
    [logs]
  );

  const actions = useMemo(
    () => [...new Set(logs.map((log) => log.action))],
    [logs]
  );

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const query = search.toLowerCase();

      const matchesSearch = [
        log.actor?.name,
        log.actor?.email,
        log.action,
        log.entityType,
        log.entityId,
      ].some((value) => (value || "").toLowerCase().includes(query));

      const matchesRole =
        roleFilter === "ALL" || log.actor?.role === roleFilter;

      const matchesAction =
        actionFilter === "ALL" || log.action === actionFilter;

      return matchesSearch && matchesRole && matchesAction;
    });
  }, [logs, search, roleFilter, actionFilter]);

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function roleStyle(role: string | undefined) {
    switch (role) {
      case "ADMIN":
        return "bg-purple-50 text-purple-700";
      case "CLINICIAN":
        return "bg-teal-50 text-teal-700";
      case "RECEPTIONIST":
        return "bg-blue-50 text-blue-700";
      case "PATIENT":
        return "bg-slate-100 text-slate-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-2xl font-bold text-white">
              +
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-slate-900">
                ClinicPortal
              </p>
              <p className="text-xs text-slate-500">
                Administration workspace
              </p>
            </div>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            ← Dashboard
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-10">
        <section className="mb-7 rounded-2xl bg-gradient-to-r from-[#102b46] to-[#155b70] p-6 text-white shadow-lg sm:p-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-teal-200">
            Administration
          </p>
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">
                Audit Logs
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-200">
                Monitor administrative activities and maintain visibility into
                important actions across your clinic.
              </p>
            </div>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-3xl">
              ◷
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="mb-7 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Total Logs Loaded
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-xl font-bold text-teal-700">
                ▤
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {logs.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Latest 100 records at most
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Matching Records
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl font-bold text-blue-700">
                ⌕
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {filteredLogs.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Records matching current filters
            </p>
          </div>
        </section>

        <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              Activity History
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search and review recorded user activities.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="relative md:col-span-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user, action or entity..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500"
            >
              <option value="ALL">All roles</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500"
            >
              <option value="ALL">All actions</option>
              {actions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Showing <strong>{filteredLogs.length}</strong> of{" "}
              <strong>{logs.length}</strong> records
            </p>
            <button
              onClick={() => {
                setSearch("");
                setRoleFilter("ALL");
                setActionFilter("ALL");
              }}
              className="text-xs font-bold text-teal-700 hover:text-teal-900"
            >
              Clear filters
            </button>
          </div>
        </section>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
            <p className="text-sm font-medium text-slate-500">
              Loading audit logs...
            </p>
          </div>
        ) : error ? null : filteredLogs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700">
              ▤
            </div>
            <h3 className="font-bold text-slate-800">No audit logs found</h3>
            <p className="mt-1 text-sm text-slate-500">
              No records match your current search or filters.
            </p>
          </div>
        ) : (
          <>
            <section className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:block">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="font-bold text-slate-900">
                  Recorded Activities
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-bold">User</th>
                      <th className="px-5 py-4 font-bold">Role</th>
                      <th className="px-5 py-4 font-bold">Action</th>
                      <th className="px-5 py-4 font-bold">Entity Type</th>
                      <th className="px-5 py-4 font-bold">Entity ID</th>
                      <th className="px-5 py-4 font-bold">Date & Time</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.map((log) => (
                      <tr
                        key={log.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-800">
                            {log.actor?.name || "Unknown User"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {log.actor?.email || "N/A"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-bold ${roleStyle(log.actor?.role)}`}
                          >
                            {log.actor?.role || "N/A"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="font-semibold text-slate-800">
                            {log.action}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {log.entityType}
                        </td>

                        <td className="max-w-[150px] truncate px-5 py-4 font-mono text-xs text-slate-400">
                          {log.entityId || "N/A"}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          {formatDate(log.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-4 lg:hidden">
              {filteredLogs.map((log) => (
                <article
                  key={log.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-bold text-slate-900">
                        {log.action}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatDate(log.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${roleStyle(log.actor?.role)}`}
                    >
                      {log.actor?.role || "N/A"}
                    </span>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="font-semibold text-slate-800">
                      {log.actor?.name || "Unknown User"}
                    </p>
                    <p className="mt-1 break-all text-xs text-slate-400">
                      {log.actor?.email || "N/A"}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-400">Entity Type</p>
                        <p className="mt-1 break-words text-sm font-semibold text-slate-700">
                          {log.entityType}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-400">Entity ID</p>
                        <p className="mt-1 break-all font-mono text-xs text-slate-600">
                          {log.entityId || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          </>
        )}

        <footer className="mt-10 border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          ClinicPortal Administration · Audit Logs
        </footer>
      </div>
    </main>
  );
}
