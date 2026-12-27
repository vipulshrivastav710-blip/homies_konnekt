export default function FeaturesPage() {
  const features = [
    ['Trusted Circles', 'Create separate circles for family, flatmates, or travel companions with per-circle sharing controls.'],
    ['Adaptive Live Map', 'Battery-aware location updates with accuracy radius, staleness indicators, and offline recovery.'],
    ['Place Alerts & Safe Arrival', 'PostGIS geofences with duplicate-suppression cooldowns so you get one clean arrival alert, not spam.'],
    ['Check-Ins', 'One-tap manual check-ins when you arrive safely—even if continuous background sharing is paused.'],
    ['Trusted SOS', 'Clear hold-to-confirm and cancel flow that alerts your circle with an optional location snapshot.'],
    ['Private Circle Chat', 'Encrypted-in-transit circle messaging backed by strict conversation-member RLS.'],
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Features Built for Everyday Peace of Mind</h1>
      <p className="mt-3 text-chocolate-700 dark:text-cream-300">
        Every capability in HOMIES KONNEKT is gated by explicit user consent and OS-compliant permissions.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {features.map(([title, desc]) => (
          <div key={title} className="rounded-2xl border border-cream-300 bg-cream-50 p-6 dark:border-chocolate-800 dark:bg-chocolate-900">
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-chocolate-700 dark:text-cream-300">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
