
import Link from "next/link";

const services = [
  {
    icon: "✚",
    title: "General Consultation",
    description: "Expert medical advice and routine health checkups.",
    color: "bg-blue-50 text-blue-700",
  },
  {
    icon: "♡",
    title: "Cardiology",
    description: "Heart health care with experienced specialists.",
    color: "bg-rose-50 text-rose-600",
  },
  {
    icon: "✧",
    title: "Dental Care",
    description: "Complete dental checkups and oral health services.",
    color: "bg-cyan-50 text-cyan-700",
  },
  {
    icon: "▣",
    title: "Health Screening",
    description: "Preventive health checks for a healthier future.",
    color: "bg-emerald-50 text-emerald-700",
  },
];

const features = [
  {
    icon: "◷",
    title: "Easy Appointment Booking",
    text: "Find doctors and request appointments online.",
  },
  {
    icon: "▣",
    title: "Secure Medical Records",
    text: "Access your medical documents in one place.",
  },
  {
    icon: "♡",
    title: "Personalized Patient Care",
    text: "Stay updated with your appointments and care.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-800">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <nav className="relative mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-5 lg:px-8">

          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-red-600 shadow-sm sm:h-11 sm:w-11">
              +
            </span>

            <span>
              <span className="block text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                Clinic<span className="text-blue-700">Portal</span>
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-[1.5px] text-slate-400 sm:text-[10px]">
                Care made simpler
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#home" className="transition hover:text-blue-700">
              Home
            </a>
            <a href="#services" className="transition hover:text-blue-700">
              Services
            </a>
            <Link href="/about" className="transition hover:text-blue-700">
              About us
            </Link>
            <Link href="/contact" className="transition hover:text-blue-700">
              Contact
            </Link>
          </div>

          {/* Mobile Hamburger Menu */}
          <details className="group relative md:hidden">
            <summary
              aria-label="Open navigation menu"
              className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-xl border border-slate-200 text-xl font-bold text-slate-700 transition hover:bg-blue-50 [&::-webkit-details-marker]:hidden"
            >
              <span className="group-open:hidden">☰</span>
              <span className="hidden group-open:inline">✕</span>
            </summary>

            <div className="absolute right-0 top-14 z-[60] w-60 rounded-2xl border border-slate-100 bg-white p-3 shadow-2xl shadow-slate-900/10">
              <div className="mb-2 border-b border-slate-100 px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                  Navigation
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Explore ClinicPortal
                </p>
              </div>

              <div className="flex flex-col gap-1 text-sm font-semibold text-slate-700">
                <a
                  href="#home"
                  className="rounded-xl px-4 py-3 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  Home
                </a>

                <a
                  href="#services"
                  className="rounded-xl px-4 py-3 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  Services
                </a>

                <Link
                  href="/about"
                  className="rounded-xl px-4 py-3 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  About us
                </Link>

                <Link
                  href="/contact"
                  className="rounded-xl px-4 py-3 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  Contact
                </Link>

                <Link
                  href="/login"
                  className="rounded-xl px-4 py-3 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  Sign in
                </Link>

                <Link
                  href="/register"
                  className="mt-2 rounded-xl bg-blue-700 px-4 py-3 text-center font-bold text-white transition hover:bg-blue-800"
                >
                  Get Started →
                </Link>
              </div>
            </div>
          </details>

          {/* Desktop Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="hidden rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 sm:block"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="rounded-xl bg-blue-700 px-3 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-800 sm:px-4 sm:py-3 sm:text-sm"
            >
              Get Started <span className="ml-1">→</span>
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section id="home" className="relative overflow-hidden bg-[#f4f8ff]">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-cyan-100/60 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:py-28 lg:grid-cols-2 lg:px-8">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-bold text-blue-800 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              YOUR HEALTH, OUR PRIORITY
            </div>

            <h1 className="max-w-2xl text-5xl font-black leading-[1.12] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">
              Better healthcare.
              <span className="mt-2 block text-blue-700">
                Simpler for you.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              Take control of your healthcare journey. Book appointments,
              connect with clinicians and manage your medical records — all
              in one secure place.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/register"
                className="rounded-xl bg-blue-700 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-1 hover:bg-blue-800"
              >
                Book an Appointment <span className="ml-2">→</span>
              </Link>

              <Link
                href="/services"
                className="rounded-xl border border-slate-200 bg-white px-7 py-4 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
              >
                Explore Services
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-6 border-t border-blue-100 pt-7">
              <div>
                <p className="text-2xl font-black text-slate-900">24/7</p>
                <p className="text-xs text-slate-500">Portal access</p>
              </div>

              <div className="h-10 w-px bg-blue-100" />

              <div>
                <p className="text-2xl font-black text-slate-900">Secure</p>
                <p className="text-xs text-slate-500">Patient records</p>
              </div>

              <div className="h-10 w-px bg-blue-100" />

              <div>
                <p className="text-2xl font-black text-slate-900">Simple</p>
                <p className="text-xs text-slate-500">Online booking</p>
              </div>
            </div>
          </div>

          {/* Hero illustration */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-8 rounded-full bg-blue-200/50 blur-3xl" />

            <div className="relative rounded-[2.5rem] border border-white bg-gradient-to-br from-blue-100 via-white to-cyan-100 p-5 shadow-2xl shadow-blue-200/60 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                    Your care dashboard
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900">
                    Welcome back!
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-red-600 shadow">
                  +
                </div>
              </div>

              <div className="my-7 rounded-3xl bg-blue-700 p-6 text-white shadow-xl shadow-blue-200">
                <p className="text-sm text-blue-100">Your health matters</p>
                <p className="mt-2 text-2xl font-extrabold">
                  Care that puts you first.
                </p>

                <div className="mt-5 flex items-center justify-between">
                  <span className="text-xs text-blue-100">
                    Manage your healthcare online
                  </span>
                  <span className="rounded-full bg-white/20 px-3 py-2 text-xl">
                    ♡
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white p-5 shadow-sm">
                  <span className="text-2xl text-blue-700">▦</span>
                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Appointments
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Book and manage visits
                  </p>
                </div>

                <div className="rounded-2xl bg-white p-5 shadow-sm">
                  <span className="text-2xl text-emerald-600">▤</span>
                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Medical records
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Your files, in one place
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-blue-50 bg-white p-4 shadow-sm">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-600">
                  ✓
                </span>

                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Your care, organized
                  </p>
                  <p className="text-xs text-slate-500">
                    Stay connected with your clinic
                  </p>
                </div>

                <span className="ml-auto text-blue-700">→</span>
              </div>
            </div>

            <div className="absolute -left-5 top-1/3 hidden rounded-2xl bg-white p-4 shadow-xl sm:block">
              <span className="text-xl">♡</span>
              <p className="mt-1 text-xs font-bold text-slate-800">
                Patient first
              </p>
            </div>

            <div className="absolute -right-4 bottom-10 hidden rounded-2xl bg-white p-4 shadow-xl sm:block">
              <span className="text-xl font-bold text-red-600">✚</span>
              <p className="mt-1 text-xs font-bold text-slate-800">
                Quality care
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="mx-auto max-w-7xl px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
            What we offer
          </p>

          <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            Healthcare services for every need
          </h2>

          <p className="mt-4 leading-7 text-slate-500">
            Explore essential healthcare services designed to make your care
            journey easier.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <div
              key={service.title}
              className="group rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-blue-100 hover:shadow-xl hover:shadow-blue-100/60"
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-bold ${service.color}`}
              >
                {service.icon}
              </div>

              <h3 className="mt-6 text-lg font-extrabold text-slate-900">
                {service.title}
              </h3>

              <p className="mt-3 min-h-16 text-sm leading-6 text-slate-500">
                {service.description}
              </p>

              <Link
                href="/services"
                className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-blue-700"
              >
                Explore service
                <span className="transition group-hover:translate-x-1">→</span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* About / Features */}
      <section id="about" className="bg-[#f5f8fc] py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              Why Clinic Portal
            </p>

            <h2 className="mt-4 text-3xl font-black leading-tight text-slate-950 sm:text-4xl">
              A smarter way to manage your healthcare.
            </h2>

            <p className="mt-6 max-w-xl leading-8 text-slate-600">
              From booking your next appointment to accessing important
              medical documents, Clinic Portal brings your essential
              healthcare interactions together.
            </p>

            <Link
              href="/register"
              className="mt-8 inline-flex rounded-xl bg-blue-700 px-6 py-4 text-sm font-bold text-white transition hover:bg-blue-800"
            >
              Get started today →
            </Link>
          </div>

          <div className="space-y-5">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="flex gap-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:shadow-lg"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-2xl font-bold text-blue-700">
                  {feature.icon}
                </div>

                <div>
                  <h3 className="font-extrabold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {feature.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-blue-800 px-7 py-14 text-center text-white shadow-2xl shadow-blue-200 sm:px-14">
          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-200">
            Your health journey starts here
          </p>

          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-black sm:text-4xl">
            Ready to make healthcare simpler?
          </h2>

          <p className="mx-auto mt-5 max-w-xl leading-7 text-blue-100">
            Create your patient account and manage your appointments and
            medical records in one place.
          </p>

          <Link
            href="/register"
            className="mt-8 inline-flex rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-blue-800 transition hover:-translate-y-1 hover:bg-blue-50"
          >
            Create your account →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="border-t border-slate-100 bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="sm:col-span-2">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-2xl font-bold text-red-600">
                +
              </span>

              <span className="text-xl font-extrabold">
                Clinic<span className="text-blue-400">Portal</span>
              </span>
            </div>

            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
              Making healthcare access simpler, more organized and more
              convenient for patients and clinic teams.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Quick links</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link href="/services" className="hover:text-white">Our services</Link>
              <Link href="/login" className="hover:text-white">Patient login</Link>
              <Link href="/register" className="hover:text-white">Create account</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold">Portal</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link href="/appointments" className="hover:text-white">Appointments</Link>
              <Link href="/documents" className="hover:text-white">Medical documents</Link>
              <Link href="/enquiries" className="hover:text-white">Patient enquiries</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Clinic Portal. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
