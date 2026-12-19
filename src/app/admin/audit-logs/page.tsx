
"use client";

import { useEffect, useState } from "react";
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
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchLogs();
  }, [router]);

  return (
    <main className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Audit Logs
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Track user activities and administrative actions.
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="mb-6 rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total Logs Loaded</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {logs.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Showing the latest 100 records at most.
          </p>
        </div>

        {loading && (
          <div className="rounded-xl border bg-white p-8 text-center text-gray-600">
            Loading audit logs...
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
            {logs.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No audit logs found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-gray-100 text-gray-700">
                    <tr>
                      <th className="px-5 py-4 font-semibold">User</th>
                      <th className="px-5 py-4 font-semibold">Role</th>
                      <th className="px-5 py-4 font-semibold">Action</th>
                      <th className="px-5 py-4 font-semibold">Entity Type</th>
                      <th className="px-5 py-4 font-semibold">Entity ID</th>
                      <th className="px-5 py-4 font-semibold">Date & Time</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <p className="font-medium text-gray-900">
                            {log.actor?.name || "Unknown User"}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {log.actor?.email || "N/A"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                            {log.actor?.role || "N/A"}
                          </span>
                        </td>

                        <td className="px-5 py-4 font-medium text-gray-800">
                          {log.action}
                        </td>

                        <td className="px-5 py-4 text-gray-700">
                          {log.entityType}
                        </td>

                        <td className="px-5 py-4 text-gray-500">
                          {log.entityId || "N/A"}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                          {new Date(log.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
