"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
};

type Props = {
  params: Promise<{ id: string }>;
};

export default function PatientEnquiryDetailsPage({ params }: Props) {
  const router = useRouter();

  const [id, setId] = useState("");
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reply, setReply] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    params.then((value) => {
      if (active) {
        setId(value.id);
      }
    });

    return () => {
      active = false;
    };
  }, [params]);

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

      setEnquiry(data.enquiry);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
      setEnquiry(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      loadEnquiry();
    }
  }, [id, loadEnquiry]);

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
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: reply.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to send reply.");
      }

      setReply("");
      setSuccess("Your reply has been sent successfully.");

      await loadEnquiry();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send reply."
      );
    } finally {
      setSending(false);
    }
  }

  if (loading || !id) {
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
            href="/enquiries"
            className="mt-4 inline-block text-blue-600 underline"
          >
            Back to My Enquiries
          </Link>
        </div>
      </main>
    );
  }

  const closed = enquiry.status === "CLOSED";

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
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Enquiry Conversation
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              View messages and communicate with clinic staff.
            </p>
          </div>

          <button
            onClick={() => router.push("/enquiries")}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Back to My Enquiries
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
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {enquiry.subject}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Created: {new Date(enquiry.createdAt).toLocaleString()}
              </p>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                enquiry.status
              )}`}
            >
              {enquiry.status}
            </span>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Message History
            </h2>

            <button
              onClick={loadEnquiry}
              disabled={loading}
              className="text-sm font-medium text-blue-600 hover:underline disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {messages.length === 0 ? (
            <p className="rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-500">
              No messages available.
            </p>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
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
          )}

          {closed ? (
            <p className="mt-6 rounded-lg bg-gray-100 p-4 text-sm text-gray-600">
              This enquiry is closed. No further replies can be sent.
            </p>
          ) : (
            <div className="mt-6 border-t border-gray-200 pt-5">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Your Reply
              </label>

              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={5}
                minLength={5}
                maxLength={2000}
                placeholder="Type your message here..."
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
