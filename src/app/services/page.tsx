"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Clinician = { id: string; name: string; specialization: string; bio: string | null };
type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  clinicians: Clinician[];
};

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
        if (!cancelled) setServices(data.services);
      } catch {
        if (!cancelled) setError("Could not load services. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900">Services &amp; doctors</h1>
        <Link href="/dashboard" className="text-sm font-medium text-blue-600 hover:underline">
          Back to dashboard
        </Link>
      </header>

      <div className="mt-6" aria-live="polite">
        {loading && <p className="text-slate-600">Loading services...</p>}
        {!loading && error && <p className="text-red-600">{error}</p>}
        {!loading && !error && services.length === 0 && (
          <p className="text-slate-600">No services are available right now.</p>
        )}
      </div>

      <ul className="mt-2 space-y-4">
        {services.map((service) => (
          <li key={service.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold text-slate-900">{service.name}</h2>
              <span className="text-sm text-slate-500">{service.durationMinutes} min</span>
            </div>
            {service.description && (
              <p className="mt-1 text-sm text-slate-600">{service.description}</p>
            )}

            <h3 className="mt-4 text-sm font-medium text-slate-700">Available doctors</h3>
            {service.clinicians.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">No doctor is assigned yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {service.clinicians.map((c) => (
                  <li key={c.id} className="rounded-md bg-slate-50 p-3">
                    <p className="font-medium text-slate-900">{c.name}</p>
                    <p className="text-sm text-slate-600">{c.specialization}</p>
                    {c.bio && <p className="mt-1 text-xs text-slate-500">{c.bio}</p>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
