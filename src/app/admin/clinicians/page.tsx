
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
            Clinician Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage doctors, assign services and view appointment records.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Clinicians</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {clinicians.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Active Clinicians</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {clinicians.filter((c) => c.user.isActive).length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Inactive Clinicians</p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {clinicians.filter((c) => !c.user.isActive).length}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
            Loading clinicians...
          </div>
        ) : error && clinicians.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
            Unable to display clinician records.
          </div>
        ) : clinicians.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
            No clinicians found.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {clinicians.map((clinician) => (
              <article
                key={clinician.id}
                className="rounded-xl border bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      {clinician.user.name}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {clinician.user.email}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      clinician.user.isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {clinician.user.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="mt-4 border-t pt-4">
                  <p className="text-xs font-semibold uppercase text-gray-400">
                    Specialization
                  </p>
                  <p className="mt-1 font-medium text-gray-800">
                    {clinician.specialization}
                  </p>
                </div>

                {clinician.bio && (
                  <p className="mt-3 text-sm text-gray-600">
                    {clinician.bio}
                  </p>
                )}

                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase text-gray-400">
                    Assigned Services
                  </p>

                  <div className="mt-2 flex flex-wrap gap-2">
                    {clinician.services.length > 0 ? (
                      clinician.services.map(({ service }) => (
                        <span
                          key={service.id}
                          className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700"
                        >
                          {service.name}
                          {!service.isActive && " (Inactive)"}
                          <button
                            type="button"
                            disabled={busy !== ""}
                            onClick={() =>
                              unassignService(clinician.id, service.id)
                            }
                            className="font-bold text-red-600 hover:text-red-800 disabled:opacity-50"
                            title="Remove service"
                          >
                            ×
                          </button>
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-gray-500">
                        No services assigned
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 rounded-lg border bg-gray-50 p-4">
                  <p className="mb-2 text-sm font-semibold text-gray-800">
                    Assign a Service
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
                      className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="">Select a service</option>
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
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy === clinician.id ? "Assigning..." : "Assign"}
                    </button>
                  </div>

                  {!clinician.user.isActive && (
                    <p className="mt-2 text-xs text-red-600">
                      Inactive clinicians cannot receive new services.
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t pt-4">
                  <div>
                    <p className="text-xs text-gray-500">
                      Total Appointments
                    </p>
                    <p className="text-xl font-bold text-gray-900">
                      {clinician._count.appointments}
                    </p>
                  </div>

                  <p className="text-xs text-gray-400">
                    Joined:{" "}
                    {new Date(clinician.user.createdAt).toLocaleDateString(
                      "en-IN"
                    )}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
