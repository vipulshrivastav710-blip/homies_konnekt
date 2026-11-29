import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { VIPUL_PROFILE, SEED_PROFILES, SEED_INVITATIONS } from '../lib/mockData'
import type { Profile, UserRole } from '../types'

type OtpMethod = 'email' | 'sms'
type RegistrationMethod = OtpMethod | 'google'

interface RegistrationDetails {
  inviteCode: string
  username: string
  fullName: string
}

interface PendingRegistration extends RegistrationDetails {
  method: RegistrationMethod
  email?: string
  phone?: string
}

const pendingRegistrationKey = 'homies_pending_registration'

function getCallbackUrl() {
  return `${window.location.origin}/auth/callback`
}

function savePendingRegistration(registration: PendingRegistration) {
  sessionStorage.setItem(pendingRegistrationKey, JSON.stringify(registration))
}

function readPendingRegistration(): PendingRegistration | null {
  const saved = sessionStorage.getItem(pendingRegistrationKey)
  if (!saved) return null

  try {
    const parsed = JSON.parse(saved) as PendingRegistration
    if (
      typeof parsed.inviteCode === 'string' &&
      typeof parsed.username === 'string' &&
      typeof parsed.fullName === 'string' &&
      ['email', 'sms', 'google'].includes(parsed.method)
    ) {
      return parsed
    }
  } catch {
    sessionStorage.removeItem(pendingRegistrationKey)
  }

  return null
}

async function signOutCurrentSession() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export const useAuthStore = defineStore('auth', () => {
  const isDev = ref(import.meta.env.DEV)
  const profile = ref<Profile | null>(isDev.value ? VIPUL_PROFILE : null)
  const userRole = ref<UserRole>(isDev.value ? 'super_admin' : 'member')
  const isLoading = ref(false)
  const authError = ref<string | null>(null)
  const isSuspended = ref(false)

  const isAuthenticated = computed(() => Boolean(profile.value && !isSuspended.value))
  const isSuperAdmin = computed(() => userRole.value === 'super_admin')
  const isStaff = computed(() => ['super_admin', 'admin', 'moderator'].includes(userRole.value))

  async function fetchUserProfile(userId: string) {
    if (!isSupabaseConfigured) return

    const { data: prof, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (profErr) throw profErr
    if (!prof) {
      profile.value = null
      userRole.value = 'member'
      isSuspended.value = false
      return
    }

    if (prof.is_suspended) {
      profile.value = null
      userRole.value = 'member'
      isSuspended.value = true
      authError.value = 'Your account has been suspended by the circle administrator.'
      return
    }

    const { data: roleData, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)

    if (roleError) throw roleError

    const roles = (roleData || []).map(row => row.role as UserRole)
    const rolePriority: UserRole[] = ['super_admin', 'admin', 'moderator', 'member']
    const role = rolePriority.find(candidate => roles.includes(candidate)) || 'member'

    userRole.value = role
    profile.value = { ...prof, role }
    isSuspended.value = false
  }

  async function initAuth() {
    isLoading.value = true
    authError.value = null

    try {
      if (!isSupabaseConfigured) {
        profile.value = null
        userRole.value = 'member'
        if (isDev.value && typeof localStorage !== 'undefined') {
          const saved = localStorage.getItem('homies_local_profile')
          if (saved) {
            try {
              profile.value = JSON.parse(saved)
              userRole.value = profile.value?.role || 'member'
              isSuspended.value = Boolean(profile.value?.is_suspended)
            } catch {
              localStorage.removeItem('homies_local_profile')
            }
          }
        }
        return
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError

      if (session?.user) {
        await fetchUserProfile(session.user.id)
        if (!profile.value && (isSuspended.value || !readPendingRegistration())) {
          await signOutCurrentSession()
        }
      } else {
        profile.value = null
        userRole.value = 'member'
      }

      supabase.auth.onAuthStateChange((event, newSession) => {
        if (event === 'SIGNED_IN' && newSession?.user) {
          void fetchUserProfile(newSession.user.id).then(async () => {
            if (!profile.value && (isSuspended.value || !readPendingRegistration())) {
              await signOutCurrentSession()
            }
          }).catch(error => {
            authError.value = error.message || 'Unable to load your account.'
          })
        } else if (event === 'SIGNED_OUT') {
          profile.value = null
          userRole.value = 'member'
          isSuspended.value = false
        } else if (event === 'TOKEN_REFRESHED' && newSession?.user) {
          void fetchUserProfile(newSession.user.id).then(async () => {
            if (!profile.value && (isSuspended.value || !readPendingRegistration())) {
              await signOutCurrentSession()
            }
          }).catch(error => {
            authError.value = error.message || 'Unable to refresh your account.'
          })
        }
      })
    } catch (error: unknown) {
      authError.value = error instanceof Error ? error.message : 'Authentication initialization failed.'
    } finally {
      isLoading.value = false
    }
  }

  async function redeemPendingRegistration(userId: string) {
    const pending = readPendingRegistration()
    if (!pending) throw new Error('An invitation is required to activate this account.')

    await fetchUserProfile(userId)
    if (profile.value) {
      sessionStorage.removeItem(pendingRegistrationKey)
      return
    }

    const { error } = await supabase.rpc('validate_and_redeem_invitation', {
      invite_code: pending.inviteCode.trim().toUpperCase(),
      target_user_id: userId,
      target_username: pending.username.trim().toLowerCase(),
      target_full_name: pending.fullName.trim()
    })

    if (error) throw error

    await fetchUserProfile(userId)
    if (!profile.value) throw new Error('Your account could not be activated.')
    sessionStorage.removeItem(pendingRegistrationKey)
  }

  async function startRegistration(method: RegistrationMethod, details: PendingRegistration) {
    if (!isSupabaseConfigured) {
      throw new Error('Configure Supabase Auth before using SMS, email, or Google sign-in.')
    }

    const inviteCode = details.inviteCode.trim().toUpperCase()
    if (!inviteCode || !details.username.trim() || !details.fullName.trim()) {
      throw new Error('An invitation code, username, and full name are required.')
    }
    if (method === 'email' && !details.email?.trim()) {
      throw new Error('Enter an email address.')
    }
    if (method === 'sms' && !details.phone?.trim()) {
      throw new Error('Enter a phone number.')
    }

    isLoading.value = true
    try {
      const { data: invitationIsValid, error: invitationError } = await supabase.rpc(
        'check_invitation_code',
        { invite_code: inviteCode }
      )
      if (invitationError) throw invitationError
      if (invitationIsValid !== true) throw new Error('Invalid or expired invitation.')

      const pending: PendingRegistration = {
        ...details,
        method,
        inviteCode,
        username: details.username.trim().toLowerCase(),
        fullName: details.fullName.trim()
      }
      savePendingRegistration(pending)

      if (method === 'google') {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: getCallbackUrl() }
        })
        if (error) throw error
        return { success: true, redirecting: true }
      }

      const options = {
        shouldCreateUser: true,
        data: { username: pending.username, full_name: pending.fullName },
        emailRedirectTo: getCallbackUrl()
      }
      const result = method === 'sms'
        ? await supabase.auth.signInWithOtp({ phone: pending.phone!, options })
        : await supabase.auth.signInWithOtp({ email: pending.email!, options })

      if (result.error) throw result.error
      return { success: true, redirecting: false }
    } catch (error) {
      sessionStorage.removeItem(pendingRegistrationKey)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  async function verifyRegistrationOtp(method: OtpMethod, identifier: string, token: string) {
    isLoading.value = true
    try {
      const result = method === 'sms'
        ? await supabase.auth.verifyOtp({ phone: identifier.trim(), token: token.trim(), type: 'sms' })
        : await supabase.auth.verifyOtp({ email: identifier.trim(), token: token.trim(), type: 'email' })

      if (result.error) throw result.error
      if (!result.data.user) throw new Error('OTP verification did not return an account.')

      try {
        await redeemPendingRegistration(result.data.user.id)
      } catch (error) {
        await signOutCurrentSession()
        throw error
      }
      return { success: true }
    } finally {
      isLoading.value = false
    }
  }

  async function startOtpLogin(method: OtpMethod, identifier: string) {
    if (!isSupabaseConfigured) throw new Error('Supabase Auth is not configured.')
    if (!identifier.trim()) throw new Error('Enter your email address or phone number.')

    isLoading.value = true
    try {
      const result = method === 'sms'
        ? await supabase.auth.signInWithOtp({
          phone: identifier.trim(),
          options: { shouldCreateUser: false }
        })
        : await supabase.auth.signInWithOtp({
          email: identifier.trim(),
          options: { shouldCreateUser: false, emailRedirectTo: getCallbackUrl() }
        })

      if (result.error) throw result.error
      return { success: true }
    } finally {
      isLoading.value = false
    }
  }

  async function verifyLoginOtp(method: OtpMethod, identifier: string, token: string) {
    isLoading.value = true
    try {
      const result = method === 'sms'
        ? await supabase.auth.verifyOtp({ phone: identifier.trim(), token: token.trim(), type: 'sms' })
        : await supabase.auth.verifyOtp({ email: identifier.trim(), token: token.trim(), type: 'email' })

      if (result.error) throw result.error
      if (!result.data.user) throw new Error('OTP verification did not return an account.')

      await fetchUserProfile(result.data.user.id)
      if (!profile.value) {
        const wasSuspended = isSuspended.value
        await signOutCurrentSession()
        if (wasSuspended) throw new Error('Your account has been suspended by the circle administrator.')
        throw new Error('This account has not been activated with an invitation.')
      }
      return { success: true }
    } finally {
      isLoading.value = false
    }
  }

  async function startGoogleLogin() {
    if (!isSupabaseConfigured) throw new Error('Supabase Auth is not configured.')
    isLoading.value = true
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: getCallbackUrl() }
      })
      if (error) throw error
      return { success: true }
    } finally {
      isLoading.value = false
    }
  }

  async function handleOAuthCallback() {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    if (!data.session?.user) throw new Error('Google sign-in did not return a session.')

    if (readPendingRegistration()) {
      try {
        await redeemPendingRegistration(data.session.user.id)
      } catch (error) {
        await signOutCurrentSession()
        throw error
      }
    } else {
      await fetchUserProfile(data.session.user.id)
      if (!profile.value) {
        const wasSuspended = isSuspended.value
        await signOutCurrentSession()
        if (wasSuspended) throw new Error('Your account has been suspended by the circle administrator.')
        throw new Error('This account has not been activated with an invitation.')
      }
    }
  }

  async function register(payload: {
    email: string
    password: string
    username: string
    fullName: string
    inviteCode: string
  }) {
    if (isSupabaseConfigured || !isDev.value) {
      throw new Error('Password registration is disabled. Use an invitation and a supported sign-in method.')
    }

    isLoading.value = true
    authError.value = null

    try {
      const codeClean = payload.inviteCode.trim().toUpperCase()
      const usernameClean = payload.username.trim().toLowerCase()
      const validCode = SEED_INVITATIONS.find(
        invite => invite.code.toUpperCase() === codeClean && invite.status === 'active'
      )
      if (!validCode) throw new Error('Invalid or expired invitation code.')

      const newProfile: Profile = {
        id: `user-${Date.now()}`,
        username: usernameClean,
        full_name: payload.fullName.trim(),
        bio: 'Proud to be part of the Homies Circle ✨',
        avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${usernameClean}`,
        created_at: new Date().toISOString(),
        invitation_code_used: codeClean,
        is_online: true,
        role: 'member'
      }

      profile.value = newProfile
      userRole.value = 'member'
      validCode.current_uses += 1
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('homies_local_profile', JSON.stringify(newProfile))
      }
      return { success: true }
    } catch (error: unknown) {
      authError.value = error instanceof Error ? error.message : 'Registration failed.'
      throw error
    } finally {
      isLoading.value = false
    }
  }

  async function login(emailOrUsername: string, password: string) {
    if (isSupabaseConfigured || !isDev.value) {
      throw new Error('Password sign-in is disabled. Use SMS OTP, email OTP, or Google sign-in.')
    }

    if (emailOrUsername.toLowerCase().includes('vipul') || password === 'vipul123') {
      profile.value = VIPUL_PROFILE
      userRole.value = 'super_admin'
    } else {
      const found = SEED_PROFILES.find(item => item.username === emailOrUsername.toLowerCase()) || SEED_PROFILES[1]
      profile.value = found
      userRole.value = found.role || 'member'
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('homies_local_profile', JSON.stringify(profile.value))
    }
    return { success: true }
  }

  async function requestPasswordReset(email: string) {
    if (!isSupabaseConfigured) {
      throw new Error('Password reset is unavailable without Supabase Auth.')
    }
    throw new Error('Password sign-in is disabled. Use email OTP to access your account.')
  }

  async function logout() {
    if (isSupabaseConfigured) await supabase.auth.signOut()
    profile.value = null
    userRole.value = 'member'
    isSuspended.value = false
    sessionStorage.removeItem(pendingRegistrationKey)
    if (typeof localStorage !== 'undefined') localStorage.removeItem('homies_local_profile')
  }

  async function switchProfile(targetProfile: Profile) {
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
    fetchUserProfile,
    startRegistration,
    verifyRegistrationOtp,
    startOtpLogin,
    verifyLoginOtp,
    startGoogleLogin,
    handleOAuthCallback,
    register,
    login,
    logout,
    requestPasswordReset,
    switchProfile
  }
})
