import Link from 'next/link'
import { MapPin, ShieldCheck, BellRing, PauseCircle, Users, Lock } from 'lucide-react'
import { WaitlistForm } from '@/components/WaitlistForm'

const pillars = [
  {
    icon: MapPin,
    title: 'Map-First Clarity',
    desc: 'See your trusted family and circle on a calm, uncluttered live map—with clear last-seen timestamps and accuracy.',
  },
  {
    icon: PauseCircle,
    title: 'One-Tap Pause & Per-Circle Consent',
    desc: 'Share with your family circle while pausing or limiting sharing with other circles at any time.',
  },
  {
    icon: BellRing,
    title: 'Trusted SOS & Place Alerts',
    desc: 'Confirm-to-send SOS alerts notify your trusted circle contacts immediately—without ever misleadingly claiming 112/911 dispatch.',
  },
  {
    icon: Lock,
    title: 'Least-Privilege Privacy',
    desc: 'Row Level Security enforces circle membership and active consent. Even platform admins cannot browse private user locations.',
  },
]

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-mint-300 bg-mint-50 px-3.5 py-1 text-xs font-semibold text-mint-800 dark:border-mint-800 dark:bg-mint-950 dark:text-mint-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Built by VYOM Websolutions · Gurugram, India
          </span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-chocolate-950 dark:text-cream-100 sm:text-5xl">
            Know your people are safe, without surveillance.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-chocolate-700 dark:text-cream-200 sm:text-lg">
            HOMIES KONNEKT is a privacy-first family and trusted-circle location platform.
            Consent-enforced sharing, safe-arrival check-ins, and clear SOS alerts—built with
            calm, everyday simplicity.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="#waitlist"
              className="rounded-xl bg-mint-600 px-6 py-3 text-sm font-semibold text-cream-50 hover:bg-mint-700 dark:bg-mint-400 dark:text-mint-950"
            >
              Join Early Access Waitlist
            </Link>
            <Link
              href="/privacy"
              className="rounded-xl border border-chocolate-300 px-6 py-3 text-sm font-semibold text-chocolate-800 hover:bg-cream-200 dark:border-chocolate-700 dark:text-cream-100 dark:hover:bg-chocolate-800"
            >
              How Privacy Works
            </Link>
          </div>
        </div>

        {/* Clean Map-First Concept Card */}
        <div className="rounded-3xl border border-cream-300 bg-cream-50 p-6 shadow-sm dark:border-chocolate-800 dark:bg-chocolate-900">
          <div className="flex items-center justify-between border-b border-cream-200 pb-4 dark:border-chocolate-800">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-mint-600 dark:text-mint-400" />
              <div>
                <p className="text-sm font-semibold">Family Circle</p>
                <p className="text-xs text-chocolate-600 dark:text-cream-400">3 members · Consent active</p>
              </div>
            </div>
            <span className="rounded-full bg-mint-100 px-3 py-1 text-xs font-semibold text-mint-800 dark:bg-mint-950 dark:text-mint-300">
              Sharing On
            </span>
          </div>

          <div className="mt-5 grid gap-3">
            <div className="flex items-center justify-between rounded-2xl bg-cream-200/70 p-4 dark:bg-chocolate-800/70">
              <div>
                <p className="text-sm font-semibold">Home · Gurugram</p>
                <p className="text-xs text-chocolate-600 dark:text-cream-300">Arrived safely · 2 mins ago</p>
              </div>
              <span className="text-xs font-medium text-mint-700 dark:text-mint-400">±12m</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-cream-200/70 p-4 dark:bg-chocolate-800/70">
              <div>
                <p className="text-sm font-semibold">Commute Check-In</p>
                <p className="text-xs text-chocolate-600 dark:text-cream-300">Battery 82% · Last seen just now</p>
              </div>
              <span className="text-xs font-medium text-chocolate-700 dark:text-cream-300">Live</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50/70 p-4 dark:border-red-900/50 dark:bg-red-950/30">
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-300">SOS Confirmation Flow</p>
                <p className="text-xs text-red-600/90 dark:text-red-300/80">Notifies trusted circle contacts only</p>
              </div>
              <span className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">Hold 2s</span>
            </div>
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="border-t border-cream-300 bg-cream-50 py-16 dark:border-chocolate-800 dark:bg-chocolate-900/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Designed for trust, not tracking</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map((p) => (
              <div
                key={p.title}
                className="rounded-2xl border border-cream-300 bg-cream-100 p-5 dark:border-chocolate-800 dark:bg-chocolate-900"
              >
                <p.icon className="h-6 w-6 text-mint-600 dark:text-mint-400" />
                <h3 className="mt-4 text-base font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-chocolate-700 dark:text-cream-300">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Waitlist */}
      <section id="waitlist" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-cream-300 bg-cream-50 p-8 dark:border-chocolate-800 dark:bg-chocolate-900">
          <h2 className="text-2xl font-bold">Join the HOMIES KONNEKT Waitlist</h2>
          <p className="mt-2 text-sm text-chocolate-700 dark:text-cream-300">
            Early access for Android & iOS beta testing. No spam, ever.
          </p>
          <div className="mt-6">
            <WaitlistForm />
          </div>
        </div>
      </section>
    </div>
  )
}
