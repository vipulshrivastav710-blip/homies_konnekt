'use client'

import { useEffect, useState } from 'react'
import { ShieldAlert, Users, CircleDot, Flag, Activity, FileText, Lock } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

type Role = 'super_admin' | 'admin' | 'moderator' | 'member'
type Tab = 'health' | 'users' | 'circles' | 'reports' | 'support' | 'audit'

interface AdminProfile {
  id: string
  username: string
  full_name: string
  is_suspended: boolean
  created_at: string
}

interface AdminCircle {
  id: string
  name: string
  is_active: boolean
  created_at: string
}

interface AdminReport {
  id: string
  entity_type: string
  reason: string
  status: string
  created_at: string
}

interface AuditEntry {
  id: string
  action: string
  target_type: string
  created_at: string
}

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<Tab>('health')
  const [role, setRole] = useState<Role | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [users, setUsers] = useState<AdminProfile[]>([])
  const [circles, setCircles] = useState<AdminCircle[]>([])
  const [reports, setReports] = useState<AdminReport[]>([])
  const [audits, setAudits] = useState<AuditEntry[]>([])

  useEffect(() => {
    async function load() {
      if (!isSupabaseConfigured) {
        setError('Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.')
        setLoading(false)
        return
      }
      const { data: sessionData } = await supabase.auth.getSession()
      const userId = sessionData.session?.user?.id
      if (!userId) {
        setError('Sign in required to access the staff admin console.')
        setLoading(false)
        return
      }

      const { data: roles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)

      const priority: Role[] = ['super_admin', 'admin', 'moderator', 'member']
      const found = (roles ?? []).map((r) => r.role as Role)
      const resolved = priority.find((p) => found.includes(p)) ?? 'member'
      setRole(resolved)

      if (!['super_admin', 'admin', 'moderator'].includes(resolved)) {
        setError('Access denied: moderator, admin, or super_admin role required.')
        setLoading(false)
        return
      }

      // Least-privilege queries: NEVER query locations_latest or location_history here
      const [uRes, cRes, rRes, aRes] = await Promise.all([
        supabase.from('profiles').select('id, username, full_name, is_suspended, created_at').limit(100),
        supabase.from('circles').select('id, name, is_active, created_at').limit(100),
        supabase.from('reports').select('id, entity_type, reason, status, created_at').order('created_at', { ascending: false }).limit(50),
        supabase.from('audit_logs').select('id, action, target_type, created_at').order('created_at', { ascending: false }).limit(50),
      ])

      setUsers((uRes.data ?? []) as AdminProfile[])
      setCircles((cRes.data ?? []) as AdminCircle[])
      setReports((rRes.data ?? []) as AdminReport[])
      setAudits((aRes.data ?? []) as AuditEntry[])
      setLoading(false)
    }

    void load()
  }, [])

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-sm">Verifying staff session...</div>
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-6 dark:border-chocolate-800 dark:bg-chocolate-900">
          <div className="flex items-center gap-2 text-amber-600">
            <ShieldAlert className="h-5 w-5" />
            <h1 className="text-lg font-semibold">Protected Admin Console</h1>
          </div>
          <p className="mt-2 text-sm text-chocolate-700 dark:text-cream-300">{error}</p>
        </div>
      </div>
    )
  }

  const tabs: { id: Tab; label: string; icon: typeof Activity }[] = [
    { id: 'health', label: 'System Health', icon: Activity },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'circles', label: 'Circles', icon: CircleDot },
    { id: 'reports', label: 'Abuse Reports', icon: Flag },
    { id: 'support', label: 'Support & Break-Glass', icon: Lock },
    { id: 'audit', label: 'Audit Logs', icon: FileText },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-300 pb-6 dark:border-chocolate-800">
        <div>
          <h1 className="text-2xl font-bold">HOMIES KONNEKT Admin Console</h1>
          <p className="text-xs text-chocolate-600 dark:text-cream-400">
            Role: <span className="font-semibold uppercase">{role}</span> · Least-Privilege Mode (Private locations isolated)
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-chocolate-800 text-cream-50 dark:bg-mint-400 dark:text-mint-950'
                : 'border border-cream-300 text-chocolate-700 dark:border-chocolate-700 dark:text-cream-200'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-cream-300 bg-cream-50 p-6 dark:border-chocolate-800 dark:bg-chocolate-900">
        {tab === 'health' && (
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-cream-200/70 p-4 dark:bg-chocolate-800">
              <p className="text-xs text-chocolate-600 dark:text-cream-400">Users</p>
              <p className="mt-1 text-2xl font-bold">{users.length}</p>
            </div>
            <div className="rounded-xl bg-cream-200/70 p-4 dark:bg-chocolate-800">
              <p className="text-xs text-chocolate-600 dark:text-cream-400">Circles</p>
              <p className="mt-1 text-2xl font-bold">{circles.length}</p>
            </div>
            <div className="rounded-xl bg-cream-200/70 p-4 dark:bg-chocolate-800">
              <p className="text-xs text-chocolate-600 dark:text-cream-400">Open Reports</p>
              <p className="mt-1 text-2xl font-bold">{reports.filter((r) => r.status === 'pending').length}</p>
            </div>
            <div className="rounded-xl bg-cream-200/70 p-4 dark:bg-chocolate-800">
              <p className="text-xs text-chocolate-600 dark:text-cream-400">Audit Events</p>
              <p className="mt-1 text-2xl font-bold">{audits.length}</p>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-2 text-sm">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between border-b border-cream-200 py-2 dark:border-chocolate-800">
                <span>@{u.username} — {u.full_name}</span>
                <span className="text-xs">{u.is_suspended ? 'Suspended' : 'Active'}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'circles' && (
          <div className="space-y-2 text-sm">
            {circles.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b border-cream-200 py-2 dark:border-chocolate-800">
                <span>{c.name}</span>
                <span className="text-xs">{c.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'reports' && (
          <div className="space-y-2 text-sm">
            {reports.map((r) => (
              <div key={r.id} className="flex items-center justify-between border-b border-cream-200 py-2 dark:border-chocolate-800">
                <span>[{r.entity_type}] {r.reason}</span>
                <span className="text-xs uppercase">{r.status}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'support' && (
          <p className="text-sm text-chocolate-700 dark:text-cream-300">
            Private user locations are inaccessible by default. Emergency support access requires an audited
            break-glass ticket logged to <code>break_glass_requests</code> and <code>audit_logs</code>.
          </p>
        )}

        {tab === 'audit' && (
          <div className="space-y-2 text-sm">
            {audits.map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b border-cream-200 py-2 dark:border-chocolate-800">
                <span>{a.action} ({a.target_type})</span>
                <span className="text-xs">{new Date(a.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
