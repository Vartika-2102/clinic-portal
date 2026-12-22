
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Service = {
  id: string;
  name: string;
  isActive: boolean;
};

type Clinician = {
  id: string;
  specialization: string;
  bio: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
    createdAt: string;
  };
  services: {
    service: {
      id: string;
      name: string;
      isActive: boolean;
    };
  }[];
  _count: {
    appointments: number;
  };
};

export default function ClinicianManagementPage() {
  const router = useRouter();

  const [clinicians, setClinicians] = useState<Clinician[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedServices, setSelectedServices] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  async function loadData() {
    try {
      setError("");

      const [clinicianRes, serviceRes] = await Promise.all([
        fetch("/api/admin/clinicians"),
        fetch("/api/admin/services"),
      ]);

      if (clinicianRes.status === 401 || serviceRes.status === 401) {
        router.replace("/login");
        return;
      }

      if (clinicianRes.status === 403 || serviceRes.status === 403) {
        setError("You are not authorized to view this page.");
        return;
      }

      const clinicianData = await clinicianRes.json();
      const serviceData = await serviceRes.json();

      if (!clinicianRes.ok) {
        throw new Error(clinicianData.error || "Unable to load clinicians");
      }

      if (!serviceRes.ok) {
        throw new Error(serviceData.error || "Unable to load services");
      }

      setClinicians(clinicianData.clinicians || []);
      setServices(serviceData.services || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function assignService(clinicianId: string) {
    const serviceId = selectedServices[clinicianId];

    if (!serviceId) {
      setError("Please select a service first.");
      return;
    }

    try {
      setBusy(clinicianId);
      setError("");
      setMessage("");

      const res = await fetch("/api/admin/clinicians", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clinicianId, serviceId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to assign service");
      }

      setMessage(data.message || "Service assigned successfully.");
      setSelectedServices((prev) => ({ ...prev, [clinicianId]: "" }));
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy("");
    }
  }

  async function unassignService(clinicianId: string, serviceId: string) {
    if (!confirm("Are you sure you want to remove this service from the clinician?")) {
      return;
    }

    try {
      setBusy(`${clinicianId}-${serviceId}`);
      setError("");
      setMessage("");

      const res = await fetch("/api/admin/clinicians", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clinicianId, serviceId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to remove service");
      }

      setMessage(data.message || "Service removed successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy("");
    }
  }

  const activeServices = services.filter((service) => service.isActive);

  const activeCount = clinicians.filter((c) => c.user.isActive).length;
  const inactiveCount = clinicians.length - activeCount;
  const totalAppointments = clinicians.reduce(
    (total, clinician) => total + clinician._count.appointments,
    0
  );

  const filteredClinicians = clinicians.filter((clinician) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      clinician.user.name.toLowerCase().includes(searchText) ||
      clinician.user.email.toLowerCase().includes(searchText) ||
      clinician.specialization.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && clinician.user.isActive) ||
      (statusFilter === "INACTIVE" && !clinician.user.isActive);

    return matchesSearch && matchesStatus;
  });

  return (
    <main className="min-h-screen bg-[#f4f7fb]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102a43] text-xl font-bold text-white">
              <span className="text-teal-300">+</span>
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-[#102a43]">
                ClinicPortal
              </p>
              <p className="text-xs text-slate-500">Administration workspace</p>
            </div>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            ← Dashboard
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 overflow-hidden rounded-2xl bg-[#102a43] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-300/10 px-3 py-1 text-xs font-semibold text-teal-200">
                <span className="h-2 w-2 rounded-full bg-teal-300" />
                ADMINISTRATION
              </div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Clinician Management
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                Manage your clinical team, assign healthcare services and monitor
                clinician appointment activity.
              </p>
            </div>

            <div className="hidden h-20 w-20 items-center justify-center rounded-2xl border border-white/10 bg-white/10 sm:flex">
              <span className="text-4xl text-teal-300">✚</span>
            </div>
          </div>
        </div>

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Clinicians"
            value={clinicians.length}
            icon="✚"
            color="blue"
          />
          <StatCard
            label="Active Clinicians"
            value={activeCount}
            icon="✓"
            color="green"
          />
          <StatCard
            label="Inactive Clinicians"
            value={inactiveCount}
            icon="○"
            color="red"
          />
          <StatCard
            label="Total Appointments"
            value={totalAppointments}
            icon="▦"
            color="teal"
          />
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span className="font-bold">!</span>
            <p>{error}</p>
          </div>
        )}

        {message && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <span className="font-bold">✓</span>
            <p>{message}</p>
          </div>
        )}

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="font-bold text-[#102a43]">Clinical team</h2>
            <p className="mt-1 text-sm text-slate-500">
              Search clinicians and filter by account status.
            </p>
          </div>

          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email or specialization..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-4 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-teal-500"
            >
              <option value="ALL">All clinicians</option>
              <option value="ACTIVE">Active only</option>
              <option value="INACTIVE">Inactive only</option>
            </select>

            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                loadData();
              }}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              ↻ Refresh
            </button>
          </div>
        </section>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
            <p className="text-sm text-slate-500">Loading clinician records...</p>
          </div>
        ) : clinicians.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-500">
              ✚
            </div>
            <h3 className="font-bold text-[#102a43]">No clinicians found</h3>
            <p className="mt-2 text-sm text-slate-500">
              Clinician records will appear here when available.
            </p>
          </div>
        ) : filteredClinicians.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="font-semibold text-slate-700">No matching clinicians</p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Showing <span className="font-bold text-slate-800">{filteredClinicians.length}</span> of{" "}
                <span className="font-bold text-slate-800">{clinicians.length}</span> clinicians
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {filteredClinicians.map((clinician) => (
                <article
                  key={clinician.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="border-b border-slate-100 p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e8f5f5] text-lg font-bold text-[#087e83]">
                          {clinician.user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate font-bold text-[#102a43]">
                            {clinician.user.name}
                          </h2>
                          <p className="mt-1 break-all text-xs text-slate-500">
                            {clinician.user.email}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                          clinician.user.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {clinician.user.isActive ? "● Active" : "● Inactive"}
                      </span>
                    </div>

                    <div className="mt-5 rounded-xl bg-slate-50 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Specialization
                      </p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {clinician.specialization}
                      </p>
                      {clinician.bio && (
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {clinician.bio}
                        </p>
                      )}
                    </div>

                    <div className="mt-5">
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#102a43]">
                          Assigned Services
                        </h3>
                        <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
                          {clinician.services.length} assigned
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {clinician.services.length > 0 ? (
                          clinician.services.map(({ service }) => (
                            <span
                              key={service.id}
                              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                                service.isActive
                                  ? "border-teal-100 bg-teal-50 text-teal-800"
                                  : "border-slate-200 bg-slate-100 text-slate-500"
                              }`}
                            >
                              {service.name}
                              {!service.isActive && "(Inactive)"}
                              <button
                                type="button"
                                disabled={busy !== ""}
                                onClick={() =>
                                  unassignService(clinician.id, service.id)
                                }
                                className="font-bold text-red-500 hover:text-red-700 disabled:opacity-50"
                                title="Remove service"
                              >
                                ×
                              </button>
                            </span>
                          ))
                        ) : (
                          <p className="text-sm text-slate-400">
                            No services assigned yet.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#f8fafc] p-5 sm:p-6">
                    <p className="mb-3 text-sm font-bold text-[#102a43]">
                      + Assign a Service
                    </p>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        value={selectedServices[clinician.id] || ""}
                        onChange={(e) =>
                          setSelectedServices((prev) => ({
                            ...prev,
                            [clinician.id]: e.target.value,
                          }))
                        }
                        disabled={!clinician.user.isActive || busy !== ""}
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-100"
                      >
                        <option value="">Select an active service</option>
                        {activeServices
                          .filter(
                            (service) =>
                              !clinician.services.some(
                                (assigned) => assigned.service.id === service.id
                              )
                          )
                          .map((service) => (
                            <option key={service.id} value={service.id}>
                              {service.name}
                            </option>
                          ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => assignService(clinician.id)}
                        disabled={
                          !clinician.user.isActive ||
                          !selectedServices[clinician.id] ||
                          busy !== ""
                        }
                        className="rounded-xl bg-[#087e83] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#06676b] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {busy === clinician.id ? "Assigning..." : "Assign Service"}
                      </button>
                    </div>

                    {!clinician.user.isActive && (
                      <p className="mt-2 text-xs text-red-600">
                        Inactive clinicians cannot receive new services.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
                    <div>
                      <p className="text-xs text-slate-500">Total Appointments</p>
                      <p className="mt-1 text-xl font-bold text-[#102a43]">
                        {clinician._count.appointments}
                      </p>
                    </div>
                    <p className="text-xs text-slate-400">
                      Joined:{" "}
                      {new Date(clinician.user.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <footer className="mt-8 border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          ClinicPortal Administration · Clinician Management
        </footer>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: string;
  color: "blue" | "green" | "red" | "teal";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    teal: "bg-teal-50 text-teal-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${styles[color]}`}>
          {icon}
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-[#102a43]">
        {value}
      </p>
    </div>
  );
}
