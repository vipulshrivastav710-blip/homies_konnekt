'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { Shield, Sun, Moon, Menu, X } from 'lucide-react'

const navLinks = [
  { href: '/features', label: 'Features' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/safety', label: 'Safety & SOS' },
  { href: '/faq', label: 'FAQs' },
  { href: '/contact', label: 'Contact' },
]

export function Navbar() {
  const [dark, setDark] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <header className="sticky top-0 z-40 border-b border-cream-300 bg-cream-50/90 backdrop-blur dark:border-chocolate-800 dark:bg-chocolate-950/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-chocolate-800 text-mint-400">
            <Shield className="h-5 w-5" />
          </span>
          <span className="text-base font-bold tracking-tight text-chocolate-950 dark:text-cream-100">
            HOMIES KONNEKT
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-chocolate-700 transition hover:text-mint-700 dark:text-cream-200 dark:hover:text-mint-400"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-label="Toggle color theme"
            className="rounded-xl border border-cream-300 p-2 text-chocolate-800 hover:bg-cream-200 dark:border-chocolate-700 dark:text-cream-200 dark:hover:bg-chocolate-800"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            href="/admin"
            className="hidden rounded-xl border border-chocolate-300 px-3.5 py-2 text-sm font-semibold text-chocolate-800 hover:bg-cream-200 dark:border-chocolate-700 dark:text-cream-100 dark:hover:bg-chocolate-800 sm:inline-flex"
          >
            Admin
          </Link>
          <Link
            href="/#waitlist"
            className="rounded-xl bg-mint-600 px-4 py-2 text-sm font-semibold text-cream-50 hover:bg-mint-700 dark:bg-mint-400 dark:text-mint-950 dark:hover:bg-mint-300"
          >
            Join Waitlist
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="rounded-xl border border-cream-300 p-2 md:hidden dark:border-chocolate-700"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-cream-300 bg-cream-50 px-4 py-4 md:hidden dark:border-chocolate-800 dark:bg-chocolate-950">
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="text-sm font-medium text-chocolate-800 dark:text-cream-100"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="text-sm font-semibold text-mint-700 dark:text-mint-400"
            >
              Admin Console
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
