
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Clinician = {
  id: string;
  specialization: string;
  user: {
    name: string;
    email: string;
  };
};

type AssignedClinician = {
  clinician: {
    id: string;
    specialization: string;
    user: {
      name: string;
      isActive: boolean;
    };
  };
};

type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  isActive: boolean;
  clinicians: AssignedClinician[];
  _count: {
    appointments: number;
  };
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
  const [selectedClinicianIds, setSelectedClinicianIds] = useState<string[]>(
    []
  );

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
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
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
        headers: {
          "Content-Type": "application/json",
        },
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
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(service: Service) {
    const newStatus = !service.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } ${service.name}?`
    );

    if (!confirmed) return;

    setTogglingId(service.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/services", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: service.id,
          isActive: newStatus,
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
        throw new Error(data.error || "Unable to update service status.");
      }

      setSuccess(data.message || "Service status updated successfully.");
      await fetchServices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setTogglingId(null);
    }
  }

  const totalServices = services.length;
  const activeServices = services.filter(
    (service) => service.isActive
  ).length;
  const inactiveServices = totalServices - activeServices;

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <p className="text-gray-600">Loading services...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Service Management
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Manage clinic services and assigned clinicians.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={openAddForm}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              + Add Service
            </button>

            <button
              onClick={() => router.push("/dashboard")}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {success}
          </div>
        )}

        {showForm && (
          <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {editingId ? "Edit Service" : "Add New Service"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                  setError("");
                }}
                className="text-sm font-medium text-gray-500 hover:text-gray-800"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Service Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  required
                  placeholder="Example: General Consultation"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Enter service description"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min="5"
                  max="480"
                  step="1"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-800">
                  Assign Clinicians
                </label>

                {clinicians.length === 0 ? (
                  <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
                    No active clinicians available.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 p-4 sm:grid-cols-2">
                    {clinicians.map((clinician) => (
                      <label
                        key={clinician.id}
                        className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-100 p-3 hover:bg-blue-50"
                      >
                        <input
                          type="checkbox"
                          checked={selectedClinicianIds.includes(
                            clinician.id
                          )}
                          onChange={() => toggleClinician(clinician.id)}
                          className="mt-1 h-4 w-4 accent-blue-600"
                        />

                        <span>
                          <span className="block text-sm font-medium text-gray-900">
                            {clinician.user.name}
                          </span>
                          <span className="block text-xs text-gray-500">
                            {clinician.specialization}
                          </span>
                          <span className="block text-xs text-gray-400">
                            {clinician.user.email}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                <p className="mt-2 text-xs text-gray-500">
                  Selected clinicians: {selectedClinicianIds.length}
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-green-600 px-5 py-2.5 font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Service"
                    : "Create Service"}
              </button>
            </form>
          </div>
        )}

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Services</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {totalServices}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Active Services</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {activeServices}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Inactive Services</p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {inactiveServices}
            </p>
          </div>
        </div>

        {services.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
            No services found.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {services.map((service) => (
              <div
                key={service.id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="text-lg font-bold text-gray-900">
                    {service.name}
                  </h2>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      service.isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {service.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <p className="mt-3 text-sm text-gray-600">
                  {service.description || "No description available."}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">Duration</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {service.durationMinutes} minutes
                    </p>
                  </div>

                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">Appointments</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {service._count.appointments}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className="mb-2 text-sm font-semibold text-gray-800">
                    Assigned Clinicians
                  </h3>

                  {service.clinicians.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      No clinicians assigned.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {service.clinicians.map(({ clinician }) => (
                        <span
                          key={clinician.id}
                          className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700"
                        >
                          {clinician.user.name}
                          <span className="ml-1 text-xs text-gray-500">
                            ({clinician.specialization})
                          </span>
                          {!clinician.user.isActive && (
                            <span className="ml-1 text-red-600">
                              (Inactive)
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap gap-3 border-t border-gray-100 pt-4">
                  <button
                    onClick={() => openEditForm(service)}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                  >
                    Edit Service
                  </button>

                  <button
                    onClick={() => handleToggleStatus(service)}
                    disabled={togglingId === service.id}
                    className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                      service.isActive
                        ? "bg-red-600 hover:bg-red-700"
                        : "bg-green-600 hover:bg-green-700"
                    }`}
                  >
                    {togglingId === service.id
                      ? "Updating..."
                      : service.isActive
                        ? "Deactivate"
                        : "Activate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
