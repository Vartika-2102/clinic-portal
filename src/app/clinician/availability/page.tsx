
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Rule = {
  id: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
};

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function toTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function displayTime(minutes: number) {
  return toTime(minutes);
}

export default function ClinicianAvailabilityPage() {
  const router = useRouter();

  const [rules, setRules] = useState<Rule[]>([]);
  const [weekday, setWeekday] = useState("1");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/clinician/availability");

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (res.status === 403) {
        setError("You do not have access to this page.");
        setRules([]);
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not load availability.");
      }

      setRules(data.availability || []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load availability.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  function resetForm() {
    setEditingId(null);
    setWeekday("1");
    setStartTime("09:00");
    setEndTime("17:00");
  }

  function editRule(rule: Rule) {
    setEditingId(rule.id);
    setWeekday(String(rule.weekday));
    setStartTime(toTime(rule.startMinute));
    setEndTime(toTime(rule.endMinute));
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveRule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    const startMinute = toMinutes(startTime);
    const endMinute = toMinutes(endTime);

    if (endMinute <= startMinute) {
      setError("End time must be later than start time.");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch("/api/clinician/availability", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          weekday: Number(weekday),
          startMinute,
          endMinute,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not save availability.");
        return;
      }

      setNotice(editingId ? "Availability updated successfully." : "Availability added successfully.");
      resetForm();
      await loadRules();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRule(id: string) {
    if (!window.confirm("Are you sure you want to delete this availability?")) {
      return;
    }

    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/clinician/availability", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not delete availability.");
        return;
      }

      if (editingId === id) resetForm();

      setNotice("Availability deleted successfully.");
      await loadRules();
    } catch {
      setError("Could not reach the server. Please try again.");
    }
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            My Availability
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your weekly working hours.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          Dashboard
        </Link>
      </header>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">
          {editingId ? "Edit working hours" : "Add working hours"}
        </h2>

        <form onSubmit={saveRule} className="mt-4 space-y-4">
          <div>
            <label htmlFor="weekday" className="block text-sm font-medium text-slate-700">
              Working day
            </label>
            <select
              id="weekday"
              value={weekday}
              onChange={(e) => setWeekday(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {DAYS.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="startTime" className="block text-sm font-medium text-slate-700">
                Start time
              </label>
              <input
                id="startTime"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="endTime" className="block text-sm font-medium text-slate-700">
                End time
              </label>
              <input
                id="endTime"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : editingId ? "Update availability" : "Add availability"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100"
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold text-slate-900">
          My weekly schedule
        </h2>

        <div className="mt-3" aria-live="polite">
          {notice && (
            <p className="mb-3 rounded-md bg-green-50 p-3 text-sm text-green-800">
              {notice}
            </p>
          )}

          {error && (
            <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {loading && (
            <p className="text-sm text-slate-600">Loading availability...</p>
          )}

          {!loading && !error && rules.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 p-5 text-sm text-slate-600">
              No working hours added yet. Add your availability above.
            </p>
          )}
        </div>

        <ul className="mt-3 space-y-3">
          {rules
            .slice()
            .sort((a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute)
            .map((rule) => (
              <li
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {DAYS[rule.weekday] ?? "Unknown day"}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {displayTime(rule.startMinute)} – {displayTime(rule.endMinute)}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => editRule(rule)}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteRule(rule.id)}
                    className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
        </ul>
      </section>
    </main>
  );
}
