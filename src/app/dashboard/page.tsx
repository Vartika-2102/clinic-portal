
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

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);

  async function loadNotifications() {
    try {
      const res = await fetch("/api/notifications");

      if (!res.ok) {
        throw new Error("Could not load notifications.");
      }

      const data = await res.json();

      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
      setNotificationError("");
    } catch {
      setNotificationError("Unable to load notifications.");
    }
  }

  async function markAsRead(notificationId: string) {
    try {
      setMarkingId(notificationId);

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
              <NavCard href="/staff/appointments" title="All Appointments" description="View and manage clinic appointments." />
              <NavCard href="/services" title="Services & Doctors" description="View available clinic services and clinicians." />
              <NavCard href="/admin/users" title="User Management" description="Manage clinic accounts and user roles." />
              <NavCard href="/admin/clinicians" title="Clinician Management" description="Manage clinician profiles and availability." />
              <NavCard href="/admin/services" title="Service Management" description="Manage clinic services." />
              <NavCard href="/admin/audit-logs" title="Audit Logs" description="Review important clinic activities." />
              <NavCard href="/admin/reports" title="Operational Reports" description="View appointment statistics and clinic performance." />
              <NavCard href="/staff/enquiries" title="Patient Enquiries" description="Review, assign and respond to patient enquiries." />
            </div>
          </>
        )}

        {user.role === "RECEPTIONIST" && (
          <>
            <h2 className="text-xl font-bold text-slate-900">
              Reception Dashboard
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <NavCard href="/staff/appointments" title="Manage Appointments" description="Confirm, reject and cancel appointment requests." />
              <NavCard href="/services" title="Services & Doctors" description="View available clinic services and clinicians." />
              <NavCard href="/staff/enquiries" title="Patient Enquiries" description="Manage patient enquiries and respond to messages." />
            </div>
          </>
        )}

        {user.role === "PATIENT" && (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">
                Patient Dashboard
              </h2>

              <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
                {unreadCount} Unread Notifications
              </span>
            </div>

            <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Notifications
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Your latest appointment and clinic updates.
                  </p>
                </div>

                <button
                  onClick={loadNotifications}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Refresh
                </button>
              </div>

              {notificationError && (
                <p className="mb-3 text-sm text-red-600">
                  {notificationError}
                </p>
              )}

              {notifications.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                  No notifications yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {notifications.slice(0, 10).map((notification) => (
                    <div
                      key={notification.id}
                      className={`rounded-lg border p-4 ${
                        notification.readAt
                          ? "border-slate-200 bg-white"
                          : "border-blue-200 bg-blue-50"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900">
                            {notification.message}
                          </p>

                          <p className="mt-2 text-xs text-slate-500">
                            {new Date(notification.createdAt).toLocaleString()}
                          </p>

                          {notification.link && (
                            <Link
                              href={notification.link}
                              className="mt-2 inline-block text-sm font-medium text-blue-600 hover:underline"
                            >
                              View details →
                            </Link>
                          )}
                        </div>

                        {!notification.readAt && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            disabled={markingId === notification.id}
                            className="rounded-lg border border-blue-300 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                          >
                            {markingId === notification.id
                              ? "Updating..."
                              : "Mark as read"}
                          </button>
                        )}

                        {notification.readAt && (
                          <span className="text-xs font-medium text-green-700">
                            Read
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <NavCard href="/book" title="Book Appointment" description="Find a clinician and book a visit." />
              <NavCard href="/appointments" title="My Appointments" description="View your appointment history." />
              <NavCard href="/services" title="Services & Doctors" description="Explore clinic services." />
              <NavCard href="/enquiries" title="My Enquiries" description="Submit enquiries and communicate with clinic staff." />
              <NavCard href="/documents" title="My Medical Documents" description="Upload, view and download your medical documents securely." />
            </div>
          </>
        )}

        {user.role === "CLINICIAN" && (
          <>
            <h2 className="text-xl font-bold text-slate-900">
              Clinician Dashboard
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <NavCard href="/clinician/appointments" title="My Appointments" description="View patients and manage appointments." />
              <NavCard href="/clinician/availability" title="My Availability" description="Set and manage your weekly working days and hours." />
              <NavCard href="/services" title="Services & Doctors" description="View clinic services." />
              <NavCard href="/documents" title="Patient Documents" description="Access and upload documents for your authorised appointments." />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
