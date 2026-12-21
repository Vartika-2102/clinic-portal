
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

const ROLE_TEXT: Record<string, string> = {
  PATIENT: "Patient",
  RECEPTIONIST: "Receptionist",
  CLINICIAN: "Clinician",
  ADMIN: "Administrator",
};

function NavCard({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-blue-400 hover:shadow-md"
    >
      <h3 className="font-semibold text-slate-900 group-hover:text-blue-600">
        {title}
      </h3>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      <p className="mt-4 text-sm font-medium text-blue-600">
        Open section →
      </p>
    </Link>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/auth/me");

        if (res.status === 401) {
          router.replace("/login");
          return;
        }

        if (!res.ok) {
          throw new Error("Could not load account details.");
        }

        const data = await res.json();

        if (!cancelled) setUser(data.user);
      } catch {
        if (!cancelled) {
          setError("Unable to load dashboard. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Loading dashboard...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-red-600">{error}</p>
      </main>
    );
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {user.role === "ADMIN"
                ? "Clinic Administration"
                : `Welcome, ${user.name}`}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {user.email} · {ROLE_TEXT[user.role] ?? user.role}
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Log out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-8">
        {user.role === "ADMIN" && (
          <>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">
                Admin Dashboard
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Manage clinic operations from one place.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <NavCard
                href="/staff/appointments"
                title="All Appointments"
                description="View and manage clinic appointments."
              />
              <NavCard
                href="/services"
                title="Services & Doctors"
                description="View available clinic services and clinicians."
              />
              <NavCard
                href="/admin/users"
                title="User Management"
                description="Manage clinic accounts and user roles."
              />
              <NavCard
                href="/admin/clinicians"
                title="Clinician Management"
                description="Manage clinician profiles and availability."
              />
              <NavCard
                href="/admin/services"
                title="Service Management"
                description="Manage clinic services."
              />
              <NavCard
                href="/admin/audit-logs"
                title="Audit Logs"
                description="Review important clinic activities."
              />
              <NavCard
                href="/admin/reports"
                title="Operational Reports"
                description="View appointment statistics and clinic performance."
              />
              <NavCard
                href="/staff/enquiries"
                title="Patient Enquiries"
                description="Review, assign and respond to patient enquiries."
              />
            </div>
          </>
        )}

        {user.role === "RECEPTIONIST" && (
          <>
            <h2 className="text-xl font-bold text-slate-900">
              Reception Dashboard
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <NavCard
                href="/staff/appointments"
                title="Manage Appointments"
                description="Confirm, reject and cancel appointment requests."
              />
              <NavCard
                href="/services"
                title="Services & Doctors"
                description="View available services and clinicians."
              />
              <NavCard
                href="/staff/enquiries"
                title="Patient Enquiries"
                description="Manage patient enquiries and respond to messages."
              />
            </div>
          </>
        )}

        {user.role === "PATIENT" && (
          <>
            <h2 className="text-xl font-bold text-slate-900">
              Patient Dashboard
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <NavCard
                href="/book"
                title="Book Appointment"
                description="Find a clinician and book a visit."
              />
              <NavCard
                href="/appointments"
                title="My Appointments"
                description="View your appointment history."
              />
              <NavCard
                href="/services"
                title="Services & Doctors"
                description="Explore clinic services."
              />
              <NavCard
                href="/enquiries"
                title="My Enquiries"
                description="Submit enquiries and communicate with clinic staff."
              />
              <NavCard
                href="/documents"
                title="My Medical Documents"
                description="Upload, view and download your medical documents securely."
              />
            </div>
          </>
        )}

        {user.role === "CLINICIAN" && (
          <>
            <h2 className="text-xl font-bold text-slate-900">
              Clinician Dashboard
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <NavCard
                href="/clinician/appointments"
                title="My Appointments"
                description="View patients and manage appointments."
              />
              <NavCard
                href="/clinician/availability"
                title="My Availability"
                description="Set and manage your weekly working days and hours."
              />
              <NavCard
                href="/services"
                title="Services & Doctors"
                description="View clinic services."
              />
              <NavCard
                href="/documents"
                title="Patient Documents"
                description="Access and upload documents for your authorised appointments."
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
