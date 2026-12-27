import Link from 'next/link'

export function Footer() {
  return (
    <footer className="border-t border-cream-300 bg-cream-200/60 dark:border-chocolate-800 dark:bg-chocolate-900/50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="text-base font-bold text-chocolate-950 dark:text-cream-100">HOMIES KONNEKT</p>
          <p className="mt-2 text-sm text-chocolate-700 dark:text-cream-300">
            Privacy-first family and trusted-circle location sharing.
          </p>
          <p className="mt-3 text-xs text-chocolate-600 dark:text-cream-400">
            VYOM Websolutions Private Limited
            <br />
            Planned Registered Office: Gurugram, Haryana, India
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-chocolate-900 dark:text-cream-100">Product</p>
          <ul className="mt-3 space-y-2 text-sm text-chocolate-700 dark:text-cream-300">
            <li><Link href="/features" className="hover:text-mint-700">Features</Link></li>
            <li><Link href="/privacy" className="hover:text-mint-700">Privacy Architecture</Link></li>
            <li><Link href="/safety" className="hover:text-mint-700">Safety & SOS</Link></li>
            <li><Link href="/faq" className="hover:text-mint-700">FAQs</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-chocolate-900 dark:text-cream-100">Legal & Trust</p>
          <ul className="mt-3 space-y-2 text-sm text-chocolate-700 dark:text-cream-300">
            <li><Link href="/legal/privacy" className="hover:text-mint-700">Privacy Policy</Link></li>
            <li><Link href="/legal/terms" className="hover:text-mint-700">Terms of Service</Link></li>
            <li><Link href="/contact" className="hover:text-mint-700">Contact & Support</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-chocolate-900 dark:text-cream-100">Mobile Apps</p>
          <p className="mt-3 text-xs text-chocolate-700 dark:text-cream-300">
            Android (Google Play) and iOS (App Store) builds are in active pre-release verification.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <span className="inline-flex items-center justify-center rounded-xl border border-cream-400 px-3 py-2 text-xs font-medium text-chocolate-800 dark:border-chocolate-700 dark:text-cream-200">
              Google Play — Coming Soon
            </span>
            <span className="inline-flex items-center justify-center rounded-xl border border-cream-400 px-3 py-2 text-xs font-medium text-chocolate-800 dark:border-chocolate-700 dark:text-cream-200">
              Apple App Store — Coming Soon
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-cream-300 py-4 text-center text-xs text-chocolate-600 dark:border-chocolate-800 dark:text-cream-400">
        © {new Date().getFullYear()} VYOM Websolutions Private Limited. All rights reserved.
      </div>
    </footer>
  )
}
