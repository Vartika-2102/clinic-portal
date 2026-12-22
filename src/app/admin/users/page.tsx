
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "RECEPTIONIST" | "CLINICIAN" | "PATIENT";
  isActive: boolean;
  createdAt: string;
};

type RoleFilter = "ALL" | User["role"];
 
const ROLES: User["role"][] = [
  "ADMIN",
  "RECEPTIONIST",
  "CLINICIAN",
  "PATIENT",
];

const ROLE_STYLES: Record<User["role"], string> = {
  ADMIN: "bg-purple-50 text-purple-700 border-purple-200",
  RECEPTIONIST: "bg-blue-50 text-blue-700 border-blue-200",
  CLINICIAN: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PATIENT: "bg-slate-100 text-slate-700 border-slate-200",
};

const ROLE_ICONS: Record<User["role"], string> = {
  ADMIN: "◆",
  RECEPTIONIST: "▣",
  CLINICIAN: "✚",
  PATIENT: "♡",
};

export default function AdminUsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  async function loadUsers(refresh = false) {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/admin/users", {
        cache: "no-store",
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (res.status === 403) {
        setError("You are not authorized to view users.");
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to load users.");
      }

      setUsers(data.users || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function updateUser(
    userId: string,
    changes: { role?: User["role"]; isActive?: boolean }
  ) {
    setUpdatingId(userId);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          ...changes,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to update user.");
      }

      setUsers((currentUsers) =>
        currentUsers.map((user) =>
          user.id === userId ? data.user : user
        )
      );

      setMessage(data.message || "User updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update user."
      );
    } finally {
      setUpdatingId("");
    }
  }

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term);

      const matchesRole =
        roleFilter === "ALL" || user.role === roleFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && user.isActive) ||
        (statusFilter === "INACTIVE" && !user.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const stats = [
    {
      label: "Total Users",
      value: users.length,
      icon: "▦",
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Administrators",
      value: users.filter((u) => u.role === "ADMIN").length,
      icon: "◆",
      color: "bg-purple-50 text-purple-700",
    },
    {
      label: "Clinicians",
      value: users.filter((u) => u.role === "CLINICIAN").length,
      icon: "✚",
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Active Users",
      value: users.filter((u) => u.isActive).length,
      icon: "✓",
      color: "bg-cyan-50 text-cyan-700",
    },
  ];

  function isProtected(user: User) {
    return (
      user.role === "PATIENT" ||
      user.role === "CLINICIAN" ||
      user.role === "ADMIN"
    );
  }

  function UserActions({ user }: { user: User }) {
    const isUpdating = updatingId === user.id;

    if (isProtected(user)) {
      return (
        <span className="text-xs font-medium text-slate-400">
          Account protected
        </span>
      );
    }

    return (
      <button
        disabled={isUpdating}
        onClick={() =>
          updateUser(user.id, { isActive: !user.isActive })
        }
        className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          user.isActive
            ? "bg-red-50 text-red-700 hover:bg-red-100"
            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
        }`}
      >
        {isUpdating
          ? "Updating..."
          : user.isActive
            ? "Deactivate"
            : "Activate"}
      </button>
    );
  }

  function UserRole({ user }: { user: User }) {
    const isUpdating = updatingId === user.id;
    const protectedRole =
      user.role === "PATIENT" || user.role === "CLINICIAN";

    return (
      <div className="flex flex-col items-start gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${ROLE_STYLES[user.role]}`}
        >
          {ROLE_ICONS[user.role]} {user.role}
        </span>

        {protectedRole ? (
          <span className="text-xs text-slate-400">Role protected</span>
        ) : (
          <select
            value={user.role}
            disabled={isUpdating}
            onChange={(e) =>
              updateUser(user.id, {
                role: e.target.value as "ADMIN" | "RECEPTIONIST",
              })
            }
            className="w-36 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700 outline-none focus:border-cyan-600 disabled:bg-slate-100"
          >
            <option value="ADMIN">Admin</option>
            <option value="RECEPTIONIST">Receptionist</option>
          </select>
        )}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102c50] text-xl font-bold text-white">
              +
            </div>
            <div>
              <p className="text-lg font-bold text-[#102c50]">
                ClinicPortal
              </p>
              <p className="text-xs text-slate-500">
                Administration workspace
              </p>
            </div>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            ← Dashboard
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="mb-7 overflow-hidden rounded-2xl bg-gradient-to-r from-[#102c50] to-[#176c83] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-xs font-bold tracking-[0.2em] text-cyan-200">
                ADMINISTRATION
              </p>
              <h1 className="text-2xl font-bold sm:text-3xl">
                User Management
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
                Manage clinic accounts, review user roles and monitor
                account activity from one place.
              </p>
            </div>

            <div className="flex h-20 w-20 items-center justify-center self-start rounded-2xl border border-white/20 bg-white/10 text-4xl sm:self-center">
              ♙
            </div>
          </div>
        </section>

        <section className="mb-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-500">
                  {stat.label}
                </span>
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${stat.color}`}
                >
                  {stat.icon}
                </span>
              </div>
              <p className="mt-4 text-3xl font-bold text-[#102c50]">
                {loading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </section>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {message}
          </div>
        )}

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-[#102c50]">
                User Directory
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Search accounts and filter by role or status.
              </p>
            </div>

            <button
              onClick={() => loadUsers(true)}
              disabled={loading || refreshing}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-cyan-600 focus:bg-white focus:ring-2 focus:ring-cyan-100"
            />

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-cyan-600"
            >
              <option value="ALL">All Roles</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-cyan-600"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {(["ALL", ...ROLES] as RoleFilter[]).map((role) => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  roleFilter === role
                    ? "bg-[#102c50] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {role === "ALL" ? "All Users" : role}
                {role === "ALL"
                  ? ` (${users.length})`
                  : ` (${users.filter((u) => u.role === role).length})`}
              </button>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-[#102c50]">
                Registered Users
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Showing {filteredUsers.length} of {users.length} users
              </p>
            </div>
            <span className="text-xs font-medium text-slate-400">
              Account administration
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-cyan-600" />
              <p className="text-sm text-slate-500">Loading users...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mb-3 text-4xl text-slate-300">♙</div>
              <h3 className="font-semibold text-slate-700">
                No users found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing your search or selected filters.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">User</th>
                      <th className="px-5 py-4">Role</th>
                      <th className="px-5 py-4">Account Status</th>
                      <th className="px-5 py-4">Joined</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((user) => (
                      <tr
                        key={user.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {user.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {user.email}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <UserRole user={user} />
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                              user.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                user.isActive
                                  ? "bg-emerald-500"
                                  : "bg-red-500"
                              }`}
                            />
                            {user.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {new Date(user.createdAt).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <UserActions user={user} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {filteredUsers.map((user) => (
                  <article key={user.id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-800">
                          {user.name}
                        </h3>
                        <p className="mt-1 break-all text-xs text-slate-500">
                          {user.email}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          user.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="mb-2 text-xs text-slate-400">Role</p>
                        <UserRole user={user} />
                      </div>

                      <div>
                        <p className="mb-2 text-xs text-slate-400">Joined</p>
                        <p className="text-xs font-medium text-slate-600">
                          {new Date(user.createdAt).toLocaleDateString(
                            "en-IN"
                          )}
                        </p>
                      </div>

                      <UserActions user={user} />
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {!loading && filteredUsers.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
              {filteredUsers.length} user(s) displayed.
            </div>
          )}
        </section>

        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-800">
          <strong>Account protection:</strong> Patient and Clinician roles
          cannot be changed here. Admin accounts cannot be deactivated.
          Your own account cannot be modified. These restrictions are
          enforced by the server.
        </div>

        <footer className="mt-7 flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 ClinicPortal. Healthcare administration workspace.</p>
          <p>Secure user and account management</p>
        </footer>
      </div>
    </main>
  );
}
