export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Safety & SOS Transparency</h1>
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        <strong>Important Notice:</strong> Triggering SOS in HOMIES KONNEKT notifies your trusted circle contacts only.
        It does <strong>not</strong> automatically contact police, ambulance, or emergency services (112 / 911 / 999).
        In a life-threatening emergency, always dial your local emergency number directly.
      </div>
      <div className="space-y-4 text-sm leading-relaxed text-chocolate-800 dark:text-cream-200">
        <p><strong>Confirmation & Cancel Flow:</strong> A deliberate hold-to-trigger confirmation prevents accidental pocket alerts, and you can cancel an active SOS at any time.</p>
        <p><strong>Permission-Respecting Snapshot:</strong> An SOS event includes your coordinates only when you have granted location permission and chosen to attach location.</p>
        <p><strong>False-Alarm & Abuse Protections:</strong> Rate limits, idempotency keys, and immutable audit trails protect circle members from alert fatigue and abuse.</p>
      </div>
    </div>
  )
}
