
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Clinician = {
  id: string;
  name: string;
  specialization: string;
  bio: string | null;
};

type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  clinicians: Clinician[];
};

const serviceIcons = ["✚", "♡", "✧", "▣", "⌁", "✚"];

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/services");
        if (!res.ok) throw new Error("Request failed");

        const data = await res.json();

        if (!cancelled) {
          setServices(Array.isArray(data.services) ? data.services : []);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load services. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-2xl font-bold text-red-600 shadow-sm ring-1 ring-slate-200">
              +
            </span>
            <span>
              <span className="block text-lg font-extrabold tracking-tight text-slate-900">
                ClinicPortal
              </span>
              <span className="block text-xs text-slate-500">
                Care made simpler
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Dashboard
            </Link>
            <Link
              href="/book"
              className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              Book appointment
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#102B46]">
        <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 md:grid-cols-2 md:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-teal-200">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              Healthcare services
            </span>

            <h1 className="mt-6 max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              Healthcare services designed around you.
            </h1>

            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
              Explore available treatments, discover our clinicians and find
              the right care for your health needs — all in one place.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/book"
                className="rounded-xl bg-teal-400 px-6 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-teal-300"
              >
                Book an appointment →
              </Link>
              <Link
                href="/dashboard"
                className="rounded-xl border border-white/20 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Go to dashboard
              </Link>
            </div>
          </div>

          <div className="hidden md:flex md:justify-end">
            <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/10 p-6 shadow-2xl backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-300">
                    Your healthcare
                  </p>
                  <p className="mt-1 text-xl font-bold text-white">
                    All in one place
                  </p>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-red-600">
                  +
                </span>
              </div>

              <div className="mt-7 space-y-3">
                {[
                  ["✚", "General healthcare", "Care for everyday needs"],
                  ["♡", "Specialist doctors", "Find the right clinician"],
                  ["▣", "Easy appointments", "Manage your visits"],
                ].map(([icon, title, description]) => (
                  <div
                    key={title}
                    className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-4"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-300/15 text-xl text-teal-200">
                      {icon}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{title}</p>
                      <p className="mt-1 text-xs text-slate-300">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl bg-teal-400 p-4">
                <p className="text-sm font-bold text-slate-950">
                  Your health matters.
                </p>
                <p className="mt-1 text-xs text-slate-800">
                  Discover care that puts patients first.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
              Explore our care
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Our healthcare services
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Find the services available at our clinic and explore the
              clinicians assigned to each one.
            </p>
          </div>

          {!loading && !error && (
            <span className="w-fit rounded-full bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800">
              {services.length} {services.length === 1 ? "service" : "services"} available
            </span>
          )}
        </div>

        <div className="mt-10" aria-live="polite">
          {loading && (
            <div className="grid gap-6 md:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-3xl border border-slate-200 bg-white p-7"
                >
                  <div className="h-12 w-12 rounded-2xl bg-slate-200" />
                  <div className="mt-5 h-5 w-2/3 rounded bg-slate-200" />
                  <div className="mt-3 h-3 w-full rounded bg-slate-100" />
                  <div className="mt-2 h-3 w-4/5 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
              <p className="text-lg font-bold text-red-800">
                Unable to load services
              </p>
              <p className="mt-2 text-sm text-red-700">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-5 rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && services.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-3xl text-teal-700">
                ✚
              </span>
              <h3 className="mt-5 text-xl font-bold text-slate-900">
                No services available yet
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Please check back later for available healthcare services.
              </p>
            </div>
          )}

          {!loading && !error && services.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2">
              {services.map((service, index) => (
                <article
                  key={service.id}
                  className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl sm:p-8"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl font-bold text-teal-700 transition group-hover:bg-teal-100">
                      {serviceIcons[index % serviceIcons.length]}
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                      {service.durationMinutes} min
                    </span>
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-slate-900">
                    {service.name}
                  </h3>

                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                    {service.description || "Contact our clinic to learn more about this service."}
                  </p>

                  <div className="my-6 border-t border-slate-100" />

                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-800">
                      Available clinicians
                    </h4>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
                      {service.clinicians.length} assigned
                    </span>
                  </div>

                  {service.clinicians.length === 0 ? (
                    <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                      No clinician is assigned to this service yet.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {service.clinicians.map((clinician) => (
                        <div
                          key={clinician.id}
                          className="flex gap-3 rounded-2xl bg-slate-50 p-4"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#102B46] text-sm font-bold text-white">
                            {clinician.name.charAt(0).toUpperCase()}
                          </span>

                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {clinician.name}
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-teal-700">
                              {clinician.specialization}
                            </p>
                            {clinician.bio && (
                              <p className="mt-2 text-xs leading-5 text-slate-500">
                                {clinician.bio}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <Link
                    href="/book"
                    className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-[#102B46] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800"
                  >
                    Book this service <span>→</span>
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-teal-50 p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
              Take the next step
            </p>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
              Ready to book your visit?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Start your healthcare journey with ClinicPortal.
            </p>
          </div>
          <Link
            href="/book"
            className="shrink-0 rounded-xl bg-teal-700 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800"
          >
            Book an appointment →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-7 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-8">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="text-xl text-red-600">+</span>
            ClinicPortal
          </Link>
          <p>© 2026 ClinicPortal. All rights reserved.</p>
          <Link href="/dashboard" className="font-semibold text-teal-700 hover:text-teal-900">
            Back to dashboard →
          </Link>
        </div>
      </footer>
    </main>
  );
}
