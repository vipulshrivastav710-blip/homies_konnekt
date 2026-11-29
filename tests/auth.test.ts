import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '../src/stores/auth'
import { SEED_INVITATIONS } from '../src/lib/mockData'

describe('Authentication & Invitation System Tests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('rejects registration with invalid invitation key', async () => {
    const auth = useAuthStore()

    await expect(
      auth.register({
        email: 'attacker@evil.com',
        password: 'password123',
        username: 'intruder',
        fullName: 'Intruder Guy',
        inviteCode: 'FAKE-INVALID-CODE'
      })
    ).rejects.toThrow(/invalid or expired invitation code/i)
  })

  it('rejects registration with empty invitation key', async () => {
    const auth = useAuthStore()

    await expect(
      auth.register({
        email: 'test@example.com',
        password: 'password123',
        username: 'tester',
        fullName: 'Tester',
        inviteCode: '   '
      })
    ).rejects.toThrow()
  })

  it('permits registration with valid active founder invitation key', async () => {
    const auth = useAuthStore()
    const validKey = SEED_INVITATIONS[0].code

    const result = await auth.register({
      email: 'newfriend@homies.com',
      password: 'password123',
      username: 'newfriend',
      fullName: 'New Bestie',
      inviteCode: validKey
    })

    expect(result.success).toBe(true)
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.profile?.username).toBe('newfriend')
    expect(auth.userRole).toBe('member')
  })

  it('disallows non-admin persona switching in production builds', () => {
    const auth = useAuthStore()
    auth.userRole = 'member'
    auth.profile = {
      id: 'regular-user',
      username: 'regular',
      full_name: 'Regular Member',
      created_at: new Date().toISOString(),
      role: 'member'
    }

    // Simulate non-dev environment
    ;(auth as any).isDev = false

    auth.switchProfile({
      id: 'hacker-id',
      username: 'hacker',
      full_name: 'Hacker',
      created_at: new Date().toISOString(),
      role: 'super_admin'
    })

    // Profile should NOT switch to super_admin in production
    expect(auth.userRole).toBe('member')
  })
})
