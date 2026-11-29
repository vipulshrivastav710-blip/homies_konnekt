import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '../src/stores/auth'
import { useAdminStore } from '../src/stores/admin'
import { VIPUL_PROFILE } from '../src/lib/mockData'

describe('RBAC & Founder Security Tests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('verifies Vipul possesses root Super Admin privileges', () => {
    const auth = useAuthStore()
    auth.profile = VIPUL_PROFILE
    auth.userRole = 'super_admin'

    expect(auth.isSuperAdmin).toBe(true)
    expect(auth.isStaff).toBe(true)
  })

  it('prevents suspension of Founder Vipul account', async () => {
    const admin = useAdminStore()
    const vipulMember = admin.members.find(m => m.username === 'vipul')
    expect(vipulMember).toBeDefined()

    // Attempt to suspend Vipul
    await admin.toggleSuspendMember(vipulMember!.id)

    // Should NOT be suspended
    expect(vipulMember!.is_suspended).toBeFalsy()
  })

  it('prevents demotion of Founder Vipul super_admin role', async () => {
    const admin = useAdminStore()
    const vipulMember = admin.members.find(m => m.username === 'vipul')

    // Attempt to change role to member
    await admin.updateMemberRole(vipulMember!.id, 'member')

    // Role must remain super_admin
    expect(vipulMember!.role).toBe('super_admin')
  })

  it('correctly identifies ordinary members and denies admin access', () => {
    const auth = useAuthStore()
    auth.profile = {
      id: 'regular-user',
      username: 'regular',
      full_name: 'Regular Member',
      created_at: new Date().toISOString(),
      role: 'member'
    }
    auth.userRole = 'member'

    expect(auth.isSuperAdmin).toBe(false)
    expect(auth.isStaff).toBe(false)
  })

  it('does not grant super-admin access based on the username alone', () => {
    const auth = useAuthStore()
    auth.profile = { ...VIPUL_PROFILE, role: 'member' }
    auth.userRole = 'member'

    expect(auth.isSuperAdmin).toBe(false)
    expect(auth.isStaff).toBe(false)
  })

  it('rejects admin actions from ordinary members', async () => {
    const auth = useAuthStore()
    auth.profile = {
      id: 'regular-user',
      username: 'regular',
      full_name: 'Regular Member',
      created_at: new Date().toISOString(),
      role: 'member'
    }
    auth.userRole = 'member'

    const admin = useAdminStore()
    await expect(admin.generateInvitation({ maxUses: 1 })).rejects.toThrow(/not authorized/i)
  })
})
