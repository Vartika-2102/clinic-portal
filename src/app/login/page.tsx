
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      router.push("/dashboard");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">

      {/* LEFT BRAND PANEL */}
      <section className="relative hidden overflow-hidden bg-[#102c5c] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full border border-white/10" />
        <div className="absolute -right-20 -top-20 h-[350px] w-[350px] rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-32 h-[450px] w-[450px] rounded-full bg-cyan-400/10 blur-3xl" />

        <Link href="/" className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-red-600 shadow-lg">
            +
          </span>
          <span>
            <span className="block text-2xl font-extrabold tracking-tight">
              Clinic<span className="text-cyan-300">Portal</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[3px] text-blue-200">
              Care made simpler
            </span>
          </span>
        </Link>

        <div className="relative z-10 my-14 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold tracking-widest text-cyan-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            YOUR HEALTHCARE, CONNECTED
          </div>

          <h1 className="mt-8 text-5xl font-black leading-[1.15] tracking-tight xl:text-6xl">
            Welcome to a
            <span className="block text-cyan-300">healthier way</span>
            of living.
          </h1>

          <p className="mt-6 max-w-md text-base leading-8 text-blue-100/80">
            Your healthcare journey, all in one place. Stay connected with
            your clinic, manage appointments and keep your important records
            close at hand.
          </p>

          {/* CSS healthcare illustration */}
          <div className="relative mx-auto mt-14 max-w-md">
            <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-3xl" />

            <div className="relative rounded-[2rem] border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-200">
                    YOUR HEALTH SPACE
                  </p>
                  <p className="mt-1 text-lg font-bold">Everything connected.</p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-2xl font-bold text-red-600">
                  +
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                  <span className="text-2xl text-cyan-300">▦</span>
                  <p className="mt-3 text-sm font-bold">Appointments</p>
                  <p className="mt-1 text-xs text-blue-200">Manage your visits</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                  <span className="text-2xl text-cyan-300">♡</span>
                  <p className="mt-3 text-sm font-bold">Patient care</p>
                  <p className="mt-1 text-xs text-blue-200">Stay connected</p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 rounded-xl bg-white p-4 text-slate-800">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-xl text-emerald-700">
                  ✓
                </span>
                <div>
                  <p className="text-sm font-bold">Your records, organized</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Access your documents securely
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap gap-6 text-xs font-medium text-blue-100/80">
            <span>✓ Easy appointment booking</span>
            <span>✓ Secure patient records</span>
          </div>
        </div>

        <p className="relative z-10 text-xs text-blue-200/60">
          © {new Date().getFullYear()} Clinic Portal. All rights reserved.
        </p>
      </section>

      {/* RIGHT LOGIN PANEL */}
      <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10 lg:px-12">
        <div className="w-full max-w-md">

          <Link href="/" className="mb-12 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 text-xl font-bold text-white">+</span>
            <span className="text-lg font-extrabold text-slate-900">Clinic<span className="text-blue-700">Portal</span></span>
          </Link>

          <div className="mb-9">
            <p className="text-sm font-bold uppercase tracking-[2px] text-blue-700">
              Welcome back
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Sign in to your account
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Enter your credentials to access your healthcare portal.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-bold text-slate-700">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-bold text-slate-700">
                  Password
                </label>
                <Link href="/forgot-password" className="text-xs font-bold text-blue-700 transition hover:text-blue-900 hover:underline">
                  Forgot password?
                </Link>
              </div>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-16 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-blue-700"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" aria-live="polite" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-800 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in to Clinic Portal"}
              {!loading && <span className="text-lg">→</span>}
            </button>
          </form>

          <div className="my-8 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">NEW TO CLINIC PORTAL?</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
            <p className="text-sm text-slate-600">
              Create your patient account to get started.
            </p>
            <Link href="/register" className="mt-3 inline-flex items-center gap-2 text-sm font-extrabold text-blue-700 hover:text-blue-900">
              Create an account <span>→</span>
            </Link>
          </div>

          <div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <p className="flex items-center gap-2 text-xs font-extrabold text-blue-900">
              <span>ⓘ</span> Demo access for testing
            </p>
            <p className="mt-2 text-xs leading-6 text-slate-600">
              Password: <span className="font-bold text-slate-800">Demo@1234</span>
            </p>
            <div className="mt-2 space-y-1 text-xs text-slate-600">
              <p>Patient: patient1@demo.clinic</p>
              <p>Receptionist: reception@demo.clinic</p>
              <p>Clinician: dr.mehta@demo.clinic</p>
              <p>Admin: admin@demo.clinic</p>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            Secure access to your healthcare account.
          </p>
        </div>
      </section>
    </main>
  );
}

