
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
  role: string;
};

const statusStyles: Record<Enquiry["status"], string> = {
  OPEN: "bg-amber-50 text-amber-700 ring-amber-200",
  ASSIGNED: "bg-blue-50 text-blue-700 ring-blue-200",
  ANSWERED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CLOSED: "bg-slate-100 text-slate-600 ring-slate-200",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AdminEnquiryDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [reply, setReply] = useState("");
  const [assignee, setAssignee] = useState("");
  const [status, setStatus] = useState<Enquiry["status"]>("OPEN");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadEnquiry = useCallback(async () => {
    if (!id) return;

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

      const enquiryData: Enquiry = {
        ...data.enquiry,
        messages: data.messages ?? [],
      };

      setEnquiry(enquiryData);
      setAssignee(enquiryData.assignedToId || "");
      setStatus(enquiryData.status);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
      setEnquiry(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadStaff = useCallback(async () => {
    try {
      const response = await fetch("/api/staff/assignees", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load staff members.");
      }

      setStaff(Array.isArray(data.users) ? data.users : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load staff."
      );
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
      <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
          <p className="mt-3 text-sm text-slate-500">
            Loading enquiry details...
          </p>
        </div>
      </main>
    );
  }

  if (!enquiry) {
    return (
      <main className="min-h-screen bg-[#f4f7fb] p-6">
        <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <p className="text-red-600">
            {error || "Enquiry not found."}
          </p>
          <Link
            href="/admin/enquiries"
            className="mt-5 inline-block font-semibold text-teal-700"
          >
            ← Back to enquiries
          </Link>
        </div>
      </main>
    );
  }

  const closed = enquiry.status === "CLOSED";

  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Header */}
        <section className="rounded-3xl bg-gradient-to-r from-[#102d50] via-[#164568] to-[#087e83] p-6 text-white shadow-lg sm:p-8">
          <Link
            href="/admin/enquiries"
            className="text-sm text-cyan-100 hover:text-white"
          >
            ← Back to Patient Enquiries
          </Link>

          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">
                Administration workspace
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                Enquiry Details
              </h1>
              <p className="mt-2 text-sm text-blue-100">
                Review patient communication and manage support requests.
              </p>
            </div>

            <span className={`rounded-full px-4 py-2 text-xs font-bold ring-1 ring-inset ${statusStyles[enquiry.status]}`}>
              {enquiry.status}
            </span>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {success}
          </div>
        )}

        {/* Patient and enquiry information */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-700">
                {enquiry.patient.user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Patient information
                </p>
                <h2 className="mt-1 font-bold text-[#173653]">
                  {enquiry.patient.user.name}
                </h2>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-400">Email address</p>
              <p className="mt-1 break-all text-sm font-medium text-slate-700">
                {enquiry.patient.user.email}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Enquiry information
            </p>
            <h2 className="mt-2 text-lg font-bold text-[#173653]">
              {enquiry.subject}
            </h2>
            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-400">Created on</p>
              <p className="mt-1 text-sm font-medium text-slate-700">
                {formatDate(enquiry.createdAt)}
              </p>
            </div>
          </div>
        </section>

        {/* Management */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-xl font-bold text-[#173653]">
              Manage Enquiry
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Assign the enquiry and update its current status.
            </p>
          </div>

          {closed ? (
            <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              This enquiry is closed. Assignment and status changes are disabled.
            </p>
          ) : (
            <>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Assign to staff
                  </label>
                  <select
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-50"
                  >
                    <option value="">Unassigned</option>
                    {staff.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name} ({member.role})
                      </option>
                    ))}
                  </select>
                  {staff.length === 0 && (
                    <p className="mt-2 text-xs text-amber-600">
                      No active staff members found.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Enquiry status
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as Enquiry["status"])
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-50"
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
                disabled={updating}
                className="mt-5 rounded-xl bg-[#087e83] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#06676b] disabled:opacity-50"
              >
                {updating ? "Saving changes..." : "Save Changes"}
              </button>
            </>
          )}
        </section>

        {/* Conversation */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <h2 className="text-xl font-bold text-[#173653]">
                Conversation
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Complete message history for this enquiry.
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
              {enquiry.messages.length} Messages
            </span>
          </div>

          {enquiry.messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              No messages in this conversation yet.
            </p>
          ) : (
            <div className="space-y-4 py-5">
              {enquiry.messages.map((message) => {
                const isStaff =
                  message.author.role === "ADMIN" ||
                  message.author.role === "RECEPTIONIST";

                return (
                  <div
                    key={message.id}
                    className={`flex ${isStaff ? "justify-end" : "justify-start"}`}
                  >
                    <article className={`w-full max-w-2xl rounded-2xl border p-4 ${
                      isStaff
                        ? "border-teal-100 bg-teal-50/70"
                        : "border-slate-200 bg-slate-50"
                    }`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-800">
                            {message.author.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {message.author.role}
                          </p>
                        </div>
                        <p className="text-xs text-slate-400">
                          {formatDate(message.createdAt)}
                        </p>
                      </div>

                      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                        {message.body}
                      </p>

                      <p className={`mt-3 text-right text-[10px] font-bold uppercase tracking-wider ${
                        isStaff ? "text-teal-700" : "text-slate-400"
                      }`}>
                        {isStaff ? "Clinic Support" : "Patient"}
                      </p>
                    </article>
                  </div>
                );
              })}
            </div>
          )}

          {closed ? (
            <div className="mt-5 rounded-xl bg-slate-100 p-4 text-sm text-slate-600">
              This enquiry is closed. No further replies can be sent.
            </div>
          ) : (
            <div className="mt-5 border-t border-slate-100 pt-5">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Write a reply
              </label>

              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={5}
                maxLength={2000}
                placeholder="Write a helpful response to the patient..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-50"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-400">
                  {reply.length}/2000 characters · Minimum 5 characters
                </span>

                <button
                  onClick={sendReply}
                  disabled={sending || reply.trim().length < 5}
                  className="rounded-xl bg-[#087e83] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#06676b] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send Reply →"}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
