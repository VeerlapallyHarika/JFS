import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  FileLock2,
  FlaskConical,
  HeartPulse,
  Hospital,
  Lock,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui";
import { EMERGENCY_NUMBER } from "@/config/env";
import { Logo } from "@/components/common/Logo";

const STEPS = [
  {
    icon: HeartPulse,
    title: "Describe how you feel",
    body: "Tell us your symptoms in your own words, or pick them from a list. Add how long they have lasted and any reports you have.",
  },
  {
    icon: ShieldCheck,
    title: "Screened before anything runs",
    body: "Warning signs are checked first, so urgent situations are directed to emergency care immediately rather than waiting for processing.",
  },
  {
    icon: ScanSearch,
    title: "Get a structured next step",
    body: "Receive a plain-language recommendation, the factors behind it, what to watch for, and when to seek further care.",
  },
  {
    icon: Hospital,
    title: "Find the right care nearby",
    body: "Browse the Hyderabad hospital directory, compare specialties and booking options, and manage your appointments.",
  },
];

const SECURITY_POINTS = [
  {
    icon: FileLock2,
    title: "Your input is validated and screened",
    body: "Every entry and upload is checked for unsafe content before processing. Anything suspicious is quarantined and shown to you in plain language.",
  },
  {
    icon: Users,
    title: "You control what is shared",
    body: "Reports are only shared with a hospital or doctor when you grant consent, and you can revoke that consent at any time.",
  },
  {
    icon: Lock,
    title: "Access is checked on every request",
    body: "Clinical records are visible only to you and to professionals you have explicitly authorised. Frontend controls are backed by server-side checks.",
  },
  {
    icon: Sparkles,
    title: "Explanations, not verdicts",
    body: "You see the factors behind a recommendation and the uncertainties involved — not a fabricated confidence score or a claim of diagnosis.",
  },
];

const FEATURE_CARDS = [
  {
    icon: CalendarCheck,
    title: "Appointment management",
    body: "Book, reschedule or cancel appointments, join a waitlist when a slot opens, and track every update in one place.",
  },
  {
    icon: FlaskConical,
    title: "Medical report understanding",
    body: "Upload a PDF or image report and see extracted values laid out clearly, with reference ranges kept separate from any explanation.",
  },
  {
    icon: Stethoscope,
    title: "Care navigation",
    body: "Move from a recommended next step straight into hospital and doctor discovery, with verified contact and booking details.",
  },
];

const FAQS = [
  {
    q: "Does MediBridge AI diagnose medical conditions?",
    a: "No. MediBridge AI provides health information and helps you understand appropriate next steps. It does not diagnose conditions, prescribe treatment, or guarantee any outcome. Only a qualified healthcare professional can assess you in person.",
  },
  {
    q: "What happens in an emergency?",
    a: "Warning signs are checked before any other processing. If you report chest pain, severe breathing difficulty, stroke signs, uncontrolled bleeding or loss of consciousness, you are directed to emergency care immediately — you do not need to complete any form or upload anything first.",
  },
  {
    q: "Are the hospitals and doctors shown real?",
    a: "This build runs without a connected hospital directory, so every hospital, doctor, slot and booking shown is clearly labelled demonstration data. The interface is designed to accept a verified directory and a real provider integration when one is connected.",
  },
  {
    q: "Who can see my reports and assessments?",
    a: "Only you, plus any professional you explicitly authorise. Sharing a report with a provider requires an active consent, which you can withdraw at any time from the Privacy and Consent page.",
  },
  {
    q: "Can I rely on the recommendation instead of seeing a doctor?",
    a: "The recommendation is guidance about what is likely appropriate, based on the information you provided and approved safety rules. It cannot examine you, and it cannot rule out serious illness. When it suggests seeing a professional, please do.",
  },
];

export function HomePage() {
  return (
    <>
      {/* ---------------------------------------------------------------- */}
      {/* Hero                                                             */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden bg-surface-subtle">
        <div className="pointer-events-none absolute inset-0 grid-pattern opacity-60" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-[32rem] w-[32rem] rounded-full bg-gradient-to-br from-brand-200/40 to-azure-200/40 blur-3xl"
          aria-hidden="true"
        />

        <div className="container-page relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-2 lg:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
              <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />
              Patient-first health guidance and care navigation
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-navy-900 sm:text-5xl lg:text-6xl">
              Understand Your Health.{" "}
              <span className="gradient-brand-text">Find the Right Care.</span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-navy-600">
              MediBridge AI helps you understand health information, explore appropriate next
              steps, and connect with healthcare providers through a secure, patient-focused
              platform.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/assessment">
                <Button size="lg" iconRight={<ArrowRight className="h-5 w-5" aria-hidden="true" />}>
                  Start Health Assessment
                </Button>
              </Link>
              <Link to="/hospitals">
                <Button size="lg" variant="outline" iconLeft={<Hospital className="h-5 w-5" aria-hidden="true" />}>
                  Find Hospitals
                </Button>
              </Link>
            </div>

            <div className="mt-8 rounded-xl border border-navy-200 bg-white px-4 py-3">
              <p className="text-sm leading-relaxed text-navy-600">
                <strong className="font-semibold text-navy-900">Not an emergency service.</strong>{" "}
                If you have chest pain, severe breathing difficulty, stroke signs or uncontrolled
                bleeding, call <strong className="text-navy-900">{EMERGENCY_NUMBER}</strong> or go
                to the nearest emergency department now.
              </p>
            </div>
          </div>

          {/* Dashboard preview */}
          <div className="relative">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-navy-100 bg-surface-subtle px-5 py-3">
                <div className="flex items-center gap-2">
                  <Logo size="sm" asText />
                </div>
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                  Patient overview
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 p-5">
                <div className="rounded-xl border border-navy-100 bg-white p-3">
                  <p className="text-xs text-navy-500">Assessments</p>
                  <p className="mt-1 text-2xl font-bold text-navy-900">2</p>
                </div>
                <div className="rounded-xl border border-navy-100 bg-white p-3">
                  <p className="text-xs text-navy-500">Reports</p>
                  <p className="mt-1 text-2xl font-bold text-navy-900">3</p>
                </div>
                <div className="rounded-xl border border-navy-100 bg-white p-3">
                  <p className="text-xs text-navy-500">Upcoming</p>
                  <p className="mt-1 text-2xl font-bold text-navy-900">1</p>
                </div>
              </div>

              <div className="space-y-3 px-5 pb-5">
                <div className="rounded-xl border border-brand-200 bg-brand-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-brand-800">
                    <Stethoscope className="h-4 w-4" aria-hidden="true" />
                    Recommended next step
                  </div>
                  <p className="mt-2 text-sm font-medium text-navy-900">
                    Consult a doctor about persistent cough
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-navy-600">
                    Based on a dry cough lasting two weeks, without any emergency warning signs.
                  </p>
                </div>

                <div className="rounded-xl border border-navy-100 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-navy-900">Upcoming appointment</p>
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800">
                      Confirmed
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-navy-500">
                    Sanjeevani Multi-Speciality Hospital · Gachibowli
                  </p>
                  <p className="mt-1 text-xs text-navy-500">General Medicine · 10:30 am</p>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-navy-100 bg-white p-4">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-navy-600">
                    Input validated · Security screening passed · Shared with no one
                  </p>
                </div>
              </div>

              <div className="border-t border-navy-100 bg-amber-50 px-5 py-2.5">
                <p className="text-xs font-medium text-amber-900">
                  Illustrative preview — not a real patient record.
                </p>
              </div>
            </div>

            <div className="absolute -bottom-4 -left-4 hidden rounded-xl border border-navy-100 bg-white px-4 py-2.5 shadow-card sm:block">
              <p className="text-xs font-semibold text-navy-900">Reports read clearly</p>
              <p className="text-xs text-navy-500">Values kept separate from explanations</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How it works                                                     */}
      {/* ---------------------------------------------------------------- */}
      <section className="container-page py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">How it works</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            From how you feel to what to do next
          </h2>
          <p className="mt-4 text-navy-600">
            Four steps, designed so that urgent situations are never held up by a form.
          </p>
        </div>

        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="card card-hover relative p-6">
              <span className="absolute right-5 top-5 text-4xl font-bold text-navy-100" aria-hidden="true">
                {index + 1}
              </span>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <step.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-navy-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-600">{step.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 text-center">
          <Link to="/how-it-works">
            <Button variant="outline" iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
              See the full process
            </Button>
          </Link>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* HealthSecureAI                                                    */}
      {/* ---------------------------------------------------------------- */}
      <section className="bg-navy-900 py-16 text-white sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-300">
              HealthSecureAI
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Security is part of the clinical pathway
            </h2>
            <p className="mt-4 text-navy-200">
              Your health information deserves the same rigour as your care. Every input is
              validated and screened before it is processed, and every access decision is checked
              on the server.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {SECURITY_POINTS.map((point) => (
              <div key={point.title} className="rounded-2xl border border-navy-700 bg-navy-800/60 p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-700 text-brand-300">
                  <point.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold">{point.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-200">{point.body}</p>
              </div>
            ))}
          </div>

          <p className="mx-auto mt-10 max-w-3xl text-center text-sm leading-relaxed text-navy-300">
            Security screening tells you whether an input was processed safely. It is not
            evidence that a medical conclusion is correct — that comes from the information you
            provided and the approved safety rules applied to it.
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Hospital discovery                                                */}
      {/* ---------------------------------------------------------------- */}
      <section className="container-page py-16 sm:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
              Care discovery
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Find hospitals and doctors across Hyderabad
            </h2>
            <p className="mt-4 leading-relaxed text-navy-600">
              Search by specialty, locality or hospital name across areas including Secunderabad,
              Begumpet, Ameerpet, Kukatpally, Gachibowli, Madhapur, Banjara Hills, Jubilee Hills
              and Hitech City. Every listing shows where the information came from and when it
              was last verified.
            </p>

            <ul className="mt-6 space-y-3">
              {[
                "Verified directory listings are labelled distinctly from demonstration records",
                "Booking method is stated up front — external, by phone, or live integration",
                "Contact details and websites are shown only when verified",
                "Doctor profiles never invent qualifications or ratings",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-navy-700">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/hospitals">
                <Button iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  Browse hospitals
                </Button>
              </Link>
              <Link to="/doctors">
                <Button variant="outline">Browse doctors</Button>
              </Link>
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <Hospital className="h-5 w-5 text-brand-600" aria-hidden="true" />
              Sample result
            </div>
            <div className="mt-4 space-y-3">
              {[
                { name: "Sanjeevani Multi-Speciality Hospital", area: "Gachibowli", tag: "External booking" },
                { name: "Vaatsalya Heart & Vascular Institute", area: "Banjara Hills", tag: "Phone booking" },
                { name: "Trinetra Eye and Child Care Centre", area: "Kukatpally", tag: "No online booking" },
              ].map((hospital) => (
                <div key={hospital.name} className="rounded-xl border border-navy-100 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-navy-900">{hospital.name}</p>
                    <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      Demo
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-navy-500">{hospital.area} · Hyderabad</p>
                  <p className="mt-2 text-xs font-medium text-navy-600">{hospital.tag}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-navy-100 pt-3 text-xs text-navy-500">
              Demonstration records. No verified directory is connected in this build.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Appointments                                                      */}
      {/* ---------------------------------------------------------------- */}
      <section className="bg-surface-muted py-16 sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
              Appointments
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Booking that never claims more than it knows
            </h2>
            <p className="mt-4 text-navy-600">
              A booking is only shown as confirmed once the provider confirms it. Until then, you
              will see it as pending — with a clear explanation of what happens next.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {FEATURE_CARDS.map((feature) => (
              <div key={feature.title} className="card card-hover p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-azure-50 text-azure-700">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-navy-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Privacy and safety                                                */}
      {/* ---------------------------------------------------------------- */}
      <section className="container-page py-16 sm:py-20">
        <div className="card overflow-hidden">
          <div className="grid gap-0 lg:grid-cols-2">
            <div className="p-8 sm:p-10">
              <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
                Privacy and safety
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-900">
                Your information stays yours
              </h2>
              <p className="mt-4 leading-relaxed text-navy-600">
                MediBridge AI is built around consent. You decide what is stored, what is shared
                and for how long — and you can change those decisions at any time.
              </p>

              <dl className="mt-8 space-y-5">
                {[
                  {
                    dt: "Explicit consent for sharing",
                    dd: "Reports are shared with a provider only when you grant an active consent, and you can withdraw it whenever you choose.",
                  },
                  {
                    dt: "Clear access boundaries",
                    dd: "Your records are visible to you and to professionals you authorise. Administrators manage directory and operational data, not your clinical content.",
                  },
                  {
                    dt: "Honest delivery statuses",
                    dd: "Notifications show whether a message was queued, delivered or failed — we never claim an email or SMS arrived unless the backend reports it.",
                  },
                ].map((item) => (
                  <div key={item.dt}>
                    <dt className="text-sm font-semibold text-navy-900">{item.dt}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-navy-600">{item.dd}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="border-t border-navy-100 bg-surface-subtle p-8 sm:p-10 lg:border-l lg:border-t-0">
              <h3 className="text-lg font-bold text-navy-900">Important to know</h3>
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-navy-200 bg-white p-4">
                  <p className="text-sm leading-relaxed text-navy-700">
                    <strong className="font-semibold text-navy-900">Informational only.</strong>{" "}
                    MediBridge AI does not diagnose, prescribe or guarantee outcomes. It does not
                    replace a qualified healthcare professional.
                  </p>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="text-sm leading-relaxed text-red-900">
                    <strong className="font-semibold">Emergencies.</strong> Call{" "}
                    <strong>{EMERGENCY_NUMBER}</strong> or go to the nearest emergency department.
                    Online tools are not appropriate for emergencies.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm leading-relaxed text-amber-900">
                    <strong className="font-semibold">Demonstration build.</strong> Hospitals,
                    doctors, slots and bookings shown in this build are sample records, clearly
                    labelled throughout.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* FAQ                                                               */}
      {/* ---------------------------------------------------------------- */}
      <section className="bg-surface-muted py-16 sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
              Common questions
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Frequently asked questions
            </h2>
          </div>

          <div className="mx-auto mt-10 max-w-3xl divide-y divide-navy-100 overflow-hidden rounded-2xl border border-navy-100 bg-white">
            {FAQS.map((faq) => (
              <details key={faq.q} className="group px-5 py-4 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-navy-400 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-navy-600">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Closing CTA                                                       */}
      {/* ---------------------------------------------------------------- */}
      <section className="container-page py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl gradient-brand px-6 py-14 text-center text-white sm:px-12">
          <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Start with understanding, not guessing
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-white/90">
            Describe what you are feeling, get a structured next step, and find appropriate care
            nearby — all through one secure, patient-focused platform.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/assessment">
              <Button
                size="lg"
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:bg-white/20"
                iconRight={<ArrowRight className="h-5 w-5" aria-hidden="true" />}
              >
                Start Health Assessment
              </Button>
            </Link>
            <Link to="/hospitals">
              <Button
                size="lg"
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:bg-white/20"
              >
                Find Hospitals
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
