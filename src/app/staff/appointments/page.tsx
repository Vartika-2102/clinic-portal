"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Item = {
  id: string;
  startTime: string;
  status: string;
  cancelReason: string | null;
  serviceName: string;
  doctorName: string;
  patientName: string;
};

const TABS = [
  { value: "REQUESTED", label: "Requests" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "ALL", label: "All" },
];

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Requested",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  NO_SHOW: "Missed",
};

const STATUS_STYLE: Record<string, string> = {
  REQUESTED: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-slate-200 text-slate-700",
  COMPLETED: "bg-blue-100 text-blue-800",
  NO_SHOW: "bg-red-100 text-red-800",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function StaffAppointmentsPage() {
  const router = useRouter();
  const [view, setView] = useState("REQUESTED");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [reasonFor, setReasonFor] = useState<{ id: string; action: "reject" | "cancel" } | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/staff/appointments?status=${view}`);
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (res.status === 403) {
        setError("You do not have access to this page.");
        setItems([]);
        return;
      }
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      setItems(data.appointments);setNow(Date.now());
      setError("");
    } catch {
      setError("Could not load appointments. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [view, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id: string, action: "confirm" | "reject" | "cancel", why?: string) {
    setBusyId(id);
    setActionError("");
    setNotice("");
    try {
      const res = await fetch(`/api/staff/appointments/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason: why }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Something went wrong. Please try again.");
        if (res.status === 409) load();
        return;
      }
      setNotice(
        action === "confirm"
          ? "Appointment confirmed. The patient has been notified."
          : action === "reject"
            ? "Request rejected. The patient has been notified."
            : "Appointment cancelled. The patient has been notified.",
      );
      setReasonFor(null);
      setReason("");
      await load();
    } catch {
      setActionError("Could not reach the server. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  const [now, setNow] = useState(0);

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900">Manage appointments</h1>
        <Link href="/dashboard" className="text-sm font-medium text-blue-600 hover:underline">
          Dashboard
        </Link>
      </header>

      <div className="mt-4 flex gap-2" role="tablist" aria-label="Appointment filter">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={view === t.value}
            onClick={() => {
              setView(t.value);
              setReasonFor(null);
              setActionError("");
              setNotice("");
            }}
            className={
              "rounded-md border px-3 py-1.5 text-sm " +
              (view === t.value
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-300 bg-white text-slate-800 hover:border-blue-600")
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4" aria-live="polite">
        {notice && <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
        {actionError && <p className="text-sm text-red-600">{actionError}</p>}
        {loading && <p className="text-slate-600">Loading appointments...</p>}
        {!loading && error && <p className="text-red-600">{error}</p>}
        {!loading && !error && items.length === 0 && <p className="text-slate-600">Nothing to show here.</p>}
      </div>

      <ul className="mt-2 space-y-3">
        {items.map((a) => {
          const future = new Date(a.startTime).getTime() > now;
          const canConfirm = a.status === "REQUESTED" && future;
          const canReject = a.status === "REQUESTED";
          const canCancel = (a.status === "REQUESTED" || a.status === "CONFIRMED") && future;
          const busy = busyId === a.id;
          return (
            <li key={a.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-900">{a.patientName}</p>
                  <p className="text-sm text-slate-700">
                    {a.serviceName} with {a.doctorName}
                  </p>
                  <p className="text-sm text-slate-600">{formatTime(a.startTime)}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[a.status] ?? "bg-slate-100 text-slate-700"}`}
                >
                  {STATUS_LABEL[a.status] ?? a.status}
                </span>
              </div>

              {(a.status === "CANCELLED" || a.status === "REJECTED") && a.cancelReason && (
                <p className="mt-2 text-sm text-slate-500">Reason: {a.cancelReason}</p>
              )}

              {reasonFor?.id !== a.id && (canConfirm || canReject || canCancel) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {canConfirm && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act(a.id, "confirm")}
                      className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-60"
                    >
                      {busy ? "Working..." : "Confirm"}
                    </button>
                  )}
                  {canReject && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setReasonFor({ id: a.id, action: "reject" });
                        setReason("");
                        setActionError("");
                      }}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                    >
                      Reject
                    </button>
                  )}
                  {canCancel && a.status === "CONFIRMED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setReasonFor({ id: a.id, action: "cancel" });
                        setReason("");
                        setActionError("");
                      }}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}

              {reasonFor?.id === a.id && (
                <div className="mt-3 rounded-md bg-slate-50 p-3">
                  <label htmlFor={`why-${a.id}`} className="block text-sm font-medium text-slate-700">
                    Reason for {reasonFor.action === "reject" ? "rejecting" : "cancelling"} (the patient will see this)
                  </label>
                  <textarea
                    id={`why-${a.id}`}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    maxLength={300}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act(a.id, reasonFor.action, reason)}
                      className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {busy ? "Working..." : reasonFor.action === "reject" ? "Reject request" : "Cancel appointment"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setReasonFor(null)}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
