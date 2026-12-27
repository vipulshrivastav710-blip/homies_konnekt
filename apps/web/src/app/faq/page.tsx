export default function FaqPage() {
  const faqs = [
    ['Can my family see my location if I pause sharing?', 'No. Pausing sharing updates your status immediately and blocks circle reads at the database RLS layer.'],
    ['Can HOMIES KONNEKT admins see where I am?', 'No. Admin dashboards are isolated from location tables by default and enforce least-privilege access.'],
    ['Does SOS call 112 or 911?', 'No. SOS alerts your trusted circle contacts only. Always call local emergency services directly in an emergency.'],
    ['How does battery usage stay low?', 'Mobile clients use OS-native geofencing and adaptive sampling based on motion and low-power mode.'],
  ]

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Frequently Asked Questions</h1>
      <div className="mt-8 space-y-4">
        {faqs.map(([q, a]) => (
          <div key={q} className="rounded-2xl border border-cream-300 bg-cream-50 p-5 dark:border-chocolate-800 dark:bg-chocolate-900">
            <h2 className="text-base font-semibold">{q}</h2>
            <p className="mt-2 text-sm text-chocolate-700 dark:text-cream-300">{a}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
