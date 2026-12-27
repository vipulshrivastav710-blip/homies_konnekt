'use client'

import { useState } from 'react'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export function WaitlistForm() {
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [city, setCity] = useState('')
  const [platform, setPlatform] = useState<'both' | 'android' | 'ios'>('both')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return

    setStatus('submitting')
    setMessage('')

    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.from('waitlist_leads').insert({
          email: email.trim().toLowerCase(),
          full_name: fullName.trim() || null,
          city: city.trim() || null,
          platform_interest: platform,
        })
        if (error) throw error
      }
      setStatus('done')
      setMessage('You are on the early-access waitlist. Thank you!')
      setEmail('')
      setFullName('')
      setCity('')
    } catch (err: unknown) {
      setStatus('error')
      setMessage(err instanceof Error ? err.message : 'Unable to join waitlist right now.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
      <input
        type="text"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        placeholder="Full name"
        className="rounded-xl border border-cream-400 bg-cream-50 px-4 py-3 text-sm text-chocolate-950 outline-none focus:border-mint-600 dark:border-chocolate-700 dark:bg-chocolate-900 dark:text-cream-100"
      />
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        className="rounded-xl border border-cream-400 bg-cream-50 px-4 py-3 text-sm text-chocolate-950 outline-none focus:border-mint-600 dark:border-chocolate-700 dark:bg-chocolate-900 dark:text-cream-100"
      />
      <input
        type="text"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        placeholder="City (e.g. Gurugram)"
        className="rounded-xl border border-cream-400 bg-cream-50 px-4 py-3 text-sm text-chocolate-950 outline-none focus:border-mint-600 dark:border-chocolate-700 dark:bg-chocolate-900 dark:text-cream-100"
      />
      <select
        value={platform}
        onChange={(e) => setPlatform(e.target.value as 'both' | 'android' | 'ios')}
        aria-label="Mobile platform"
        className="rounded-xl border border-cream-400 bg-cream-50 px-4 py-3 text-sm text-chocolate-950 outline-none focus:border-mint-600 dark:border-chocolate-700 dark:bg-chocolate-900 dark:text-cream-100"
      >
        <option value="both">Android & iOS</option>
        <option value="android">Android</option>
        <option value="ios">iOS</option>
      </select>
      <button
        type="submit"
        disabled={status === 'submitting'}
        className="sm:col-span-2 rounded-xl bg-chocolate-800 px-5 py-3 text-sm font-semibold text-cream-50 transition hover:bg-chocolate-700 disabled:opacity-60 dark:bg-mint-400 dark:text-mint-950 dark:hover:bg-mint-300"
      >
        {status === 'submitting' ? 'Submitting...' : 'Request Early Access'}
      </button>
      {message && (
        <p className={`sm:col-span-2 text-sm ${status === 'error' ? 'text-red-600' : 'text-mint-700 dark:text-mint-400'}`}>
          {message}
        </p>
      )}
    </form>
  )
}
