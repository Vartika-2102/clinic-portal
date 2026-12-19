"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Item = {
  id: string;
  startTime: string;
  status: string;
  serviceName: string;
  patientName: string;
  hasSummary: boolean;
};

const TABS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "all", label: "All" },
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

export default function ClinicianAppointmentsPage() {
  const router = useRouter();
  const [view, setView] = useState("upcoming");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clinician/appointments?view=${view}`);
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

  async function closeVisit(id: string, action: "complete" | "no_show") {
    setBusyId(id);
    setActionError("");
    setNotice("");
    try {
      const res = await fetch(`/api/clinician/appointments/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Something went wrong. Please try again.");
        if (res.status === 409) load();
        return;
      }
      setNotice(action === "complete" ? "Visit marked as completed." : "Visit marked as missed.");
      await load();
    } catch {
      setActionError("Could not reach the server. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function openEditor(id: string) {
    setEditingId(id);
    setNotes("");
    setActionError("");
    setNotice("");
    setLoadingNotes(true);
    try {
      const res = await fetch(`/api/clinician/appointments/${id}/summary`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      setNotes(data.notes);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not open the summary");
      setEditingId(null);
    } finally {
      setLoadingNotes(false);
    }
  }

  async function saveNotes(id: string) {
    setSaving(true);
    setActionError("");
    try {
      const res = await fetch(`/api/clinician/appointments/${id}/summary`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Could not save the summary");
        return;
      }
      setNotice("Visit summary saved.");
      setEditingId(null);
      await load();
    } catch {
      setActionError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const [now, setNow] = useState(0);

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900">My patients&apos; appointments</h1>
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
              setEditingId(null);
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
          const started = new Date(a.startTime).getTime() <= now;
          const busy = busyId === a.id;
          return (
            <li key={a.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-900">{a.patientName}</p>
                  <p className="text-sm text-slate-700">{a.serviceName}</p>
                  <p className="text-sm text-slate-600">{formatTime(a.startTime)}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[a.status] ?? "bg-slate-100 text-slate-700"}`}
                >
                  {STATUS_LABEL[a.status] ?? a.status}
                </span>
              </div>

              {a.status === "CONFIRMED" && started && (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => closeVisit(a.id, "complete")}
                    className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {busy ? "Working..." : "Mark completed"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => closeVisit(a.id, "no_show")}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                  >
                    Patient did not come
                  </button>
                </div>
              )}

              {a.status === "COMPLETED" && editingId !== a.id && (
                <button
                  type="button"
                  onClick={() => openEditor(a.id)}
                  className="mt-3 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                >
                  {a.hasSummary ? "View / edit visit summary" : "Write visit summary"}
                </button>
              )}

              {editingId === a.id && (
                <div className="mt-3 rounded-md bg-slate-50 p-3">
                  <label htmlFor={`notes-${a.id}`} className="block text-sm font-medium text-slate-700">
                    Visit summary (the patient can read this)
                  </label>
                  {loadingNotes ? (
                    <p className="mt-1 text-sm text-slate-600">Loading...</p>
                  ) : (
                    <textarea
                      id={`notes-${a.id}`}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={5}
                      maxLength={5000}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200"
                    />
                  )}
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={saving || loadingNotes}
                      onClick={() => saveNotes(a.id)}
                      className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {saving ? "Saving..." : "Save summary"}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setEditingId(null)}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
                    >
                      Close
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
