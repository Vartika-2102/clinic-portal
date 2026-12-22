
import Link from "next/link";

const contactOptions = [
  {
    icon: "✉",
    title: "Email Support",
    description: "For general questions and assistance.",
    detail: "support@clinicportal.com",
    color: "bg-blue-50 text-blue-700",
  },
  {
    icon: "◷",
    title: "Portal Access",
    description: "Access your account and manage appointments.",
    detail: "Available online, anytime",
    color: "bg-cyan-50 text-cyan-700",
  },
  {
    icon: "♡",
    title: "Patient Assistance",
    description: "Get help with appointments and records.",
    detail: "Through your patient account",
    color: "bg-rose-50 text-rose-600",
  },
];

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-white text-slate-800">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-red-600 shadow-sm">
              +
            </span>
            <span>
              <span className="block text-xl font-extrabold tracking-tight text-slate-900">
                Clinic<span className="text-blue-700">Portal</span>
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[2px] text-slate-400">
                Care made simpler
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <Link href="/" className="transition hover:text-blue-700">Home</Link>
            <Link href="/services" className="transition hover:text-blue-700">Services</Link>
            <Link href="/about" className="transition hover:text-blue-700">About us</Link>
            <Link href="/contact" className="text-blue-700">Contact</Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 sm:block"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-800"
            >
              Get Started →
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#f4f8ff]">
        <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full bg-blue-200/60 blur-3xl" />
        <div className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-cyan-100/70 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 py-20 text-center md:py-24 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-bold tracking-wide text-blue-800 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            WE'RE HERE TO HELP
          </span>

          <h1 className="mx-auto mt-7 max-w-3xl text-5xl font-black leading-tight tracking-tight text-slate-950 sm:text-6xl">
            Let's start a
            <span className="block text-blue-700">conversation.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Have a question about ClinicPortal? Need help with your account or
            appointments? Find the right way to get assistance below.
          </p>
        </div>
      </section>

      {/* Contact options */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {contactOptions.map((option) => (
            <div
              key={option.title}
              className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100/60"
            >
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-bold ${option.color}`}>
                {option.icon}
              </span>
              <h2 className="mt-6 text-xl font-extrabold text-slate-900">
                {option.title}
              </h2>
              <p className="mt-3 min-h-12 leading-6 text-slate-600">
                {option.description}
              </p>
              <p className="mt-4 break-words text-sm font-bold text-blue-700">
                {option.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact form and help panel */}
      <section className="bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              CONTACT US
            </p>
            <h2 className="mt-4 text-4xl font-black leading-tight text-slate-950">
              How can we help you today?
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              Whether you need help navigating the portal or have a question
              about an appointment, we're here to make your experience easier.
            </p>

            <div className="mt-9 space-y-5">
              <div className="flex gap-4 rounded-2xl border border-slate-100 bg-white p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-700">
                  ?
                </span>
                <div>
                  <h3 className="font-extrabold text-slate-900">
                    Account assistance
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Sign in to manage your profile, appointments and available
                    patient services.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 rounded-2xl border border-slate-100 bg-white p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-xl text-cyan-700">
                  +
                </span>
                <div>
                  <h3 className="font-extrabold text-slate-900">
                    Appointment support
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Visit your patient dashboard to review appointment
                    requests and their current status.
                  </p>
                </div>
              </div>
            </div>

            <Link
              href="/login"
              className="mt-8 inline-flex items-center gap-2 font-bold text-blue-700 transition hover:text-blue-900"
            >
              Go to your account →
            </Link>
          </div>

          {/* Contact form UI */}
          <div className="rounded-[2rem] border border-slate-100 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Send us a message
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Fill in the details below. You can also use your account's
                Enquiries section for support.
              </p>
            </div>

            <form action="/login" method="get" className="mt-8 space-y-5">
              <div>
                <label htmlFor="name" className="mb-2 block text-sm font-bold text-slate-700">
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-bold text-slate-700">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label htmlFor="subject" className="mb-2 block text-sm font-bold text-slate-700">
                  Subject
                </label>
                <select
                  id="subject"
                  name="subject"
                  defaultValue=""
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                >
                  <option value="" disabled>Select a subject</option>
                  <option value="account">Account assistance</option>
                  <option value="appointment">Appointment enquiry</option>
                  <option value="records">Medical records</option>
                  <option value="technical">Technical support</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="message" className="mb-2 block text-sm font-bold text-slate-700">
                  Your message
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  placeholder="Tell us how we can help..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-blue-700 px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-800"
              >
                Continue to Sign In →
              </button>

              <p className="text-center text-xs leading-5 text-slate-400">
                This demo form does not submit a support message. Sign in to
                use the Enquiries feature.
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] bg-blue-700 px-7 py-14 text-center text-white shadow-2xl shadow-blue-200 sm:px-12">
          <p className="text-xs font-bold uppercase tracking-[3px] text-blue-200">
            NEED PERSONALIZED ASSISTANCE?
          </p>
          <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-black sm:text-4xl">
            Your ClinicPortal account is just a step away.
          </h2>
          <p className="mx-auto mt-5 max-w-xl leading-7 text-blue-100">
            Sign in to access your appointments, enquiries and available
            patient services.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-flex rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-blue-700 shadow-lg transition hover:-translate-y-1 hover:bg-blue-50"
          >
            Sign In →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-5 py-8 sm:flex-row sm:items-center lg:px-8">
          <div>
            <p className="text-lg font-extrabold text-slate-900">
              Clinic<span className="text-blue-700">Portal</span>
            </p>
            <p className="mt-1 text-sm text-slate-500">Care made simpler.</p>
          </div>

          <div className="flex flex-wrap gap-5 text-sm font-semibold text-slate-500">
            <Link href="/" className="hover:text-blue-700">Home</Link>
            <Link href="/services" className="hover:text-blue-700">Services</Link>
            <Link href="/about" className="hover:text-blue-700">About us</Link>
            <Link href="/contact" className="hover:text-blue-700">Contact</Link>
          </div>

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} ClinicPortal. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
