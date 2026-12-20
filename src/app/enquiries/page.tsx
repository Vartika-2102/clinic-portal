
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Enquiry = {
  id: string;
  subject: string;
  status: "OPEN" | "ASSIGNED" | "ANSWERED" | "CLOSED";
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessage?: {
    body: string;
    createdAt: string;
  } | null;
};

export default function PatientEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/enquiries", {
        cache: "no-store",
      });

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
  }, []);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  async function createEnquiry(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (subject.trim().length < 3 || message.trim().length < 5) {
      setError("Please enter a valid subject and message.");
      return;
    }

    setCreating(true);

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject: subject.trim(),
          message: message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create enquiry.");
      }

      setSubject("");
      setMessage("");
      setSuccess("Your enquiry has been submitted successfully.");
      await loadEnquiries();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create enquiry."
      );
    } finally {
      setCreating(false);
    }
  }

  function statusStyle(status: string) {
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
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              My Enquiries
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Contact clinic staff and track your conversations.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Back to Dashboard
          </Link>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-5 text-xl font-semibold text-gray-900">
            Create New Enquiry
          </h2>

          <form onSubmit={createEnquiry} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Subject
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                minLength={3}
                maxLength={120}
                required
                placeholder="Enter enquiry subject"
                className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                minLength={5}
                maxLength={2000}
                required
                rows={5}
                placeholder="Describe your enquiry..."
                className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-right text-xs text-gray-400">
                {message.length}/2000 characters
              </p>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating ? "Submitting..." : "Submit Enquiry"}
            </button>
          </form>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              Enquiry History
            </h2>

            <button
              onClick={loadEnquiries}
              disabled={loading}
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              Refresh
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            {loading ? (
              <div className="p-10 text-center text-gray-500">
                Loading enquiries...
              </div>
            ) : enquiries.length === 0 ? (
              <div className="p-10 text-center text-gray-500">
                You have not submitted any enquiries yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {enquiries.map((enquiry) => (
                  <div key={enquiry.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-gray-900">
                          {enquiry.subject}
                        </h3>

                        <p className="mt-1 text-xs text-gray-500">
                          Created:{" "}
                          {new Date(enquiry.createdAt).toLocaleString()}
                        </p>

                        <p className="mt-2 text-sm text-gray-600">
                          {enquiry.messageCount} messages
                        </p>

                        {enquiry.lastMessage && (
                          <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                            Latest: {enquiry.lastMessage.body}
                          </p>
                        )}
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                          enquiry.status
                        )}`}
                      >
                        {enquiry.status}
                      </span>
                    </div>

                    <Link
                      href={`/enquiries/${enquiry.id}`}
                      className="mt-4 inline-flex rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      View Conversation
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
