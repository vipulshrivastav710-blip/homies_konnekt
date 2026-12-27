export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Privacy Architecture</h1>
      <p className="text-chocolate-700 dark:text-cream-300">
        HOMIES KONNEKT is engineered around data minimization, explicit consent records, and server-side Row Level Security (RLS).
      </p>
      <ul className="list-disc space-y-3 pl-5 text-sm leading-relaxed text-chocolate-800 dark:text-cream-200">
        <li><strong>Separate Latest vs. History:</strong> Your latest location is stored separately from optional, sampled history (30-day default retention).</li>
        <li><strong>No Unrestricted Admin Access:</strong> Support and admin staff cannot browse private user locations. Emergency/support access requires an audited break-glass workflow.</li>
        <li><strong>One-Tap Pause Sharing:</strong> Instantly pause sharing across all circles or toggle individual circles off.</li>
        <li><strong>Self-Service Export & Deletion:</strong> Export your data bundle or permanently delete your account from the app at any time.</li>
      </ul>
    </div>
  )
}
