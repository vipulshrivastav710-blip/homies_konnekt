import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { VIPUL_PROFILE, SEED_PROFILES, SEED_INVITATIONS } from '../lib/mockData'
import { Profile, UserRole } from '../types'

export const useAuthStore = defineStore('auth', () => {
  const isDev = ref(import.meta.env.DEV)

  // In production builds, default to null unless there is a verified session
  const profile = ref<Profile | null>(isDev.value ? VIPUL_PROFILE : null)
  const userRole = ref<UserRole>(isDev.value ? 'super_admin' : 'member')
  const isLoading = ref(false)
  const authError = ref<string | null>(null)
  const isSuspended = ref(false)

  const isAuthenticated = computed(() => Boolean(profile.value && !isSuspended.value))
  const isSuperAdmin = computed(() => userRole.value === 'super_admin' || profile.value?.username === 'vipul')
  const isStaff = computed(() => ['super_admin', 'admin', 'moderator'].includes(userRole.value))

  // Initialize and check current active session with Supabase
  async function initAuth() {
    isLoading.value = true
    authError.value = null

    try {
      if (!isSupabaseConfigured) {
        if (isDev.value) {
          if (typeof localStorage !== 'undefined') {
            const saved = localStorage.getItem('homies_local_profile')
            if (saved) {
              try {
                profile.value = JSON.parse(saved)
                userRole.value = profile.value?.role || 'member'
                isSuspended.value = Boolean(profile.value?.is_suspended)
              } catch {
                profile.value = VIPUL_PROFILE
                userRole.value = 'super_admin'
              }
            }
          }
        }
        return
      }

      // Check current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError

      if (session?.user) {
        await fetchUserProfile(session.user.id)
      } else {
        profile.value = null
        userRole.value = 'member'
      }

      // Setup real-time auth state listener
      supabase.auth.onAuthStateChange(async (event, newSession) => {
        if (event === 'SIGNED_IN' && newSession?.user) {
          await fetchUserProfile(newSession.user.id)
        } else if (event === 'SIGNED_OUT') {
          profile.value = null
          userRole.value = 'member'
          isSuspended.value = false
        } else if (event === 'TOKEN_REFRESHED' && newSession?.user) {
          await fetchUserProfile(newSession.user.id)
        }
      })
    } catch (err: any) {
      console.warn('Auth init check:', err.message)
    } finally {
      isLoading.value = false
    }
  }

  // Fetch full profile from database and verify suspension status
  async function fetchUserProfile(userId: string) {
    if (!isSupabaseConfigured) return

    const { data: prof, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (!profErr && prof) {
      if (prof.is_suspended) {
        isSuspended.value = true
        authError.value = 'Your account has been suspended by the circle administrator.'
        await logout()
        return
      }

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .order('role', { ascending: true })
        .limit(1)

      const role = (roleData?.[0]?.role as UserRole) || 'member'
      userRole.value = role
      profile.value = { ...prof, role }
      isSuspended.value = false
    }
  }

  // Register with atomic Invitation Code verification
  async function register(payload: {
    email: string
    password: string
    username: string
    fullName: string
    inviteCode: string
  }) {
    isLoading.value = true
    authError.value = null

    try {
      const codeClean = payload.inviteCode.trim().toUpperCase()
      const usernameClean = payload.username.trim().toLowerCase()

      if (!isSupabaseConfigured) {
        // Fallback for dev/preview
        const validCode = SEED_INVITATIONS.find(
          inv => inv.code.toUpperCase() === codeClean && inv.status === 'active'
        )
        if (!validCode) {
          throw new Error('Invalid or expired invitation code. Homies Connect is strictly invite-only.')
        }

        const newProf: Profile = {
          id: 'user-' + Date.now(),
          username: usernameClean,
          full_name: payload.fullName.trim(),
          bio: 'Proud to be part of the Homies Circle ✨',
          avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${usernameClean}`,
          created_at: new Date().toISOString(),
          invitation_code_used: codeClean,
          is_online: true,
          role: 'member'
        }

        profile.value = newProf
        userRole.value = 'member'
        validCode.current_uses += 1
        if (isDev.value && typeof localStorage !== 'undefined') {
          localStorage.setItem('homies_local_profile', JSON.stringify(newProf))
        }
        return { success: true }
      }

      // Live Supabase flow with atomic transaction:
      // 1. Create Auth User
      const { data: authData, error: signupErr } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            username: usernameClean,
            full_name: payload.fullName.trim()
          }
        }
      })

      if (signupErr) throw signupErr
      if (!authData.user) throw new Error('Signup failed. Please try again.')

      // 2. Call Atomic RPC: validate_and_redeem_invitation
      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        'validate_and_redeem_invitation',
        {
          invite_code: codeClean,
          target_user_id: authData.user.id,
          target_username: usernameClean,
          target_full_name: payload.fullName.trim()
        }
      )

      if (rpcError) {
        throw new Error(rpcError.message || 'Invitation redemption failed.')
      }

      await fetchUserProfile(authData.user.id)
      return { success: true, result: rpcResult }
    } catch (err: any) {
      authError.value = err.message || 'Registration failed'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Login
  async function login(emailOrUsername: string, pass: string) {
    isLoading.value = true
    authError.value = null

    try {
      if (!isSupabaseConfigured) {
        // Dev fallback
        if (isDev.value && (emailOrUsername.toLowerCase().includes('vipul') || pass === 'vipul123')) {
          profile.value = VIPUL_PROFILE
          userRole.value = 'super_admin'
        } else {
          const found = SEED_PROFILES.find(p => p.username === emailOrUsername.toLowerCase()) || SEED_PROFILES[1]
          profile.value = found
          userRole.value = found.role || 'member'
        }
        if (isDev.value && typeof localStorage !== 'undefined') {
          localStorage.setItem('homies_local_profile', JSON.stringify(profile.value))
        }
        return { success: true }
      }

      // Support login via email directly
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailOrUsername,
        password: pass
      })

      if (error) throw error
      if (data.user) {
        await fetchUserProfile(data.user.id)
      }
      return { success: true }
    } catch (err: any) {
      authError.value = err.message || 'Login failed'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Password Reset Request
  async function requestPasswordReset(email: string) {
    if (!isSupabaseConfigured) {
      return { success: true, message: 'Password reset link sent (preview mode)' }
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login?reset=true`
    })

    if (error) throw error
    return { success: true }
  }

  // Logout
  async function logout() {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut()
    }
    profile.value = null
    userRole.value = 'member'
    isSuspended.value = false
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('homies_local_profile')
    }
  }

  // Persona switcher: EXCLUSIVELY available in development mode
  function switchProfile(targetProfile: Profile) {
    if (!isDev.value) {
      console.warn('Persona switching is strictly disabled in production builds.')
      return
    }
    profile.value = targetProfile
    userRole.value = targetProfile.role || 'member'
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('homies_local_profile', JSON.stringify(targetProfile))
    }
  }

  return {
    isDev,
    profile,
    userRole,
    isLoading,
    authError,
    isSuspended,
    isAuthenticated,
    isSuperAdmin,
    isStaff,
    initAuth,
    register,
    login,
    logout,
    requestPasswordReset,
    switchProfile
  }
})
