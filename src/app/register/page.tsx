
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [consent, setConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    if (!consent) {
      setError("Please accept the consent notice to continue.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, consent }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      router.push("/dashboard");
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f8fc] lg:grid lg:grid-cols-2">

      {/* LEFT PANEL */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#102b46] p-12 text-white lg:flex xl:p-16">

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl" />

        <Link href="/" className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-red-600">
            +
          </div>
          <span className="text-xl font-bold tracking-tight">
            ClinicPortal
          </span>
        </Link>

        <div className="relative z-10 mx-auto w-full max-w-lg">

          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider text-teal-200">
            <span className="h-2 w-2 rounded-full bg-teal-300" />
            YOUR HEALTH JOURNEY STARTS HERE
          </div>

          <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
            Take the first step towards
            <span className="text-teal-300"> better healthcare.</span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-7 text-blue-100/75">
            Create your personal account and manage appointments,
            healthcare updates and important information in one
            secure place.
          </p>

          {/* Illustration */}
          <div className="mt-12 rounded-3xl border border-white/15 bg-white/[0.08] p-6 shadow-2xl backdrop-blur-sm">

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-blue-200/70">
                  Your healthcare space
                </p>
                <h3 className="mt-2 text-lg font-semibold">
                  Everything connected.
                </h3>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-300/15 text-2xl text-teal-300">
                +
              </div>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3">

              <div className="rounded-2xl bg-white p-4 text-[#102b46]">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-lg">
                  ▦
                </div>
                <p className="mt-4 text-sm font-bold">Appointments</p>
                <p className="mt-1 text-xs text-slate-500">
                  Book and manage visits
                </p>
              </div>

              <div className="rounded-2xl bg-white p-4 text-[#102b46]">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-lg">
                  ♡
                </div>
                <p className="mt-4 text-sm font-bold">Your health</p>
                <p className="mt-1 text-xs text-slate-500">
                  Stay informed and connected
                </p>
              </div>

            </div>

            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-300/15 text-lg text-teal-300">
                ✓
              </div>
              <div>
                <p className="text-sm font-semibold">Your information matters</p>
                <p className="mt-1 text-xs text-blue-100/60">
                  Access is restricted to authorised users.
                </p>
              </div>
            </div>

          </div>

          <div className="mt-8 flex flex-wrap gap-6 text-xs text-blue-100/70">
            <span>✓ Personal dashboard</span>
            <span>✓ Appointment management</span>
            <span>✓ Secure access</span>
          </div>

        </div>

        <p className="relative z-10 text-xs text-blue-100/50">
          © 2026 ClinicPortal. All rights reserved.
        </p>
      </section>

      {/* RIGHT PANEL */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">

        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <Link href="/" className="mb-9 flex items-center justify-center gap-2 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102b46] text-xl font-bold text-teal-300">
              +
            </span>
            <span className="text-xl font-bold text-[#102b46]">
              ClinicPortal
            </span>
          </Link>

          <div className="mb-8">
            <div className="mb-4 inline-flex items-center rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700">
              CREATE YOUR ACCOUNT
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-[#102b46]">
              Get started today.
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Create your patient account to access your healthcare space.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>

            {/* Full name */}
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-semibold text-slate-700">
                Full name
              </label>

              <input
                id="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                Email address
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  aria-describedby="password-help"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-20 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-teal-700 hover:text-teal-900"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <p id="password-help" className="mt-2 text-xs text-slate-400">
                At least 8 characters, with a letter and a number.
              </p>
            </div>

            {/* Confirm password */}
            <div>
              <label htmlFor="confirm" className="mb-2 block text-sm font-semibold text-slate-700">
                Confirm password
              </label>

              <div className="relative">
                <input
                  id="confirm"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-20 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-teal-700 hover:text-teal-900"
                >
                  {showConfirm ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Consent */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <label htmlFor="consent" className="flex cursor-pointer items-start gap-3">

                <input
                  id="consent"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-teal-600"
                />

                <span className="text-xs leading-5 text-slate-600">
                  I agree that the clinic may store my profile and appointment
                  information to provide my care, and that only authorised staff
                  involved in my care can view it.
                </span>

              </label>
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-[#102b46] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/10 transition hover:bg-[#183d5e] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating your account..." : "Create patient account"}
              {!loading && <span className="ml-2">→</span>}
            </button>

          </form>

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-400">ALREADY A MEMBER?</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <p className="text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-teal-700 transition hover:text-teal-900"
            >
              Sign in
            </Link>
          </p>

          <p className="mt-8 text-center text-xs text-slate-400">
            By creating an account, you agree to the clinic's registration
            and consent requirements.
          </p>

        </div>
      </section>

    </main>
  );
}
