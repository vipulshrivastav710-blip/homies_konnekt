import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { SEED_PROFILES, SEED_INVITATIONS, SEED_REPORTS } from '../lib/mockData'
import { Profile, Invitation, ContentReport, AuditLog, UserRole } from '../types'
import { useAuthStore } from './auth'

export const useAdminStore = defineStore('admin', () => {
  const members = ref<Profile[]>(JSON.parse(JSON.stringify(SEED_PROFILES)))
  const invitations = ref<Invitation[]>(JSON.parse(JSON.stringify(SEED_INVITATIONS)))
  const reports = ref<ContentReport[]>(JSON.parse(JSON.stringify(SEED_REPORTS)))
  const auditLogs = ref<AuditLog[]>([
    {
      id: 'log-1',
      actor_id: 'vipul-founder-id',
      action: 'BOOTSTRAP_SUPER_ADMIN',
      target_type: 'SYSTEM',
      created_at: '2026-01-01T00:00:00Z',
      details: { founder: 'Vipul', platform: 'Homies Connect' }
    },
    {
      id: 'log-2',
      actor_id: 'vipul-founder-id',
      action: 'GENERATE_INVITATION_CODE',
      target_type: 'INVITATION',
      created_at: '2026-01-01T00:05:00Z',
      details: { code: 'HOMIES-VIPUL-FOUNDER', max_uses: 50 }
    }
  ])

  const stats = computed(() => ({
    totalMembers: members.value.length,
    activeMembers: members.value.filter(m => m.is_online).length,
    pendingInvites: invitations.value.filter(i => i.status === 'active').length,
    activeReports: reports.value.filter(r => r.status === 'pending').length
  }))

  function generateInvitation(params: {
    code?: string
    maxUses: number
    expiresAt?: string
    notes?: string
  }) {
    const auth = useAuthStore()
    const autoCode = params.code?.trim().toUpperCase() || 'HC-' + Math.random().toString(36).substring(2, 8).toUpperCase()
    const newInv: Invitation = {
      id: 'inv-' + Date.now(),
      code: autoCode,
      created_by: auth.profile?.id,
      max_uses: params.maxUses || 5,
      current_uses: 0,
      expires_at: params.expiresAt,
      status: 'active',
      notes: params.notes,
      created_at: new Date().toISOString()
    }

    invitations.value.unshift(newInv)
    logAudit('CREATE_INVITATION', 'INVITATION', newInv.id, { code: autoCode })
    return newInv
  }

  function revokeInvitation(id: string) {
    const target = invitations.value.find(i => i.id === id)
    if (target) {
      target.status = 'revoked'
      logAudit('REVOKE_INVITATION', 'INVITATION', id, { code: target.code })
    }
  }

  function toggleSuspendMember(memberId: string) {
    const target = members.value.find(m => m.id === memberId)
    if (target && target.username !== 'vipul') { // Vipul cannot be suspended
      target.is_suspended = !target.is_suspended
      logAudit(
        target.is_suspended ? 'SUSPEND_MEMBER' : 'RESTORE_MEMBER',
        'USER',
        memberId,
        { username: target.username }
      )
    }
  }

  function updateMemberRole(memberId: string, newRole: UserRole) {
    const target = members.value.find(m => m.id === memberId)
    if (target && target.username !== 'vipul') {
      target.role = newRole
      logAudit('CHANGE_USER_ROLE', 'USER', memberId, { newRole, username: target.username })
    }
  }

  function resolveReport(reportId: string, actionTaken: 'dismissed' | 'resolved', notes?: string) {
    const rep = reports.value.find(r => r.id === reportId)
    if (rep) {
      rep.status = actionTaken
      rep.resolution_notes = notes || `Marked ${actionTaken} by Super Admin`
      logAudit('RESOLVE_REPORT', 'REPORT', reportId, { actionTaken, notes })
    }
  }

  function logAudit(action: string, targetType: string, targetId?: string, details?: any) {
    const auth = useAuthStore()
    auditLogs.value.unshift({
      id: 'log-' + Date.now(),
      actor_id: auth.profile?.id,
      actor: auth.profile || undefined,
      action,
      target_type: targetType,
      target_id: targetId,
      details,
      created_at: new Date().toISOString()
    })
  }

  return {
    members,
    invitations,
    reports,
    auditLogs,
    stats,
    generateInvitation,
    revokeInvitation,
    toggleSuspendMember,
    updateMemberRole,
    resolveReport,
    logAudit
  }
})
