
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type Message = {
  id: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    role: string;
  };
};

type Enquiry = {
  id: string;
  subject: string;
  status: "OPEN" | "ASSIGNED" | "ANSWERED" | "CLOSED";
  createdAt: string;
  assignedToId: string | null;
  patient: {
    user: {
      name: string;
      email: string;
    };
  };
  messages: Message[];
};

type StaffMember = {
  id: string;
  name: string;
  email: string;
};

export default function StaffEnquiryDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [reply, setReply] = useState("");
  const [assignee, setAssignee] = useState("");
  const [status, setStatus] = useState("OPEN");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadEnquiry = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/enquiries/${id}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load enquiry.");
      }

      setEnquiry(data.enquiry);
      setAssignee(data.enquiry.assignedToId || "");
      setStatus(data.enquiry.status);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadStaff = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/users", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) return;

      const users = Array.isArray(data.users) ? data.users : [];

      setStaff(
        users.filter(
          (user: StaffMember & { role?: string; isActive?: boolean }) =>
            ["RECEPTIONIST", "ADMIN"].includes(user.role || "") &&
            user.isActive !== false
        )
      );
    } catch {
      // Staff list is optional; enquiry details remain available.
    }
  }, []);

  useEffect(() => {
    loadEnquiry();
    loadStaff();
  }, [loadEnquiry, loadStaff]);

  async function sendReply() {
    if (reply.trim().length < 5) {
      setError("Reply must contain at least 5 characters.");
      return;
    }

    setSending(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/enquiries/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: reply.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to send reply.");
      }

      setReply("");
      setSuccess("Reply sent successfully.");
      await loadEnquiry();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send reply."
      );
    } finally {
      setSending(false);
    }
  }

  async function updateEnquiry() {
    setUpdating(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/staff/enquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedToId: assignee || null,
          status,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update enquiry.");
      }

      setSuccess("Enquiry updated successfully.");
      await loadEnquiry();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update enquiry."
      );
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-8 text-center text-gray-500">
        Loading enquiry...
      </main>
    );
  }

  if (!enquiry) {
    return (
      <main className="min-h-screen bg-gray-50 p-8">
        <div className="mx-auto max-w-3xl rounded-xl bg-white p-8 text-center">
          <p className="text-red-600">
            {error || "Enquiry not found."}
          </p>
          <Link
            href="/staff/enquiries"
            className="mt-4 inline-block text-blue-600 underline"
          >
            Back to enquiries
          </Link>
        </div>
      </main>
    );
  }

  const closed = enquiry.status === "CLOSED";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Enquiry Details
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Review and respond to the patient's enquiry.
            </p>
          </div>

          <button
            onClick={() => router.push("/staff/enquiries")}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Back to enquiries
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900">
            {enquiry.subject}
          </h2>

          <div className="mt-3 space-y-1 text-sm text-gray-600">
            <p>Patient: {enquiry.patient.user.name}</p>
            <p>Email: {enquiry.patient.user.email}</p>
            <p>
              Created: {new Date(enquiry.createdAt).toLocaleString()}
            </p>
            <p>Status: <strong>{enquiry.status}</strong></p>
          </div>
        </section>

        <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Manage Enquiry
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Assign to staff
              </label>
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                disabled={closed}
                className="w-full rounded-lg border border-gray-300 p-3 text-sm disabled:bg-gray-100"
              >
                <option value="">Unassigned</option>
                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Enquiry status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={closed}
                className="w-full rounded-lg border border-gray-300 p-3 text-sm disabled:bg-gray-100"
              >
                <option value="OPEN">Open</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="ANSWERED">Answered</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
          </div>

          <button
            onClick={updateEnquiry}
            disabled={updating || closed}
            className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {updating ? "Updating..." : "Save Changes"}
          </button>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            Conversation
          </h2>

          <div className="space-y-4">
            {enquiry.messages.map((message) => (
              <div
                key={message.id}
                className="rounded-lg border border-gray-100 bg-gray-50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-gray-800">
                    {message.author.name}
                    <span className="ml-2 text-xs font-normal text-gray-500">
                      {message.author.role}
                    </span>
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(message.createdAt).toLocaleString()}
                  </p>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                  {message.body}
                </p>
              </div>
            ))}
          </div>

          {closed ? (
            <p className="mt-6 rounded-lg bg-gray-100 p-4 text-sm text-gray-600">
              This enquiry is closed. No further replies can be sent.
            </p>
          ) : (
            <div className="mt-6 border-t border-gray-200 pt-5">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Write a reply
              </label>

              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={5}
                maxLength={2000}
                placeholder="Type your response here..."
                className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-gray-400">
                  {reply.length}/2000 characters
                </span>

                <button
                  onClick={sendReply}
                  disabled={sending || reply.trim().length < 5}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send Reply"}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
