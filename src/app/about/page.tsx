
import Link from "next/link";

const values = [
  {
    icon: "♡",
    title: "Patient First",
    description:
      "We focus on making healthcare journeys easier, clearer and more convenient for patients.",
    color: "bg-rose-50 text-rose-600",
  },
  {
    icon: "♢",
    title: "Privacy & Security",
    description:
      "We prioritize secure access and responsible handling of patient information.",
    color: "bg-blue-50 text-blue-700",
  },
  {
    icon: "✦",
    title: "Simplicity",
    description:
      "We make appointment management and everyday clinic interactions simple to navigate.",
    color: "bg-cyan-50 text-cyan-700",
  },
];

const features = [
  {
    number: "01",
    title: "Appointment Management",
    description:
      "Patients can request appointments and keep track of their booking status.",
  },
  {
    number: "02",
    title: "Connected Care Teams",
    description:
      "Clinicians and reception staff can manage schedules and coordinate patient interactions.",
  },
  {
    number: "03",
    title: "Organized Health Records",
    description:
      "A centralized space helps patients access their available medical documents.",
  },
  {
    number: "04",
    title: "Better Communication",
    description:
      "Enquiries and notifications help keep patients and clinic teams informed.",
  },
];

export default function AboutPage() {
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
            <Link href="/about" className="text-blue-700">About us</Link>
            <Link href="/#contact" className="transition hover:text-blue-700">Contact</Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100 sm:block"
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
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-200/50 blur-3xl" />
        <div className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-cyan-100/70 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:py-28 lg:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-bold tracking-wide text-blue-800 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              GET TO KNOW US
            </span>

            <h1 className="mt-7 text-5xl font-black leading-tight tracking-tight text-slate-950 sm:text-6xl">
              Making healthcare
              <span className="block text-blue-700">simpler for everyone.</span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              ClinicPortal is a healthcare management platform designed to
              simplify everyday clinic interactions. From appointment requests
              to patient records, we bring essential services together in one
              convenient digital space.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/services"
                className="rounded-xl bg-blue-700 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-1 hover:bg-blue-800"
              >
                Explore Services →
              </Link>
              <Link
                href="/register"
                className="rounded-xl border border-slate-200 bg-white px-7 py-4 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
              >
                Join ClinicPortal
              </Link>
            </div>
          </div>

          {/* Illustration */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-8 rounded-full bg-blue-200/60 blur-3xl" />
            <div className="relative rounded-[2.5rem] border border-white bg-gradient-to-br from-blue-100 via-white to-cyan-100 p-7 shadow-2xl shadow-blue-200/50 sm:p-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                    Healthcare, organized
                  </p>
                  <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
                    Your care journey
                  </h2>
                </div>
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl font-bold text-red-600 shadow">
                  +
                </span>
              </div>

              <div className="mt-8 space-y-4">
                {[
                  ["01", "Book an appointment", "bg-blue-100 text-blue-700"],
                  ["02", "Connect with clinic staff", "bg-cyan-100 text-cyan-700"],
                  ["03", "Access your records", "bg-emerald-100 text-emerald-700"],
                ].map(([number, title, color]) => (
                  <div
                    key={number}
                    className="flex items-center gap-4 rounded-2xl border border-white bg-white/90 p-4 shadow-sm"
                  >
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-extrabold ${color}`}>
                      {number}
                    </span>
                    <span className="font-bold text-slate-800">{title}</span>
                    <span className="ml-auto text-lg text-emerald-600">✓</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl bg-blue-700 p-5 text-white">
                <p className="text-sm font-medium text-blue-100">
                  One convenient platform
                </p>
                <p className="mt-1 text-xl font-extrabold">
                  Care made simpler.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              OUR MISSION
            </p>
            <h2 className="mt-4 text-4xl font-black leading-tight text-slate-950">
              Bringing people and clinic services closer.
            </h2>
            <p className="mt-6 leading-8 text-slate-600">
              Managing appointments, communication and medical documents can
              feel complicated. Our goal is to make these everyday tasks more
              organized through a straightforward digital experience.
            </p>
            <p className="mt-4 leading-8 text-slate-600">
              We aim to support patients and clinic teams with tools that
              encourage smoother coordination, easier access and more
              convenient healthcare administration.
            </p>
          </div>

          <div className="rounded-[2rem] border border-blue-100 bg-[#f4f8ff] p-8 sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-700 text-3xl font-bold text-white shadow-lg shadow-blue-200">
              +
            </div>
            <h3 className="mt-7 text-2xl font-extrabold text-slate-900">
              A more organized healthcare experience
            </h3>
            <p className="mt-4 leading-7 text-slate-600">
              A shared digital workspace for appointment requests, patient
              interactions, clinic schedules and accessible records.
            </p>
            <div className="mt-7 h-2 overflow-hidden rounded-full bg-blue-100">
              <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-blue-700 to-cyan-500" />
            </div>
            <p className="mt-3 text-xs font-semibold text-slate-500">
              Designed around convenience and clarity
            </p>
          </div>
        </div>
      </section>

      {/* What we offer */}
      <section className="bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              WHAT WE OFFER
            </p>
            <h2 className="mt-4 text-4xl font-black text-slate-950">
              Everything in one place.
            </h2>
            <p className="mt-5 leading-7 text-slate-600">
              Useful tools designed to make clinic management and patient
              interactions more convenient.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2">
            {features.map((feature) => (
              <div
                key={feature.number}
                className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100/60"
              >
                <span className="text-sm font-black tracking-widest text-cyan-600">
                  {feature.number}
                </span>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-3 leading-7 text-slate-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div className="text-center">
          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
            WHAT GUIDES US
          </p>
          <h2 className="mt-4 text-4xl font-black text-slate-950">
            Our core values
          </h2>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {values.map((value) => (
            <div
              key={value.title}
              className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100/60"
            >
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-bold ${value.color}`}>
                {value.icon}
              </span>
              <h3 className="mt-6 text-xl font-extrabold text-slate-900">
                {value.title}
              </h3>
              <p className="mt-3 leading-7 text-slate-600">
                {value.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-blue-700 px-7 py-14 text-center text-white shadow-2xl shadow-blue-200 sm:px-12">
          <p className="text-xs font-bold uppercase tracking-[3px] text-blue-200">
            YOUR HEALTHCARE JOURNEY STARTS HERE
          </p>
          <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-black sm:text-4xl">
            Take the next step towards simpler clinic management.
          </h2>
          <p className="mx-auto mt-5 max-w-xl leading-7 text-blue-100">
            Create your account to explore the features available through
            ClinicPortal.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-blue-700 shadow-lg transition hover:-translate-y-1 hover:bg-blue-50"
          >
            Get Started →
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
            <p className="mt-1 text-sm text-slate-500">
              Care made simpler.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm font-semibold text-slate-500">
            <Link href="/" className="hover:text-blue-700">Home</Link>
            <Link href="/services" className="hover:text-blue-700">Services</Link>
            <Link href="/about" className="hover:text-blue-700">About us</Link>
            <Link href="/login" className="hover:text-blue-700">Sign in</Link>
          </div>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} ClinicPortal. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
