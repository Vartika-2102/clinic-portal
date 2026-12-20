
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Enquiry = {
  id: string;
  subject: string;
  status: "OPEN" | "ASSIGNED" | "ANSWERED" | "CLOSED";
  createdAt: string;
  updatedAt: string;
  patientName: string;
  assignedTo: { id: string; name: string } | null;
  messageCount: number;
};

const statuses = ["ALL", "OPEN", "ASSIGNED", "ANSWERED", "CLOSED"];

export default function StaffEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/staff/enquiries?status=${filter}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load enquiries.");
      }

      setEnquiries(data.enquiries || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const statusStyle = (status: string) => {
    switch (status) {
      case "OPEN":
        return "bg-blue-100 text-blue-700";
      case "ASSIGNED":
        return "bg-amber-100 text-amber-700";
      case "ANSWERED":
        return "bg-green-100 text-green-700";
      case "CLOSED":
        return "bg-gray-200 text-gray-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Patient Enquiries
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Manage patient enquiries and their responses.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Back to Dashboard
          </Link>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {statuses.map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                filter === status
                  ? "bg-blue-600 text-white"
                  : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              {status === "ALL" ? "All" : status}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={loadEnquiries}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading enquiries...
            </div>
          ) : enquiries.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              No enquiries found.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {enquiries.map((enquiry) => (
                <div
                  key={enquiry.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-gray-900">
                        {enquiry.subject}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                          enquiry.status
                        )}`}
                      >
                        {enquiry.status}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600">
                      Patient: {enquiry.patientName}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Assigned to: {enquiry.assignedTo?.name || "Unassigned"}
                      {" · "}
                      {enquiry.messageCount} messages
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Created: {new Date(enquiry.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <Link
                    href={`/staff/enquiries/${enquiry.id}`}
                    className="inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    View Enquiry
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-4 text-sm text-gray-500">
          Showing {enquiries.length} enquiries
        </p>
      </div>
    </main>
  );
}
