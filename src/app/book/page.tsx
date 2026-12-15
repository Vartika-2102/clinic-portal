"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Clinician = { id: string; name: string; specialization: string };
type Service = { id: string; name: string; durationMinutes: number; clinicians: Clinician[] };
type Slot = { start: string; end: string; label: string };

const selectClass =
  "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200";

function todayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

export default function BookPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [servicesError, setServicesError] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [clinicianId, setClinicianId] = useState("");
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");

  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState("");

  useEffect(() => {
    setToday(todayString());
    (async () => {
      try {
        const res = await fetch("/api/services");
        if (!res.ok) throw new Error("failed");
        const data = await res.json();
        setServices(data.services);
      } catch {
        setServicesError("Could not load services. Please refresh the page.");
      }
    })();
  }, []);

  useEffect(() => {
    if (!serviceId || !clinicianId || !date) {
      setSlots([]);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    setSlotsError("");
    (async () => {
      try {
        const params = new URLSearchParams({ serviceId, clinicianId, date });
        const res = await fetch(`/api/slots?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "failed");
        if (!cancelled) setSlots(data.slots);
      } catch (e) {
        if (!cancelled) {
          setSlots([]);
          setSlotsError(e instanceof Error ? e.message : "Could not load times");
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [serviceId, clinicianId, date]);

  const service = services.find((s) => s.id === serviceId);
  const showResult = serviceId && clinicianId && date;

  return (
    <main className="mx-auto max-w-xl p-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900">Book an appointment</h1>
        <Link href="/dashboard" className="text-sm font-medium text-blue-600 hover:underline">
          Back to dashboard
        </Link>
      </header>

      {servicesError && <p className="mt-4 text-red-600">{servicesError}</p>}

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="service" className="block text-sm font-medium text-slate-700">
            Service
          </label>
          <select
            id="service"
            value={serviceId}
            onChange={(e) => {
              setServiceId(e.target.value);
              setClinicianId("");
            }}
            className={selectClass}
          >
            <option value="">Choose a service</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.durationMinutes} min)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="doctor" className="block text-sm font-medium text-slate-700">
            Doctor
          </label>
          <select
            id="doctor"
            value={clinicianId}
            onChange={(e) => setClinicianId(e.target.value)}
            disabled={!service}
            className={selectClass}
          >
            <option value="">{service ? "Choose a doctor" : "Choose a service first"}</option>
            {service?.clinicians.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.specialization})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="date" className="block text-sm font-medium text-slate-700">
            Date
          </label>
          <input
            id="date"
            type="date"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={selectClass}
          />
        </div>
      </div>

      <section className="mt-8" aria-live="polite">
        <h2 className="text-sm font-medium text-slate-700">Available times</h2>

        {!showResult && (
          <p className="mt-2 text-sm text-slate-500">Choose a service, doctor and date to see free times.</p>
        )}
        {showResult && loadingSlots && <p className="mt-2 text-sm text-slate-600">Loading times...</p>}
        {showResult && !loadingSlots && slotsError && (
          <p className="mt-2 text-sm text-red-600">{slotsError}</p>
        )}
        {showResult && !loadingSlots && !slotsError && slots.length === 0 && (
          <p className="mt-2 text-sm text-slate-600">
            No free times on this date. Try another day (the clinic is closed on weekends).
          </p>
        )}

        <ul className="mt-3 flex flex-wrap gap-2">
          {slots.map((slot) => (
            <li key={slot.start} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800">
              {slot.label}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
