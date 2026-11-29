import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { VIPUL_PROFILE, SEED_PROFILES, SEED_INVITATIONS } from '../lib/mockData'
import { Profile, UserRole } from '../types'

export const useAuthStore = defineStore('auth', () => {
  const profile = ref<Profile | null>(VIPUL_PROFILE) // Default to Vipul in preview/dev
  const userRole = ref<UserRole>('super_admin')
  const isLoading = ref(false)
  const authError = ref<string | null>(null)

  const isAuthenticated = computed(() => Boolean(profile.value))
  const isSuperAdmin = computed(() => userRole.value === 'super_admin' || profile.value?.username === 'vipul')
  const isStaff = computed(() => ['super_admin', 'admin', 'moderator'].includes(userRole.value))

  // Initialize and check current active session
  async function initAuth() {
    isLoading.value = true
    authError.value = null

    try {
      if (!isSupabaseConfigured) {
        // Dev fallback with persisted local profile if any
        const saved = localStorage.getItem('homies_local_profile')
        if (saved) {
          try {
            profile.value = JSON.parse(saved)
            userRole.value = profile.value?.role || 'member'
          } catch {
            profile.value = VIPUL_PROFILE
            userRole.value = 'super_admin'
          }
        }
        return
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError

      if (session?.user) {
        await fetchUserProfile(session.user.id)
      } else {
        profile.value = null
      }
    } catch (err: any) {
      console.warn('Auth init check:', err.message)
    } finally {
      isLoading.value = false
    }
  }

  // Fetch full profile from database
  async function fetchUserProfile(userId: string) {
    if (!isSupabaseConfigured) return

    const { data: prof, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (!profErr && prof) {
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .order('role', { ascending: true })
        .limit(1)

      const role = (roleData?.[0]?.role as UserRole) || 'member'
      userRole.value = role
      profile.value = { ...prof, role }
    }
  }

  // Register with mandatory Invite Code check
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

      if (!isSupabaseConfigured) {
        // Validate against in-memory invite codes
        const validCode = SEED_INVITATIONS.find(
          inv => inv.code.toUpperCase() === codeClean && inv.status === 'active'
        )
        if (!validCode) {
          throw new Error('Invalid or expired invitation code. Homies Connect is strictly invite-only.')
        }

        const newProf: Profile = {
          id: 'user-' + Date.now(),
          username: payload.username.toLowerCase().trim(),
          full_name: payload.fullName.trim(),
          bio: 'Proud to be part of the Homies Circle ✨',
          avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${payload.username}`,
          created_at: new Date().toISOString(),
          invitation_code_used: codeClean,
          is_online: true,
          role: 'member'
        }

        profile.value = newProf
        userRole.value = 'member'
        localStorage.setItem('homies_local_profile', JSON.stringify(newProf))
        validCode.current_uses += 1
        return { success: true }
      }

      // Live Supabase flow:
      // Step 1: Verify invitation code in invitations table
      const { data: invite, error: invErr } = await supabase
        .from('invitations')
        .select('*')
        .eq('code', codeClean)
        .eq('status', 'active')
        .single()

      if (invErr || !invite) {
        throw new Error('Invalid or inactive invitation code. Please obtain a key from Vipul.')
      }

      if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
        throw new Error('This invitation code has expired.')
      }

      if (invite.max_uses && invite.current_uses >= invite.max_uses) {
        throw new Error('This invitation code has reached its maximum usage limit.')
      }

      // Step 2: Create Supabase Auth user
      const { data: authData, error: signupErr } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            username: payload.username.toLowerCase().trim(),
            full_name: payload.fullName.trim()
          }
        }
      })

      if (signupErr) throw signupErr
      if (!authData.user) throw new Error('Signup failed. Please try again.')

      // Step 3: Insert Profile
      const { error: profileErr } = await supabase.from('profiles').insert({
        id: authData.user.id,
        username: payload.username.toLowerCase().trim(),
        full_name: payload.fullName.trim(),
        invitation_code_used: codeClean,
        created_at: new Date().toISOString()
      })

      if (profileErr) throw profileErr

      // Step 4: Increment invitation usage
      await supabase
        .from('invitations')
        .update({ current_uses: (invite.current_uses || 0) + 1 })
        .eq('id', invite.id)

      await fetchUserProfile(authData.user.id)
      return { success: true }
    } catch (err: any) {
      authError.value = err.message || 'Registration failed'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Login
  async function login(email: string, pass: string) {
    isLoading.value = true
    authError.value = null

    try {
      if (!isSupabaseConfigured) {
        // Quick switch or demo login
        if (email.toLowerCase().includes('vipul') || pass === 'vipul123') {
          profile.value = VIPUL_PROFILE
          userRole.value = 'super_admin'
        } else {
          const found = SEED_PROFILES.find(p => p.username === email.toLowerCase()) || SEED_PROFILES[1]
          profile.value = found
          userRole.value = found.role || 'member'
        }
        localStorage.setItem('homies_local_profile', JSON.stringify(profile.value))
        return { success: true }
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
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

  // Logout
  async function logout() {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut()
    }
    profile.value = null
    userRole.value = 'member'
    localStorage.removeItem('homies_local_profile')
  }

  // Switch demo profile for instant testing of all roles
  function switchProfile(targetProfile: Profile) {
    profile.value = targetProfile
    userRole.value = targetProfile.role || 'member'
    localStorage.setItem('homies_local_profile', JSON.stringify(targetProfile))
  }

  return {
    profile,
    userRole,
    isLoading,
    authError,
    isAuthenticated,
    isSuperAdmin,
    isStaff,
    initAuth,
    register,
    login,
    logout,
    switchProfile
  }
})
