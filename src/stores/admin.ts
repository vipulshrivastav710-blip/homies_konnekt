import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_PROFILES, SEED_INVITATIONS, SEED_REPORTS, SEED_ANNOUNCEMENTS } from '../lib/mockData'
import type { Announcement, AuditLog, ContentReport, Invitation, Profile, UserRole } from '../types'
import { useAuthStore } from './auth'

function makeInvitationCode() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return `HC-${Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

export const useAdminStore = defineStore('admin', () => {
  const usePreviewData = import.meta.env.DEV && !isSupabaseConfigured
  const members = ref<Profile[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_PROFILES)) : [])
  const invitations = ref<Invitation[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_INVITATIONS)) : [])
  const reports = ref<ContentReport[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_REPORTS)) : [])
  const announcements = ref<Announcement[]>(usePreviewData ? JSON.parse(JSON.stringify(SEED_ANNOUNCEMENTS)) : [])
  const auditLogs = ref<AuditLog[]>([])
  const isLoading = ref(false)

  const stats = computed(() => ({
    totalMembers: members.value.length,
    activeMembers: members.value.filter(member => member.is_online).length,
    pendingInvites: invitations.value.filter(invite => invite.status === 'active').length,
    activeReports: reports.value.filter(report => report.status === 'pending').length
  }))

  function requireStaff(allowedRoles: UserRole[] = ['super_admin', 'admin', 'moderator']) {
    const auth = useAuthStore()
    if (!auth.isAuthenticated || !allowedRoles.includes(auth.userRole)) {
      throw new Error('You are not authorized to perform this admin action.')
    }
  }

  async function loadDashboard() {
    requireStaff()
    if (!isSupabaseConfigured) return

    isLoading.value = true
    try {
      const results = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('user_roles').select('user_id, role'),
        supabase.from('invitations').select('*').order('created_at', { ascending: false }),
        supabase.from('reports').select('*').order('created_at', { ascending: false }),
        supabase.from('announcements').select('*').order('created_at', { ascending: false }),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100)
      ])
      const failed = results.find(result => result.error)
      if (failed?.error) throw failed.error

      const [profileResult, roleResult, invitationResult, reportResult, announcementResult, auditResult] = results
      const roleByUser = new Map<string, UserRole>()
      const priority: UserRole[] = ['super_admin', 'admin', 'moderator', 'member']
      for (const row of roleResult.data || []) {
        const role = row.role as UserRole
        const current = roleByUser.get(row.user_id) || 'member'
        if (priority.indexOf(role) < priority.indexOf(current)) roleByUser.set(row.user_id, role)
      }

      members.value = (profileResult.data || []).map(profile => ({
        ...profile,
        role: roleByUser.get(profile.id) || 'member'
      }))
      invitations.value = (invitationResult.data || []) as Invitation[]
      reports.value = (reportResult.data || []) as ContentReport[]
      announcements.value = (announcementResult.data || []) as Announcement[]

      const profilesById = new Map(members.value.map(member => [member.id, member]))
      auditLogs.value = (auditResult.data || []).map(log => ({
        ...log,
        actor: log.actor_id ? profilesById.get(log.actor_id) : undefined
      })) as AuditLog[]
    } finally {
      isLoading.value = false
    }
  }

  async function logAudit(action: string, targetType: string, targetId?: string, details?: Record<string, unknown>) {
    requireStaff()
    const auth = useAuthStore()

    if (isSupabaseConfigured) {
      const { error } = await supabase.from('audit_logs').insert({
        actor_id: auth.profile?.id,
        action,
        target_type: targetType,
        target_id: targetId,
        details
      })
      if (error) throw error
      return
    }

    auditLogs.value.unshift({
      id: `log-${Date.now()}`,
      actor_id: auth.profile?.id,
      actor: auth.profile || undefined,
      action,
      target_type: targetType,
      target_id: targetId,
      details,
      created_at: new Date().toISOString()
    })
  }

  async function generateInvitation(params: {
    code?: string
    maxUses: number
    expiresAt?: string
    notes?: string
  }) {
    requireStaff()
    const auth = useAuthStore()
    if (!Number.isInteger(params.maxUses) || params.maxUses < 1) {
      throw new Error('Invitation use limit must be at least one.')
    }

    const code = isSupabaseConfigured ? makeInvitationCode() : params.code?.trim().toUpperCase() || makeInvitationCode()
    const createdAt = new Date().toISOString()
    let invitation: Invitation = {
      id: `inv-${Date.now()}`,
      code,
      created_by: auth.profile?.id,
      max_uses: params.maxUses,
      current_uses: 0,
      expires_at: params.expiresAt,
      status: 'active',
      notes: params.notes,
      created_at: createdAt
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('invitations')
        .insert({
          code,
          created_by: auth.profile?.id,
          max_uses: params.maxUses,
          expires_at: params.expiresAt || null,
          notes: params.notes || null
        })
        .select('*')
        .single()
      if (error) throw error
      invitation = data as Invitation
      invitations.value.unshift(invitation)
    } else {
      invitations.value.unshift(invitation)
    }

    await logAudit('CREATE_INVITATION', 'INVITATION', invitation.id, { invitation_id: invitation.id })
    return invitation
  }

  async function revokeInvitation(id: string) {
    requireStaff()
    const target = invitations.value.find(invite => invite.id === id)
    if (!target) return

    if (isSupabaseConfigured) {
      const { error } = await supabase.from('invitations').update({ status: 'revoked' }).eq('id', id)
      if (error) throw error
    }
    target.status = 'revoked'
    await logAudit('REVOKE_INVITATION', 'INVITATION', id)
  }

  async function toggleSuspendMember(memberId: string) {
    requireStaff(['super_admin', 'admin'])
    const target = members.value.find(member => member.id === memberId)
    if (!target || target.username === 'vipul') return

    const suspend = !target.is_suspended
    if (isSupabaseConfigured) {
      const { error } = await supabase.rpc('admin_set_account_suspended', {
        target_user_id: memberId,
        should_suspend: suspend
      })
      if (error) throw error
    }
    target.is_suspended = suspend
    if (!isSupabaseConfigured) {
      await logAudit(suspend ? 'SUSPEND_MEMBER' : 'RESTORE_MEMBER', 'USER', memberId, { username: target.username })
    }
  }

  async function updateMemberRole(memberId: string, newRole: UserRole) {
    requireStaff(['super_admin'])
    const target = members.value.find(member => member.id === memberId)
    if (!target || target.username === 'vipul') return

    if (isSupabaseConfigured) {
      const { error } = await supabase.rpc('admin_set_user_role', {
        target_user_id: memberId,
        new_role: newRole
      })
      if (error) throw error
    }
    target.role = newRole
    if (!isSupabaseConfigured) {
      await logAudit('CHANGE_USER_ROLE', 'USER', memberId, { newRole, username: target.username })
    }
  }

  async function resolveReport(reportId: string, actionTaken: 'dismissed' | 'resolved', notes?: string) {
    requireStaff()
    const report = reports.value.find(item => item.id === reportId)
    if (!report) return

    const auth = useAuthStore()
    const updates = {
      status: actionTaken,
      resolution_notes: notes || `Marked ${actionTaken} by staff`,
      reviewed_by: auth.profile?.id
    }
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('reports').update(updates).eq('id', reportId)
      if (error) throw error
    }
    Object.assign(report, updates)
    await logAudit('RESOLVE_REPORT', 'REPORT', reportId, { actionTaken })
  }

  async function createAnnouncement(input: {
    title: string
    content: string
    priority: 'normal' | 'high' | 'urgent'
  }) {
    requireStaff()
    const auth = useAuthStore()
    let announcement: Announcement = {
      id: `ann-${Date.now()}`,
      title: input.title.trim(),
      content: input.content.trim(),
      priority: input.priority,
      is_pinned: true,
      created_by: auth.profile?.id || '',
      created_at: new Date().toISOString()
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('announcements')
        .insert({
          title: announcement.title,
          content: announcement.content,
          priority: announcement.priority,
          is_pinned: announcement.is_pinned,
          created_by: auth.profile?.id
        })
        .select('*')
        .single()
      if (error) throw error
      announcement = data as Announcement
      announcements.value.unshift(announcement)
    } else {
      announcements.value.unshift(announcement)
    }

    await logAudit('CREATE_ANNOUNCEMENT', 'ANNOUNCEMENT', announcement.id, { title: announcement.title })
    return announcement
  }

  return {
    members,
    invitations,
    reports,
    announcements,
    auditLogs,
    isLoading,
    stats,
    loadDashboard,
    generateInvitation,
    revokeInvitation,
    toggleSuspendMember,
    updateMemberRole,
    resolveReport,
    createAnnouncement,
    logAudit
  }
})
