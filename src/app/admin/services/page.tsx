
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Clinician = {
  id: string;
  specialization: string;
  user: { name: string; email: string };
};

type AssignedClinician = {
  clinician: {
    id: string;
    specialization: string;
    user: { name: string; isActive: boolean };
  };
};

type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  isActive: boolean;
  clinicians: AssignedClinician[];
  _count: { appointments: number };
};

export default function ServiceManagementPage() {
  const router = useRouter();

  const [services, setServices] = useState<Service[]>([]);
  const [clinicians, setClinicians] = useState<Clinician[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [selectedClinicianIds, setSelectedClinicianIds] = useState<string[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  async function fetchServices() {
    try {
      const response = await fetch("/api/admin/services");

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (response.status === 403) {
        setError("You are not authorized to view this page.");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to fetch services.");
      }

      setServices(data.services || []);
      setClinicians(data.clinicians || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchServices();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setDurationMinutes("30");
    setSelectedClinicianIds([]);
  }

  function openAddForm() {
    resetForm();
    setError("");
    setSuccess("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openEditForm(service: Service) {
    setEditingId(service.id);
    setName(service.name);
    setDescription(service.description || "");
    setDurationMinutes(String(service.durationMinutes));
    setSelectedClinicianIds(
      service.clinicians.map(({ clinician }) => clinician.id)
    );
    setError("");
    setSuccess("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleClinician(clinicianId: string) {
    setSelectedClinicianIds((current) =>
      current.includes(clinicianId)
        ? current.filter((id) => id !== clinicianId)
        : [...current, clinicianId]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const isEditing = editingId !== null;

      const response = await fetch("/api/admin/services", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEditing ? { id: editingId } : {}),
          name,
          description,
          durationMinutes: Number(durationMinutes),
          clinicianIds: selectedClinicianIds,
        }),
      });

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (response.status === 403) {
        setError("You are not authorized to manage services.");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save service.");
      }

      setSuccess(
        isEditing
          ? "Service and clinician assignments updated successfully!"
          : "Service created successfully!"
      );

      setShowForm(false);
      resetForm();
      await fetchServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(service: Service) {
    const newStatus = !service.isActive;

    if (
      !window.confirm(
        `Are you sure you want to ${newStatus ? "activate" : "deactivate"} ${service.name}?`
      )
    ) return;

    setTogglingId(service.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: service.id, isActive: newStatus }),
      });

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (response.status === 403) {
        setError("You are not authorized to manage services.");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update service status.");
      }

      setSuccess(data.message || "Service status updated successfully.");
      await fetchServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setTogglingId(null);
    }
  }

  const activeServices = services.filter((s) => s.isActive).length;
  const inactiveServices = services.length - activeServices;
  const totalAppointments = services.reduce(
    (sum, service) => sum + service._count.appointments,
    0
  );

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesSearch =
        service.name.toLowerCase().includes(search.toLowerCase()) ||
        (service.description || "").toLowerCase().includes(search.toLowerCase()) ||
        service.clinicians.some(({ clinician }) =>
          clinician.user.name.toLowerCase().includes(search.toLowerCase())
        );

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && service.isActive) ||
        (statusFilter === "INACTIVE" && !service.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [services, search, statusFilter]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
          <p className="text-sm font-medium text-slate-500">Loading services...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-2xl font-bold text-white">+</div>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-slate-900">ClinicPortal</p>
              <p className="text-xs text-slate-500">Administration workspace</p>
            </div>
          </div>
          <button onClick={() => router.push("/dashboard")} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            ← Dashboard
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-10">
        <div className="mb-7 overflow-hidden rounded-2xl bg-gradient-to-r from-[#102b46] to-[#155b70] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-teal-200">Administration</p>
              <h1 className="text-2xl font-extrabold sm:text-3xl">Service Management</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-200">
                Manage healthcare services, consultation duration and clinician assignments.
              </p>
            </div>
            <button onClick={openAddForm} className="rounded-xl bg-teal-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-md transition hover:bg-teal-300">
              + Add New Service
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        )}
        {success && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</div>
        )}

        {showForm && (
          <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Service details</p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900">{editingId ? "Edit Service" : "Create a New Service"}</h2>
              </div>
              <button type="button" onClick={() => { setShowForm(false); resetForm(); setError(""); }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-50">Close ✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Service Name</label>
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required placeholder="Example: General Consultation" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100" />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Duration (minutes)</label>
                  <input type="number" min="5" max="480" step="1" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100" />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} placeholder="Describe the healthcare service..." className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100" />
                <p className="mt-1 text-right text-xs text-slate-400">{description.length}/500</p>
              </div>

              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-slate-700">Assign Clinicians</label>
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">{selectedClinicianIds.length} selected</span>
                </div>

                {clinicians.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No active clinicians available.</p>
                ) : (
                  <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                    {clinicians.map((clinician) => (
                      <label key={clinician.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${selectedClinicianIds.includes(clinician.id) ? "border-teal-400 bg-teal-50" : "border-slate-200 bg-white hover:border-teal-200"}`}>
                        <input type="checkbox" checked={selectedClinicianIds.includes(clinician.id)} onChange={() => toggleClinician(clinician.id)} className="mt-1 h-4 w-4 accent-teal-600" />
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-slate-800">{clinician.user.name}</span>
                          <span className="block text-xs text-slate-500">{clinician.specialization}</span>
                          <span className="block break-all text-xs text-slate-400">{clinician.user.email}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                <button type="submit" disabled={saving} className="rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50">
                  {saving ? "Saving..." : editingId ? "Update Service" : "Create Service"}
                </button>
                <button type="button" onClick={() => { setShowForm(false); resetForm(); }} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
              </div>
            </form>
          </section>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Services", value: services.length, icon: "▦", color: "text-slate-800", bg: "bg-slate-100" },
            { label: "Active Services", value: activeServices, icon: "✓", color: "text-emerald-700", bg: "bg-emerald-50" },
            { label: "Inactive Services", value: inactiveServices, icon: "○", color: "text-red-600", bg: "bg-red-50" },
            { label: "Total Appointments", value: totalAppointments, icon: "◷", color: "text-teal-700", bg: "bg-teal-50" },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{item.label}</p>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl font-bold ${item.bg} ${item.color}`}>{item.icon}</span>
              </div>
              <p className={`mt-3 text-3xl font-extrabold ${item.color}`}>{item.value}</p>
            </div>
          ))}
        </section>

        <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Clinic Services</h2>
              <p className="mt-1 text-sm text-slate-500">Search services and filter by availability.</p>
            </div>
            <button onClick={() => { setLoading(true); fetchServices(); }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">↻ Refresh</button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search service or clinician..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-teal-500 focus:bg-white" />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium outline-none focus:border-teal-500">
              <option value="ALL">All services</option>
              <option value="ACTIVE">Active only</option>
              <option value="INACTIVE">Inactive only</option>
            </select>
          </div>
          <p className="mt-3 text-xs text-slate-500">Showing <strong>{filteredServices.length}</strong> of <strong>{services.length}</strong> services</p>
        </section>

        {services.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700">✚</div>
            <h3 className="font-bold text-slate-800">No services found</h3>
            <p className="mt-1 text-sm text-slate-500">Create your first clinic service to get started.</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No services match your search or selected filter.</div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {filteredServices.map((service) => (
              <article key={service.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="h-1.5 bg-gradient-to-r from-teal-600 to-cyan-400" />
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-xl font-bold text-teal-700">✚</div>
                      <div className="min-w-0">
                        <h3 className="break-words text-lg font-extrabold text-slate-900">{service.name}</h3>
                        <p className="mt-1 text-xs text-slate-400">Healthcare service</p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${service.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {service.isActive ? "● Active" : "● Inactive"}
                    </span>
                  </div>

                  <p className="mt-4 min-h-10 text-sm leading-6 text-slate-500">{service.description || "No description available."}</p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">Duration</p>
                      <p className="mt-1 text-lg font-extrabold text-slate-800">{service.durationMinutes} min</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">Appointments</p>
                      <p className="mt-1 text-lg font-extrabold text-slate-800">{service._count.appointments}</p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-800">Assigned Clinicians</h4>
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{service.clinicians.length} assigned</span>
                    </div>
                    {service.clinicians.length === 0 ? (
                      <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-400">No clinicians assigned.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {service.clinicians.map(({ clinician }) => (
                          <span key={clinician.id} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                            <span className="font-bold text-slate-700">{clinician.user.name}</span>
                            <span className="mt-0.5 block text-slate-400">{clinician.specialization}</span>
                            {!clinician.user.isActive && <span className="mt-1 block font-semibold text-red-600">Inactive clinician</span>}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                    <button onClick={() => openEditForm(service)} className="flex-1 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-bold text-teal-800 hover:bg-teal-100">✎ Edit Service</button>
                    <button onClick={() => handleToggleStatus(service)} disabled={togglingId === service.id} className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${service.isActive ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"}`}>
                      {togglingId === service.id ? "Updating..." : service.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <footer className="mt-10 border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          ClinicPortal Administration · Service Management
        </footer>
      </div>
    </main>
  );
}
