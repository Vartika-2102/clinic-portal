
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

type Notification = {
  id: string;
  type: string;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

const ROLE_TEXT: Record<string, string> = {
  PATIENT: "Patient",
  RECEPTIONIST: "Receptionist",
  CLINICIAN: "Clinician",
  ADMIN: "Administrator",
};

const ROLE_CONFIG: Record<
  string,
  { heading: string; description: string; icon: string }
> = {
  ADMIN: {
    heading: "Clinic Administration",
    description: "Manage your clinic operations from one central workspace.",
    icon: "✦",
  },
  RECEPTIONIST: {
    heading: "Reception Dashboard",
    description: "Coordinate appointments and keep patient communication organised.",
    icon: "▤",
  },
  PATIENT: {
    heading: "Your Health Dashboard",
    description: "Stay connected with your healthcare journey.",
    icon: "♡",
  },
  CLINICIAN: {
    heading: "Clinician Dashboard",
    description: "Manage your appointments, availability and patient care.",
    icon: "✚",
  },
};

function NavCard({
  href,
  title,
  description,
  icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/60"
    >
      <div className="flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-xl font-semibold text-teal-700 transition group-hover:bg-teal-600 group-hover:text-white">
          {icon}
        </div>

        <span className="text-lg text-slate-300 transition group-hover:translate-x-1 group-hover:text-teal-600">
          →
        </span>
      </div>

      <h3 className="mt-5 text-base font-bold text-[#102b46] transition group-hover:text-teal-700">
        {title}
      </h3>

      <p className="mt-2 flex-1 text-sm leading-6 text-slate-500">
        {description}
      </p>

      <div className="mt-5 border-t border-slate-100 pt-4 text-xs font-bold uppercase tracking-wider text-teal-700">
        Open section →
      </div>
    </Link>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#102b46]">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function loadNotifications() {
    try {
      setRefreshing(true);

      const res = await fetch("/api/notifications");

      if (!res.ok) {
        throw new Error("Could not load notifications.");
      }

      const data = await res.json();

      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
      setNotificationError("");
    } catch {
      setNotificationError("Unable to load notifications. Please try again.");
    } finally {
      setRefreshing(false);
    }
  }

  async function markAsRead(notificationId: string) {
    try {
      setMarkingId(notificationId);
      setNotificationError("");

      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ notificationId }),
      });

      if (!res.ok) {
        throw new Error("Could not update notification.");
      }

      await loadNotifications();
    } catch {
      setNotificationError("Unable to mark notification as read.");
    } finally {
      setMarkingId(null);
    }
  }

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

        if (!cancelled) {
          setUser(data.user);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load dashboard. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    if (user?.role === "PATIENT") {
      loadNotifications();
    }
  }, [user]);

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
      <main className="flex min-h-screen items-center justify-center bg-[#f5f8fc]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
          <p className="mt-4 text-sm font-medium text-slate-500">
            Preparing your dashboard...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f8fc] p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600">
            !
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#102b46]">
            Dashboard unavailable
          </h2>
          <p className="mt-2 text-sm text-red-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-[#102b46] px-5 py-3 text-sm font-semibold text-white hover:bg-[#183d5e]"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!user) return null;

  const config = ROLE_CONFIG[user.role] ?? ROLE_CONFIG.PATIENT;

  return (
    <main className="min-h-screen bg-[#f5f8fc]">

      {/* TOP NAVIGATION */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">

          <Link href="/" className="flex shrink-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102b46] text-xl font-bold text-teal-300">
              +
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-[#102b46]">
                ClinicPortal
              </p>
              <p className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 sm:block">
                Healthcare workspace
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user.name}
              </p>
              <p className="text-xs text-slate-500">
                {ROLE_TEXT[user.role] ?? user.role}
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-teal-800">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <button
              onClick={handleLogout}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:px-4 sm:text-sm"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">

        {/* WELCOME BANNER */}
        <section className="relative mb-9 overflow-hidden rounded-3xl bg-[#102b46] px-6 py-8 text-white shadow-xl shadow-blue-950/10 sm:px-10 sm:py-10">

          <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.04]" />
          <div className="absolute -bottom-36 right-36 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-teal-200">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
                {ROLE_TEXT[user.role] ?? user.role} workspace
              </div>

              <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                Welcome, {user.name}
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100/75 sm:text-base">
                {config.description}
              </p>

              <p className="mt-4 text-xs text-blue-100/50">
                {user.email}
              </p>
            </div>

            <div className="flex h-24 w-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/10 bg-white/[0.08] text-5xl text-teal-300 sm:self-center">
              {config.icon}
            </div>
          </div>
        </section>

        {/* PATIENT SECTION */}
        {user.role === "PATIENT" && (
          <>
            <div className="mb-8 grid gap-4 sm:grid-cols-2">

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    Unread notifications
                  </p>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-lg text-teal-700">
                    ♧
                  </span>
                </div>
                <p className="mt-3 text-3xl font-bold text-[#102b46]">
                  {unreadCount}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Updates waiting for your attention
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    Your account
                  </p>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-lg text-blue-700">
                    ✓
                  </span>
                </div>
                <p className="mt-3 text-xl font-bold text-[#102b46]">
                  Patient
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Personal healthcare workspace
                </p>
              </div>

            </div>

            {/* NOTIFICATIONS */}
            <section className="mb-10 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">

              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
                    STAY UPDATED
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-[#102b46]">
                    Notifications
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your latest appointment and clinic updates.
                  </p>
                </div>

                <button
                  onClick={loadNotifications}
                  disabled={refreshing}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50"
                >
                  {refreshing ? "Refreshing..." : "↻ Refresh"}
                </button>
              </div>

              {notificationError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {notificationError}
                </div>
              )}

              {notifications.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl text-slate-400 shadow-sm">
                    ♧
                  </div>
                  <h3 className="mt-4 font-semibold text-[#102b46]">
                    You're all caught up!
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Your clinic notifications will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.slice(0, 10).map((notification) => (
                    <div
                      key={notification.id}
                      className={`rounded-2xl border p-4 transition sm:p-5 ${
                        notification.readAt
                          ? "border-slate-100 bg-white"
                          : "border-teal-100 bg-teal-50/50"
                      }`}
                    >
                      <div className="flex items-start gap-3">

                        <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${
                          notification.readAt
                            ? "bg-slate-100 text-slate-500"
                            : "bg-teal-100 text-teal-700"
                        }`}>
                          {notification.readAt ? "✓" : "●"}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold leading-6 text-[#102b46]">
                              {notification.message}
                            </p>
                            {!notification.readAt && (
                              <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-800">
                                New
                              </span>
                            )}
                          </div>

                          <p className="mt-2 text-xs text-slate-400">
                            {new Date(notification.createdAt).toLocaleString()}
                          </p>

                          {notification.link && (
                            <Link
                              href={notification.link}
                              className="mt-3 inline-block text-xs font-bold text-teal-700 hover:text-teal-900"
                            >
                              View details →
                            </Link>
                          )}
                        </div>

                        {!notification.readAt ? (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            disabled={markingId === notification.id}
                            className="shrink-0 rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-50 disabled:opacity-50"
                          >
                            {markingId === notification.id
                              ? "Updating..."
                              : "Mark as read"}
                          </button>
                        ) : (
                          <span className="shrink-0 text-xs font-semibold text-slate-400">
                            Read
                          </span>
                        )}

                      </div>
                    </div>
                  ))}
                </div>
              )}

            </section>

            <SectionHeading
              eyebrow="YOUR HEALTH SPACE"
              title="Everything you need, in one place."
              description="Quick access to your healthcare services and personal records."
            />

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <NavCard
                href="/book"
                title="Book Appointment"
                description="Find a clinician and request a convenient appointment."
                icon="＋"
              />
              <NavCard
                href="/appointments"
                title="My Appointments"
                description="View your appointment history and upcoming visits."
                icon="▦"
              />
              <NavCard
                href="/services"
                title="Services & Doctors"
                description="Explore available clinic services and clinicians."
                icon="✚"
              />
              <NavCard
                href="/enquiries"
                title="My Enquiries"
                description="Submit enquiries and communicate with clinic staff."
                icon="✉"
              />
              <NavCard
                href="/documents"
                title="My Medical Documents"
                description="Access your medical documents securely."
                icon="▤"
              />
            </div>
          </>
        )}

        {/* ADMIN SECTION */}
        {user.role === "ADMIN" && (
          <>
            <SectionHeading
              eyebrow="CLINIC OPERATIONS"
              title="Administration workspace"
              description="Manage users, clinicians, services and monitor clinic activity."
            />

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <NavCard href="/staff/appointments" title="All Appointments" description="View and manage clinic appointments." icon="▦" />
              <NavCard href="/services" title="Services & Doctors" description="View available clinic services and clinicians." icon="✚" />
              <NavCard href="/admin/users" title="User Management" description="Manage clinic accounts and user roles." icon="♙" />
              <NavCard href="/admin/clinicians" title="Clinician Management" description="Manage clinician profiles and availability." icon="✚" />
              <NavCard href="/admin/services" title="Service Management" description="Manage clinic services and assignments." icon="⚙" />
              <NavCard href="/admin/audit-logs" title="Audit Logs" description="Review important clinic activities." icon="▤" />
              <NavCard href="/admin/reports" title="Operational Reports" description="View appointment statistics and clinic performance." icon="▥" />
              <NavCard href="/staff/enquiries" title="Patient Enquiries" description="Review, assign and respond to patient enquiries." icon="✉" />
            </div>
          </>
        )}

        {/* RECEPTIONIST SECTION */}
        {user.role === "RECEPTIONIST" && (
          <>
            <SectionHeading
              eyebrow="FRONT DESK"
              title="Reception workspace"
              description="Handle daily clinic coordination and patient communication."
            />

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <NavCard href="/staff/appointments" title="Manage Appointments" description="Confirm, reject and cancel appointment requests." icon="▦" />
              <NavCard href="/services" title="Services & Doctors" description="View available clinic services and clinicians." icon="✚" />
              <NavCard href="/staff/enquiries" title="Patient Enquiries" description="Manage patient enquiries and respond to messages." icon="✉" />
            </div>
          </>
        )}

        {/* CLINICIAN SECTION */}
        {user.role === "CLINICIAN" && (
          <>
            <SectionHeading
              eyebrow="PATIENT CARE"
              title="Your clinical workspace"
              description="Keep track of your appointments, schedule and authorised patient documents."
            />

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <NavCard href="/clinician/appointments" title="My Appointments" description="View patients and manage your appointments." icon="▦" />
              <NavCard href="/clinician/availability" title="My Availability" description="Set and manage your weekly working days and hours." icon="◷" />
              <NavCard href="/services" title="Services & Doctors" description="View clinic services." icon="✚" />
              <NavCard href="/documents" title="Patient Documents" description="Access documents for your authorised appointments." icon="▤" />
            </div>
          </>
        )}

        {/* FOOTER */}
        <footer className="mt-14 border-t border-slate-200 pt-6">
          <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
            <p className="text-sm font-bold text-[#102b46]">
              + ClinicPortal
            </p>
            <p className="text-xs text-slate-400">
              © 2026 ClinicPortal. All rights reserved.
            </p>
            <p className="text-xs text-slate-400">
              Healthcare, connected.
            </p>
          </div>
        </footer>

      </div>
    </main>
  );
}
