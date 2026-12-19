
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "RECEPTIONIST" | "CLINICIAN" | "PATIENT";
  isActive: boolean;
  createdAt: string;
};

export default function AdminUsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await fetch("/api/admin/users");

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
          throw new Error(data.error || "Unable to load users");
        }

        setUsers(data.users || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    }

    loadUsers();
  }, [router]);

  const roleColors: Record<User["role"], string> = {
    ADMIN: "bg-purple-100 text-purple-700",
    RECEPTIONIST: "bg-blue-100 text-blue-700",
    CLINICIAN: "bg-green-100 text-green-700",
    PATIENT: "bg-gray-100 text-gray-700",
  };

  return (
    <main className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            User Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage registered clinic users.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(["ADMIN", "RECEPTIONIST", "CLINICIAN", "PATIENT"] as const).map(
            (role) => (
              <div
                key={role}
                className="rounded-xl border bg-white p-4 shadow-sm"
              >
                <p className="text-sm text-gray-500">{role}</p>
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {users.filter((user) => user.role === role).length}
                </p>
              </div>
            )
          )}
        </div>

        <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="border-b p-4">
            <h2 className="font-semibold text-gray-900">
              Registered Users ({users.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-gray-500">Loading users...</p>
          ) : error ? (
            <p className="p-6 text-red-600">{error}</p>
          ) : users.length === 0 ? (
            <p className="p-6 text-gray-500">No users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Joined</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="p-4 font-medium text-gray-900">
                        {user.name}
                      </td>
                      <td className="p-4 text-gray-600">{user.email}</td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${roleColors[user.role]}`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={
                            user.isActive
                              ? "text-green-700"
                              : "text-red-600"
                          }
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="p-4 text-gray-600">
                        {new Date(user.createdAt).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
