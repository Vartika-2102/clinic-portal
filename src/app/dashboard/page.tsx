"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type User = { id: string; name: string; email: string; role: string };

const ROLE_TEXT: Record<string, string> = {
  PATIENT: "Patient",
  RECEPTIONIST: "Receptionist",
  CLINICIAN: "Clinician",
  ADMIN: "Administrator",
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        const data = await res.json();
        if (!cancelled) setUser(data.user);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-slate-600">Loading...</p>
      </main>
    );
  }

  if (!user) return null;

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Welcome, {user.name}</h1>
          <p className="text-sm text-slate-600">
            {user.email} · {ROLE_TEXT[user.role] ?? user.role}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
        >
          Log out
        </button>
      </header>

      {user.role === "PATIENT" ? (
        <nav className="mt-6 flex flex-wrap gap-3" aria-label="Main">
          <Link
            href="/book"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Book an appointment
          </Link>
          <Link
            href="/appointments"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            My appointments
          </Link>
          <Link
            href="/services"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            Services &amp; doctors
          </Link>
        </nav>
      ) : user.role === "RECEPTIONIST" || user.role === "ADMIN" ? (
        <nav className="mt-6 flex flex-wrap gap-3" aria-label="Main">
          <Link
            href="/staff/appointments"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Manage appointments
          </Link>
          <Link
            href="/services"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            Services &amp; doctors
          </Link>
        </nav>
      ) : user.role === "CLINICIAN" ? (
        <nav className="mt-6 flex flex-wrap gap-3" aria-label="Main">
          <Link
            href="/clinician/appointments"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            My patients&apos; appointments
          </Link>
          <Link
            href="/services"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            Services &amp; doctors
          </Link>
        </nav>
      ) : (
        <p className="mt-6 text-sm text-slate-500">
          Screens for the {ROLE_TEXT[user.role]?.toLowerCase()} role come next.
        </p>
      )}
    </main>
  );
}
