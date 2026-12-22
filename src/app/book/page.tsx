
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Clinician = {
  id: string;
  name: string;
  specialization: string;
};

type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  clinicians: Clinician[];
};

type Slot = {
  start: string;
  end: string;
  label: string;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-slate-100";

function todayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function StepHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex items-start gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-extrabold text-teal-800">
        {number}
      </span>
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

export default function BookPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [servicesError, setServicesError] = useState("");
  const [loadingServices, setLoadingServices] = useState(true);

  const [serviceId, setServiceId] = useState("");
  const [clinicianId, setClinicianId] = useState("");
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");

  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [selected, setSelected] = useState<Slot | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState("");
  const [bookedMsg, setBookedMsg] = useState("");

  useEffect(() => {
    setToday(todayString());

    (async () => {
      try {
        const res = await fetch("/api/services");
        if (!res.ok) throw new Error("failed");

        const data = await res.json();
        setServices(Array.isArray(data.services) ? data.services : []);
      } catch {
        setServicesError("Could not load services. Please refresh the page.");
      } finally {
        setLoadingServices(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!serviceId || !clinicianId || !date) {
      setSlots([]);
      setLoadingSlots(false);
      setSlotsError("");
      return;
    }

    let cancelled = false;

    setLoadingSlots(true);
    setSlotsError("");
    setSlots([]);
    setSelected(null);

    (async () => {
      try {
        const params = new URLSearchParams({
          serviceId,
          clinicianId,
          date,
        });

        const res = await fetch(`/api/slots?${params.toString()}`);
        const data = await res.json();

        if (!res.ok) throw new Error(data.error ?? "Could not load times");

        if (!cancelled) {
          setSlots(Array.isArray(data.slots) ? data.slots : []);
        }
      } catch (e) {
        if (!cancelled) {
          setSlots([]);
          setSlotsError(
            e instanceof Error ? e.message : "Could not load times"
          );
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [serviceId, clinicianId, date, refreshKey]);

  function resetChoice() {
    setSelected(null);
    setBookError("");
    setBookedMsg("");
  }

  async function confirmBooking() {
    if (!selected || booking) return;

    setBooking(true);
    setBookError("");

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId,
          clinicianId,
          start: selected.start,
        }),
      });

      const data = await res.json();

      if (res.status === 401) {
        setBookError("Please log in as a patient to book an appointment.");
        return;
      }

      if (res.status === 403) {
        setBookError("Only patient accounts can book appointments here.");
        return;
      }

      if (!res.ok) {
        setBookError(data.error ?? "Something went wrong. Please try again.");

        if (res.status === 409) {
          setSelected(null);
          setRefreshKey((k) => k + 1);
        }

        return;
      }

      setBookedMsg(
        `Request sent for ${selected.label} on ${date}. The clinic will confirm it soon.`
      );

      setSelected(null);
      setRefreshKey((k) => k + 1);
    } catch {
      setBookError("Could not reach the server. Please try again.");
    } finally {
      setBooking(false);
    }
  }

  const service = services.find((s) => s.id === serviceId);
  const doctor = service?.clinicians.find((c) => c.id === clinicianId);
  const showResult = Boolean(serviceId && clinicianId && date);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-2xl font-bold text-red-600 shadow-sm ring-1 ring-slate-200">
              +
            </span>
            <span>
              <span className="block text-lg font-extrabold tracking-tight">
                ClinicPortal
              </span>
              <span className="block text-xs text-slate-500">
                Care made simpler
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/services"
              className="hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:block"
            >
              Our services
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#102B46]">
        <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-teal-200">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              Appointment booking
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              Your health deserves the right care.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
              Choose a healthcare service, select your preferred clinician and
              find an available time that works for you.
            </p>

            <div className="mt-7 flex flex-wrap gap-5 text-sm font-medium text-slate-200">
              <span className="flex items-center gap-2">
                <span className="text-teal-300">✓</span> Easy booking
              </span>
              <span className="flex items-center gap-2">
                <span className="text-teal-300">✓</span> Live slot availability
              </span>
              <span className="flex items-center gap-2">
                <span className="text-teal-300">✓</span> Booking confirmation
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Booking content */}
      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_340px] lg:py-16">
        <div>
          <div className="mb-8">
            <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
              Let's get started
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Book your appointment
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Complete the steps below to request your clinic visit.
            </p>
          </div>

          {servicesError && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {servicesError}
            </div>
          )}

          {/* Step 1 */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <StepHeading
              number="01"
              title="Choose a service"
              description="Select the type of healthcare you need."
            />

            <label
              htmlFor="service"
              className="block text-sm font-semibold text-slate-700"
            >
              Healthcare service
            </label>

            <select
              id="service"
              value={serviceId}
              disabled={loadingServices || services.length === 0}
              onChange={(e) => {
                setServiceId(e.target.value);
                setClinicianId("");
                resetChoice();
              }}
              className={inputClass}
            >
              <option value="">
                {loadingServices
                  ? "Loading services..."
                  : "Choose a service"}
              </option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.durationMinutes} minutes
                </option>
              ))}
            </select>

            {service && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-teal-50 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl text-teal-700">
                  ✚
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {service.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Appointment duration: {service.durationMinutes} minutes
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Step 2 */}
          <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <StepHeading
              number="02"
              title="Select your clinician"
              description="Choose a clinician available for your selected service."
            />

            <label
              htmlFor="doctor"
              className="block text-sm font-semibold text-slate-700"
            >
              Available clinician
            </label>

            <select
              id="doctor"
              value={clinicianId}
              disabled={!service || service.clinicians.length === 0}
              onChange={(e) => {
                setClinicianId(e.target.value);
                resetChoice();
              }}
              className={inputClass}
            >
              <option value="">
                {!service
                  ? "Choose a service first"
                  : service.clinicians.length === 0
                    ? "No clinician assigned"
                    : "Choose a clinician"}
              </option>

              {service?.clinicians.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.specialization}
                </option>
              ))}
            </select>

            {doctor && (
              <div className="mt-4 flex items-center gap-4 rounded-2xl bg-slate-50 p-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#102B46] text-lg font-bold text-white">
                  {doctor.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="font-bold text-slate-900">{doctor.name}</p>
                  <p className="mt-1 text-sm text-teal-700">
                    {doctor.specialization}
                  </p>
                </div>
                <span className="ml-auto text-xl text-teal-700">✓</span>
              </div>
            )}
          </section>

          {/* Step 3 */}
          <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <StepHeading
              number="03"
              title="Choose your date"
              description="Select a convenient date for your visit."
            />

            <label
              htmlFor="date"
              className="block text-sm font-semibold text-slate-700"
            >
              Appointment date
            </label>

            <input
              id="date"
              type="date"
              min={today}
              value={date}
              disabled={!clinicianId}
              onChange={(e) => {
                setDate(e.target.value);
                resetChoice();
              }}
              className={inputClass}
            />

            {!clinicianId && (
              <p className="mt-2 text-xs text-slate-400">
                Select a service and clinician first.
              </p>
            )}
          </section>

          {/* Step 4 */}
          <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <StepHeading
              number="04"
              title="Choose an available time"
              description="Select one of the available appointment slots."
            />

            {!showResult && (
              <div className="rounded-2xl bg-slate-50 p-5 text-center">
                <span className="text-2xl">◷</span>
                <p className="mt-2 text-sm font-medium text-slate-600">
                  Available times will appear here.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Choose your service, clinician and date first.
                </p>
              </div>
            )}

            {showResult && loadingSlots && (
              <div className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-600">
                Loading available appointment times...
              </div>
            )}

            {showResult && !loadingSlots && slotsError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {slotsError}
              </div>
            )}

            {showResult &&
              !loadingSlots &&
              !slotsError &&
              slots.length === 0 && (
                <div className="rounded-2xl bg-amber-50 p-5">
                  <p className="text-sm font-bold text-amber-900">
                    No available times for this date.
                  </p>
                  <p className="mt-1 text-sm text-amber-800">
                    Try another date. The clinic is closed on weekends.
                  </p>
                </div>
              )}

            {showResult && !loadingSlots && !slotsError && slots.length > 0 && (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-700">
                    Available slots
                  </p>
                  <span className="text-xs text-slate-500">
                    {slots.length} times available
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {slots.map((slot) => {
                    const isSelected = selected?.start === slot.start;

                    return (
                      <button
                        key={slot.start}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelected(slot);
                          setBookError("");
                          setBookedMsg("");
                        }}
                        className={`rounded-xl border px-4 py-3 text-sm font-bold transition ${
                          isSelected
                            ? "border-teal-700 bg-teal-700 text-white shadow-md"
                            : "border-slate-200 bg-white text-slate-700 hover:border-teal-600 hover:bg-teal-50"
                        }`}
                      >
                        <span className="block text-base">◷</span>
                        <span className="mt-1 block">{slot.label}</span>
                        {isSelected && (
                          <span className="mt-1 block text-xs font-medium text-teal-100">
                            Selected ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          {/* Booking result */}
          <div aria-live="polite" className="mt-6 space-y-4">
            {bookError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {bookError}
              </div>
            )}

            {bookedMsg && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700">
                    ✓
                  </span>
                  <div>
                    <p className="font-bold text-emerald-900">
                      Appointment request submitted!
                    </p>
                    <p className="mt-1 text-sm leading-6 text-emerald-800">
                      {bookedMsg}
                    </p>
                    <Link
                      href="/appointments"
                      className="mt-3 inline-block text-sm font-bold text-emerald-800 underline underline-offset-4"
                    >
                      View my appointments →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Confirmation */}
          {selected && (
            <section className="mt-6 overflow-hidden rounded-3xl border border-teal-200 bg-white shadow-lg">
              <div className="bg-[#102B46] px-6 py-5">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
                  Final step
                </p>
                <h2 className="mt-2 text-xl font-extrabold text-white">
                  Confirm your appointment
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Please review your appointment details.
                </p>
              </div>

              <div className="space-y-4 p-6">
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">Service</span>
                  <span className="text-right font-bold text-slate-900">
                    {service?.name}
                  </span>
                </div>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">Clinician</span>
                  <span className="text-right font-bold text-slate-900">
                    {doctor?.name}
                  </span>
                </div>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">Date</span>
                  <span className="text-right font-bold text-slate-900">
                    {date}
                  </span>
                </div>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">Time</span>
                  <span className="text-right font-bold text-slate-900">
                    {selected.label}
                  </span>
                </div>

                <div className="flex justify-between gap-4 border-t border-slate-100 pt-4 text-sm">
                  <span className="text-slate-500">Duration</span>
                  <span className="font-bold text-slate-900">
                    {service?.durationMinutes} minutes
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={confirmBooking}
                    disabled={booking}
                    className="rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {booking ? "Submitting..." : "Confirm booking"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    disabled={booking}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </div>

                <p className="text-center text-xs leading-5 text-slate-500">
                  Your appointment will remain a request until the clinic
                  confirms it.
                </p>
              </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-3xl bg-[#102B46] p-6 text-white shadow-lg">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-red-600">
              +
            </span>

            <h2 className="mt-5 text-xl font-extrabold">
              Your care, organized.
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-300">
              Manage your healthcare visits and stay connected with your
              clinic through ClinicPortal.
            </p>

            <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
              <div className="flex items-center gap-3">
                <span className="text-xl text-teal-300">✓</span>
                <span className="text-sm text-slate-200">
                  Choose your preferred service
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xl text-teal-300">✓</span>
                <span className="text-sm text-slate-200">
                  View available appointment slots
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xl text-teal-300">✓</span>
                <span className="text-sm text-slate-200">
                  Track your appointment request
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">
              Need help?
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              If you have questions about available services or appointments,
              visit the patient enquiry section.
            </p>
            <Link
              href="/enquiries"
              className="mt-4 inline-flex text-sm font-bold text-teal-700 hover:text-teal-900"
            >
              Contact the clinic →
            </Link>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <p className="text-sm font-bold text-slate-900">
              Important information
            </p>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Submitting a booking creates an appointment request. The clinic
              team must confirm the request before your visit is finalized.
            </p>
          </div>
        </aside>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-7 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-8">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="text-xl text-red-600">+</span>
            ClinicPortal
          </Link>
          <p>© 2026 ClinicPortal. All rights reserved.</p>
          <Link
            href="/services"
            className="font-semibold text-teal-700 hover:text-teal-900"
          >
            Explore services →
          </Link>
        </div>
      </footer>
    </main>
  );
}
